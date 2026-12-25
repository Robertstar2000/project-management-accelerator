
import { Project } from '../types';

// --- Debounced Single-Project Persistence Queue ---
const pendingProjectSaves = new Map<string, { project: Project; timer: ReturnType<typeof setTimeout>; onSaved?: () => void }>();
let lastLocalSaveTimestamp = 0;

export const hasPendingOrRecentSaves = (windowMs = 5000): boolean => {
    return pendingProjectSaves.size > 0 || (Date.now() - lastLocalSaveTimestamp) < windowMs;
};

export const saveSingleProjectToDB = async (project: Project): Promise<void> => {
    lastLocalSaveTimestamp = Date.now();
    try {
        const response = await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(project)
        });
        if (!response.ok) {
            throw new Error('Failed to save project to backend');
        }
        lastLocalSaveTimestamp = Date.now();
    } catch (e) {
        console.error("Single Project Storage Error", e);
        throw e;
    }
};

export const scheduleProjectSave = (project: Project, onSaved?: () => void, delayMs = 600): void => {
    lastLocalSaveTimestamp = Date.now();
    const existing = pendingProjectSaves.get(project.id);
    if (existing) {
        clearTimeout(existing.timer);
    }

    const timer = setTimeout(async () => {
        const entry = pendingProjectSaves.get(project.id);
        pendingProjectSaves.delete(project.id);
        if (!entry) return;
        try {
            await saveSingleProjectToDB(entry.project);
            entry.onSaved?.();
        } catch (e) {
            console.error('Debounced save failed:', e);
        }
    }, delayMs);

    pendingProjectSaves.set(project.id, { project, timer, onSaved });
};

export const cancelPendingProjectSave = (projectId?: string): void => {
    if (projectId) {
        const entry = pendingProjectSaves.get(projectId);
        if (entry) {
            clearTimeout(entry.timer);
            pendingProjectSaves.delete(projectId);
        }
    } else {
        pendingProjectSaves.forEach(entry => clearTimeout(entry.timer));
        pendingProjectSaves.clear();
    }
};

export const flushPendingSaves = async (): Promise<void> => {
    if (pendingProjectSaves.size === 0) return;
    const entries = Array.from(pendingProjectSaves.values());
    entries.forEach(entry => clearTimeout(entry.timer));
    pendingProjectSaves.clear();
    await Promise.allSettled(entries.map(entry => saveSingleProjectToDB(entry.project)));
};

// Flush pending edits when user leaves or switches tabs
if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', () => {
        if (pendingProjectSaves.size > 0) {
            pendingProjectSaves.forEach(entry => {
                clearTimeout(entry.timer);
                try {
                    fetch(`/api/projects/${encodeURIComponent(entry.project.id)}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                        keepalive: true,
                        body: JSON.stringify(entry.project)
                    }).catch(() => {});
                } catch {
                    // Ignore keepalive payload limit errors
                }
            });
            pendingProjectSaves.clear();
        }
    });
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && pendingProjectSaves.size > 0) {
            flushPendingSaves();
        }
    });
}

// --- Main Exported Functions ---

export const saveProjectsToDB = async (projects: Project[], userId?: string): Promise<void> => {
    lastLocalSaveTimestamp = Date.now();
    try {
        const response = await fetch('/api/projects', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(projects)
        });
        if (!response.ok) {
            throw new Error('Failed to save projects to backend');
        }
        lastLocalSaveTimestamp = Date.now();
    } catch (e) {
        console.error("Storage Error", e);
        throw e;
    }
};

export const deleteProjectFromDB = async (projectId: string): Promise<void> => {
    cancelPendingProjectSave(projectId);
    try {
        const response = await fetch(`/api/projects/${projectId}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        if (!response.ok) {
            throw new Error('Failed to delete project from backend');
        }
    } catch (e) {
        console.error("Delete Error", e);
        throw e;
    }
};

export const deleteAllProjectsFromDB = async (userId?: string): Promise<void> => {
    cancelPendingProjectSave();
    try {
        const url = userId ? `/api/projects?userId=${encodeURIComponent(userId)}` : '/api/projects';
        const response = await fetch(url, {
            method: 'DELETE',
            credentials: 'include'
        });
        if (!response.ok) {
            throw new Error('Failed to delete all projects from backend');
        }
    } catch (e) {
        console.error("Delete All Error", e);
        throw e;
    }
};

export const loadProjectsFromDB = async (userId?: string): Promise<Project[]> => {
    try {
        const url = userId ? `/api/projects?userId=${encodeURIComponent(userId)}` : '/api/projects';
        const response = await fetch(url, {
            credentials: 'include'
        });
        if (!response.ok) {
            if (response.status === 401) {
                return [];
            }
            throw new Error('Failed to load projects from backend');
        }
        return await response.json();
    } catch (e) {
        console.error("Backend Load Error", e);
        return [];
    }
};

export const migrateFromLocalStorage = async (userId?: string): Promise<Project[] | null> => {
    const localData = localStorage.getItem('hmap-projects');
    if (localData) {
        try {
            const projects = JSON.parse(localData);
            if (Array.isArray(projects) && projects.length > 0) {
                await saveProjectsToDB(projects, userId);
                localStorage.removeItem('hmap-projects');
                return projects;
            }
        } catch (e) {
            console.error("Migration failed", e);
        }
    }
    return null;
};

// --- Real-time Sync Listener ---
export const subscribeToRemoteChanges = (userId: string, onUpdate: (projects: Project[]) => void) => {
    if (!userId) return () => {};

    let lastResponseText: string | null = null;
    let isPolling = false;

    const intervalId = setInterval(async () => {
        // Skip polling if tab is hidden, another poll is in-flight, or user has pending/recent edits
        if (document.hidden || isPolling || hasPendingOrRecentSaves(8000)) {
            return;
        }
        isPolling = true;
        try {
            const url = `/api/projects?userId=${encodeURIComponent(userId)}`;
            const response = await fetch(url, { credentials: 'include' });
            if (!response.ok) return;
            const rawText = await response.text();
            // Skip state updates completely if server data is identical to last poll
            if (lastResponseText === null) {
                lastResponseText = rawText;
                return;
            }
            if (rawText === lastResponseText) {
                return;
            }
            // Re-check local edit guard before applying
            if (hasPendingOrRecentSaves(8000)) {
                return;
            }
            lastResponseText = rawText;
            const projects = JSON.parse(rawText);
            if (Array.isArray(projects) && projects.length > 0) {
                onUpdate(projects);
            }
        } catch (error) {
            console.warn("Polling error:", error);
        } finally {
            isPolling = false;
        }
    }, 20000); // Poll every 20 seconds only when idle and visible

    return () => clearInterval(intervalId);
};
