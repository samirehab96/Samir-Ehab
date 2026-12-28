import { DEFAULT_PORTFOLIO_STATE } from '../data/seedData';
import { isSupabaseConfigured, supabase } from './supabase';
import type {
  AdminStatus,
  ContactSubmissionInput,
  ContactSubmissionRecord,
  PortfolioProject,
  PortfolioState,
} from '../types/portfolio';
import { hydratePortfolioState, sortProjects } from '../utils/portfolioLogic';

// Session token lives strictly in JS memory — never persisted in localStorage/sessionStorage.
let memoryBearerToken: string | null = null;

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (memoryBearerToken) {
    headers.Authorization = `Bearer ${memoryBearerToken}`;
  }
  return headers;
}

function mapSupabaseProject(row: Record<string, unknown>): PortfolioProject {
  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    category: (row.category as PortfolioProject['category']) ?? 'Video Editing',
    shortDescription: String(row.short_description ?? ''),
    details: String(row.details ?? ''),
    thumbnailUrl: String(row.thumbnail_url ?? ''),
    mediaUrl: String(row.media_url ?? ''),
    mediaType: row.media_type === 'video' ? 'video' : 'image',
    externalUrl: String(row.external_url ?? ''),
    displayOrder: Number(row.display_order ?? 1),
    published: Boolean(row.published),
    isPlaceholder: Boolean(row.is_placeholder),
    artStyle: (row.art_style as PortfolioProject['artStyle']) ?? 'cinema-frame',
    accentTone: (row.accent_tone as PortfolioProject['accentTone']) ?? 'silver',
    durationLabel: row.duration_label ? String(row.duration_label) : undefined,
    aspectRatio: (row.aspect_ratio as PortfolioProject['aspectRatio']) ?? '16:9',
    toolsUsed: Array.isArray(row.tools_used)
      ? row.tools_used.map((t) => String(t))
      : [],
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function toSupabaseProjectRow(project: PortfolioProject) {
  return {
    id: project.id,
    title: project.title,
    category: project.category,
    short_description: project.shortDescription,
    details: project.details,
    thumbnail_url: project.thumbnailUrl,
    media_url: project.mediaUrl,
    media_type: project.mediaType,
    external_url: project.externalUrl,
    display_order: project.displayOrder,
    published: project.published,
    is_placeholder: project.isPlaceholder,
    art_style: project.artStyle,
    accent_tone: project.accentTone,
    duration_label: project.durationLabel ?? null,
    aspect_ratio: project.aspectRatio ?? '16:9',
    tools_used: project.toolsUsed ?? [],
    updated_at: new Date().toISOString(),
  };
}

export async function fetchPublicPortfolio(): Promise<{
  state: PortfolioState;
  mode: 'supabase' | 'server' | 'static';
}> {
  if (isSupabaseConfigured && supabase) {
    try {
      const [{ data: settingsRow }, { data: projectRows }] = await Promise.all([
        supabase.from('site_settings').select('data, updated_at').eq('id', 1).maybeSingle(),
        supabase
          .from('projects')
          .select('*')
          .eq('published', true)
          .order('display_order', { ascending: true }),
      ]);

      const baseSettings =
        settingsRow?.data && typeof settingsRow.data === 'object'
          ? (settingsRow.data as Partial<PortfolioState>)
          : {};

      const projects =
        Array.isArray(projectRows) && projectRows.length > 0
          ? sortProjects(projectRows.map((r) => mapSupabaseProject(r as Record<string, unknown>)))
          : DEFAULT_PORTFOLIO_STATE.projects.filter((p) => p.published);

      return {
        mode: 'supabase',
        state: hydratePortfolioState(
          {
            ...baseSettings,
            projects,
            updatedAt: String(settingsRow?.updated_at ?? DEFAULT_PORTFOLIO_STATE.updatedAt),
          },
          DEFAULT_PORTFOLIO_STATE
        ),
      };
    } catch {
      return { state: DEFAULT_PORTFOLIO_STATE, mode: 'supabase' };
    }
  }

  try {
    const res = await fetch('/api/portfolio', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { state: PortfolioState };
      if (data?.state) {
        return { state: data.state, mode: 'server' };
      }
    }
  } catch {
    // Static hosting fallback (e.g. Vercel without Supabase configured yet)
  }

  return { state: DEFAULT_PORTFOLIO_STATE, mode: 'static' };
}

export async function submitContactInquiry(
  payload: ContactSubmissionInput
): Promise<{
  ok: boolean;
  referenceId?: string;
  destination?: string;
  error?: string;
}> {
  // 1. Supabase table insert
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('contact_messages')
      .insert({
        name: payload.name.trim(),
        email: payload.email.trim(),
        project_type: payload.projectType.trim(),
        budget_range:
          payload.budgetRange?.trim() ||
          (payload.discussBudget ? 'Prefer to discuss later' : 'Not specified'),
        message: payload.message.trim(),
      })
      .select('id')
      .single();
    if (error) {
      return { ok: false, error: 'Unable to submit inquiry to Supabase right now.' };
    }
    return {
      ok: true,
      referenceId: String(data?.id ?? 'supabase'),
      destination: 'supabase',
    };
  }

  // 2. Optional free Formspree endpoint for static Vercel hosting
  const formspreeUrl = (import.meta.env.VITE_FORMSPREE_URL as string | undefined)?.trim();
  if (formspreeUrl && /^https:\/\/formspree\.io\/f\//i.test(formspreeUrl)) {
    try {
      const res = await fetch(formspreeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        return { ok: false, error: 'Form service rejected the message. Please try email or WhatsApp.' };
      }
      return { ok: true, referenceId: 'formspree-sent', destination: 'formspree' };
    } catch {
      return { ok: false, error: 'Network error sending message. Please try email directly.' };
    }
  }

  // 3. Express backend route (AI Studio / Node host)
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      id?: string;
      forwarded?: boolean;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || 'Could not submit inquiry. Please use Email or WhatsApp below.',
      };
    }
    return {
      ok: true,
      referenceId: data.id,
      destination: data.forwarded ? 'email+inbox' : 'inbox',
    };
  } catch {
    return {
      ok: false,
      error:
        'No backend form service is connected in this static deployment yet. Configure VITE_FORMSPREE_URL or Supabase in your environment settings, or contact Samir directly via Email.',
    };
  }
}

export async function getAdminStatus(): Promise<AdminStatus> {
  const gaId = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim() || '';
  const formspreeConfigured = Boolean(
    (import.meta.env.VITE_FORMSPREE_URL as string | undefined)?.trim()
  );

  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    return {
      mode: 'supabase',
      adminConfigured: true,
      usesEnvCredentials: false,
      authenticated: Boolean(user),
      adminEmail: user?.email ?? undefined,
      gaMeasurementId: gaId || undefined,
      formspreeConfigured,
    };
  }

  try {
    const res = await fetch('/api/admin/status', {
      headers: authHeaders(),
      cache: 'no-store',
    });
    if (res.ok) {
      const data = (await res.json()) as AdminStatus;
      return {
        ...data,
        gaMeasurementId: data.gaMeasurementId || gaId || undefined,
        formspreeConfigured: data.formspreeConfigured ?? formspreeConfigured,
      };
    }
  } catch {
    // static mode
  }

  return {
    mode: 'static',
    adminConfigured: false,
    usesEnvCredentials: false,
    authenticated: false,
    gaMeasurementId: gaId || undefined,
    formspreeConfigured,
  };
}

export async function setupServerAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
  if (!res.ok || !data.ok || !data.token) {
    return { ok: false, error: data.error || 'Could not complete admin setup.' };
  }
  memoryBearerToken = data.token;
  return { ok: true };
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      return { ok: false, error: error.message || 'Sign-in failed.' };
    }
    return { ok: true };
  }

  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
  if (!res.ok || !data.ok || !data.token) {
    return { ok: false, error: data.error || 'Invalid email or password.' };
  }
  memoryBearerToken = data.token;
  return { ok: true };
}

export async function logoutAdmin(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
    return;
  }
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: authHeaders(),
    });
  } finally {
    memoryBearerToken = null;
  }
}

export async function fetchAdminDashboardData(): Promise<{
  state: PortfolioState;
  messages: ContactSubmissionRecord[];
}> {
  if (isSupabaseConfigured && supabase) {
    const [{ data: settingsRow }, { data: projectRows }, { data: msgRows }] =
      await Promise.all([
        supabase.from('site_settings').select('data, updated_at').eq('id', 1).maybeSingle(),
        supabase.from('projects').select('*').order('display_order', { ascending: true }),
        supabase
          .from('contact_messages')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

    const baseSettings =
      settingsRow?.data && typeof settingsRow.data === 'object'
        ? (settingsRow.data as Partial<PortfolioState>)
        : {};

    const projects =
      Array.isArray(projectRows) && projectRows.length > 0
        ? sortProjects(projectRows.map((r) => mapSupabaseProject(r as Record<string, unknown>)))
        : DEFAULT_PORTFOLIO_STATE.projects;

    const messages: ContactSubmissionRecord[] = Array.isArray(msgRows)
      ? msgRows.map((m) => ({
          id: String(m.id),
          name: String(m.name),
          email: String(m.email),
          projectType: String(m.project_type),
          budgetRange: String(m.budget_range),
          message: String(m.message),
          createdAt: String(m.created_at),
          forwarded: false,
        }))
      : [];

    return {
      state: hydratePortfolioState(
        {
          ...baseSettings,
          projects,
          updatedAt: String(settingsRow?.updated_at ?? new Date().toISOString()),
        },
        DEFAULT_PORTFOLIO_STATE
      ),
      messages,
    };
  }

  const res = await fetch('/api/admin/portfolio', {
    headers: authHeaders(),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('Authentication required to access admin data.');
  }
  return (await res.json()) as {
    state: PortfolioState;
    messages: ContactSubmissionRecord[];
  };
}

export async function saveAdminPortfolio(
  nextState: PortfolioState
): Promise<{ ok: boolean; error?: string; state?: PortfolioState }> {
  if (isSupabaseConfigured && supabase) {
    const settingsPayload = {
      profile: nextState.profile,
      services: nextState.services,
      about: nextState.about,
      showreel: nextState.showreel,
      skills: nextState.skills,
      contact: nextState.contact,
    };

    const { error: settingsError } = await supabase.from('site_settings').upsert({
      id: 1,
      data: settingsPayload,
      updated_at: new Date().toISOString(),
    });
    if (settingsError) {
      return { ok: false, error: settingsError.message };
    }

    const { data: existingRows } = await supabase.from('projects').select('id');
    const keepIds = new Set(nextState.projects.map((p) => p.id));
    const toDelete = (existingRows ?? [])
      .map((r) => String(r.id))
      .filter((id) => !keepIds.has(id));

    if (toDelete.length > 0) {
      await supabase.from('projects').delete().in('id', toDelete);
    }

    if (nextState.projects.length > 0) {
      const { error: upsertErr } = await supabase
        .from('projects')
        .upsert(nextState.projects.map(toSupabaseProjectRow));
      if (upsertErr) {
        return { ok: false, error: upsertErr.message };
      }
    }

    return { ok: true, state: { ...nextState, updatedAt: new Date().toISOString() } };
  }

  const res = await fetch('/api/admin/portfolio', {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ state: nextState }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    error?: string;
    state?: PortfolioState;
  };
  if (!res.ok || !data.ok) {
    return { ok: false, error: data.error || 'Failed to save portfolio changes.' };
  }
  return { ok: true, state: data.state };
}

export async function deleteContactMessage(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('contact_messages').delete().eq('id', id);
    return !error;
  }
  const res = await fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return res.ok;
}

export async function uploadPortfolioAsset(file: File): Promise<{
  ok: boolean;
  url?: string;
  error?: string;
}> {
  const maxBytes = 15 * 1024 * 1024; // 15 MB
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: 'File exceeds 15 MB. For longer HD videos, paste a YouTube or Vimeo link instead.',
    };
  }

  if (isSupabaseConfigured && supabase) {
    const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
    const filePath = `assets/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('portfolio-media').upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    const { data } = supabase.storage.from('portfolio-media').getPublicUrl(filePath);
    return { ok: true, url: data.publicUrl };
  }

  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type,
      base64Data,
    }),
  });
  const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
  if (!res.ok || !data.ok || !data.url) {
    return { ok: false, error: data.error || 'Upload failed.' };
  }
  return { ok: true, url: data.url };
}
