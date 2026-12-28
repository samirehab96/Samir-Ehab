import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { DEFAULT_PORTFOLIO_STATE } from './src/data/seedData';
import { hydratePortfolioState } from './src/utils/portfolioLogic';
import type { ContactSubmissionRecord, PortfolioState } from './src/types/portfolio';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const PORTFOLIO_FILE = path.resolve(DATA_DIR, 'portfolio.json');
const MESSAGES_FILE = path.resolve(DATA_DIR, 'messages.json');
const ADMIN_CRED_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Active Bearer sessions kept strictly in server memory
interface SessionEntry {
  email: string;
  expiresAt: number;
}
const activeSessions = new Map<string, SessionEntry>();
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// Simple in-memory rate limiting for login & contact endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

function safeReadJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function atomicWriteJson(filePath: string, value: unknown): void {
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(value, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, storedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHashHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

interface StoredAdminCred {
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
}

function getEnvAdminCredentials(): { email: string; password: string } | null {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (!envPass) return null;
  const envEmail = (process.env.ADMIN_EMAIL?.trim() || 'samirehab96@gmail.com').toLowerCase();
  return { email: envEmail, password: envPass };
}

function getStoredAdminCred(): StoredAdminCred | null {
  const parsed = safeReadJson<StoredAdminCred | null>(ADMIN_CRED_FILE, null);
  if (!parsed || !parsed.email || !parsed.salt || !parsed.hash) return null;
  return parsed;
}

function loadPortfolioState(): PortfolioState {
  const existing = safeReadJson<Partial<PortfolioState> | null>(PORTFOLIO_FILE, null);
  if (!existing) {
    atomicWriteJson(PORTFOLIO_FILE, DEFAULT_PORTFOLIO_STATE);
    return DEFAULT_PORTFOLIO_STATE;
  }
  return hydratePortfolioState(existing, DEFAULT_PORTFOLIO_STATE);
}

function loadMessages(): ContactSubmissionRecord[] {
  return safeReadJson<ContactSubmissionRecord[]>(MESSAGES_FILE, []);
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function getSessionFromReq(req: Request): SessionEntry | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  const entry = activeSessions.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    activeSessions.delete(token);
    return null;
  }
  return entry;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const session = getSessionFromReq(req);
  if (!session) {
    res.status(401).json({ ok: false, error: 'Authentication required.' });
    return;
  }
  next();
}

function createSession(email: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, {
    email,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

// Validation Schemas
const safeUrlField = z
  .string()
  .max(500)
  .refine(
    (val) => {
      const trimmed = val.trim();
      if (!trimmed) return true;
      if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
      try {
        const u = new URL(trimmed);
        return u.protocol === 'https:' || u.protocol === 'http:' || u.protocol === 'mailto:';
      } catch {
        return false;
      }
    },
    { message: 'URL must use https://, http://, mailto:, or a local / path.' }
  );

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  projectType: z.string().trim().min(2).max(100),
  budgetRange: z.string().trim().max(120).optional(),
  budgetAmount: z.string().trim().max(40).optional(),
  currency: z.enum(['EGP', 'USD', 'EUR', 'SAR', 'AED', 'GBP']).optional(),
  discussBudget: z.boolean().optional(),
  deadline: z.string().trim().max(120).optional(),
  referenceLinks: z.string().trim().max(600).optional(),
  message: z.string().trim().min(15).max(3000),
});

const authSchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(8).max(128),
});

const projectSchema = z.object({
  id: z.string().trim().min(1).max(100),
  title: z.string().trim().min(2).max(160),
  titleAr: z.string().trim().max(160).optional(),
  category: z.enum([
    'Video Editing',
    'Graphic Design',
    'Movie Posters',
    'Film Content',
    'Thumbnails',
    'Creative Experiments',
  ]),
  shortDescription: z.string().trim().max(400),
  shortDescriptionAr: z.string().trim().max(400).optional(),
  details: z.string().trim().max(4000),
  detailsAr: z.string().trim().max(4000).optional(),
  thumbnailUrl: safeUrlField,
  mediaUrl: safeUrlField,
  mediaType: z.enum(['image', 'video']),
  externalUrl: safeUrlField,
  displayOrder: z.number().int().min(1).max(10000),
  published: z.boolean(),
  isPlaceholder: z.boolean(),
  artStyle: z.enum([
    'cinema-frame',
    'timeline-edit',
    'poster-grid',
    'thumbnail-pair',
    'film-reel',
    'grade-scope',
  ]),
  accentTone: z.enum(['silver', 'amber', 'slate']),
  durationLabel: z.string().trim().max(80).optional(),
  durationLabelAr: z.string().trim().max(80).optional(),
  aspectRatio: z.enum(['16:9', '4:3', '3:4']).optional(),
  toolsUsed: z.array(z.string().trim().max(80)).max(12).optional(),
  updatedAt: z.string().max(80),
});

const serviceSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(120),
  titleAr: z.string().trim().max(120),
  description: z.string().trim().max(600),
  descriptionAr: z.string().trim().max(600),
  deliverables: z.array(z.string().trim().max(140)).max(8),
  deliverablesAr: z.array(z.string().trim().max(140)).max(8),
  icon: z.enum(['video', 'design', 'poster', 'film', 'social', 'thumbnail']),
  displayOrder: z.number().int().min(1).max(50),
});

const storySceneSchema = z.object({
  id: z.string().trim().min(1).max(80),
  order: z.number().int().min(1).max(12),
  kicker: z.string().trim().max(120),
  kickerAr: z.string().trim().max(120),
  title: z.string().trim().min(1).max(120),
  titleAr: z.string().trim().max(120),
  caption: z.string().trim().max(600),
  captionAr: z.string().trim().max(600),
  artworkUrl: safeUrlField.optional(),
});

const portfolioStateSchema = z.object({
  profile: z.object({
    name: z.string().trim().min(2).max(100),
    nameAr: z.string().trim().max(100).optional(),
    brand: z.string().trim().min(2).max(120),
    brandAr: z.string().trim().max(120).optional(),
    title: z.string().trim().min(2).max(140),
    titleAr: z.string().trim().max(140).optional(),
    heroHeadline: z.string().trim().min(2).max(180),
    heroHeadlineAr: z.string().trim().max(180).optional(),
    heroSubheadline: z.string().trim().min(2).max(320),
    heroSubheadlineAr: z.string().trim().max(320).optional(),
    heroBackgroundUrl: safeUrlField.optional(),
    logoUrl: safeUrlField.optional(),
    miniGameEnabled: z.boolean().optional(),
  }),
  services: z.array(serviceSchema).max(12).optional(),
  storyScenes: z.array(storySceneSchema).max(10).optional(),
  about: z.object({
    headline: z.string().trim().min(2).max(200),
    headlineAr: z.string().trim().max(200).optional(),
    leadParagraph: z.string().trim().min(2).max(1200),
    leadParagraphAr: z.string().trim().max(1200).optional(),
    storyParagraph: z.string().trim().max(2400),
    storyParagraphAr: z.string().trim().max(2400).optional(),
    portraitUrl: safeUrlField,
    age: z.number().int().min(13).max(120),
    nationality: z.string().trim().min(2).max(80),
    nationalityAr: z.string().trim().max(80).optional(),
    location: z.string().trim().max(100).optional(),
    locationAr: z.string().trim().max(100).optional(),
    roles: z.array(z.string().trim().max(80)).max(8),
    rolesAr: z.array(z.string().trim().max(80)).max(8).optional(),
  }),
  showreel: z.object({
    title: z.string().trim().min(2).max(160),
    titleAr: z.string().trim().max(160).optional(),
    subtitle: z.string().trim().max(320),
    subtitleAr: z.string().trim().max(320).optional(),
    videoUrl: safeUrlField,
    posterUrl: safeUrlField,
    durationLabel: z.string().trim().max(60),
    durationLabelAr: z.string().trim().max(60).optional(),
    note: z.string().trim().max(400),
    noteAr: z.string().trim().max(400).optional(),
  }),
  skills: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        name: z.string().trim().min(1).max(100),
        nameAr: z.string().trim().max(100).optional(),
        group: z.enum(['Software Suite', 'Creative Discipline']),
        shortNote: z.string().trim().max(280),
        shortNoteAr: z.string().trim().max(280).optional(),
        tag: z.string().trim().max(12),
        displayOrder: z.number().int().min(1).max(200),
      })
    )
    .max(40),
  contact: z.object({
    email: z.string().trim().email().max(200),
    whatsappNumber: z.string().trim().max(40),
    locationLabel: z.string().trim().max(140),
    locationLabelAr: z.string().trim().max(140).optional(),
    availabilityLabel: z.string().trim().max(200),
    availabilityLabelAr: z.string().trim().max(200).optional(),
    defaultCurrency: z.enum(['EGP', 'USD', 'EUR', 'SAR', 'AED', 'GBP']).optional(),
    socials: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(40),
          url: safeUrlField,
        })
      )
      .max(10),
  }),
  projects: z.array(projectSchema).max(100),
  updatedAt: z.string().max(80),
});

const ALLOWED_UPLOAD_MIMES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

const app = express();
app.set('trust proxy', 1);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '22mb' }));

// Serve uploaded portfolio assets safely with path confinement
app.get('/uploads/:filename', (req, res) => {
  const filename = path.basename(req.params.filename || '');
  if (!/^[a-f0-9-]+\.(png|jpg|webp|gif|mp4|webm)$/i.test(filename)) {
    res.status(404).end();
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});

// Public portfolio endpoint (strictly hides unpublished drafts)
app.get('/api/portfolio', (_req, res) => {
  const state = loadPortfolioState();
  res.json({
    state: {
      ...state,
      projects: state.projects
        .filter((p) => p.published)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    },
  });
});

// Contact form endpoint (real persistence + optional Resend email delivery)
app.post('/api/contact', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`contact:${ip}`, 8, 60_000 * 10)) {
    res.status(429).json({ ok: false, error: 'Too many requests. Please wait a few minutes.' });
    return;
  }

  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: 'Please check your form details and try again.',
    });
    return;
  }

  const record: ContactSubmissionRecord = {
    id: `INQ-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    ...parsed.data,
    createdAt: new Date().toISOString(),
    forwarded: false,
  };

  // Optional Resend email forwarding if configured in server environment
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const recipient = (
    process.env.CONTACT_RECIPIENT_EMAIL?.trim() || loadPortfolioState().contact.email
  ).trim();

  if (resendKey && recipient) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Portfolio Contact <onboarding@resend.dev>',
          to: [recipient],
          reply_to: record.email,
          subject: `[Portfolio Inquiry] ${record.projectType} — ${record.name}`,
          text: `Name: ${record.name}\nEmail: ${record.email}\nProject Type: ${record.projectType}\nBudget: ${record.budgetRange || (record.discussBudget ? 'Prefer to discuss later' : 'Not specified')}\nDeadline: ${record.deadline || 'Flexible'}\nReferences: ${record.referenceLinks || 'None'}\n\nMessage:\n${record.message}`,
        }),
      });
      if (resp.ok) {
        record.forwarded = true;
      }
    } catch {
      // Keep record stored locally in inbox even if email forwarding failed
    }
  }

  const messages = loadMessages();
  messages.unshift(record);
  atomicWriteJson(MESSAGES_FILE, messages.slice(0, 500));

  res.status(201).json({
    ok: true,
    id: record.id,
    forwarded: record.forwarded,
  });
});

// Admin status endpoint
app.get('/api/admin/status', (req, res) => {
  const envCred = getEnvAdminCredentials();
  const storedCred = getStoredAdminCred();
  const session = getSessionFromReq(req);

  res.json({
    mode: 'server',
    adminConfigured: Boolean(envCred || storedCred),
    usesEnvCredentials: Boolean(envCred),
    authenticated: Boolean(session),
    adminEmail: session?.email,
    gaMeasurementId: process.env.VITE_GA_MEASUREMENT_ID?.trim() || undefined,
    formspreeConfigured: Boolean(process.env.VITE_FORMSPREE_URL?.trim()),
  });
});

// One-time first-run owner setup (permanently locked once claimed or if env password is set)
app.post('/api/admin/setup', (req, res) => {
  const envCred = getEnvAdminCredentials();
  if (envCred || getStoredAdminCred()) {
    res.status(403).json({
      ok: false,
      error: 'Admin credentials are already configured. Please sign in.',
    });
    return;
  }

  const parsed = authSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: 'Provide a valid email address and a password of at least 8 characters.',
    });
    return;
  }

  const { salt, hash } = hashPassword(parsed.data.password);
  const cred: StoredAdminCred = {
    email: parsed.data.email.toLowerCase(),
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };
  atomicWriteJson(ADMIN_CRED_FILE, cred);

  const token = createSession(cred.email);
  res.status(201).json({ ok: true, token, email: cred.email });
});

// Admin sign-in endpoint
app.post('/api/admin/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`login:${ip}`, 12, 60_000 * 10)) {
    res.status(429).json({ ok: false, error: 'Too many login attempts. Please try again later.' });
    return;
  }

  const parsed = authSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Please enter a valid email and password.' });
    return;
  }

  const inputEmail = parsed.data.email.toLowerCase();
  const envCred = getEnvAdminCredentials();

  // Configured process.env password always overrides any claimed fallback hash
  if (envCred) {
    const emailOk = constantTimeStringMatch(inputEmail, envCred.email);
    const passOk = constantTimeStringMatch(parsed.data.password, envCred.password);
    if (!emailOk || !passOk) {
      res.status(401).json({ ok: false, error: 'Invalid admin credentials.' });
      return;
    }
    const token = createSession(envCred.email);
    res.json({ ok: true, token, email: envCred.email });
    return;
  }

  const stored = getStoredAdminCred();
  if (!stored) {
    res.status(403).json({
      ok: false,
      error: 'No admin account has been configured yet. Complete first-time setup first.',
    });
    return;
  }

  const emailOk = constantTimeStringMatch(inputEmail, stored.email.toLowerCase());
  const passOk = verifyPassword(parsed.data.password, stored.salt, stored.hash);
  if (!emailOk || !passOk) {
    res.status(401).json({ ok: false, error: 'Invalid admin credentials.' });
    return;
  }

  const token = createSession(stored.email);
  res.json({ ok: true, token, email: stored.email });
});

app.post('/api/admin/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) activeSessions.delete(token);
  res.json({ ok: true });
});

// Protected admin read (returns drafts + contact messages)
app.get('/api/admin/portfolio', requireAdmin, (_req, res) => {
  res.json({
    state: loadPortfolioState(),
    messages: loadMessages(),
  });
});

// Protected admin write
app.put('/api/admin/portfolio', requireAdmin, (req, res) => {
  const parsed = portfolioStateSchema.safeParse(req.body?.state);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: 'Invalid portfolio data format. Please check URLs and required fields.',
    });
    return;
  }

  const nextState: PortfolioState = {
    ...parsed.data,
    updatedAt: new Date().toISOString(),
  };
  atomicWriteJson(PORTFOLIO_FILE, nextState);
  res.json({ ok: true, state: nextState });
});

// Protected delete inquiry message
app.delete('/api/admin/messages/:id', requireAdmin, (req, res) => {
  const targetId = String(req.params.id || '');
  const existing = loadMessages();
  const next = existing.filter((m) => m.id !== targetId);
  if (next.length === existing.length) {
    res.status(404).json({ ok: false, error: 'Message not found.' });
    return;
  }
  atomicWriteJson(MESSAGES_FILE, next);
  res.json({ ok: true });
});

// Protected media upload
app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const mimeType = String(req.body?.mimeType || '').toLowerCase();
  const base64Data = String(req.body?.base64Data || '');
  const ext = ALLOWED_UPLOAD_MIMES[mimeType];

  if (!ext) {
    res.status(400).json({
      ok: false,
      error: 'Unsupported file type. Upload PNG, JPG, WebP, GIF, MP4, or WebM.',
    });
    return;
  }

  if (!base64Data) {
    res.status(400).json({ ok: false, error: 'Missing file payload.' });
    return;
  }

  const buffer = Buffer.from(base64Data, 'base64');
  if (buffer.length === 0 || buffer.length > 15 * 1024 * 1024) {
    res.status(400).json({ ok: false, error: 'File must be between 1 byte and 15 MB.' });
    return;
  }

  const fileName = `${crypto.randomBytes(12).toString('hex')}.${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, fileName);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ ok: false, error: 'Invalid target path.' });
    return;
  }

  fs.writeFileSync(targetPath, buffer);
  res.status(201).json({ ok: true, url: `/uploads/${fileName}` });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Editing Universe running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
