export type Language = 'en' | 'ar';

export type ProjectCategory =
  | 'Video Editing'
  | 'Graphic Design'
  | 'Movie Posters'
  | 'Film Content'
  | 'Thumbnails'
  | 'Creative Experiments';

export type FilterCategory = 'All Work' | ProjectCategory;

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Video Editing',
  'Graphic Design',
  'Movie Posters',
  'Film Content',
  'Thumbnails',
  'Creative Experiments',
];

export const FILTER_CATEGORIES: FilterCategory[] = [
  'All Work',
  ...PROJECT_CATEGORIES,
];

export type PlaceholderArtStyle =
  | 'cinema-frame'
  | 'timeline-edit'
  | 'poster-grid'
  | 'thumbnail-pair'
  | 'film-reel'
  | 'grade-scope';

export interface PortfolioProject {
  id: string;
  title: string;
  titleAr?: string;
  category: ProjectCategory;
  shortDescription: string;
  shortDescriptionAr?: string;
  details: string;
  detailsAr?: string;
  thumbnailUrl: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  externalUrl: string;
  displayOrder: number;
  published: boolean;
  isPlaceholder: boolean;
  artStyle: PlaceholderArtStyle;
  accentTone: 'silver' | 'amber' | 'slate';
  durationLabel?: string;
  durationLabelAr?: string;
  aspectRatio?: '16:9' | '4:3' | '3:4';
  toolsUsed?: string[];
  updatedAt: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  deliverables: string[];
  deliverablesAr: string[];
  icon: 'video' | 'design' | 'poster' | 'film' | 'social' | 'thumbnail';
  displayOrder: number;
}

export interface SkillItem {
  id: string;
  name: string;
  nameAr?: string;
  group: 'Software Suite' | 'Creative Discipline';
  shortNote: string;
  shortNoteAr?: string;
  tag: string;
  displayOrder: number;
}

export interface ShowreelConfig {
  title: string;
  titleAr?: string;
  subtitle: string;
  subtitleAr?: string;
  videoUrl: string;
  posterUrl: string;
  durationLabel: string;
  durationLabelAr?: string;
  note: string;
  noteAr?: string;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface ContactInfo {
  email: string;
  whatsappNumber: string;
  locationLabel: string;
  locationLabelAr?: string;
  availabilityLabel: string;
  availabilityLabelAr?: string;
  defaultCurrency?: SupportedCurrency;
  socials: SocialLink[];
}

export interface AboutContent {
  headline: string;
  headlineAr?: string;
  leadParagraph: string;
  leadParagraphAr?: string;
  storyParagraph: string;
  storyParagraphAr?: string;
  portraitUrl: string;
  age: number;
  nationality: string;
  nationalityAr?: string;
  location?: string;
  locationAr?: string;
  roles: string[];
  rolesAr?: string[];
}

export interface StoryScene {
  id: string;
  order: number;
  kicker: string;
  kickerAr: string;
  title: string;
  titleAr: string;
  caption: string;
  captionAr: string;
  artworkUrl?: string;
}

export interface PortfolioState {
  profile: {
    name: string;
    nameAr?: string;
    brand: string;
    brandAr?: string;
    title: string;
    titleAr?: string;
    heroHeadline: string;
    heroHeadlineAr?: string;
    heroSubheadline: string;
    heroSubheadlineAr?: string;
    heroBackgroundUrl?: string;
    logoUrl?: string;
    miniGameEnabled?: boolean;
  };
  services?: ServiceItem[];
  storyScenes?: StoryScene[];
  about: AboutContent;
  showreel: ShowreelConfig;
  skills: SkillItem[];
  contact: ContactInfo;
  projects: PortfolioProject[];
  updatedAt: string;
}

export const SUPPORTED_CURRENCIES = ['EGP', 'USD', 'EUR', 'SAR', 'AED', 'GBP'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export interface ContactSubmissionInput {
  name: string;
  email: string;
  projectType: string;
  budgetRange?: string;
  budgetAmount?: string;
  currency?: SupportedCurrency;
  discussBudget?: boolean;
  deadline?: string;
  referenceLinks?: string;
  message: string;
}

export interface ContactSubmissionRecord extends ContactSubmissionInput {
  id: string;
  createdAt: string;
  forwarded: boolean;
}

export type BackendMode = 'supabase' | 'server' | 'static';

export interface AdminStatus {
  mode: BackendMode;
  adminConfigured: boolean;
  usesEnvCredentials: boolean;
  authenticated: boolean;
  adminEmail?: string;
  gaMeasurementId?: string;
  formspreeConfigured?: boolean;
}
