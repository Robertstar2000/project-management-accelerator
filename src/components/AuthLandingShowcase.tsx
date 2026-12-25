import React, { useState } from 'react';
import {
    Activity,
    BarChart3,
    CheckCircle2,
    Clock,
    Cpu,
    FileText,
    ShieldCheck,
    Users,
} from 'lucide-react';

interface AuthLandingShowcaseProps {
    loading: boolean;
    onScrollToSignup: () => void;
    onDemoLogin: () => void;
    onOpenWaitlist: () => void;
    onOpenKeyModal: () => void;
    onHiddenClick: () => void;
}

const PHASES = [
    { num: '01', title: 'Concept', desc: 'Opportunity & Needs' },
    { num: '02', title: 'Definition', desc: 'Charter & RFP' },
    { num: '03', title: 'Planning', desc: 'WBS & Schedule' },
    { num: '04', title: 'Approval', desc: 'Stakeholder Gate' },
    { num: '05', title: 'SOW', desc: 'Statement of Work' },
    { num: '06', title: 'Design', desc: 'Architecture Spec' },
    { num: '07', title: 'Execution', desc: 'Gantt & Kanban' },
    { num: '08', title: 'Validation', desc: 'QA & Compliance' },
    { num: '09', title: 'Review', desc: 'Post-Mortem' },
];

export const AuthLandingShowcase: React.FC<AuthLandingShowcaseProps> = React.memo(({
    loading,
    onScrollToSignup,
    onDemoLogin,
    onOpenWaitlist,
    onOpenKeyModal,
    onHiddenClick,
}) => {
    const [previewTab, setPreviewTab] = useState<'timeline' | 'kanban' | 'agents'>('timeline');

    return (
        <>
            {/* Live Simulation Preview Showcase */}
            <section id="preview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-slate-800/60">
                <div className="text-center max-w-3xl mx-auto mb-10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold tracking-wide uppercase mb-3">
                        <Activity className="w-3.5 h-3.5" />
                        Live Workspace Simulation
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
                        Unified Real-Time Mission Control
                    </h2>
                    <p className="text-slate-400 text-sm sm:text-base">
                        Experience dynamic synchronization across Gantt timelines, Kanban task flows, and agent consensus in one integrated view.
                    </p>
                </div>

                {/* Simulated App Card */}
                <div className="bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
                    {/* Simulation Top Bar */}
                    <div className="bg-slate-950/90 px-4 sm:px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="flex gap-1.5">
                                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                                <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                                <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                            </div>
                            <div className="h-4 w-px bg-slate-800 mx-1" />
                            <span className="font-bold text-white text-sm">Project: Orbital Gateway Infrastructure</span>
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Phase 7: Execution
                            </span>
                        </div>

                        {/* View Switcher in Mock */}
                        <div className="flex p-1 bg-slate-900 border border-slate-800 rounded-lg text-xs font-medium">
                            <button
                                onClick={() => setPreviewTab('timeline')}
                                className={`px-3 py-1.5 rounded-md transition-colors ${previewTab === 'timeline' ? 'bg-slate-800 text-cyan-400 font-bold shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                            >
                                Timeline Gantt
                            </button>
                            <button
                                onClick={() => setPreviewTab('kanban')}
                                className={`px-3 py-1.5 rounded-md transition-colors ${previewTab === 'kanban' ? 'bg-slate-800 text-cyan-400 font-bold shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                            >
                                Kanban Board
                            </button>
                            <button
                                onClick={() => setPreviewTab('agents')}
                                className={`px-3 py-1.5 rounded-md transition-colors ${previewTab === 'agents' ? 'bg-slate-800 text-cyan-400 font-bold shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                            >
                                Agent Consensus
                            </button>
                        </div>
                    </div>

                    {/* Simulation Content Body */}
                    <div className="p-5 sm:p-8">
                        {previewTab === 'timeline' && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 pb-2 border-b border-slate-800">
                                    <span>Task Item & Role</span>
                                    <div className="hidden sm:flex gap-8">
                                        <span>Week 1-2</span>
                                        <span>Week 3-4</span>
                                        <span>Week 5-6</span>
                                        <span>Week 7-8</span>
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                        <div>
                                            <div className="text-sm font-semibold text-white">Synthesize System Architecture & SOW</div>
                                            <div className="text-xs text-slate-400">Assigned: Lead Architect (A. Vance)</div>
                                        </div>
                                    </div>
                                    <div className="w-full sm:w-64 bg-slate-800 rounded-full h-3 overflow-hidden p-0.5">
                                        <div className="bg-gradient-to-r from-emerald-500 to-cyan-500 h-full rounded-full w-full" />
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
                                        <div>
                                            <div className="text-sm font-semibold text-white">Deploy Multi-Region Database & Auth Engine</div>
                                            <div className="text-xs text-slate-400">Assigned: Backend Lead (K. Larson)</div>
                                        </div>
                                    </div>
                                    <div className="w-full sm:w-64 bg-slate-800 rounded-full h-3 overflow-hidden p-0.5">
                                        <div className="bg-gradient-to-r from-cyan-500 to-indigo-500 h-full rounded-full w-3/4" />
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <Activity className="w-4 h-4 text-purple-400 shrink-0" />
                                        <div>
                                            <div className="text-sm font-semibold text-white">Telemetry & Critical Risk Auditing</div>
                                            <div className="text-xs text-slate-400">Assigned: Risk Sentinel Agent</div>
                                        </div>
                                    </div>
                                    <div className="w-full sm:w-64 bg-slate-800 rounded-full h-3 overflow-hidden p-0.5">
                                        <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full w-2/5" />
                                    </div>
                                </div>
                            </div>
                        )}

                        {previewTab === 'kanban' && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
                                    <div className="flex justify-between items-center text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                                        <span>To Do (3)</span>
                                        <span className="w-2 h-2 rounded-full bg-slate-500" />
                                    </div>
                                    <div className="space-y-2.5">
                                        <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                                            <div className="font-semibold text-white">Subcontractor RFP Review</div>
                                            <div className="text-slate-400 text-[11px] mt-1">Due in 4 days • Priority High</div>
                                        </div>
                                        <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                                            <div className="font-semibold text-white">Load Testing Matrix</div>
                                            <div className="text-slate-400 text-[11px] mt-1">Due in 7 days • QA Team</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
                                    <div className="flex justify-between items-center text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3">
                                        <span>In Progress (2)</span>
                                        <span className="w-2 h-2 rounded-full bg-cyan-400" />
                                    </div>
                                    <div className="space-y-2.5">
                                        <div className="p-3 rounded-lg bg-slate-900 border border-cyan-500/30 text-xs">
                                            <div className="font-semibold text-white">Schema Migration v5.2</div>
                                            <div className="text-cyan-400 text-[11px] mt-1">Active Synthesis • 70% Done</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
                                    <div className="flex justify-between items-center text-xs font-bold text-emerald-400 uppercase tracking-wider mb-3">
                                        <span>Completed (6)</span>
                                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                                    </div>
                                    <div className="space-y-2.5">
                                        <div className="p-3 rounded-lg bg-slate-900 border border-emerald-500/30 text-xs">
                                            <div className="font-semibold text-white">Charter & WBS Approval</div>
                                            <div className="text-emerald-400 text-[11px] mt-1">Verified • All Signoffs</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {previewTab === 'agents' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                <div className="p-4 rounded-xl bg-slate-950/60 border border-cyan-500/20">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Cpu className="w-4 h-4 text-cyan-400" />
                                        <span className="text-sm font-bold text-white">Planner Agent</span>
                                    </div>
                                    <p className="text-xs text-slate-400">Parsed WBS into 24 synchronized tasks with critical path dependencies.</p>
                                    <div className="mt-3 text-[11px] font-mono text-cyan-400">STATUS: CONSENSUS REACHED</div>
                                </div>

                                <div className="p-4 rounded-xl bg-slate-950/60 border border-emerald-500/20">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Users className="w-4 h-4 text-emerald-400" />
                                        <span className="text-sm font-bold text-white">Resource Allocator</span>
                                    </div>
                                    <p className="text-xs text-slate-400">Mapped 7 project roles and equipment budgets to $185k labor ceiling.</p>
                                    <div className="mt-3 text-[11px] font-mono text-emerald-400">STATUS: BALANCED</div>
                                </div>

                                <div className="p-4 rounded-xl bg-slate-950/60 border border-purple-500/20 sm:col-span-2 lg:col-span-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <ShieldCheck className="w-4 h-4 text-purple-400" />
                                        <span className="text-sm font-bold text-white">Risk Sentinel</span>
                                    </div>
                                    <p className="text-xs text-slate-400">Continuously monitors scope drift, milestone slip, and change log history.</p>
                                    <div className="mt-3 text-[11px] font-mono text-purple-400">STATUS: 0 BLOCKERS DETECTED</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* 4 Core Architectural Capabilities (Features) */}
            <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 border-t border-slate-800/60">
                <div className="text-center max-w-3xl mx-auto mb-12">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold tracking-wide uppercase mb-3">
                        <Cpu className="w-3.5 h-3.5" />
                        Platform Architecture
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
                        Engineered for Rigorous Project Control
                    </h2>
                    <p className="text-slate-400 text-sm sm:text-base">
                        MIFECO replaces fragmented spreadsheets and ad-hoc checklists with a unified, mathematical lifecycle management engine.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 hover:border-cyan-500/40 transition-colors group">
                        <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-5">
                            <FileText className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">9-Phase Lifecycle</h3>
                        <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                            Automated document generation for Charters, SOWs, WBS work packages, and Critical Reviews with AI drafting.
                        </p>
                    </div>

                    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 hover:border-emerald-500/40 transition-colors group">
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-5">
                            <Cpu className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">6-Agent Engine</h3>
                        <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                            Specialized AI agents collaborate to generate timelines, decompose complex tasks, and estimate material costs.
                        </p>
                    </div>

                    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 hover:border-amber-500/40 transition-colors group">
                        <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-5">
                            <Users className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">Resource Parity</h3>
                        <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                            Live team registry keeps role assignments, labor rates, and physical resource costs unified across all tracking tabs.
                        </p>
                    </div>

                    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 hover:border-purple-500/40 transition-colors group">
                        <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-5">
                            <BarChart3 className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">Risk Sentinel</h3>
                        <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                            Continuous risk auditing detects schedule drift, budget overruns, and unassigned critical path items automatically.
                        </p>
                    </div>
                </div>
            </section>

            {/* 9-Phase Lifecycle Interactive Roadmap Strip */}
            <section id="phases" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-slate-800/60">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                    <div>
                        <div className="text-xs uppercase font-bold tracking-widest text-cyan-400 mb-1">Standardized Governance</div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-white">The 9-Phase HMAP Methodology</h2>
                    </div>
                    <p className="text-slate-400 text-xs sm:text-sm max-w-md">
                        Each phase produces strictly schema-validated JSON deliverables with instant markdown generation and export capability.
                    </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-3">
                    {PHASES.map((phase) => (
                        <div key={phase.num} className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-center hover:border-slate-700 transition-colors">
                            <div className="text-xs font-mono font-bold text-cyan-400 mb-1">{phase.num}</div>
                            <div className="text-sm font-bold text-white">{phase.title}</div>
                            <div className="text-[11px] text-slate-500 mt-1 leading-tight">{phase.desc}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Final Call to Action Strip */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="rounded-3xl bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 p-8 sm:p-14 text-center relative overflow-hidden shadow-2xl">
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-4">
                        Ready to Accelerate Your Next Project?
                    </h2>
                    <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto mb-8">
                        Join engineering teams, technical program managers, and lead architects building with the MIFECO protocol.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <button
                            onClick={onScrollToSignup}
                            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white hover:bg-cyan-400 text-slate-950 font-bold text-sm tracking-wide uppercase transition-colors shadow-lg"
                        >
                            Create Free Workspace
                        </button>
                        <button
                            onClick={onDemoLogin}
                            disabled={loading}
                            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-semibold text-sm transition-colors"
                        >
                            Try Demo Without Account
                        </button>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-slate-900 bg-slate-950 text-slate-500 py-10 relative z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
                    <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-400">MIFECO</span>
                        <span>© 2026 Autonomous Project Protocol</span>
                    </div>

                    <div className="flex items-center gap-6">
                        <button
                            onClick={onOpenWaitlist}
                            className="hover:text-slate-300 transition-colors"
                        >
                            Enterprise Waitlist
                        </button>
                        <button
                            onClick={onOpenKeyModal}
                            className="hover:text-slate-300 transition-colors"
                        >
                            Gemini API Setup
                        </button>
                        <span
                            onClick={onHiddenClick}
                            className="cursor-pointer font-mono tracking-widest text-[10px] uppercase text-slate-700 hover:text-slate-500 transition-colors"
                        >
                            [SYS-V5.0]
                        </span>
                    </div>
                </div>
            </footer>
        </>
    );
});

AuthLandingShowcase.displayName = 'AuthLandingShowcase';
