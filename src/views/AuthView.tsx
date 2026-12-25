import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as authService from '../utils/authService';
import { User } from '../types';
import { RainbowText } from '../components/RainbowText';
import { LlmProviderModal } from '../components/LlmProviderModal';
import { MifecoStripeModal } from '../components/MifecoStripeModal';
import { AuthLandingShowcase } from '../components/AuthLandingShowcase';
import { getLlmSettings, applyUserApiKey, detectProviderFromKey } from '../utils/llmStorage';

import { 
    ShieldCheck, 
    Sparkles, 
    Lock, 
    Mail, 
    User as UserIcon, 
    Eye, 
    EyeOff, 
    Key, 
    ArrowRight, 
    Zap, 
    ChevronRight,
    X,
    CreditCard,
    Loader2
} from 'lucide-react';


interface AuthViewProps {
    onLogin: (user: User) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onLogin }) => {
    const [emailOrUsername, setEmailOrUsername] = useState('');
    const [password, setPassword] = useState('');
    
    // Auth & Modals state
    const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
    const [isWaitlistModalOpen, setIsWaitlistModalOpen] = useState(false);
    const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
    const [isStripeModalOpen, setIsStripeModalOpen] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    // AI Studio Developer Testing Option:
    // Only available when the application is running on the same AI Studio as it is being developed on.
    // Strictly excluded on shared preview (ais-pre-) and public/external deployments.
    const [isAiStudioDev, setIsAiStudioDev] = useState<boolean>(() => {
        if (typeof window === 'undefined') return false;
        const h = window.location.hostname;
        return (
            (h.includes('ais-dev-') || h === 'localhost' || h === '127.0.0.1' || window.location.search.includes('studio_dev')) &&
            !h.includes('ais-pre-')
        );
    });

    // Signup state
    const [signupEmail, setSignupEmail] = useState('');
    const [signupUsername, setSignupUsername] = useState('');
    const [signupPassword, setSignupPassword] = useState('');
    const [signupGeminiKey, setSignupGeminiKey] = useState('');
    
    // Waitlist state
    const [waitlistEmail, setWaitlistEmail] = useState('');
    const [waitlistBusiness, setWaitlistBusiness] = useState('');
    const [waitlistUsage, setWaitlistUsage] = useState('');

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Hidden protocol state
    const [clickCount, setClickCount] = useState(0);
    const [useInternalKey, setUseInternalKey] = useState(false);

    const authFormRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const storedEmail = localStorage.getItem('mifeco-saved-email') || '';
        const storedUsername = localStorage.getItem('mifeco-saved-username') || '';
        const storedInternalKeyFlag = localStorage.getItem('mifeco-use-internal-key') === 'true';

        if (storedEmail || storedUsername) {
            setEmailOrUsername(storedEmail || storedUsername);
        }
        setUseInternalKey(storedInternalKeyFlag);

        // Verify with server environment status
        fetch('/api/env/studio-status')
            .then(res => res.json())
            .then(data => {
                if (data && typeof data.isAiStudioDev === 'boolean') {
                    setIsAiStudioDev(data.isAiStudioDev);
                }
            })
            .catch(() => {});
    }, []);

    const scrollToAuth = (tab: 'signin' | 'signup') => {
        setActiveTab(tab);
        setError('');
        if (authFormRef.current) {
            authFormRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const handleHiddenClick = () => {
        const newCount = clickCount + 1;
        setClickCount(newCount);
        if (newCount >= 10) {
            const newValue = !useInternalKey;
            setUseInternalKey(newValue);
            if (newValue) {
                localStorage.setItem('mifeco-use-internal-key', 'true');
            } else {
                localStorage.removeItem('mifeco-use-internal-key');
            }
            setClickCount(0);
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const user = await authService.login(emailOrUsername, password);
            if (user) {
                localStorage.setItem('mifeco-saved-email', user.email);
                localStorage.setItem('mifeco-saved-username', user.username);
                if (user.geminiKey) {
                    applyUserApiKey(user.geminiKey, user.id);
                }
                onLogin(user);
            } else {
                setError('ACCESS DENIED: Credentials not recognized. Please check your username and password.');
            }
        } catch (err: any) {
            console.error(err);
            setError(`SYSTEM_ERR: ${err.message || "Authentication failed"}`);
        } finally {
            setLoading(false);
        }
    };

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (!useInternalKey && signupGeminiKey.trim()) {
                applyUserApiKey(signupGeminiKey);
            }
            const newUser = await authService.register(signupUsername, signupEmail, signupPassword, useInternalKey ? undefined : signupGeminiKey);
            if (newUser) {
                localStorage.setItem('mifeco-saved-email', signupEmail);
                localStorage.setItem('mifeco-saved-username', signupUsername);
                if (!useInternalKey && signupGeminiKey.trim()) {
                    applyUserApiKey(signupGeminiKey, newUser.id);
                }
                
                const user = await authService.login(signupEmail, signupPassword);
                if (user) {
                    if (user.geminiKey) {
                        applyUserApiKey(user.geminiKey, user.id);
                    }
                    onLogin(user);
                }
            } else {
                setError('INIT_FAILED: Registration protocol rejected.');
            }
        } catch (err: any) {
            console.error(err);
            setError(`SYSTEM_ERR: ${err.message || "Registration failed"}`);
        } finally {
            setLoading(false);
        }
    };

    const handleDemoLogin = async () => {
        setError('');
        setLoading(true);
        const demoEmail = 'demo@mifeco.io';
        const demoPass = 'mifeco-demo-2026';
        const demoUser = 'Lead Architect';
        try {
            // Attempt login first
            try {
                const user = await authService.login(demoEmail, demoPass);
                if (user) {
                    onLogin(user);
                    return;
                }
            } catch {
                // If demo account doesn't exist yet, register it automatically
                const newUser = await authService.register(demoUser, demoEmail, demoPass);
                if (newUser) {
                    const user = await authService.login(demoEmail, demoPass);
                    if (user) {
                        onLogin(user);
                        return;
                    }
                }
            }
        } catch (err: any) {
            setError(`DEMO_INIT_ERR: ${err.message || "Could not launch demo session"}`);
        } finally {
            setLoading(false);
        }
    };

    const handleStudioTestLogin = async () => {
        setError('');
        setLoading(true);
        try {
            // Skips both paid access, Provide your own LLM, and provide a key
            localStorage.setItem('mifeco-use-internal-key', 'true');
            const user = await authService.studioTestLogin('robertstar2000@gmail.com', 'AI Studio Architect');
            if (user) {
                onLogin(user);
            }
        } catch (err: any) {
            console.error(err);
            setError(`STUDIO_TEST_ERR: ${err.message || "Failed to initialize Studio test session"}`);
        } finally {
            setLoading(false);
        }
    };

    const handleEnterWithKey = async (apiKey: string) => {
        const cleanKey = apiKey.trim();
        if (!cleanKey) {
            setError("Please enter a valid API key.");
            return;
        }
        setError('');
        setLoading(true);
        try {
            applyUserApiKey(cleanKey);
            const provider = detectProviderFromKey(cleanKey);
            const user = await authService.byoLlmLogin(provider, undefined, cleanKey);
            if (user) {
                localStorage.setItem('mifeco-saved-email', user.email);
                localStorage.setItem('mifeco-saved-username', user.username);
                onLogin(user);
            }
        } catch (err: any) {
            console.error(err);
            setError(`KEY_LOGIN_ERR: ${err.message || "Could not launch session with provided key"}`);
        } finally {
            setLoading(false);
        }
    };

    const handleWaitlistSubmit = (e: React.FormEvent) => {

        e.preventDefault();
        const subject = encodeURIComponent('MIFECO Enterprise Waitlist Request');
        const body = encodeURIComponent(`Email: ${waitlistEmail}\nOrganization Type: ${waitlistBusiness}\nPrimary Usage Focus: ${waitlistUsage}`);
        window.location.href = `mailto:mifecoinc@gmail.com?subject=${subject}&body=${body}`;
        setIsWaitlistModalOpen(false);
    };

    const handleScrollToSignup = useCallback(() => {
        setActiveTab('signup');
        setError('');
        authFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, []);
    const handleOpenWaitlist = useCallback(() => setIsWaitlistModalOpen(true), []);
    const handleOpenKeyModal = useCallback(() => setIsKeyModalOpen(true), []);

    return (
        <div className="min-h-screen w-full bg-slate-950 text-slate-100 selection:bg-cyan-500 selection:text-black font-sans relative overflow-x-hidden">
            {/* Lightweight Ambient Background Effects (CSS radial gradients instead of expensive GPU blur filters) */}
            <div
                className="fixed inset-0 pointer-events-none z-0"
                style={{
                    backgroundImage:
                        'radial-gradient(600px circle at 25% 10%, rgba(79, 70, 229, 0.14), transparent 70%), radial-gradient(500px circle at 88% 45%, rgba(6, 182, 212, 0.12), transparent 70%), radial-gradient(550px circle at 30% 95%, rgba(147, 51, 234, 0.12), transparent 70%)'
                }}
            >
                <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-25" />
            </div>

            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/95">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
                    {/* Brand */}
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-500 to-purple-600 p-[1px] shadow-lg shadow-cyan-500/20">
                            <div className="w-full h-full bg-slate-950 rounded-[11px] flex items-center justify-center">
                                <Sparkles className="w-5 h-5 text-cyan-400" />
                            </div>
                        </div>
                        <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                                <span className="text-xl sm:text-2xl font-black tracking-tight leading-none text-white">
                                    <RainbowText text="PM ACCELERATOR" />
                                </span>
                                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                                    MIFECO v5.0
                                </span>
                            </div>
                            <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-slate-500 hidden sm:block">
                                MIFECO Autonomous Project Planning
                            </span>
                        </div>
                    </div>

                    {/* Desktop Navigation Links */}
                    <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-slate-400">
                        <a href="#features" className="hover:text-cyan-400 transition-colors">Capabilities</a>
                        <a href="#preview" className="hover:text-cyan-400 transition-colors">Live Simulation</a>
                        <a href="#phases" className="hover:text-cyan-400 transition-colors">9-Phase Lifecycle</a>
                        <button 
                            onClick={() => setIsWaitlistModalOpen(true)}
                            className="hover:text-cyan-400 transition-colors flex items-center gap-1.5"
                        >
                            <Zap className="w-3.5 h-3.5 text-amber-400" />
                            Enterprise Pro
                        </button>
                    </nav>

                    {/* Action CTAs */}
                    <div className="flex items-center gap-2 sm:gap-2.5">
                        {isAiStudioDev && (
                            <button
                                onClick={handleStudioTestLogin}
                                disabled={loading}
                                className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-slate-950 text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
                                title="Developer testing only: 1-Click test login using Studio Gemini Key (Skips payments and key prompts)"
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Studio Dev Test</span>
                                <span className="sm:hidden">Dev Test</span>
                            </button>
                        )}
                        <button
                            onClick={() => setIsStripeModalOpen(true)}
                            className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-semibold transition-all flex items-center gap-1.5"
                        >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Business (Stripe)</span>
                            <span className="sm:hidden">Stripe</span>
                        </button>
                        <button
                            onClick={() => scrollToAuth('signin')}
                            className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-white hover:bg-cyan-400 text-slate-950 text-xs sm:text-sm font-bold tracking-wide transition-all shadow-md shadow-white/5"
                        >
                            Sign In
                        </button>
                    </div>
                </div>
            </header>


            {/* Main Content Area */}
            <main className="relative z-10">
                {/* Hero Section */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-16 lg:pt-20 pb-12 sm:pb-20">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
                        
                        {/* Hero Text & Value Proposition */}
                        <div className="lg:col-span-7 flex flex-col items-start text-left">
                            {/* Live Badge */}
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-800 text-slate-300 text-xs font-semibold tracking-wide mb-6 shadow-inner">
                                <span className="flex h-2 w-2 relative">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                                </span>
                                <span>Autonomous Multi-Agent Project Lifecycle Protocol</span>
                            </div>

                            {/* Main Headline */}
                            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.1] mb-6">
                                Transform Project Ambition into{' '}
                                <span className="bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
                                    Precision Execution
                                </span>
                            </h1>

                            {/* Subtitle */}
                            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed mb-8 font-normal">
                                Synthesize complete, production-grade project ecosystems in minutes. Generate full 9-phase document suites, orchestrate 6 specialized AI planning agents, and balance Gantt timelines, Kanban boards, and team workloads automatically.
                            </p>

                            {/* CTA Button Group */}
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto mb-10">
                                <button
                                    onClick={() => scrollToAuth('signup')}
                                    className="px-6 py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-bold text-sm sm:text-base tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25 transition-all transform active:scale-[0.99]"
                                >
                                    <span>Get Started Free</span>
                                    <ArrowRight className="w-4 h-4 text-slate-950" />
                                </button>
                                <button
                                    onClick={handleDemoLogin}
                                    disabled={loading}
                                    className="px-6 py-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-all"
                                >
                                    <Zap className="w-4 h-4 text-amber-400" />
                                    <span>Launch Interactive Demo</span>
                                </button>
                            </div>

                            {/* Trust Stats Bar */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-slate-800/80 w-full">
                                <div>
                                    <div className="text-xl sm:text-2xl font-black text-white">9 Phases</div>
                                    <div className="text-xs text-slate-400 font-medium">Standardized Lifecycle</div>
                                </div>
                                <div>
                                    <div className="text-xl sm:text-2xl font-black text-cyan-400">6 Agents</div>
                                    <div className="text-xs text-slate-400 font-medium">Autonomous Synthesis</div>
                                </div>
                                <div>
                                    <div className="text-xl sm:text-2xl font-black text-indigo-400">100% Sync</div>
                                    <div className="text-xs text-slate-400 font-medium">Gantt & Kanban Parity</div>
                                </div>
                                <div>
                                    <div className="text-xl sm:text-2xl font-black text-emerald-400">Instant</div>
                                    <div className="text-xs text-slate-400 font-medium">Zip & JSON Export</div>
                                </div>
                            </div>
                        </div>

                        {/* Auth Card (Right on desktop, stacked on mobile) */}
                        <div ref={authFormRef} className="lg:col-span-5 w-full">
                            <div className="bg-slate-900/95 border border-slate-800/90 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
                                
                                {/* Form Mode Header */}
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                                            {activeTab === 'signin' ? 'Sign In to Workspace' : 'Create Account'}
                                        </h2>
                                        <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                                            {activeTab === 'signin' 
                                                ? 'Access your project database & active teams' 
                                                : 'Initialize your cloud workspace & AI engine'}
                                        </p>
                                    </div>
                                    <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-cyan-400">
                                        <ShieldCheck className="w-4 h-4" />
                                    </div>
                                </div>

                                {/* CONDITIONAL: AI Studio Test Login (ONLY exists when running on the development AI Studio) */}
                                {isAiStudioDev && (
                                    <div className="mb-5 p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-indigo-950/80 border border-cyan-500/40 shadow-lg shadow-cyan-500/10">
                                        <div className="flex items-center justify-between gap-2 mb-1.5">
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                                                    <Sparkles className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-xs font-bold text-white">
                                                    AI Studio Development Workspace Detected
                                                </span>
                                            </div>
                                            <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-cyan-400/20 text-cyan-300 border border-cyan-400/30">
                                                Developer Test Only
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-slate-300 leading-snug mb-2.5">
                                            Developer test session: only available in this AI Studio development environment. When engaged, skips paid access, Provide your own LLM, and provide a key.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={handleStudioTestLogin}
                                            disabled={loading}
                                            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50"
                                        >
                                            {loading ? (
                                                <>
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    <span>Launching Studio Developer Mode...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Zap className="w-3.5 h-3.5 text-slate-950" />
                                                    <span>Engage Studio Developer Access (Skip Keys & Paywalls)</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}

                                {/* Access Pathways: Demo Free (BYO LLM) vs Mifeco Business (Stripe Authority) */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                                    {/* Demo Free Tier / BYO LLM */}
                                    <div 
                                        onClick={() => setIsKeyModalOpen(true)}
                                        className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-cyan-500/50 cursor-pointer transition-all flex flex-col justify-between group"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase">
                                                    Demo Free
                                                </span>
                                                <Key className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors" />
                                            </div>
                                            <div className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors">
                                                Provide Your Own LLM
                                            </div>
                                            <p className="text-[10px] text-slate-400 leading-snug mt-1">
                                                Free access with Google Gemini, OpenAI, Anthropic, xAI Grok, OpenRouter, or Ollama.
                                            </p>
                                        </div>
                                        <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px]">
                                            <span className="font-semibold text-cyan-400 group-hover:underline">Configure LLM Engine →</span>
                                        </div>
                                    </div>

                                    {/* Paid Access via Stripe Authority */}
                                    <div 
                                        onClick={() => setIsStripeModalOpen(true)}
                                        className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-950/90 to-emerald-950/20 border border-slate-800 hover:border-emerald-500/50 cursor-pointer transition-all flex flex-col justify-between group"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase">
                                                    Paid Access
                                                </span>
                                                <CreditCard className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-400 transition-colors" />
                                            </div>
                                            <div className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors">
                                                PM Accelerator Business ($49/mo)
                                            </div>
                                            <p className="text-[10px] text-slate-300 leading-snug mt-1">
                                                PM Accelerator Business Tier: Unlocks unlimited multi-agent lifecycle generation, dedicated model inference, team collaboration, and priority SLA via MIFECO business Stripe authority.
                                            </p>
                                        </div>
                                        <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px]">
                                            <span className="font-semibold text-emerald-400 group-hover:underline">Mifeco Stripe Authority Checkout →</span>
                                            <a 
                                                href="https://buy.stripe.com/test_pm_accelerator_business" 
                                                target="_blank" 
                                                rel="noopener noreferrer" 
                                                onClick={(e) => e.stopPropagation()}
                                                className="text-[9px] text-slate-400 hover:text-white underline"
                                                title="Direct Stripe Payment Link"
                                            >
                                                Live Payment Link
                                            </a>
                                        </div>
                                    </div>
                                </div>

                                {/* Model Capability Requirement Notice Banner */}
                                <div className="mb-5 p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/30 text-slate-300 text-xs flex items-start gap-2.5">
                                    <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                                    <div className="leading-snug">
                                        <span className="font-bold uppercase text-[10px] tracking-wider block mb-0.5 text-cyan-300">
                                            Model Requirement Notice
                                        </span>
                                        <span>
                                            The LLM model chosen needs to have <strong className="text-white">high-level reasoning</strong>, deep <strong className="text-white">scientific and technical knowledge</strong>, and be able to generate <strong className="text-white">images, figures, tables, and drawings</strong> across the 9-phase project lifecycle.
                                        </span>
                                    </div>
                                </div>

                                {/* Tab Switcher */}
                                <div className="flex p-1 bg-slate-950/80 border border-slate-800 rounded-xl mb-5">
                                    <button
                                        type="button"
                                        onClick={() => { setActiveTab('signin'); setError(''); }}
                                        className={`flex-1 py-2 text-xs font-bold tracking-wider rounded-lg transition-all ${activeTab === 'signin' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                                    >
                                        SIGN IN
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setActiveTab('signup'); setError(''); }}
                                        className={`flex-1 py-2 text-xs font-bold tracking-wider rounded-lg transition-all ${activeTab === 'signup' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                                    >
                                        REGISTER
                                    </button>
                                </div>


                                {/* Error Banner */}
                                {error && (
                                    <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium flex items-start gap-2.5">
                                        <span className="text-sm shrink-0">⚠️</span>
                                        <span className="leading-snug">{error}</span>
                                    </div>
                                )}

                                {/* Sign In Form */}
                                {activeTab === 'signin' ? (
                                    <form onSubmit={handleLogin} className="space-y-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                                                Email or Username
                                            </label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                                                    <Mail className="w-4 h-4" />
                                                </div>
                                                <input 
                                                    type="text" 
                                                    value={emailOrUsername} 
                                                    onChange={e => setEmailOrUsername(e.target.value)} 
                                                    required 
                                                    placeholder="user@domain.com or username" 
                                                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950/90 border border-slate-800 text-white text-sm focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all placeholder:text-slate-600" 
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <div className="flex justify-between items-center">
                                                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                                                    Password
                                                </label>
                                                <button 
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="text-[11px] text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
                                                >
                                                    {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                                    <span>{showPassword ? 'Hide' : 'Show'}</span>
                                                </button>
                                            </div>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                                                    <Lock className="w-4 h-4" />
                                                </div>
                                                <input 
                                                    type={showPassword ? "text" : "password"} 
                                                    value={password} 
                                                    onChange={e => setPassword(e.target.value)} 
                                                    required 
                                                    placeholder="••••••••••••" 
                                                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950/90 border border-slate-800 text-white text-sm focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all placeholder:text-slate-600" 
                                                />
                                            </div>
                                        </div>

                                        <button 
                                            type="submit" 
                                            disabled={loading}
                                            className="w-full py-3.5 rounded-xl bg-white hover:bg-cyan-400 text-slate-950 font-bold text-sm tracking-wider uppercase transition-all duration-200 active:scale-[0.99] disabled:opacity-50 mt-2 shadow-lg shadow-white/5 flex items-center justify-center gap-2" 
                                        >
                                            {loading ? 'Authorizing Access...' : 'Sign In to Workspace'}
                                            {!loading && <ArrowRight className="w-4 h-4" />}
                                        </button>
                                    </form>
                                ) : (
                                    /* Sign Up Form */
                                    <form onSubmit={handleSignup} className="space-y-3.5">
                                        <div className="space-y-1">
                                            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                                                Email Address
                                            </label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                                                    <Mail className="w-4 h-4" />
                                                </div>
                                                <input 
                                                    type="email" 
                                                    value={signupEmail} 
                                                    onChange={e => setSignupEmail(e.target.value)} 
                                                    required 
                                                    placeholder="yourname@domain.com" 
                                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-white text-sm focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all placeholder:text-slate-600" 
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-1">
                                            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                                                Username / Full Name
                                            </label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                                                    <UserIcon className="w-4 h-4" />
                                                </div>
                                                <input 
                                                    type="text" 
                                                    value={signupUsername} 
                                                    onChange={e => setSignupUsername(e.target.value)} 
                                                    required 
                                                    placeholder="e.g. Alex Morgan" 
                                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-white text-sm focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all placeholder:text-slate-600" 
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-1">
                                            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                                                Password
                                            </label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                                                    <Lock className="w-4 h-4" />
                                                </div>
                                                <input 
                                                    type="password" 
                                                    value={signupPassword} 
                                                    onChange={e => setSignupPassword(e.target.value)} 
                                                    required 
                                                    placeholder="••••••••••••" 
                                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-white text-sm focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all placeholder:text-slate-600" 
                                                />
                                            </div>
                                        </div>

                                        {!useInternalKey && (
                                            <div className="space-y-1 pt-1">
                                                <div className="flex justify-between items-center">
                                                    <div className="flex items-center gap-2">
                                                        <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                                                            AI Provider & Key (Optional)
                                                        </label>
                                                        {signupGeminiKey.trim() && (
                                                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 capitalize">
                                                                {detectProviderFromKey(signupGeminiKey)}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <button 
                                                        type="button"
                                                        onClick={() => setIsKeyModalOpen(true)}
                                                        className="text-cyan-400 text-xs font-medium hover:underline flex items-center gap-1"
                                                    >
                                                        <Key className="w-3 h-3" />
                                                        <span>Enter Key / Provider</span>
                                                    </button>
                                                </div>
                                                <div className="relative">
                                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                                                        <Key className="w-4 h-4" />
                                                    </div>
                                                    <input 
                                                        type="password" 
                                                        value={signupGeminiKey} 
                                                        onChange={e => setSignupGeminiKey(e.target.value)} 
                                                        onBlur={() => {
                                                            if (signupGeminiKey.trim()) {
                                                                applyUserApiKey(signupGeminiKey);
                                                            }
                                                        }}
                                                        placeholder="API Key or click 'Enter Key / Provider' above" 
                                                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-white text-sm focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none placeholder:text-slate-600 font-mono" 
                                                    />
                                                </div>
                                                {signupGeminiKey.trim() && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEnterWithKey(signupGeminiKey)}
                                                        disabled={loading}
                                                        className="w-full mt-2 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-all"
                                                    >
                                                        <span>Enter Workspace with Provided Key</span>
                                                        <ArrowRight className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                <p className="text-[10px] text-slate-400 leading-tight pt-1">
                                                    Notice: Selected LLM model needs high-level reasoning, scientific & technical knowledge, and capability to generate images, figures, tables, and drawings.
                                                </p>
                                            </div>
                                        )}


                                        <button 
                                            type="submit" 
                                            disabled={loading}
                                            className="w-full py-3.5 rounded-xl bg-white hover:bg-cyan-400 text-slate-950 font-bold text-sm tracking-wider uppercase transition-all duration-200 active:scale-[0.99] disabled:opacity-50 mt-2 shadow-lg shadow-white/5 flex items-center justify-center gap-2" 
                                        >
                                            {loading ? 'Creating Workspace...' : 'Create Account & Initialize'}
                                            {!loading && <ArrowRight className="w-4 h-4" />}
                                        </button>
                                    </form>
                                )}

                                {/* One Click Fast Actions Helper */}
                                <div className="mt-5 pt-4 border-t border-slate-800/80 space-y-2 text-xs">
                                    <div className="flex items-center justify-between text-slate-400">
                                        <span>Quick start options:</span>
                                        <button
                                            type="button"
                                            onClick={() => setIsKeyModalOpen(true)}
                                            className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 hover:underline"
                                        >
                                            <Key className="w-3 h-3" />
                                            <span>Set LLM Provider</span>
                                        </button>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                                        <button
                                            type="button"
                                            onClick={handleDemoLogin}
                                            disabled={loading}
                                            className="text-slate-300 hover:text-cyan-400 font-medium flex items-center gap-1 hover:underline"
                                        >
                                            <span>Demo Free Account</span>
                                            <ChevronRight className="w-3 h-3 text-cyan-400" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setIsStripeModalOpen(true)}
                                            className="text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1 hover:underline"
                                        >
                                            <CreditCard className="w-3 h-3" />
                                            <span>Stripe Authority ($49)</span>
                                        </button>
                                        {isAiStudioDev && (
                                            <button
                                                type="button"
                                                onClick={handleStudioTestLogin}
                                                disabled={loading}
                                                className="text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 hover:underline"
                                                title="Developer test only in AI Studio workspace"
                                            >
                                                <Sparkles className="w-3 h-3" />
                                                <span>Studio Dev Test</span>
                                            </button>
                                        )}
                                    </div>
                                </div>

                            </div>
                        </div>

                    </div>
                </section>

                <AuthLandingShowcase
                    loading={loading}
                    onScrollToSignup={handleScrollToSignup}
                    onDemoLogin={handleDemoLogin}
                    onOpenWaitlist={handleOpenWaitlist}
                    onOpenKeyModal={handleOpenKeyModal}
                    onHiddenClick={handleHiddenClick}
                />
            </main>

            {/* Pro Waitlist Modal */}
            {isWaitlistModalOpen && (
                <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 sm:p-8 relative shadow-2xl">
                        <button 
                            onClick={() => setIsWaitlistModalOpen(false)} 
                            className="absolute top-5 right-5 text-slate-400 hover:text-white p-1"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        
                        <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider mb-2">
                            <Zap className="w-4 h-4" />
                            <span>Enterprise Tier Preview</span>
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">Join Pro & Enterprise Waitlist</h2>
                        <p className="text-slate-400 text-xs sm:text-sm mb-6">
                            Unlock multi-tenant cloud persistence, team collaboration workspaces, and dedicated Gemini 2.5 Pro agents.
                        </p>

                        <form onSubmit={handleWaitlistSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs uppercase font-semibold text-slate-400 mb-1.5">Work Email</label>
                                <input 
                                    type="email" 
                                    value={waitlistEmail} 
                                    onChange={e => setWaitlistEmail(e.target.value)} 
                                    required 
                                    placeholder="alex@enterprise.com" 
                                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-cyan-500 outline-none" 
                                />
                            </div>
                            <div>
                                <label className="block text-xs uppercase font-semibold text-slate-400 mb-1.5">Organization Type</label>
                                <select 
                                    value={waitlistBusiness} 
                                    onChange={e => setWaitlistBusiness(e.target.value)} 
                                    required 
                                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-cyan-500 outline-none"
                                >
                                    <option value="" disabled>Select Organization Type</option>
                                    <option value="Enterprise">Enterprise (500+)</option>
                                    <option value="Growth Stage">Growth Stage (50-500)</option>
                                    <option value="Startup">Startup (&lt;50)</option>
                                    <option value="Consultancy">Consultancy / Agency</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs uppercase font-semibold text-slate-400 mb-1.5">Primary Focus</label>
                                <select 
                                    value={waitlistUsage} 
                                    onChange={e => setWaitlistUsage(e.target.value)} 
                                    required 
                                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-cyan-500 outline-none"
                                >
                                    <option value="" disabled>Select Primary Focus</option>
                                    <option value="Project Management">Technical Program Management</option>
                                    <option value="Software Development">Software Architecture & SOW Delivery</option>
                                    <option value="Hardware & Aerospace">Hardware & Systems Engineering</option>
                                    <option value="Consulting Deliverables">Client Deliverables & WBS</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <button 
                                type="submit" 
                                className="w-full py-3.5 mt-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-bold text-sm uppercase tracking-wider transition-all"
                            >
                                Submit Request
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Universal LLM Provider & Key Modal */}
            <LlmProviderModal
                isOpen={isKeyModalOpen}
                onClose={() => {
                    setIsKeyModalOpen(false);
                    const s = getLlmSettings();
                    const activeCfg = s.configs[s.activeProvider];
                    if (activeCfg?.apiKey) {
                        setSignupGeminiKey(activeCfg.apiKey);
                    }
                }}
                onLogin={(user) => onLogin(user)}
            />

            {/* Mifeco Business Stripe Authority Modal */}
            <MifecoStripeModal
                isOpen={isStripeModalOpen}
                onClose={() => setIsStripeModalOpen(false)}
                onSuccess={(user) => onLogin(user)}
                initialEmail={emailOrUsername || signupEmail}
            />
        </div>
    );
};


