import {
  PROJECT_CATEGORIES,
  type ContactSubmissionInput,
  type FilterCategory,
  type Language,
  type PortfolioProject,
  type PortfolioState,
  type ProjectCategory,
} from '../types/portfolio';
import { UI_COPY } from '../data/i18n';

export function pickLocalized(
  lang: Language,
  enValue: string | undefined | null,
  arValue: string | undefined | null
): string {
  if (lang === 'ar' && arValue && arValue.trim()) {
    return arValue;
  }
  return enValue ?? '';
}

export function sortProjects(projects: PortfolioProject[]): PortfolioProject[] {
  return [...projects].sort((a, b) => {
    if (a.displayOrder !== b.displayOrder) {
      return a.displayOrder - b.displayOrder;
    }
    return a.title.localeCompare(b.title);
  });
}

export function filterProjects(
  projects: PortfolioProject[],
  category: FilterCategory,
  includeUnpublished = false
): PortfolioProject[] {
  const sorted = sortProjects(projects);
  return sorted.filter((project) => {
    if (!includeUnpublished && !project.published) return false;
    if (category === 'All Work') return true;
    return project.category === category;
  });
}

export function reorderProjects(
  projects: PortfolioProject[],
  projectId: string,
  direction: 'up' | 'down'
): PortfolioProject[] {
  const ordered = sortProjects(projects);
  const index = ordered.findIndex((p) => p.id === projectId);
  if (index === -1) return ordered;
  const swapIndex = direction === 'up' ? index - 1 : index + 1;
  if (swapIndex < 0 || swapIndex >= ordered.length) return ordered;

  const swapped = [...ordered];
  const temp = swapped[index];
  swapped[index] = swapped[swapIndex];
  swapped[swapIndex] = temp;

  return swapped.map((item, idx) => ({
    ...item,
    displayOrder: idx + 1,
  }));
}

export function countByCategory(
  projects: PortfolioProject[],
  includeUnpublished = false
): Record<FilterCategory, number> {
  const counts: Record<FilterCategory, number> = {
    'All Work': 0,
    'Video Editing': 0,
    'Graphic Design': 0,
    'Movie Posters': 0,
    'Film Content': 0,
    Thumbnails: 0,
    'Creative Experiments': 0,
  };
  for (const project of projects) {
    if (!includeUnpublished && !project.published) continue;
    counts['All Work'] += 1;
    if (counts[project.category] !== undefined) {
      counts[project.category] += 1;
    }
  }
  return counts;
}

export function sanitizeSafeUrl(raw: string | undefined | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return '';
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'https:' || protocol === 'http:' || protocol === 'mailto:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function extractVideoEmbedUrl(raw: string | undefined | null): {
  kind: 'none' | 'direct' | 'iframe';
  url: string;
} {
  const safe = sanitizeSafeUrl(raw);
  if (!safe) return { kind: 'none', url: '' };

  if (safe.startsWith('/')) {
    return { kind: 'direct', url: safe };
  }

  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      if (/^[a-zA-Z0-9_-]{6,15}$/.test(id)) {
        return {
          kind: 'iframe',
          url: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
        };
      }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        const id = parsed.searchParams.get('v') ?? '';
        if (/^[a-zA-Z0-9_-]{6,15}$/.test(id)) {
          return {
            kind: 'iframe',
            url: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
          };
        }
      }
      const shortsMatch = parsed.pathname.match(/^\/(?:shorts|embed)\/([a-zA-Z0-9_-]{6,15})/);
      if (shortsMatch) {
        return {
          kind: 'iframe',
          url: `https://www.youtube-nocookie.com/embed/${shortsMatch[1]}?rel=0&modestbranding=1`,
        };
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const vimeoMatch = parsed.pathname.match(/(?:video\/)?(\d{6,12})/);
      if (vimeoMatch) {
        return {
          kind: 'iframe',
          url: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
        };
      }
    }

    return { kind: 'direct', url: safe };
  } catch {
    return { kind: 'none', url: '' };
  }
}

export function buildWhatsAppUrl(phoneNumber: string, text?: string): string | null {
  const digits = (phoneNumber || '').replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${query}`;
}

export function formatTimecode(seconds: number, fps = 24): string {
  const safeSec = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const totalFrames = Math.floor(safeSec * fps);
  const frames = totalFrames % fps;
  const totalWholeSec = Math.floor(safeSec);
  const secs = totalWholeSec % 60;
  const mins = Math.floor(totalWholeSec / 60) % 60;
  const hours = Math.floor(totalWholeSec / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(mins)}:${pad(secs)}:${pad(frames)}`;
}

export interface ContactValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ContactSubmissionInput, string>>;
}

export function validateContactInput(
  input: ContactSubmissionInput,
  lang: Language = 'en'
): ContactValidationResult {
  const copy = UI_COPY[lang].contact.errors;
  const errors: Partial<Record<keyof ContactSubmissionInput, string>> = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const projectType = input.projectType.trim();
  const message = input.message.trim();

  if (name.length < 2) {
    errors.name = copy.nameReq;
  } else if (name.length > 120) {
    errors.name = copy.nameLong;
  }

  if (!email) {
    errors.email = copy.emailReq;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = copy.emailInvalid;
  }

  if (!projectType) {
    errors.projectType = copy.typeReq;
  }

  if (!input.discussBudget && input.budgetAmount && input.budgetAmount.trim()) {
    const cleaned = input.budgetAmount.replace(/[\s,]/g, '');
    if (!/^\d+(\.\d{1,2})?$/.test(cleaned) || Number(cleaned) <= 0) {
      errors.budgetAmount = copy.budgetInvalid;
    }
  }

  if (input.referenceLinks && input.referenceLinks.trim()) {
    const firstToken = input.referenceLinks.trim().split(/[\s,]+/)[0];
    if (firstToken && !/^https?:\/\//i.test(firstToken)) {
      errors.referenceLinks = copy.refInvalid;
    }
  }

  if (message.length < 15) {
    errors.message = copy.msgShort;
  } else if (message.length > 3000) {
    errors.message = copy.msgLong;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface ProjectDraftInput {
  title: string;
  category: ProjectCategory;
  shortDescription: string;
  details: string;
  thumbnailUrl: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  externalUrl: string;
}

export function validateProjectDraft(draft: ProjectDraftInput): {
  valid: boolean;
  errors: Partial<Record<keyof ProjectDraftInput, string>>;
} {
  const errors: Partial<Record<keyof ProjectDraftInput, string>> = {};
  if (draft.title.trim().length < 2) {
    errors.title = 'Project title is required (minimum 2 characters).';
  }
  if (!PROJECT_CATEGORIES.includes(draft.category)) {
    errors.category = 'Choose a valid project category.';
  }
  if (draft.shortDescription.trim().length < 8) {
    errors.shortDescription = 'Short description must be at least 8 characters.';
  }
  if (draft.thumbnailUrl.trim() && !sanitizeSafeUrl(draft.thumbnailUrl)) {
    errors.thumbnailUrl = 'Use a valid https://, http://, or local / path.';
  }
  if (draft.mediaUrl.trim() && !sanitizeSafeUrl(draft.mediaUrl)) {
    errors.mediaUrl = 'Use a valid https://, http://, or local / path.';
  }
  if (draft.externalUrl.trim() && !sanitizeSafeUrl(draft.externalUrl)) {
    errors.externalUrl = 'Use a valid https:// or http:// URL.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function hydratePortfolioState(
  incoming: Partial<PortfolioState>,
  fallback: PortfolioState
): PortfolioState {
  return {
    ...fallback,
    ...incoming,
    profile: {
      ...fallback.profile,
      ...(incoming.profile ?? {}),
    },
    services:
      Array.isArray(incoming.services) && incoming.services.length > 0
        ? incoming.services
        : fallback.services,
    storyScenes:
      Array.isArray(incoming.storyScenes) && incoming.storyScenes.length > 0
        ? incoming.storyScenes
        : fallback.storyScenes,
    about: {
      ...fallback.about,
      ...(incoming.about ?? {}),
    },
    showreel: {
      ...fallback.showreel,
      ...(incoming.showreel ?? {}),
    },
    contact: {
      ...fallback.contact,
      ...(incoming.contact ?? {}),
    },
    skills:
      Array.isArray(incoming.skills) && incoming.skills.length > 0
        ? incoming.skills
        : fallback.skills,
    projects:
      Array.isArray(incoming.projects) && incoming.projects.length > 0
        ? incoming.projects
        : fallback.projects,
    updatedAt: incoming.updatedAt || fallback.updatedAt,
  };
}
