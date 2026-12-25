
import React, { useState, useEffect, useMemo } from 'react';
import JSZip from 'jszip';
import { TeamAssignmentsView } from './TeamView';
import { Project, Task, User, Resource } from '../types';
import { WorkloadView } from './WorkloadView';
import { RaciMatrixView } from '../components/RaciMatrixView';
import { parseResourcesFromMarkdown } from '../utils/be-logic';
import { ProjectStateDownloadModal } from '../components/ProjectStateDownloadModal';
import { getDefaultResourceAllocations, DEFAULT_RESOURCE_ALLOCATIONS, STANDARD_RACI_ROLES } from '../constants/raciDefaults';

// --- GANTT COMPONENTS ---

const GanttChart = ({ tasks, startDate, endDate }: { tasks: Task[], startDate: string, endDate: string }) => {
    // Calculate dynamic range to include all tasks
    const { projectStart, projectEnd, totalDuration } = useMemo(() => {
        const validTasks = tasks.filter(t => !isNaN(new Date(t.startDate).getTime()) && !isNaN(new Date(t.endDate).getTime()));
        
        let start = new Date(startDate).getTime();
        let end = new Date(endDate).getTime();

        if (validTasks.length > 0) {
            const taskStarts = validTasks.map(t => new Date(t.startDate).getTime());
            const taskEnds = validTasks.map(t => new Date(t.endDate).getTime());
            start = Math.min(start, ...taskStarts);
            end = Math.max(end, ...taskEnds);
        }

        // Add a small buffer (e.g. 1 day) to start/end for visual breathing room
        start -= 24 * 60 * 60 * 1000;
        end += 24 * 60 * 60 * 1000;

        const duration = Math.max(end - start, 24 * 60 * 60 * 1000);
        return { projectStart: start, projectEnd: end, totalDuration: duration };
    }, [tasks, startDate, endDate]);
    
    // Sort tasks by start date
    const sortedTasks = useMemo(() => [...tasks].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()), [tasks]);

    // Generate exactly 6 evenly spaced ticks
    const ticks = useMemo(() => {
        const tickArray = [];
        const step = totalDuration / 5; // 5 intervals for 6 ticks
        
        for (let i = 0; i <= 5; i++) {
            const tickTime = projectStart + (step * i);
            tickArray.push(new Date(tickTime));
        }
        return tickArray;
    }, [projectStart, totalDuration]);

    if (!tasks.length) return <p style={{padding: '2rem', textAlign: 'center', opacity: 0.6}}>No timeline data generated yet.</p>;

    return (
        <div className="gantt-container glass-card" style={{ padding: '1.5rem', overflow: 'hidden' }}>
            <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '200px 1fr', gap: '1rem', alignItems: 'stretch' }}>
                {/* Header Row */}
                <div style={{ fontWeight: 'bold', color: 'var(--secondary-text)', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                    Task Name
                </div>
                <div style={{ position: 'relative', height: '30px', borderBottom: '1px solid var(--border-color)' }}>
                    {ticks.map((tick, i) => {
                        // Force exact positioning based on index
                        const left = (i / 5) * 100;
                        
                        // Align text: left for first, right for last, center for others
                        const transform = i === 0 ? 'translateX(0%)' : i === 5 ? 'translateX(-100%)' : 'translateX(-50%)';
                        
                        return (
                            <div key={i} style={{ 
                                position: 'absolute', 
                                left: `${left}%`, 
                                fontSize: '0.75rem', 
                                color: 'var(--secondary-text)', 
                                transform: transform,
                                whiteSpace: 'nowrap'
                            }}>
                                <div style={{height: '5px', width: '1px', background: 'var(--border-color)', margin: i === 0 ? '0 0 5px 0' : i === 5 ? '0 0 5px auto' : '0 auto 5px auto'}}></div>
                                {tick.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                            </div>
                        );
                    })}
                </div>

                {/* Task Rows */}
                {sortedTasks.map((task) => {
                    const taskStart = new Date(task.startDate).getTime();
                    const taskEnd = new Date(task.endDate).getTime();
                    
                    // Check for invalid dates
                    if (isNaN(taskStart) || isNaN(taskEnd)) return null;

                    // Calculate position relative to total duration
                    const rawLeft = ((taskStart - projectStart) / totalDuration) * 100;
                    const rawWidth = ((taskEnd - taskStart) / totalDuration) * 100;
                    
                    // Clamp to ensure it stays within bounds
                    const left = Math.max(0, Math.min(100, rawLeft));
                    const width = Math.max(0.5, Math.min(100 - left, rawWidth)); // Min width 0.5% for visibility
                    
                    const statusColor = task.status === 'done' ? 'var(--success-color)' : 
                                      task.status === 'inprogress' ? 'var(--accent-color)' : 
                                      task.status === 'review' ? 'var(--warning-color)' : 'var(--tertiary-text)';

                    return (
                        <React.Fragment key={task.id}>
                            <div style={{ 
                                fontSize: '0.9rem',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'center',
                                padding: '0.5rem 0',
                                borderBottom: '1px solid rgba(255,255,255,0.03)'
                            }} title={task.name}>
                                <div style={{fontWeight: 500, lineHeight: 1.3, marginBottom: '0.2rem'}}>{task.name}</div>
                                <div style={{fontSize: '0.75rem', color: 'var(--secondary-text)'}}>{task.role}</div>
                            </div>
                            <div style={{ position: 'relative', minHeight: '50px', display: 'flex', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                                {/* Grid Lines */}
                                {ticks.map((_, i) => {
                                     const lineLeft = (i / 5) * 100;
                                     return <div key={i} style={{position: 'absolute', left: `${lineLeft}%`, top: 0, bottom: 0, width: '1px', background: 'rgba(255,255,255,0.03)'}}></div>
                                })}
                                
                                {/* Gantt Bar */}
                                <div style={{
                                    position: 'absolute',
                                    left: `${left}%`,
                                    width: `${width}%`,
                                    height: '24px',
                                    backgroundColor: statusColor,
                                    borderRadius: '4px',
                                    boxShadow: `0 2px 8px rgba(0,0,0,0.2)`,
                                    opacity: 0.9,
                                    transition: 'all 0.3s ease',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    minWidth: '4px'
                                }} title={`${task.startDate} to ${task.endDate} (${task.status})`}>
                                    {width > 10 && (
                                        <span style={{ 
                                            fontSize: '0.75rem', 
                                            fontWeight: 600, 
                                            color: '#fff', 
                                            textShadow: '0 1px 2px rgba(0,0,0,0.6)',
                                            padding: '0 5px', 
                                            whiteSpace: 'nowrap', 
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            maxWidth: '100%'
                                        }}>
                                            {task.sprintId}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </React.Fragment>
                    );
                })}
            </div>
        </div>
    );
};

// --- EXISTING COMPONENTS ---

const ResourcesView = ({ 
    project, 
    onUpdateProject, 
    onEstimateCosts, 
    isEstimating,
    onSwitchToRaci 
}: { 
    project: Project; 
    onUpdateProject: (p: Partial<Project>) => void; 
    onEstimateCosts: () => void; 
    isEstimating: boolean;
    onSwitchToRaci?: () => void;
}) => {
    const [draftResources, setDraftResources] = useState<Resource[] | null>(null);
    const [prevProjectId, setPrevProjectId] = useState(project.id);
    if (project.id !== prevProjectId) {
        setPrevProjectId(project.id);
        setDraftResources(null);
    }
    const resources = draftResources ?? (project.resources || []);
    const [newResourceName, setNewResourceName] = useState('');
    const [statusMsg, setStatusMsg] = useState<string | null>(null);

    const commitTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const draftResourcesRef = React.useRef<Resource[] | null>(draftResources);
    const onUpdateProjectRef = React.useRef(onUpdateProject);

    useEffect(() => {
        draftResourcesRef.current = draftResources;
    }, [draftResources]);

    useEffect(() => {
        onUpdateProjectRef.current = onUpdateProject;
    }, [onUpdateProject]);

    useEffect(() => {
        return () => {
            if (commitTimerRef.current) {
                clearTimeout(commitTimerRef.current);
                if (draftResourcesRef.current) {
                    const current = draftResourcesRef.current;
                    const totalBudget = current.reduce((sum, r) => sum + (r.totalCost || 0), 0);
                    onUpdateProjectRef.current({ resources: current, budget: totalBudget });
                }
            }
        };
    }, []);

    const flushResourcesUpdate = React.useCallback(() => {
        if (commitTimerRef.current) {
            clearTimeout(commitTimerRef.current);
            commitTimerRef.current = null;
        }
        if (draftResourcesRef.current) {
            const current = draftResourcesRef.current;
            const totalBudget = current.reduce((sum, r) => sum + (r.totalCost || 0), 0);
            setDraftResources(null);
            onUpdateProjectRef.current({ resources: current, budget: totalBudget });
        }
    }, []);

    const commitResourcesImmediately = (updatedResources: Resource[], extra?: Partial<Project>) => {
        if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
        setDraftResources(null);
        const totalBudget = updatedResources.reduce((sum, r) => sum + (r.totalCost || (r.unitCost * r.quantity) || 0), 0);
        onUpdateProjectRef.current({ resources: updatedResources, budget: totalBudget, ...(extra || {}) });
    };

    const extractedResources = useMemo(() => {
        const resourceDoc = project.documents.find(d => d.title === 'Resources & Skills List');
        if (!resourceDoc || !project.phasesData || !project.phasesData[resourceDoc.id]?.content) return [];
        return parseResourcesFromMarkdown(project.phasesData[resourceDoc.id].content);
    }, [project.documents, project.phasesData]);

    const unimportedCount = useMemo(() => {
        const currentResourceNames = new Set(resources.map(r => r.name.toLowerCase()));
        return extractedResources.filter(name => !currentResourceNames.has(name.toLowerCase())).length;
    }, [extractedResources, resources]);

    const handleImportFromDoc = () => {
        const currentResourceNames = new Set(resources.map(r => r.name.toLowerCase()));
        const newResourcesToAdd = extractedResources
            .filter(name => !currentResourceNames.has(name.toLowerCase()))
            .map(name => ({ 
                id: crypto.randomUUID(),
                name, 
                type: 'human' as const,
                unitCost: 110, 
                quantity: 40, 
                totalCost: 4400 
            }));
        if (newResourcesToAdd.length > 0) {
            commitResourcesImmediately([...resources, ...newResourcesToAdd]);
            setStatusMsg(`Imported ${newResourcesToAdd.length} resources from Phase 2 document!`);
            setTimeout(() => setStatusMsg(null), 4000);
        }
    };

    const handleApplyDefaultAllocations = () => {
        const defaults = getDefaultResourceAllocations();
        const existingNames = new Set((resources || []).map(r => r.name.toLowerCase()));
        
        // Add default resources not already defined
        const itemsToAdd = defaults.filter(d => !existingNames.has(d.name.toLowerCase()));
        const updatedResources = resources.length === 0 ? defaults : [...resources, ...itemsToAdd];
        
        // Ensure standard roles exist in project team
        const currentRoleNames = new Set((project.team || []).map(m => m.role));
        const newTeamMembers = STANDARD_RACI_ROLES
            .filter(r => !currentRoleNames.has(r.title))
            .map(r => ({
                userId: `team-${r.id}-${Date.now()}`,
                role: r.title,
                name: '',
                email: ''
            }));

        commitResourcesImmediately(updatedResources, {
            team: [...(project.team || []), ...newTeamMembers]
        });
        setStatusMsg(`Applied default resource assignments based on RACI chart (${updatedResources.length} total resources)!`);
        setTimeout(() => setStatusMsg(null), 4000);
    };

    const handleResetToDefaults = () => {
        const defaults = getDefaultResourceAllocations();
        commitResourcesImmediately(defaults);
        setStatusMsg('Reset resource allocations to standard RACI chart defaults!');
        setTimeout(() => setStatusMsg(null), 4000);
    };

    const handleUpdate = (index: number, field: keyof Resource, value: any) => {
        const base = draftResources ?? (project.resources || []);
        const newResources = [...base];
        const resource = { ...newResources[index], [field]: value };
        
        // Recalculate total cost if unit cost or quantity changes
        if (field === 'unitCost' || field === 'quantity') {
            resource.totalCost = (parseFloat(resource.unitCost as any) || 0) * (parseFloat(resource.quantity as any) || 0);
        }

        newResources[index] = resource;
        setDraftResources(newResources);
        if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
        commitTimerRef.current = setTimeout(() => {
            commitTimerRef.current = null;
            const totalBudget = newResources.reduce((sum, r) => sum + (r.totalCost || 0), 0);
            setDraftResources(null);
            onUpdateProjectRef.current({ resources: newResources, budget: totalBudget });
        }, 300);
    };

    const handleAddResource = () => {
        if (newResourceName.trim()) {
            const newRes: Resource = { 
                id: crypto.randomUUID(),
                name: newResourceName.trim(), 
                type: 'human', 
                unitCost: 100, 
                quantity: 40, 
                totalCost: 4000 
            };
            commitResourcesImmediately([...resources, newRes]);
            setNewResourceName('');
        }
    };

    const handleDeleteResource = (index: number) => {
        const updatedResources = resources.filter((_, i) => i !== index);
        commitResourcesImmediately(updatedResources);
    };

    return (
        <div className="glass-card" style={{ padding: '2rem', borderLeft: 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h3 className="subsection-title" style={{ margin: 0 }}>Project Resource Allocation</h3>
                    <p style={{ margin: '0.25rem 0 0', color: 'var(--secondary-text)', fontSize: '0.85rem' }}>
                        Manage labor rates, hours, and assets based on standard RACI roles and project execution requirements.
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button 
                        className="button button-generate button-small" 
                        onClick={handleApplyDefaultAllocations}
                        title="Load standard human and physical resource assignments based loosely on the RACI roles chart"
                        style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                    >
                        <span>⚡</span>
                        <span>Apply RACI Default Allocations</span>
                    </button>
                    {onSwitchToRaci && (
                        <button 
                            className="button button-secondary button-small" 
                            onClick={onSwitchToRaci}
                            title="Open the Responsibility Assignment Matrix"
                        >
                            📋 View RACI Matrix
                        </button>
                    )}
                    {resources.length > 0 && (
                        <button 
                            className="button button-secondary button-small" 
                            onClick={handleResetToDefaults}
                            title="Reset all resource items back to clean RACI chart defaults"
                            style={{ opacity: 0.8 }}
                        >
                            ↺ Reset to Chart Defaults
                        </button>
                    )}
                </div>
            </div>

            {statusMsg && (
                <div style={{
                    background: 'rgba(0, 242, 255, 0.1)',
                    border: '1px solid rgba(0, 242, 255, 0.4)',
                    color: '#00f2ff',
                    padding: '0.6rem 1rem',
                    borderRadius: '6px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    marginBottom: '1.25rem'
                }}>
                    ✓ {statusMsg}
                </div>
            )}

            <div style={{marginBottom: '2rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap'}}>
                <input 
                    type="text" 
                    placeholder="Add new resource..." 
                    value={newResourceName}
                    onChange={(e) => setNewResourceName(e.target.value)}
                    style={{
                        padding: '0.875rem 1rem', 
                        borderRadius: 'var(--radius-sm)', 
                        border: '1px solid var(--card-border)', 
                        background: 'rgba(15, 23, 42, 0.6)', 
                        color: 'var(--primary-text)', 
                        flexGrow: 1,
                        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)'
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddResource()}
                />
                <button className="button button-primary" onClick={handleAddResource} style={{whiteSpace: 'nowrap'}}>Add Resource</button>
                {unimportedCount > 0 && (
                    <button className="button button-secondary" onClick={handleImportFromDoc} style={{whiteSpace: 'nowrap'}}>
                        Sync from Phase 2 ({unimportedCount} new)
                    </button>
                )}
                <button 
                    className="button button-secondary" 
                    onClick={onEstimateCosts} 
                    disabled={isEstimating || resources.length === 0}
                    style={{whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '0.5rem'}}
                >
                    {isEstimating ? (
                        <>
                            <span className="spinner-small"></span> Estimating...
                        </>
                    ) : (
                        <>✨ AI Estimate Costs</>
                    )}
                </button>
            </div>

            {resources.length === 0 && (
                <div style={{
                    padding: '2.5rem 1.5rem',
                    textAlign: 'center',
                    background: 'rgba(0, 242, 255, 0.03)',
                    borderRadius: '12px',
                    border: '1px dashed rgba(0, 242, 255, 0.3)',
                    margin: '1.5rem 0'
                }}>
                    <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>📊</div>
                    <h4 style={{ margin: '0 0 0.5rem', color: 'var(--primary-text)', fontSize: '1.1rem' }}>No Resources Allocated Yet</h4>
                    <p style={{ margin: '0 auto 1.5rem', color: 'var(--secondary-text)', fontSize: '0.875rem', maxWidth: '600px' }}>
                        Quick-start your budget and staffing by applying default assignments based loosely on the RACI responsibility chart (Project Manager, Technical Lead, Developers, Business Analyst, QA Lead, PMO, Cloud & Tooling assets).
                    </p>
                    <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button className="button button-generate" onClick={handleApplyDefaultAllocations} style={{ padding: '0.6rem 1.25rem' }}>
                            ⚡ Apply RACI Default Allocations
                        </button>
                        {unimportedCount > 0 && (
                            <button className="button button-secondary" onClick={handleImportFromDoc} style={{ padding: '0.6rem 1.25rem' }}>
                                Sync from Phase 2 Document ({unimportedCount} items)
                            </button>
                        )}
                    </div>
                </div>
            )}

            <div style={{overflowX: 'auto'}}>
                <table style={{width: '100%', borderCollapse: 'separate', borderSpacing: '0 0.5rem'}}>
                    <thead>
                        <tr style={{textAlign: 'left'}}>
                            <th style={{padding: '1rem', borderBottom: '1px solid var(--border-color)'}}>Resource Name</th>
                            <th style={{padding: '1rem', borderBottom: '1px solid var(--border-color)'}}>Type</th>
                            <th style={{padding: '1rem', borderBottom: '1px solid var(--border-color)'}}>Unit Cost ($)</th>
                            <th style={{padding: '1rem', borderBottom: '1px solid var(--border-color)'}}>Quantity (Hrs/Qty)</th>
                            <th style={{padding: '1rem', borderBottom: '1px solid var(--border-color)'}}>Total Cost ($)</th>
                            <th style={{padding: '1rem', borderBottom: '1px solid var(--border-color)'}}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {resources.map((r, i) => (
                            <tr key={r.id || i} style={{background: 'rgba(255,255,255,0.02)', transition: 'background 0.2s'}}>
                                <td style={{padding: '0.5rem 1rem', borderRadius: '8px 0 0 8px'}}>
                                    <input type="text" value={r.name} onChange={e => handleUpdate(i, 'name', e.target.value)} onBlur={flushResourcesUpdate} style={{ width: '100%', background: 'transparent', border: 'none', padding: '0.5rem', color: 'var(--primary-text)', fontWeight: 500 }} />
                                </td>
                                <td style={{padding: '0.5rem 1rem'}}>
                                    <select 
                                        value={r.type} 
                                        onChange={e => handleUpdate(i, 'type', e.target.value)} 
                                        onBlur={flushResourcesUpdate}
                                        style={{ width: '100%', background: 'transparent', border: 'none', padding: '0.5rem', color: 'var(--secondary-text)' }}
                                    >
                                        <option value="human">Human (Labor)</option>
                                        <option value="physical">Physical (Asset)</option>
                                    </select>
                                </td>
                                <td style={{padding: '0.5rem 1rem'}}>
                                    <input type="number" value={r.unitCost} onChange={e => handleUpdate(i, 'unitCost', parseFloat(e.target.value) || 0)} onBlur={flushResourcesUpdate} style={{ width: '100%', background: 'transparent', border: 'none', padding: '0.5rem', color: 'var(--secondary-text)' }} />
                                </td>
                                <td style={{padding: '0.5rem 1rem'}}>
                                    <input type="number" value={r.quantity} onChange={e => handleUpdate(i, 'quantity', parseFloat(e.target.value) || 0)} onBlur={flushResourcesUpdate} style={{ width: '100%', background: 'transparent', border: 'none', padding: '0.5rem', color: 'var(--secondary-text)' }} />
                                </td>
                                <td style={{padding: '0.5rem 1rem', fontWeight: 'bold', color: 'var(--success-color)'}}>
                                    ${(r.totalCost || 0).toLocaleString()}
                                </td>
                                <td style={{padding: '0.5rem 1rem', borderRadius: '0 8px 8px 0'}}>
                                    <button onClick={() => handleDeleteResource(i)} style={{background: 'transparent', border: 'none', color: 'var(--error-color)', cursor: 'pointer', opacity: 0.8, padding: '0.5rem', borderRadius: '4px', transition: 'all 0.2s'}}>
                                        🗑️
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {resources.length > 0 && (
                            <tr style={{borderTop: '2px solid var(--border-color)'}}>
                                <td colSpan={4} style={{textAlign: 'right', padding: '1rem', fontWeight: 'bold'}}>Total Estimated Budget:</td>
                                <td style={{padding: '1rem', fontWeight: 'bold', color: 'var(--success-color)', fontSize: '1.1rem'}}>
                                    ${resources.reduce((sum, r) => sum + (r.totalCost || 0), 0).toLocaleString()}
                                </td>
                                <td></td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const TaskListView = ({ tasks, team, onTaskClick }) => (
    <div className="glass-card" style={{ padding: '0', borderLeft: 'none' }}>
        <table>
            <thead><tr><th>Task Identifier</th><th>Assigned Intelligence</th><th>Status</th><th>Target Date</th></tr></thead>
            <tbody>
                {tasks.map(t => (
                    <tr key={t.id} onClick={() => onTaskClick(t)} style={{cursor: 'pointer'}}>
                        <td style={{ fontWeight: 700 }}>{t.name}</td>
                        <td>{team.find(m => m.role === t.role)?.name || 'Unassigned'}</td>
                        <td><span className={`chip-${t.status === 'done' ? 'green' : t.status === 'inprogress' ? 'blue' : 'amber'}`}>{t.status}</span></td>
                        <td style={{ fontFamily: 'monospace' }}>{t.endDate}</td>
                    </tr>
                ))}
                {tasks.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', padding: '4rem', opacity: 0.5 }}>Mission queue empty.</td></tr>}
            </tbody>
        </table>
    </div>
);

export const ProjectTrackingView: React.FC<{ 
    project: Project; 
    onUpdateTask: any; 
    onUpdateMilestone: any; 
    onUpdateTeam: any; 
    onUpdateProject: any; 
    onTaskClick: any; 
    currentUser: User; 
    onEstimateCosts: () => void;
    isEstimating: boolean;
}> = ({ project, onUpdateTask, onUpdateMilestone, onUpdateTeam, onUpdateProject, onTaskClick, currentUser, onEstimateCosts, isEstimating }) => {
    const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
    const [trackingView, setTrackingView] = useState(() => {
        return localStorage.getItem(`hmap-tracking-view-${project.id}`) || 'Timeline';
    });

    const handleDownloadProjectState = async () => {
        const zip = new JSZip();
        const projectName = project.name || 'Untitled Project';
        const sanitizedProjectName = projectName.replace(/[\\/:"*?<>|]/g, '');

        // 1. Project Summary
        const summaryMd = `# Project Summary: ${projectName}\n\n` +
            `- Description: ${project.description || 'No description'}\n` +
            `- Start Date: ${project.startDate}\n` +
            `- End Date: ${project.endDate}\n` +
            `- Total Budget: $${(project.budget || 0).toLocaleString()}\n` +
            `- Status: ${project.status}\n`;
        zip.file('project_summary.md', summaryMd);

        // 2. Timeline (Gantt)
        let timelineMd = `# Project Timeline\n\n| Task Name | Start Date | End Date | Status | Sprint |\n|---|---|---|---|---|\n`;
        project.tasks.forEach(t => {
            timelineMd += `| ${t.name} | ${t.startDate} | ${t.endDate} | ${t.status} | ${t.sprintId || '-'} |\n`;
        });
        zip.file('timeline.md', timelineMd);

        // 3. Task List
        let tasksMd = `# Task List\n\n`;
        project.tasks.forEach(t => {
            tasksMd += `## ${t.name}\n- **Role:** ${t.role}\n- **Status:** ${t.status}\n- **Dates:** ${t.startDate} to ${t.endDate}\n- **Sprint:** ${t.sprintId || 'None'}\n\n`;
        });
        zip.file('tasks.md', tasksMd);

        // 4. Kanban Board
        let kanbanMd = `# Kanban Board\n\n`;
        ['todo', 'inprogress', 'review', 'done'].forEach(status => {
            const statusTasks = project.tasks.filter(t => t.status === status);
            kanbanMd += `## ${status.toUpperCase()}\n`;
            statusTasks.forEach(t => {
                kanbanMd += `- [ ] ${t.name} (${t.role})\n`;
            });
            kanbanMd += `\n`;
        });
        zip.file('kanban.md', kanbanMd);

        // 5. Workload
        let workloadMd = `# Workload Distribution\n\n`;
        const roles = Array.from(new Set(project.tasks.map(t => t.role)));
        roles.forEach(role => {
            const roleTasks = project.tasks.filter(t => t.role === role);
            workloadMd += `## ${role}\n`;
            roleTasks.forEach(t => {
                workloadMd += `- ${t.name} (${t.startDate} to ${t.endDate})\n`;
            });
            workloadMd += `\n`;
        });
        zip.file('workload.md', workloadMd);

        // 6. Milestones
        let milestonesMd = `# Project Milestones\n\n| Milestone | Target Date | Status |\n|---|---|---|\n`;
        project.milestones.forEach(m => {
            milestonesMd += `| ${m.name} | ${m.plannedDate} | ${m.status} |\n`;
        });
        zip.file('milestones.md', milestonesMd);

        // 7. Team
        let teamMd = `# Project Team\n\n| Name | Role | Email |\n|---|---|---|\n`;
        project.team.forEach(m => {
            teamMd += `| ${m.name} | ${m.role} | ${m.email || '-'} |\n`;
        });
        zip.file('team.md', teamMd);

        // 8. Resources
        let resourcesMd = `# Project Resources\n\n| Resource Name | Type | Unit Cost | Quantity | Total Cost |\n|---|---|---|---|---|\n`;
        (project.resources || []).forEach(r => {
            resourcesMd += `| ${r.name} | ${r.type} | $${r.unitCost} | ${r.quantity} | $${r.totalCost} |\n`;
        });
        zip.file('resources.md', resourcesMd);

        const content = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(content);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${sanitizedProjectName}_state.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setIsDownloadModalOpen(false);
    };

    const handleViewChange = (view: string) => {
        setTrackingView(view);
        localStorage.setItem(`hmap-tracking-view-${project.id}`, view);
    };

    const viewTabs = [
        { id: 'Timeline', label: 'Timeline' },
        { id: 'Task List', label: `Task List (${project.tasks?.length || 0})` },
        { id: 'Kanban Board', label: 'Kanban Board' },
        { id: 'Workload', label: 'Workload' },
        { id: 'RACI Matrix', label: 'RACI Matrix' },
        { id: 'Milestones', label: `Milestones (${project.milestones?.length || 0})` },
        { id: 'Team', label: `Team (${project.team?.length || 0})` },
        { id: 'Resources', label: `Resources (${project.resources?.length || 0})` }
    ];

    const handleDragStart = (e: React.DragEvent, taskId: string) => {
        e.dataTransfer.setData('taskId', taskId);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDrop = (e: React.DragEvent, status: 'todo' | 'inprogress' | 'review' | 'done') => {
        e.preventDefault();
        e.stopPropagation();
        const taskId = e.dataTransfer.getData('taskId');
        if (taskId) {
            onUpdateTask(taskId, { status });
        }
    };

    return (
        <div>
            <div className="dashboard-nav" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {viewTabs.map(tab => (
                        <button key={tab.id} onClick={() => handleViewChange(tab.id)} className={trackingView === tab.id ? 'active' : ''}>
                            {tab.label}
                        </button>
                    ))}
                </div>
                <button 
                    className="button button-secondary" 
                    onClick={() => setIsDownloadModalOpen(true)}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}
                >
                    📥 Download Project State
                </button>
            </div>
            
            <div style={{ animation: 'slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                {trackingView === 'Timeline' && (
                    <GanttChart tasks={project.tasks} startDate={project.startDate} endDate={project.endDate} />
                )}
                {trackingView === 'Task List' && <TaskListView tasks={project.tasks} team={project.team} onTaskClick={onTaskClick} />}
                {trackingView === 'Milestones' && (
                    <div className="glass-card" style={{ padding: '2rem', borderLeft: 'none' }}>
                        <h3 className="subsection-title">Project Milestones ({project.milestones?.length || 0})</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem', marginTop: '1rem' }}>
                            {(project.milestones || []).map((m, idx) => (
                                <div key={m.id || idx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '1.25rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>{m.name}</h4>
                                        <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: '100px', background: m.status === 'Completed' ? 'rgba(52, 211, 153, 0.2)' : 'rgba(129, 140, 248, 0.2)', color: m.status === 'Completed' ? 'var(--success-color)' : 'var(--accent-color)' }}>
                                            {m.status || 'Pending'}
                                        </span>
                                    </div>
                                    <p style={{ fontSize: '0.85rem', color: 'var(--secondary-text)', margin: '0.5rem 0 1rem' }}>{m.description || 'Target delivery milestone.'}</p>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--tertiary-text)', display: 'flex', justifyContent: 'space-between' }}>
                                        <span>Target: <strong>{m.dueDate || 'TBD'}</strong></span>
                                        <span>Tasks: <strong>{project.tasks?.filter(t => t.milestoneId === m.id).length || 0}</strong></span>
                                    </div>
                                </div>
                            ))}
                            {(!project.milestones || project.milestones.length === 0) && (
                                <p style={{ gridColumn: '1 / -1', textAlign: 'center', opacity: 0.6, padding: '3rem' }}>
                                    No milestones generated yet. Run Agentic Planning from the dashboard to synthesize milestones.
                                </p>
                            )}
                        </div>
                    </div>
                )}
                {trackingView === 'Resources' && (
                    <ResourcesView 
                        project={project} 
                        onUpdateProject={onUpdateProject} 
                        onEstimateCosts={onEstimateCosts} 
                        isEstimating={isEstimating} 
                        onSwitchToRaci={() => handleViewChange('RACI Matrix')}
                    />
                )}
                {trackingView === 'Team' && <div className="glass-card" style={{ padding: '3rem', borderLeft: 'none' }}><TeamAssignmentsView project={project} onUpdateTeam={onUpdateTeam} currentUser={currentUser} /></div>}
                {trackingView === 'Workload' && (
                    <div className="glass-card" style={{ borderLeft: 'none' }}>
                        <WorkloadView 
                            project={project} 
                            onUpdateProject={onUpdateProject} 
                            onSwitchToRaci={() => handleViewChange('RACI Matrix')}
                        />
                    </div>
                )}
                {trackingView === 'RACI Matrix' && (
                    <div className="glass-card" style={{ borderLeft: 'none' }}>
                        <RaciMatrixView 
                            project={project} 
                            onUpdateProject={onUpdateProject} 
                            onUpdateTask={onUpdateTask} 
                        />
                    </div>
                )}
                {trackingView === 'Kanban Board' && (
                    <div className="kanban-board" style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '1rem' }}>
                        {['todo', 'inprogress', 'review', 'done'].map(status => {
                            const statusTasks = project.tasks.filter(t => t.status === status);
                            const statusLabel = status === 'todo' ? 'To Do' : status === 'inprogress' ? 'In Progress' : status === 'review' ? 'Review' : 'Done';
                            const statusColor = status === 'done' ? 'var(--success-color)' : status === 'inprogress' ? 'var(--accent-color)' : status === 'review' ? 'var(--warning-color)' : 'var(--secondary-text)';
                            
                            return (
                                <div 
                                    key={status} 
                                    style={{ minWidth: '300px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', padding: '1rem', border: '1px solid var(--border-color)' }}
                                    onDragOver={handleDragOver}
                                    onDrop={(e) => handleDrop(e, status as any)}
                                >
                                    <h3 style={{ borderBottom: `2px solid ${statusColor}`, paddingBottom: '0.5rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{fontWeight: 700, letterSpacing: '-0.01em'}}>{statusLabel}</span>
                                        <span style={{ fontSize: '0.75rem', fontWeight: 600, background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: '100px', color: 'var(--secondary-text)' }}>{statusTasks.length}</span>
                                    </h3>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                                        {statusTasks.map(task => (
                                            <div 
                                                key={task.id} 
                                                draggable
                                                onDragStart={(e) => handleDragStart(e, task.id)}
                                                onClick={() => onTaskClick(task)}
                                                style={{ 
                                                    background: 'var(--card-background)', 
                                                    padding: '1rem', 
                                                    borderRadius: 'var(--radius-sm)', 
                                                    cursor: 'grab',
                                                    border: '1px solid var(--card-border)',
                                                    boxShadow: 'var(--shadow-sm)',
                                                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                                    position: 'relative',
                                                    overflow: 'hidden'
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.transform = 'translateY(-2px)';
                                                    e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                                                    e.currentTarget.style.borderColor = 'var(--accent-color)';
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.transform = 'translateY(0)';
                                                    e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                                                    e.currentTarget.style.borderColor = 'var(--card-border)';
                                                }}
                                            >
                                                <div style={{ 
                                                    position: 'absolute', 
                                                    left: 0, 
                                                    top: 0, 
                                                    bottom: 0, 
                                                    width: '3px', 
                                                    background: status === 'done' ? 'var(--success-gradient)' : status === 'inprogress' ? 'var(--secondary-gradient)' : status === 'review' ? 'var(--warning-gradient)' : 'rgba(255,255,255,0.1)' 
                                                }} />
                                                <div style={{ fontWeight: 600, marginBottom: '0.5rem', paddingLeft: '0.5rem', fontSize: '0.95rem' }}>{task.name}</div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--secondary-text)', paddingLeft: '0.5rem' }}>
                                                    <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem'}}>
                                                        <span style={{width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-color)'}}></span>
                                                        {project.team.find(m => m.role === task.role)?.name || task.role}
                                                    </span>
                                                    <span style={{fontFamily: 'var(--font-mono)', opacity: 0.8}}>{task.endDate}</span>
                                                </div>
                                                {task.sprintId && (
                                                    <div style={{ marginTop: '0.8rem', marginLeft: '0.5rem', fontSize: '0.7rem', background: 'rgba(255,255,255,0.05)', display: 'inline-block', padding: '2px 8px', borderRadius: '4px', border: '1px solid var(--card-border)' }}>
                                                        {task.sprintId}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                        {statusTasks.length === 0 && (
                                            <div style={{ textAlign: 'center', padding: '2rem', opacity: 0.3, fontSize: '0.9rem', fontStyle: 'italic' }}>
                                                No tasks
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                {trackingView === 'Milestones' && (
                    <div className="glass-card" style={{ padding: '0', borderLeft: 'none' }}>
                        <table style={{width: '100%', borderCollapse: 'separate', borderSpacing: '0'}}>
                            <thead>
                                <tr style={{background: 'rgba(255,255,255,0.03)'}}>
                                    <th style={{padding: '1rem', textAlign: 'left', borderBottom: '1px solid var(--border-color)'}}>Milestone Title</th>
                                    <th style={{padding: '1rem', textAlign: 'left', borderBottom: '1px solid var(--border-color)'}}>Target Date</th>
                                    <th style={{padding: '1rem', textAlign: 'left', borderBottom: '1px solid var(--border-color)'}}>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {project.milestones.map(m => (
                                    <tr key={m.id} style={{borderBottom: '1px solid var(--border-color)'}}>
                                        <td style={{ padding: '1rem', fontWeight: 600 }}>{m.name}</td>
                                        <td style={{ padding: '1rem', fontFamily: 'var(--font-mono)', color: 'var(--secondary-text)' }}>{m.plannedDate}</td>
                                        <td style={{ padding: '1rem' }}>
                                            <select 
                                                value={m.status === 'Completed' ? 'done' : m.status === 'Planned' ? 'todo' : m.status} 
                                                onChange={(e) => onUpdateMilestone(m.id, { status: e.target.value })}
                                                style={{
                                                    background: 'var(--card-background)',
                                                    border: '1px solid var(--card-border)',
                                                    color: 'var(--primary-text)',
                                                    padding: '0.4rem 0.8rem',
                                                    borderRadius: 'var(--radius-sm)',
                                                    fontSize: '0.9rem',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                <option value="todo">To Do</option>
                                                <option value="inprogress">In Progress</option>
                                                <option value="review">Review</option>
                                                <option value="done">Done</option>
                                                <option value="Planned">Planned</option>
                                                <option value="Completed">Completed</option>
                                            </select>
                                        </td>
                                    </tr>
                                ))}
                                {project.milestones.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', padding: '4rem', opacity: 0.5 }}>No critical milestones logged.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <ProjectStateDownloadModal 
                isOpen={isDownloadModalOpen}
                onClose={() => setIsDownloadModalOpen(false)}
                onConfirm={handleDownloadProjectState}
                projectName={project.name || 'Untitled Project'}
            />
        </div>
    );
};
