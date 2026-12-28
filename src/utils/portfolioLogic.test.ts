import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppUrl,
  countByCategory,
  extractVideoEmbedUrl,
  filterProjects,
  formatTimecode,
  hydratePortfolioState,
  pickLocalized,
  reorderProjects,
  sanitizeSafeUrl,
  validateContactInput,
  validateProjectDraft,
} from './portfolioLogic';
import { DEFAULT_PORTFOLIO_STATE } from '../data/seedData';

test('filterProjects hides unpublished entries on public view and filters by category', () => {
  const sample = [
    ...DEFAULT_PORTFOLIO_STATE.projects.slice(0, 2),
    {
      ...DEFAULT_PORTFOLIO_STATE.projects[2],
      id: 'draft-1',
      published: false,
      category: 'Video Editing' as const,
    },
  ];
  const publicAll = filterProjects(sample, 'All Work', false);
  assert.equal(publicAll.length, 2);

  const adminAll = filterProjects(sample, 'All Work', true);
  assert.equal(adminAll.length, 3);

  const videoOnly = filterProjects(sample, 'Video Editing', false);
  assert.equal(videoOnly.length, 1);
  assert.equal(videoOnly[0].id, 'demo-proj-02');

  const postersOnly = filterProjects(sample, 'Movie Posters', false);
  assert.equal(postersOnly.length, 1);
  assert.equal(postersOnly[0].id, 'demo-proj-01');
});

test('reorderProjects swaps adjacent projects and normalizes displayOrder', () => {
  const base = DEFAULT_PORTFOLIO_STATE.projects.slice(0, 3);
  const movedUp = reorderProjects(base, base[1].id, 'up');
  assert.equal(movedUp[0].id, base[1].id);
  assert.equal(movedUp[1].id, base[0].id);
  assert.deepEqual(
    movedUp.map((p) => p.displayOrder),
    [1, 2, 3]
  );

  const movedPastTop = reorderProjects(base, base[0].id, 'up');
  assert.equal(movedPastTop[0].id, base[0].id);
});

test('countByCategory tracks published vs all items including Movie Posters', () => {
  const sample = [
    ...DEFAULT_PORTFOLIO_STATE.projects.slice(0, 2),
    {
      ...DEFAULT_PORTFOLIO_STATE.projects[4],
      published: false,
    },
  ];
  const pubCounts = countByCategory(sample, false);
  assert.equal(pubCounts['All Work'], 2);
  assert.equal(pubCounts['Movie Posters'], 1);
  assert.equal(pubCounts['Thumbnails'], 0);

  const allCounts = countByCategory(sample, true);
  assert.equal(allCounts['All Work'], 3);
  assert.equal(allCounts['Thumbnails'], 1);
});

test('pickLocalized selects Arabic when present and falls back cleanly to English', () => {
  assert.equal(pickLocalized('en', 'Hello', 'مرحباً'), 'Hello');
  assert.equal(pickLocalized('ar', 'Hello', 'مرحباً'), 'مرحباً');
  assert.equal(pickLocalized('ar', 'Hello', ''), 'Hello');
  assert.equal(pickLocalized('ar', 'Hello', undefined), 'Hello');
});

test('hydratePortfolioState merges missing bilingual fields safely', () => {
  const merged = hydratePortfolioState(
    {
      profile: {
        name: 'Custom Name',
        brand: 'The Editing Universe',
        title: 'Editor',
        heroHeadline: 'Headline',
        heroSubheadline: 'Sub',
      },
    },
    DEFAULT_PORTFOLIO_STATE
  );
  assert.equal(merged.profile.name, 'Custom Name');
  assert.equal(merged.profile.logoUrl, DEFAULT_PORTFOLIO_STATE.profile.logoUrl);
  assert.equal(merged.services?.length, 6);
});

test('sanitizeSafeUrl blocks unsafe schemes and protocol-relative URLs', () => {
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeSafeUrl('//evil.example.com/x.png'), '');
  assert.equal(sanitizeSafeUrl('/assets/local.png'), '/assets/local.png');
  assert.equal(sanitizeSafeUrl('https://example.com/video.mp4'), 'https://example.com/video.mp4');
  assert.equal(sanitizeSafeUrl('mailto:samirehab96@gmail.com'), 'mailto:samirehab96@gmail.com');
});

test('extractVideoEmbedUrl handles YouTube, Vimeo, direct MP4, and invalid URLs', () => {
  const yt = extractVideoEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt.kind, 'iframe');
  assert.equal(
    yt.url,
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1'
  );

  const vm = extractVideoEmbedUrl('https://vimeo.com/123456789');
  assert.equal(vm.kind, 'iframe');
  assert.equal(vm.url, 'https://player.vimeo.com/video/123456789');

  const mp4 = extractVideoEmbedUrl('/uploads/reel.mp4');
  assert.equal(mp4.kind, 'direct');
  assert.equal(mp4.url, '/uploads/reel.mp4');

  const bad = extractVideoEmbedUrl('javascript:evil()');
  assert.equal(bad.kind, 'none');
});

test('buildWhatsAppUrl returns clean wa.me link or null when empty', () => {
  assert.equal(buildWhatsAppUrl(''), null);
  assert.equal(buildWhatsAppUrl('123'), null);
  assert.equal(
    buildWhatsAppUrl('+20 100 555 1234', 'Hello Samir'),
    'https://wa.me/201005551234?text=Hello%20Samir'
  );
});

test('formatTimecode produces 24fps SMPTE format', () => {
  assert.equal(formatTimecode(0), '00:00:00:00');
  assert.equal(formatTimecode(65.5, 24), '00:01:05:12');
  assert.equal(formatTimecode(3661, 24), '01:01:01:00');
});

test('validateContactInput enforces required fields and optional flexible budget rules', () => {
  const invalidEn = validateContactInput(
    {
      name: 'A',
      email: 'not-an-email',
      projectType: '',
      budgetAmount: 'abc',
      referenceLinks: 'not-a-url',
      message: 'Too short',
    },
    'en'
  );
  assert.equal(invalidEn.valid, false);
  assert.ok(invalidEn.errors.name?.includes('Please'));
  assert.ok(invalidEn.errors.budgetAmount);
  assert.ok(invalidEn.errors.referenceLinks);

  const invalidAr = validateContactInput(
    {
      name: 'A',
      email: 'not-an-email',
      projectType: '',
      message: 'قصير',
    },
    'ar'
  );
  assert.equal(invalidAr.valid, false);
  assert.ok(invalidAr.errors.name?.includes('من فضلك'));

  const validNoBudget = validateContactInput({
    name: 'Alex Morgan',
    email: 'alex@studio.example',
    projectType: 'Video Editing',
    discussBudget: true,
    message: 'Looking for an editor for our monthly documentary channel.',
  });
  assert.equal(validNoBudget.valid, true);
  assert.deepEqual(validNoBudget.errors, {});

  const validCustomBudget = validateContactInput({
    name: 'Omar Hassan',
    email: 'omar@channel.example',
    projectType: 'Movie Posters',
    currency: 'EGP',
    budgetAmount: '3500',
    referenceLinks: 'https://example.com/ref',
    message: 'Need a movie poster and thumbnail concept for an upcoming release.',
  });
  assert.equal(validCustomBudget.valid, true);
  assert.deepEqual(validCustomBudget.errors, {});
});

test('validateProjectDraft catches missing title and unsafe URLs', () => {
  const bad = validateProjectDraft({
    title: '',
    category: 'Movie Posters',
    shortDescription: 'short',
    details: '',
    thumbnailUrl: 'javascript:alert(1)',
    mediaUrl: '',
    mediaType: 'video',
    externalUrl: 'data:text/html,hi',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.title);
  assert.ok(bad.errors.shortDescription);
  assert.ok(bad.errors.thumbnailUrl);
  assert.ok(bad.errors.externalUrl);
});
