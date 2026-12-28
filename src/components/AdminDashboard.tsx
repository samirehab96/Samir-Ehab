import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  FolderKanban,
  Inbox,
  Lock,
  LogOut,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wrench,
  AlertCircle,
} from 'lucide-react';
import {
  PROJECT_CATEGORIES,
  SUPPORTED_CURRENCIES,
  type AdminStatus,
  type ContactSubmissionRecord,
  type PlaceholderArtStyle,
  type PortfolioProject,
  type PortfolioState,
  type ProjectCategory,
  type ServiceItem,
  type SkillItem,
  type SupportedCurrency,
} from '../types/portfolio';
import { DEFAULT_SERVICES } from '../data/seedData';
import {
  deleteContactMessage,
  fetchAdminDashboardData,
  getAdminStatus,
  loginAdmin,
  logoutAdmin,
  saveAdminPortfolio,
  setupServerAdmin,
  uploadPortfolioAsset,
} from '../lib/dataService';
import { reorderProjects, sortProjects, validateProjectDraft } from '../utils/portfolioLogic';
import { ProjectModal } from './ProjectModal';

interface AdminDashboardProps {
  onBackToSite: () => void;
  onPortfolioPublished: (nextState: PortfolioState) => void;
}

type AdminTab = 'projects' | 'services' | 'showreel' | 'about' | 'skills' | 'contact' | 'setup';

const ART_STYLES: PlaceholderArtStyle[] = [
  'timeline-edit',
  'cinema-frame',
  'poster-grid',
  'thumbnail-pair',
  'film-reel',
  'grade-scope',
];

function createEmptyProject(order: number): PortfolioProject {
  return {
    id: `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Untitled Project',
    category: 'Video Editing',
    shortDescription: 'Describe the core goal, style, and editing approach.',
    details: '',
    thumbnailUrl: '',
    mediaUrl: '',
    mediaType: 'video',
    externalUrl: '',
    displayOrder: order,
    published: false,
    isPlaceholder: false,
    artStyle: 'timeline-edit',
    accentTone: 'amber',
    durationLabel: '01:00',
    aspectRatio: '16:9',
    toolsUsed: ['Adobe Premiere Pro'],
    updatedAt: new Date().toISOString(),
  };
}

export function AdminDashboard({
  onBackToSite,
  onPortfolioPublished,
}: AdminDashboardProps) {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [authEmail, setAuthEmail] = useState('samirehab96@gmail.com');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('projects');
  const [draft, setDraft] = useState<PortfolioState | null>(null);
  const [messages, setMessages] = useState<ContactSubmissionRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [previewProject, setPreviewProject] = useState<PortfolioProject | null>(null);

  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [projectValidationError, setProjectValidationError] = useState<string>('');

  const loadWorkspace = async () => {
    try {
      const data = await fetchAdminDashboardData();
      const ordered = {
        ...data.state,
        projects: sortProjects(data.state.projects),
      };
      setDraft(ordered);
      setMessages(data.messages);
      if (ordered.projects.length > 0) {
        setSelectedProjectId((prev) =>
          prev && ordered.projects.some((p) => p.id === prev)
            ? prev
            : ordered.projects[0].id
        );
      }
    } catch {
      setStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      const nextStatus = await getAdminStatus();
      if (!active) return;
      setStatus(nextStatus);
      setLoadingStatus(false);
      if (nextStatus.authenticated) {
        await loadWorkspace();
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authEmail.trim() || authPassword.length < 8) {
      setAuthError('Enter a valid email and a password of at least 8 characters.');
      return;
    }

    setAuthBusy(true);
    try {
      const result =
        status?.mode === 'server' && !status.adminConfigured
          ? await setupServerAdmin(authEmail.trim(), authPassword)
          : await loginAdmin(authEmail.trim(), authPassword);

      if (!result.ok) {
        setAuthError(result.error || 'Authentication failed.');
        return;
      }

      setAuthPassword('');
      const refreshed = await getAdminStatus();
      setStatus(refreshed);
      await loadWorkspace();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setDraft(null);
    setMessages([]);
    const refreshed = await getAdminStatus();
    setStatus(refreshed);
  };

  const handleSaveAll = async () => {
    if (!draft) return;
    setFeedback(null);
    setProjectValidationError('');

    // Validate selected project if any
    for (const proj of draft.projects) {
      const check = validateProjectDraft({
        title: proj.title,
        category: proj.category,
        shortDescription: proj.shortDescription,
        details: proj.details,
        thumbnailUrl: proj.thumbnailUrl,
        mediaUrl: proj.mediaUrl,
        mediaType: proj.mediaType,
        externalUrl: proj.externalUrl,
      });
      if (!check.valid) {
        const firstErr = Object.values(check.errors)[0] || 'Please review project fields.';
        setActiveTab('projects');
        setSelectedProjectId(proj.id);
        setProjectValidationError(`"${proj.title || 'Project'}": ${firstErr}`);
        return;
      }
    }

    setSaving(true);
    try {
      const res = await saveAdminPortfolio(draft);
      if (!res.ok || !res.state) {
        setFeedback({ kind: 'error', text: res.error || 'Failed to save changes.' });
        return;
      }
      setDraft(res.state);
      onPortfolioPublished({
        ...res.state,
        projects: res.state.projects.filter((p) => p.published),
      });
      setFeedback({
        kind: 'ok',
        text: 'Changes saved and published to the live portfolio.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUploadFile = async (
    file: File | undefined,
    fieldKey: string,
    onUrlReady: (url: string) => void
  ) => {
    if (!file) return;
    setFeedback(null);
    setUploadingField(fieldKey);
    try {
      const res = await uploadPortfolioAsset(file);
      if (!res.ok || !res.url) {
        setFeedback({ kind: 'error', text: res.error || 'Upload failed.' });
        return;
      }
      onUrlReady(res.url);
      setFeedback({
        kind: 'ok',
        text: 'File uploaded. Click "Save & Publish" to update the live site.',
      });
    } finally {
      setUploadingField(null);
    }
  };

  const updateProject = (id: string, patch: Partial<PortfolioProject>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
        ),
      };
    });
  };

  const handleAddProject = () => {
    if (!draft) return;
    const next = createEmptyProject(draft.projects.length + 1);
    setDraft({
      ...draft,
      projects: [...draft.projects, next],
    });
    setSelectedProjectId(next.id);
    setFeedback(null);
  };

  const handleDeleteProject = (id: string) => {
    if (!draft) return;
    const remaining = draft.projects
      .filter((p) => p.id !== id)
      .map((p, idx) => ({ ...p, displayOrder: idx + 1 }));
    setDraft({ ...draft, projects: remaining });
    setSelectedProjectId(remaining[0]?.id ?? null);
  };

  const handleReorder = (id: string, direction: 'up' | 'down') => {
    if (!draft) return;
    setDraft({ ...draft, projects: reorderProjects(draft.projects, id, direction) });
  };

  const handleDeleteMessage = async (id: string) => {
    const ok = await deleteContactMessage(id);
    if (ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const handleAddSkill = () => {
    if (!draft) return;
    const newSkill: SkillItem = {
      id: `sk-${Date.now().toString(36)}`,
      name: 'New Tool or Skill',
      group: 'Software Suite',
      shortNote: 'Describe how you use this tool or discipline.',
      tag: String(draft.skills.length + 1).padStart(2, '0'),
      displayOrder: draft.skills.length + 1,
    };
    setDraft({ ...draft, skills: [...draft.skills, newSkill] });
  };

  if (loadingStatus) {
    return (
      <div dir="ltr" className="min-h-screen bg-[#070709] text-[#F4F4F6] flex items-center justify-center p-6">
        <p className="text-sm text-[#A4A4B0]">Checking admin authentication status...</p>
      </div>
    );
  }

  // STATIC MODE WITHOUT SUPABASE CONFIGURED
  if (status?.mode === 'static') {
    return (
      <div dir="ltr" className="min-h-screen bg-[#070709] text-[#F4F4F6] px-6 py-12 flex flex-col items-center justify-center">
        <div className="w-full max-w-xl p-8 rounded-lg border border-white/[0.12] bg-[#0F0F14]">
          <div className="flex items-center gap-3 text-[#E2B96F] mb-4">
            <Lock className="w-5 h-5" />
            <span className="text-xs font-medium uppercase tracking-[0.12em]">
              Admin Setup Required
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold mb-3">
            Connect Supabase to unlock Cloud Admin
          </h1>
          <p className="text-sm text-[#A4A4B0] leading-relaxed mb-6">
            This deployment is running as a static site on Vercel without a backend connected yet. The public portfolio works normally, and no unauthorized user can edit it.
          </p>
          <ol className="space-y-3 text-sm text-[#D6D6DE] list-decimal list-inside mb-8">
            <li>Create a free project at supabase.com.</li>
            <li>Paste <span className="font-mono-tabular text-[#E2B96F]">supabase/schema.sql</span> into the Supabase SQL Editor and run it.</li>
            <li>Create your admin user inside Supabase Authentication → Users.</li>
            <li>
              Add <span className="font-mono-tabular text-[#E2B96F]">VITE_SUPABASE_URL</span> and{' '}
              <span className="font-mono-tabular text-[#E2B96F]">VITE_SUPABASE_ANON_KEY</span> in Vercel Environment Variables, then redeploy.
            </li>
          </ol>
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.06em] bg-[#E2B96F] text-[#070709] rounded-md hover:bg-[#ECCB8A] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Portfolio</span>
          </button>
        </div>
      </div>
    );
  }

  // AUTHENTICATION / FIRST-RUN SETUP GATE
  if (!status?.authenticated) {
    const isFirstRunSetup = status?.mode === 'server' && !status.adminConfigured;

    return (
      <div dir="ltr" className="min-h-screen bg-[#070709] text-[#F4F4F6] px-6 py-12 flex flex-col items-center justify-center">
        <div className="w-full max-w-md">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 text-xs text-[#A4A4B0] hover:text-[#E2B96F] mb-8 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Samir Ehab Portfolio</span>
          </button>

          <form
            onSubmit={handleAuthSubmit}
            className="p-8 rounded-lg border border-white/[0.12] bg-[#0F0F14] space-y-5"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#E2B96F] mb-2">
                {isFirstRunSetup ? 'First-Time Owner Setup' : 'Private CMS'}
              </p>
              <h1 className="font-display text-3xl font-bold text-[#F4F4F6]">
                {isFirstRunSetup ? 'Claim Admin Access' : 'Admin Sign In'}
              </h1>
              <p className="mt-2 text-sm text-[#A4A4B0] leading-relaxed">
                {isFirstRunSetup
                  ? 'No admin password is set yet. Choose your email and a strong password (minimum 8 characters) to lock this dashboard.'
                  : status?.mode === 'supabase'
                  ? 'Sign in with your Supabase Auth admin account to manage projects, showreel, and inquiries.'
                  : 'Sign in with your configured admin credentials to manage portfolio content.'}
              </p>
            </div>

            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#C8CDD8] mb-2">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full px-4 py-3 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6] focus:border-[#E2B96F] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#C8CDD8] mb-2">
                {isFirstRunSetup ? 'Create Password (min 8 chars)' : 'Password'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={8}
                autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full px-4 py-3 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6] focus:border-[#E2B96F] focus:outline-none"
              />
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3 rounded-md border border-rose-500/35 bg-rose-500/10 text-xs text-rose-200 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 text-xs font-semibold uppercase tracking-[0.08em] bg-[#E2B96F] text-[#070709] rounded-md hover:bg-[#ECCB8A] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {authBusy
                ? 'Please wait...'
                : isFirstRunSetup
                ? 'Create Admin Account & Enter'
                : 'Sign In to Dashboard'}
            </button>

            <p className="text-[11px] text-[#767684] leading-relaxed">
              Backend mode: {status?.mode === 'supabase' ? 'Supabase Auth + RLS' : 'Server-side scrypt session auth'}. No credentials are stored in frontend code.
            </p>
          </form>
        </div>
      </div>
    );
  }

  const selectedProject = draft?.projects.find((p) => p.id === selectedProjectId) ?? null;

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'projects', label: 'Projects', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'services', label: 'Services', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'showreel', label: 'Showreel', icon: <Film className="w-4 h-4" /> },
    { id: 'about', label: 'Logo, Hero & About', icon: <User className="w-4 h-4" /> },
    { id: 'skills', label: 'Skills', icon: <Wrench className="w-4 h-4" /> },
    {
      id: 'contact',
      label: `Contact & Inbox (${messages.length})`,
      icon: <Inbox className="w-4 h-4" />,
    },
    { id: 'setup', label: 'Analytics & Deploy', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <div dir="ltr" className="min-h-screen bg-[#070709] text-[#F4F4F6]">
      {/* Top workspace bar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.1] bg-[#0B0B10]">
        <div className="mx-auto max-w-[1360px] px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs text-[#A4A4B0] hover:text-[#E2B96F] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Public Site</span>
            </button>
            <span aria-hidden="true" className="text-white/20">/</span>
            <h1 className="font-display text-xl font-bold tracking-wide text-[#F4F4F6]">
              Studio CMS
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={saving || !draft}
              onClick={handleSaveAll}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold uppercase tracking-[0.06em] bg-[#E2B96F] text-[#070709] rounded-md hover:bg-[#ECCB8A] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Publishing...' : 'Save & Publish'}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-white/15 text-[#C8CDD8] rounded-md hover:border-white/35 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1360px] px-6 py-8">
        {/* Status Banner */}
        {feedback && (
          <div
            role={feedback.kind === 'error' ? 'alert' : 'status'}
            className={`mb-6 p-4 rounded-md border text-sm flex items-center gap-3 ${
              feedback.kind === 'ok'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            {feedback.kind === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Tab Strip */}
        <nav
          aria-label="Admin sections"
          className="flex flex-wrap items-center gap-2 pb-6 mb-8 border-b border-white/[0.09]"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#1D1D26] border-[#E2B96F]/60 text-[#E2B96F]'
                  : 'bg-[#0E0E13] border-white/[0.08] text-[#A4A4B0] hover:text-[#F4F4F6] hover:border-white/25'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {!draft ? (
          <p className="text-sm text-[#A4A4B0]">Loading portfolio records...</p>
        ) : (
          <>
            {/* ===================== PROJECTS TAB ===================== */}
            {activeTab === 'projects' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Project list column */}
                <div className="lg:col-span-4 space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-xs font-medium uppercase tracking-[0.12em] text-[#A4A4B0]">
                      Projects ({draft.projects.length})
                    </h2>
                    <button
                      type="button"
                      onClick={handleAddProject}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#E2B96F] text-[#070709] rounded-md hover:bg-[#ECCB8A] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Project</span>
                    </button>
                  </div>

                  {sortProjects(draft.projects).map((proj, idx, arr) => {
                    const active = proj.id === selectedProjectId;
                    return (
                      <div
                        key={proj.id}
                        className={`p-4 rounded-lg border transition-colors ${
                          active
                            ? 'bg-[#15151E] border-[#E2B96F]/60'
                            : 'bg-[#0E0E13] border-white/[0.09] hover:border-white/25'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedProjectId(proj.id)}
                          className="w-full text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                            <span className="text-[#A4A4B0]">{proj.category}</span>
                            <span
                              className={
                                proj.published ? 'text-emerald-400' : 'text-[#767684]'
                              }
                            >
                              {proj.published ? 'Published' : 'Draft'}
                            </span>
                          </div>
                          <p className="font-medium text-sm text-[#F4F4F6] truncate">
                            {proj.title}
                          </p>
                        </button>

                        <div className="mt-3 pt-2 border-t border-white/[0.06] flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Move ${proj.title} up`}
                              disabled={idx === 0}
                              onClick={() => handleReorder(proj.id, 'up')}
                              className="p-1 text-[#A4A4B0] hover:text-[#F4F4F6] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${proj.title} down`}
                              disabled={idx === arr.length - 1}
                              onClick={() => handleReorder(proj.id, 'down')}
                              className="p-1 text-[#A4A4B0] hover:text-[#F4F4F6] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label={proj.published ? 'Unpublish project' : 'Publish project'}
                              onClick={() => updateProject(proj.id, { published: !proj.published })}
                              className="text-xs text-[#A4A4B0] hover:text-[#E2B96F] inline-flex items-center gap-1 cursor-pointer"
                            >
                              {proj.published ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${proj.title}`}
                              onClick={() => handleDeleteProject(proj.id)}
                              className="text-xs text-rose-400/80 hover:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Project editor column */}
                <div className="lg:col-span-8">
                  {selectedProject ? (
                    <div className="p-6 rounded-lg border border-white/[0.1] bg-[#0E0E14] space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
                        <h3 className="font-display text-2xl font-semibold">
                          Edit Project
                        </h3>
                        <button
                          type="button"
                          onClick={() => setPreviewProject(selectedProject)}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-white/20 text-[#F4F4F6] rounded-md hover:border-[#E2B96F] hover:text-[#E2B96F] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview Modal</span>
                        </button>
                      </div>

                      {projectValidationError && (
                        <div className="p-3 rounded-md border border-rose-500/35 bg-rose-500/10 text-xs text-rose-200">
                          {projectValidationError}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-[#C8CDD8] mb-1.5">
                            Project Title *
                          </label>
                          <input
                            type="text"
                            value={selectedProject.title}
                            onChange={(e) =>
                              updateProject(selectedProject.id, { title: e.target.value })
                            }
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-[#C8CDD8] mb-1.5">
                            Category
                          </label>
                          <select
                            value={selectedProject.category}
                            onChange={(e) =>
                              updateProject(selectedProject.id, {
                                category: e.target.value as ProjectCategory,
                              })
                            }
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          >
                            {PROJECT_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-[#C8CDD8] mb-1.5">
                          Short Description *
                        </label>
                        <textarea
                          rows={2}
                          value={selectedProject.shortDescription}
                          onChange={(e) =>
                            updateProject(selectedProject.id, {
                              shortDescription: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-[#C8CDD8] mb-1.5">
                          Full Project Details (EN)
                        </label>
                        <textarea
                          rows={3}
                          value={selectedProject.details}
                          onChange={(e) =>
                            updateProject(selectedProject.id, { details: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                        />
                      </div>

                      <div className="pt-4 border-t border-white/[0.08] space-y-4">
                        <p className="text-xs font-medium text-[#E2B96F]">Arabic Version (النسخة العربية)</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs text-[#C8CDD8] mb-1.5">
                              Arabic Title (عنوان المشروع)
                            </label>
                            <input
                              type="text"
                              dir="rtl"
                              value={selectedProject.titleAr ?? ''}
                              onChange={(e) =>
                                updateProject(selectedProject.id, { titleAr: e.target.value })
                              }
                              className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-[#C8CDD8] mb-1.5">
                              Arabic Duration / Format Label
                            </label>
                            <input
                              type="text"
                              dir="rtl"
                              value={selectedProject.durationLabelAr ?? ''}
                              onChange={(e) =>
                                updateProject(selectedProject.id, { durationLabelAr: e.target.value })
                              }
                              className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-[#C8CDD8] mb-1.5">
                            Arabic Short Description (وصف قصير)
                          </label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={selectedProject.shortDescriptionAr ?? ''}
                            onChange={(e) =>
                              updateProject(selectedProject.id, {
                                shortDescriptionAr: e.target.value,
                              })
                            }
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#C8CDD8] mb-1.5">
                            Arabic Full Details (تفاصيل المشروع)
                          </label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={selectedProject.detailsAr ?? ''}
                            onChange={(e) =>
                              updateProject(selectedProject.id, { detailsAr: e.target.value })
                            }
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-[#C8CDD8] mb-1.5">
                            Thumbnail Image URL (or Upload)
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={selectedProject.thumbnailUrl}
                              onChange={(e) =>
                                updateProject(selectedProject.id, {
                                  thumbnailUrl: e.target.value,
                                  isPlaceholder: false,
                                })
                              }
                              placeholder="https://... or /uploads/..."
                              className="flex-1 px-3 py-2 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                            />
                            <label className="inline-flex items-center justify-center px-3 py-2 border border-white/20 rounded-md text-xs hover:border-[#E2B96F] cursor-pointer shrink-0">
                              <Upload className="w-4 h-4" />
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                className="hidden"
                                onChange={(e) =>
                                  handleUploadFile(
                                    e.target.files?.[0],
                                    'proj-thumb',
                                    (url) =>
                                      updateProject(selectedProject.id, {
                                        thumbnailUrl: url,
                                        isPlaceholder: false,
                                      })
                                  )
                                }
                              />
                            </label>
                          </div>
                          {uploadingField === 'proj-thumb' && (
                            <p className="mt-1 text-[11px] text-[#E2B96F]">Uploading image...</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs text-[#C8CDD8] mb-1.5">
                            Media Type
                          </label>
                          <select
                            value={selectedProject.mediaType}
                            onChange={(e) =>
                              updateProject(selectedProject.id, {
                                mediaType: e.target.value === 'video' ? 'video' : 'image',
                              })
                            }
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          >
                            <option value="video">Video (YouTube, Vimeo, or MP4)</option>
                            <option value="image">Image / Poster Showcase</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-[#C8CDD8] mb-1.5">
                            Project Image or Video URL (or Upload)
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={selectedProject.mediaUrl}
                              onChange={(e) =>
                                updateProject(selectedProject.id, {
                                  mediaUrl: e.target.value,
                                  isPlaceholder: false,
                                })
                              }
                              placeholder="YouTube, Vimeo, MP4, or image URL"
                              className="flex-1 px-3 py-2 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                            />
                            <label className="inline-flex items-center justify-center px-3 py-2 border border-white/20 rounded-md text-xs hover:border-[#E2B96F] cursor-pointer shrink-0">
                              <Upload className="w-4 h-4" />
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                                className="hidden"
                                onChange={(e) =>
                                  handleUploadFile(
                                    e.target.files?.[0],
                                    'proj-media',
                                    (url) =>
                                      updateProject(selectedProject.id, {
                                        mediaUrl: url,
                                        isPlaceholder: false,
                                      })
                                  )
                                }
                              />
                            </label>
                          </div>
                          {uploadingField === 'proj-media' && (
                            <p className="mt-1 text-[11px] text-[#E2B96F]">Uploading media...</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs text-[#C8CDD8] mb-1.5">
                            External Project Link (Optional)
                          </label>
                          <input
                            type="text"
                            value={selectedProject.externalUrl}
                            onChange={(e) =>
                              updateProject(selectedProject.id, { externalUrl: e.target.value })
                            }
                            placeholder="https://behance.net/... or YouTube URL"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs text-[#C8CDD8] mb-1.5">
                            Duration / Format Label
                          </label>
                          <input
                            type="text"
                            value={selectedProject.durationLabel ?? ''}
                            onChange={(e) =>
                              updateProject(selectedProject.id, { durationLabel: e.target.value })
                            }
                            placeholder="e.g. 02:15 Cut"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-[#C8CDD8] mb-1.5">
                            Fallback Visual Style
                          </label>
                          <select
                            value={selectedProject.artStyle}
                            onChange={(e) =>
                              updateProject(selectedProject.id, {
                                artStyle: e.target.value as PlaceholderArtStyle,
                              })
                            }
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          >
                            {ART_STYLES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs text-[#C8CDD8] mb-1.5">
                            Accent Tone
                          </label>
                          <select
                            value={selectedProject.accentTone}
                            onChange={(e) =>
                              updateProject(selectedProject.id, {
                                accentTone: e.target.value as PortfolioProject['accentTone'],
                              })
                            }
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          >
                            <option value="amber">Cinema Amber</option>
                            <option value="silver">Silver</option>
                            <option value="slate">Charcoal Slate</option>
                          </select>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/[0.08] flex flex-wrap gap-6 text-sm">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedProject.published}
                            onChange={(e) =>
                              updateProject(selectedProject.id, { published: e.target.checked })
                            }
                            className="accent-[#E2B96F]"
                          />
                          <span>Published on live portfolio</span>
                        </label>

                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedProject.isPlaceholder}
                            onChange={(e) =>
                              updateProject(selectedProject.id, {
                                isPlaceholder: e.target.checked,
                              })
                            }
                            className="accent-[#E2B96F]"
                          />
                          <span>Show "Demo Placeholder" notice</span>
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div className="p-10 rounded-lg border border-white/[0.08] bg-[#0E0E14] text-center">
                      <p className="text-sm text-[#A4A4B0]">
                        Select a project on the left or click "Add Project" to create a new entry.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ===================== SERVICES TAB ===================== */}
            {activeTab === 'services' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold">Services (EN & AR)</h2>
                  <button
                    type="button"
                    onClick={() => {
                      const list = draft.services ?? DEFAULT_SERVICES;
                      const next: ServiceItem = {
                        id: `srv-${Date.now().toString(36)}`,
                        title: 'New Service',
                        titleAr: 'خدمة جديدة',
                        description: 'Describe this service clearly.',
                        descriptionAr: 'اشرح هذه الخدمة بوضوح.',
                        deliverables: [],
                        deliverablesAr: [],
                        icon: 'video',
                        displayOrder: list.length + 1,
                      };
                      setDraft({ ...draft, services: [...list, next] });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] bg-[#E2B96F] text-[#070709] rounded-md hover:bg-[#ECCB8A] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Service</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-5">
                  {(draft.services ?? DEFAULT_SERVICES).map((srv) => {
                    const patchSrv = (patch: Partial<ServiceItem>) =>
                      setDraft({
                        ...draft,
                        services: (draft.services ?? DEFAULT_SERVICES).map((item) =>
                          item.id === srv.id ? { ...item, ...patch } : item
                        ),
                      });
                    return (
                      <div
                        key={srv.id}
                        className="p-6 rounded-lg border border-white/[0.1] bg-[#0E0E14] space-y-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-mono-tabular text-[#E2B96F]">
                            Service #{srv.displayOrder}
                          </span>
                          <button
                            type="button"
                            aria-label={`Delete ${srv.title}`}
                            onClick={() =>
                              setDraft({
                                ...draft,
                                services: (draft.services ?? DEFAULT_SERVICES).filter(
                                  (item) => item.id !== srv.id
                                ),
                              })
                            }
                            className="text-rose-400 hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <input
                            type="text"
                            value={srv.title}
                            onChange={(e) => patchSrv({ title: e.target.value })}
                            placeholder="English Title"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          />
                          <input
                            type="text"
                            dir="rtl"
                            value={srv.titleAr}
                            onChange={(e) => patchSrv({ titleAr: e.target.value })}
                            placeholder="العنوان بالعربية"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <textarea
                            rows={2}
                            value={srv.description}
                            onChange={(e) => patchSrv({ description: e.target.value })}
                            placeholder="English Description"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          />
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={srv.descriptionAr}
                            onChange={(e) => patchSrv({ descriptionAr: e.target.value })}
                            placeholder="الوصف بالعربية"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-[11px] text-[#8F877B] mb-1">Icon</label>
                            <select
                              value={srv.icon}
                              onChange={(e) =>
                                patchSrv({ icon: e.target.value as ServiceItem['icon'] })
                              }
                              className="w-full px-3 py-2 text-xs bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                            >
                              <option value="video">Video Editing</option>
                              <option value="design">Graphic Design</option>
                              <option value="poster">Movie Posters</option>
                              <option value="film">Film Content</option>
                              <option value="social">Social Media</option>
                              <option value="thumbnail">YouTube Thumbnails</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#8F877B] mb-1">
                              Deliverables EN (one per line)
                            </label>
                            <textarea
                              rows={3}
                              value={srv.deliverables.join('\n')}
                              onChange={(e) =>
                                patchSrv({
                                  deliverables: e.target.value
                                    .split('\n')
                                    .map((line) => line.trim())
                                    .filter(Boolean),
                                })
                              }
                              className="w-full px-3 py-2 text-xs bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#8F877B] mb-1">
                              Deliverables AR (سطر لكل بند)
                            </label>
                            <textarea
                              rows={3}
                              dir="rtl"
                              value={srv.deliverablesAr.join('\n')}
                              onChange={(e) =>
                                patchSrv({
                                  deliverablesAr: e.target.value
                                    .split('\n')
                                    .map((line) => line.trim())
                                    .filter(Boolean),
                                })
                              }
                              className="w-full px-3 py-2 text-xs bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ===================== SHOWREEL TAB ===================== */}
            {activeTab === 'showreel' && (
              <div className="max-w-3xl p-6 sm:p-8 rounded-lg border border-white/[0.1] bg-[#0E0E14] space-y-5">
                <h2 className="font-display text-2xl font-semibold">Showreel Presentation</h2>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">Showreel Title</label>
                  <input
                    type="text"
                    value={draft.showreel.title}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        showreel: { ...draft.showreel, title: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">Subtitle</label>
                  <input
                    type="text"
                    value={draft.showreel.subtitle}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        showreel: { ...draft.showreel, subtitle: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">
                    Showreel Video URL (YouTube, Vimeo, or MP4 — or Upload up to 15 MB)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draft.showreel.videoUrl}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          showreel: { ...draft.showreel, videoUrl: e.target.value },
                        })
                      }
                      placeholder="https://youtube.com/watch?v=... or https://vimeo.com/..."
                      className="flex-1 px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                    <label className="inline-flex items-center gap-2 px-4 py-2 border border-white/20 rounded-md text-xs hover:border-[#E2B96F] cursor-pointer shrink-0">
                      <Upload className="w-4 h-4" />
                      <span>Upload MP4</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        className="hidden"
                        onChange={(e) =>
                          handleUploadFile(e.target.files?.[0], 'showreel-vid', (url) =>
                            setDraft((prev) =>
                              prev
                                ? { ...prev, showreel: { ...prev.showreel, videoUrl: url } }
                                : prev
                            )
                          )
                        }
                      />
                    </label>
                  </div>
                  {uploadingField === 'showreel-vid' && (
                    <p className="mt-1 text-xs text-[#E2B96F]">Uploading showreel video...</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">
                    Poster Frame Image URL (or Upload)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draft.showreel.posterUrl}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          showreel: { ...draft.showreel, posterUrl: e.target.value },
                        })
                      }
                      placeholder="https://... or /uploads/..."
                      className="flex-1 px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                    <label className="inline-flex items-center gap-2 px-4 py-2 border border-white/20 rounded-md text-xs hover:border-[#E2B96F] cursor-pointer shrink-0">
                      <Upload className="w-4 h-4" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handleUploadFile(e.target.files?.[0], 'showreel-poster', (url) =>
                            setDraft((prev) =>
                              prev
                                ? { ...prev, showreel: { ...prev.showreel, posterUrl: url } }
                                : prev
                            )
                          )
                        }
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">Duration Label</label>
                  <input
                    type="text"
                    value={draft.showreel.durationLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        showreel: { ...draft.showreel, durationLabel: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                </div>

                <div className="pt-4 border-t border-white/[0.08] space-y-3">
                  <p className="text-xs font-medium text-[#E2B96F]">Arabic Showreel Copy (النسخة العربية)</p>
                  <input
                    type="text"
                    dir="rtl"
                    value={draft.showreel.titleAr ?? ''}
                    placeholder="عنوان الشوريل بالعربية"
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        showreel: { ...draft.showreel, titleAr: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                  <input
                    type="text"
                    dir="rtl"
                    value={draft.showreel.subtitleAr ?? ''}
                    placeholder="وصف الشوريل بالعربية"
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        showreel: { ...draft.showreel, subtitleAr: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                  <input
                    type="text"
                    dir="rtl"
                    value={draft.showreel.durationLabelAr ?? ''}
                    placeholder="مدة الفيديو بالعربية"
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        showreel: { ...draft.showreel, durationLabelAr: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                </div>
              </div>
            )}

            {/* ===================== HERO & ABOUT TAB ===================== */}
            {activeTab === 'about' && (
              <div className="max-w-3xl p-6 sm:p-8 rounded-lg border border-white/[0.1] bg-[#0E0E14] space-y-5">
                <h2 className="font-display text-2xl font-semibold">Brand Logo, Hero & About Me</h2>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">
                    Personal Brand Logo URL (or Upload transparent PNG)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draft.profile.logoUrl ?? ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: { ...draft.profile, logoUrl: e.target.value },
                        })
                      }
                      placeholder="/assets/aistudio/se_2_25fe72f0.png"
                      className="flex-1 px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                    <label className="inline-flex items-center gap-2 px-4 py-2 border border-white/20 rounded-md text-xs hover:border-[#E2B96F] cursor-pointer shrink-0">
                      <Upload className="w-4 h-4" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handleUploadFile(e.target.files?.[0], 'brand-logo', (url) =>
                            setDraft((prev) =>
                              prev
                                ? { ...prev, profile: { ...prev.profile, logoUrl: url } }
                                : prev
                            )
                          )
                        }
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">
                    Hero Background Artwork URL (or Upload wide 16:9 image)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draft.profile.heroBackgroundUrl ?? ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: { ...draft.profile, heroBackgroundUrl: e.target.value },
                        })
                      }
                      placeholder="/assets/aistudio/hero-studio.webp"
                      className="flex-1 px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                    <label className="inline-flex items-center gap-2 px-4 py-2 border border-white/20 rounded-md text-xs hover:border-[#E2B96F] cursor-pointer shrink-0">
                      <Upload className="w-4 h-4" />
                      <span>Upload Hero</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handleUploadFile(e.target.files?.[0], 'hero-bg', (url) =>
                            setDraft((prev) =>
                              prev
                                ? { ...prev, profile: { ...prev.profile, heroBackgroundUrl: url } }
                                : prev
                            )
                          )
                        }
                      />
                    </label>
                  </div>
                </div>

                <label className="flex items-center gap-3 p-3.5 rounded-md border border-white/[0.1] bg-[#09090D] text-xs text-[#E3DAC8] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={draft.profile.miniGameEnabled !== false}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: { ...draft.profile, miniGameEnabled: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-[#DC1E26] cursor-pointer"
                  />
                  <span>
                    Show interactive <strong>&ldquo;Cairo Cinematic Run&rdquo;</strong> endless runner game on the public portfolio
                  </span>
                </label>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">
                    Hero / About Real Portrait URL (transparent PNG recommended)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draft.about.portraitUrl}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          about: { ...draft.about, portraitUrl: e.target.value },
                        })
                      }
                      className="flex-1 px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                    <label className="inline-flex items-center gap-2 px-4 py-2 border border-white/20 rounded-md text-xs hover:border-[#E2B96F] cursor-pointer shrink-0">
                      <Upload className="w-4 h-4" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handleUploadFile(e.target.files?.[0], 'about-portrait', (url) =>
                            setDraft((prev) =>
                              prev
                                ? { ...prev, about: { ...prev.about, portraitUrl: url } }
                                : prev
                            )
                          )
                        }
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#C8CDD8] mb-1.5">Your Name</label>
                    <input
                      type="text"
                      value={draft.profile.name}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: { ...draft.profile, name: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C8CDD8] mb-1.5">Brand Concept</label>
                    <input
                      type="text"
                      value={draft.profile.brand}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: { ...draft.profile, brand: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">Hero Headline</label>
                  <input
                    type="text"
                    value={draft.profile.heroHeadline}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: { ...draft.profile, heroHeadline: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">Hero Subheadline</label>
                  <textarea
                    rows={2}
                    value={draft.profile.heroSubheadline}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: { ...draft.profile, heroSubheadline: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                </div>

                <div className="pt-4 border-t border-white/[0.08]">
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">About Headline</label>
                  <input
                    type="text"
                    value={draft.about.headline}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        about: { ...draft.about, headline: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">Lead Introduction</label>
                  <textarea
                    rows={3}
                    value={draft.about.leadParagraph}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        about: { ...draft.about, leadParagraph: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#C8CDD8] mb-1.5">Background Story</label>
                  <textarea
                    rows={4}
                    value={draft.about.storyParagraph}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        about: { ...draft.about, storyParagraph: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#C8CDD8] mb-1.5">Age</label>
                    <input
                      type="number"
                      min={13}
                      max={100}
                      value={draft.about.age}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          about: { ...draft.about, age: Number(e.target.value) || 23 },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C8CDD8] mb-1.5">Nationality</label>
                    <input
                      type="text"
                      value={draft.about.nationality}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          about: { ...draft.about, nationality: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.08] space-y-4">
                  <p className="text-xs font-medium text-[#E2B96F]">Arabic Hero & About (النسخة العربية)</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      dir="rtl"
                      value={draft.profile.nameAr ?? ''}
                      placeholder="الاسم بالعربية"
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: { ...draft.profile, nameAr: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                    <input
                      type="text"
                      dir="rtl"
                      value={draft.profile.brandAr ?? ''}
                      placeholder="اسم البراند بالعربية"
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: { ...draft.profile, brandAr: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                  </div>
                  <input
                    type="text"
                    dir="rtl"
                    value={draft.profile.heroHeadlineAr ?? ''}
                    placeholder="العنوان الرئيسي في الهيرو بالعربية (مثال: كل كادر وراه حكاية.)"
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: { ...draft.profile, heroHeadlineAr: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={draft.profile.heroSubheadlineAr ?? ''}
                    placeholder="النص التعريفي في الهيرو بالعربية"
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: { ...draft.profile, heroSubheadlineAr: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={draft.about.leadParagraphAr ?? ''}
                    placeholder="الفقرة الافتتاحية في قسم عني"
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        about: { ...draft.about, leadParagraphAr: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={draft.about.storyParagraphAr ?? ''}
                    placeholder="قصة الرحلة الإبداعية بالعربية"
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        about: { ...draft.about, storyParagraphAr: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                  />
                </div>
              </div>
            )}

            {/* ===================== SKILLS TAB ===================== */}
            {activeTab === 'skills' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold">Skills & Tools</h2>
                  <button
                    type="button"
                    onClick={handleAddSkill}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] bg-[#E2B96F] text-[#070709] rounded-md hover:bg-[#ECCB8A] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Skill</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {draft.skills.map((skill) => (
                    <div
                      key={skill.id}
                      className="p-5 rounded-lg border border-white/[0.1] bg-[#0E0E14] space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={skill.name}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              skills: draft.skills.map((s) =>
                                s.id === skill.id ? { ...s, name: e.target.value } : s
                              ),
                            })
                          }
                          className="flex-1 px-3 py-2 text-sm font-medium bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${skill.name}`}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              skills: draft.skills.filter((s) => s.id !== skill.id),
                            })
                          }
                          className="p-2 text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <select
                          value={skill.group}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              skills: draft.skills.map((s) =>
                                s.id === skill.id
                                  ? {
                                      ...s,
                                      group: e.target.value as SkillItem['group'],
                                    }
                                  : s
                              ),
                            })
                          }
                          className="col-span-2 px-3 py-2 text-xs bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                        >
                          <option value="Software Suite">Software Suite</option>
                          <option value="Creative Discipline">Creative Discipline</option>
                        </select>
                        <input
                          type="text"
                          value={skill.tag}
                          maxLength={6}
                          placeholder="Tag"
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              skills: draft.skills.map((s) =>
                                s.id === skill.id ? { ...s, tag: e.target.value } : s
                              ),
                            })
                          }
                          className="px-3 py-2 text-xs font-mono-tabular bg-[#09090D] border border-white/[0.12] rounded-md text-[#E2B96F]"
                        />
                      </div>

                      <input
                        type="text"
                        value={skill.shortNote}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            skills: draft.skills.map((s) =>
                              s.id === skill.id ? { ...s, shortNote: e.target.value } : s
                            ),
                          })
                        }
                        placeholder="English description"
                        className="w-full px-3 py-2 text-xs bg-[#09090D] border border-white/[0.12] rounded-md text-[#A4A4B0]"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          dir="rtl"
                          value={skill.nameAr ?? ''}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              skills: draft.skills.map((s) =>
                                s.id === skill.id ? { ...s, nameAr: e.target.value } : s
                              ),
                            })
                          }
                          placeholder="الاسم بالعربية"
                          className="w-full px-3 py-2 text-xs bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                        />
                        <input
                          type="text"
                          dir="rtl"
                          value={skill.shortNoteAr ?? ''}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              skills: draft.skills.map((s) =>
                                s.id === skill.id ? { ...s, shortNoteAr: e.target.value } : s
                              ),
                            })
                          }
                          placeholder="الوصف بالعربية"
                          className="w-full px-3 py-2 text-xs bg-[#09090D] border border-white/[0.12] rounded-md text-[#A4A4B0]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ===================== CONTACT & INBOX TAB ===================== */}
            {activeTab === 'contact' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-5 p-6 rounded-lg border border-white/[0.1] bg-[#0E0E14] space-y-4">
                  <h2 className="font-display text-2xl font-semibold">Contact Details</h2>

                  <div>
                    <label className="block text-xs text-[#C8CDD8] mb-1.5">Public Email</label>
                    <input
                      type="email"
                      value={draft.contact.email}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contact: { ...draft.contact, email: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8CDD8] mb-1.5">
                      WhatsApp Number (with country code, e.g. +201000000000)
                    </label>
                    <input
                      type="text"
                      value={draft.contact.whatsappNumber}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contact: { ...draft.contact, whatsappNumber: e.target.value },
                        })
                      }
                      placeholder="Leave empty until ready to publish"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8CDD8] mb-1.5">Location Label</label>
                    <input
                      type="text"
                      value={draft.contact.locationLabel}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contact: { ...draft.contact, locationLabel: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8CDD8] mb-1.5">Availability Note</label>
                    <input
                      type="text"
                      value={draft.contact.availabilityLabel}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contact: { ...draft.contact, availabilityLabel: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8CDD8] mb-1.5">
                      Default Inquiry Currency
                    </label>
                    <select
                      value={draft.contact.defaultCurrency ?? 'USD'}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contact: {
                            ...draft.contact,
                            defaultCurrency: e.target.value as SupportedCurrency,
                          },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    >
                      {SUPPORTED_CURRENCIES.map((cur) => (
                        <option key={cur} value={cur}>
                          {cur}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8CDD8] mb-1.5">
                      Arabic Location Label (الموقع بالعربية)
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      value={draft.contact.locationLabelAr ?? ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contact: { ...draft.contact, locationLabelAr: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8CDD8] mb-1.5">
                      Arabic Availability Note (التوافر بالعربية)
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      value={draft.contact.availabilityLabelAr ?? ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contact: { ...draft.contact, availabilityLabelAr: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                    />
                  </div>

                  <div className="pt-3 border-t border-white/[0.08] space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-[#A4A4B0]">Social Links</p>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            contact: {
                              ...draft.contact,
                              socials: [
                                ...draft.contact.socials,
                                { label: 'Platform', url: '' },
                              ],
                            },
                          })
                        }
                        className="inline-flex items-center gap-1 text-[11px] text-[#E2B96F] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Link</span>
                      </button>
                    </div>
                    {draft.contact.socials.map((soc, idx) => (
                      <div key={`${idx}-${soc.label}`} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={soc.label}
                          onChange={(e) => {
                            const updated = [...draft.contact.socials];
                            updated[idx] = { ...soc, label: e.target.value };
                            setDraft({
                              ...draft,
                              contact: { ...draft.contact, socials: updated },
                            });
                          }}
                          className="w-28 px-2.5 py-2 text-xs text-[#C8CDD8] bg-[#09090D] border border-white/[0.12] rounded-md"
                        />
                        <input
                          type="text"
                          value={soc.url}
                          placeholder={`https://${soc.label.toLowerCase().replace(/\s+/g, '')}.com/...`}
                          onChange={(e) => {
                            const updated = [...draft.contact.socials];
                            updated[idx] = { ...soc, url: e.target.value };
                            setDraft({
                              ...draft,
                              contact: { ...draft.contact, socials: updated },
                            });
                          }}
                          className="flex-1 px-3 py-2 text-xs bg-[#09090D] border border-white/[0.12] rounded-md text-[#F4F4F6]"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${soc.label}`}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              contact: {
                                ...draft.contact,
                                socials: draft.contact.socials.filter((_, i) => i !== idx),
                              },
                            })
                          }
                          className="text-rose-400 hover:text-rose-300 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Real submitted inquiry inbox */}
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="font-display text-2xl font-semibold">
                    Submitted Inquiries ({messages.length})
                  </h2>

                  {messages.length === 0 ? (
                    <div className="p-8 rounded-lg border border-white/[0.08] bg-[#0E0E14] text-sm text-[#A4A4B0]">
                      No inquiries submitted yet. Messages sent through the public Contact form appear here automatically.
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className="p-5 rounded-lg border border-white/[0.1] bg-[#0E0E14] space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[#F4F4F6]">
                            {msg.name} <span className="text-[#767684]">·</span>{' '}
                            <a
                              href={`mailto:${msg.email}`}
                              className="text-[#E2B96F] hover:underline"
                            >
                              {msg.email}
                            </a>
                          </span>
                          <div className="flex items-center gap-3 text-[#767684]">
                            <span className="font-mono-tabular">
                              {new Date(msg.createdAt).toLocaleDateString()}
                            </span>
                            <button
                              type="button"
                              aria-label={`Delete message from ${msg.name}`}
                              onClick={() => handleDeleteMessage(msg.id)}
                              className="text-rose-400 hover:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-[#A4A4B0]">
                          {msg.projectType} <span aria-hidden="true">·</span>{' '}
                          {msg.discussBudget
                            ? 'Discuss budget later'
                            : msg.budgetAmount
                            ? `${msg.budgetAmount} ${msg.currency || ''}`.trim()
                            : msg.budgetRange || 'Budget not specified'}{' '}
                          <span aria-hidden="true">·</span>{' '}
                          <span className="font-mono-tabular">{msg.id}</span>
                        </p>
                        {(msg.deadline || msg.referenceLinks) && (
                          <p className="text-xs text-[#8F877B]">
                            {msg.deadline ? `Deadline: ${msg.deadline}` : ''}
                            {msg.deadline && msg.referenceLinks ? ' · ' : ''}
                            {msg.referenceLinks ? `Refs: ${msg.referenceLinks}` : ''}
                          </p>
                        )}
                        <p className="text-sm text-[#D6D6DE] leading-relaxed pt-1 whitespace-pre-wrap">
                          {msg.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ===================== ANALYTICS & DEPLOYMENT TAB ===================== */}
            {activeTab === 'setup' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-6 rounded-lg border border-white/[0.1] bg-[#0E0E14] space-y-4">
                  <div className="flex items-center gap-2 text-[#E2B96F]">
                    <BarChart3 className="w-5 h-5" />
                    <h2 className="font-display text-2xl font-semibold text-[#F4F4F6]">
                      Google Analytics 4 Integration
                    </h2>
                  </div>
                  <p className="text-sm text-[#A4A4B0] leading-relaxed">
                    Status:{' '}
                    <span className="text-[#F4F4F6] font-medium">
                      {status?.gaMeasurementId
                        ? `Connected (${status.gaMeasurementId})`
                        : 'Ready to connect (no fake visitor counts are displayed)'}
                    </span>
                  </p>
                  <ol className="text-sm text-[#D6D6DE] space-y-2 list-decimal list-inside">
                    <li>Create a free Google Analytics 4 property at analytics.google.com.</li>
                    <li>Copy your Measurement ID (format: <span className="font-mono-tabular text-[#E2B96F]">G-XXXXXXXXXX</span>).</li>
                    <li>
                      Set <span className="font-mono-tabular text-[#E2B96F]">VITE_GA_MEASUREMENT_ID</span> in your Vercel or hosting environment variables.
                    </li>
                    <li>Redeploy — GA4 will automatically start collecting live events.</li>
                  </ol>
                  <div className="pt-3 border-t border-white/[0.08] text-xs text-[#A4A4B0] leading-relaxed">
                    Tracked events: <span className="font-mono-tabular text-[#D6D6DE]">page_view · project_view · contact_click · whatsapp_click · email_click · showreel_play · showreel_pause · showreel_complete · contact_form_submit</span>
                  </div>
                </div>

                <div className="p-6 rounded-lg border border-white/[0.1] bg-[#0E0E14] space-y-4">
                  <div className="flex items-center gap-2 text-[#E2B96F]">
                    <Sparkles className="w-5 h-5" />
                    <h2 className="font-display text-2xl font-semibold text-[#F4F4F6]">
                      Free Vercel Hobby + Supabase Deploy
                    </h2>
                  </div>
                  <p className="text-sm text-[#A4A4B0] leading-relaxed">
                    Active backend mode:{' '}
                    <span className="text-[#F4F4F6] font-medium uppercase">
                      {status?.mode}
                    </span>
                  </p>
                  <ol className="text-sm text-[#D6D6DE] space-y-2 list-decimal list-inside">
                    <li>Create a free Supabase project and run <span className="font-mono-tabular text-[#E2B96F]">supabase/schema.sql</span> in SQL Editor.</li>
                    <li>In Supabase Authentication → Users, create your admin login matching the allowlisted email in <span className="font-mono-tabular">public.admin_users</span>.</li>
                    <li>Push or import this project into Vercel (Hobby free plan). Build command: <span className="font-mono-tabular">npm run build</span>, Output directory: <span className="font-mono-tabular">dist</span>.</li>
                    <li>Add <span className="font-mono-tabular text-[#E2B96F]">VITE_SUPABASE_URL</span>, <span className="font-mono-tabular text-[#E2B96F]">VITE_SUPABASE_ANON_KEY</span>, and optionally <span className="font-mono-tabular text-[#E2B96F]">VITE_GA_MEASUREMENT_ID</span> or <span className="font-mono-tabular text-[#E2B96F]">VITE_FORMSPREE_URL</span>.</li>
                  </ol>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Live Preview Modal */}
      <ProjectModal project={previewProject} lang="en" onClose={() => setPreviewProject(null)} />
    </div>
  );
}
