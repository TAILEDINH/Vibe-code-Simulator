/**
 * Deterministic verification for Priority 1/2 (Global Color System & Workshop Cards)
 * and Priority 3 (Visual Glossary 15-Video Catalog, Captions, Manifests & Posters).
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { CONCEPT_VISUAL_LIBRARY } from '../src/components/visuals/ConceptIllustrations';
import { GLOSSARY_VIDEO_CATALOG } from '../src/core/academy/glossaryVideoCatalog';

const ROOT = path.resolve(process.cwd());
const PUBLIC_DIR = path.join(ROOT, 'public');

function resolvePublicPath(rel: string): string {
  const clean = rel.replace(/^\.\//, '');
  return path.join(PUBLIC_DIR, clean);
}

console.log('=== Audit 1: All 15 Visual Glossary Entries Have Real MP4, VTTs, Manifest & Distinct Poster ===');
assert.equal(CONCEPT_VISUAL_LIBRARY.length, 15, 'Expected exactly 15 Visual Glossary entries');

const seenMp4 = new Set<string>();
const seenPosters = new Set<string>();

for (const meta of CONCEPT_VISUAL_LIBRARY) {
  const entry = GLOSSARY_VIDEO_CATALOG[meta.key];
  assert.ok(entry, `Missing GLOSSARY_VIDEO_CATALOG entry for ${meta.key}`);

  const mp4File = resolvePublicPath(entry.videoAsset.mp4Path);
  const metaFile = resolvePublicPath(entry.videoAsset.metaPath!);
  const enVttFile = resolvePublicPath(entry.videoAsset.subtitles.en);
  const viVttFile = resolvePublicPath(entry.videoAsset.subtitles.vi);
  const posterFile = resolvePublicPath(entry.posterPath);

  for (const [label, filePath] of [
    ['mp4', mp4File],
    ['meta.json', metaFile],
    ['en.vtt', enVttFile],
    ['vi.vtt', viVttFile],
    ['poster.png', posterFile],
  ] as const) {
    assert.ok(fs.existsSync(filePath), `Missing ${label} for ${meta.key}: ${filePath}`);
    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 100, `Empty/corrupt ${label} for ${meta.key}: ${stat.size} bytes`);
  }

  // Ensure every concept has its own unique video and unique poster file (zero duplicates like router_node vs load_balancing)
  assert.ok(!seenMp4.has(entry.videoAsset.mp4Path), `Duplicate MP4 path detected: ${entry.videoAsset.mp4Path}`);
  assert.ok(!seenPosters.has(entry.posterPath), `Duplicate poster path detected: ${entry.posterPath}`);
  seenMp4.add(entry.videoAsset.mp4Path);
  seenPosters.add(entry.posterPath);

  // Verify meta.json schema integrity
  const manifest = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
  assert.equal(manifest.aspectRatio, '16:9', `Expected 16:9 aspectRatio in ${metaFile}`);
  assert.ok(Array.isArray(manifest.chapters) && manifest.chapters.length >= 2, `Expected chapters in ${metaFile}`);
  assert.ok(Array.isArray(manifest.segments) && manifest.segments.length >= 4, `Expected word-timed segments in ${metaFile}`);
  for (const seg of manifest.segments) {
    assert.ok(seg.en?.text && Array.isArray(seg.en?.words) && seg.en.words.length > 0, `Invalid EN kinetic words in ${metaFile}`);
    assert.ok(seg.vi?.text && Array.isArray(seg.vi?.words) && seg.vi.words.length > 0, `Invalid VI kinetic words in ${metaFile}`);
  }
}

const masterStoryboardPath = path.join(PUBLIC_DIR, 'academy', 'glossary_storyboards.json');
assert.ok(fs.existsSync(masterStoryboardPath), 'Missing public/academy/glossary_storyboards.json');
const masterStoryboard = JSON.parse(fs.readFileSync(masterStoryboardPath, 'utf8'));
assert.equal(masterStoryboard.count, 15, 'Master glossary_storyboards.json must document all 15 entries');
console.log('✓ All 15 Visual Glossary entries verified (15 distinct MP4s, 15 distinct posters, 30 VTT tracks, 15 word-timed manifests).');

console.log('=== Audit 2: Global Color System & Zero Legacy Orange/Cream UI Regressions ===');
const cssContent = fs.readFileSync(path.join(ROOT, 'src', 'index.css'), 'utf8');
assert.ok(cssContent.includes('--action-primary: #16A34A'), 'Canonical green --action-primary missing in index.css');
assert.ok(!cssContent.includes('#FF7152'), 'Legacy coral #FF7152 still present in index.css');
assert.ok(!cssContent.includes('#ff7e61'), 'Legacy coral #ff7e61 still present in index.css');
assert.ok(!cssContent.includes('#f05b3a'), 'Legacy coral #f05b3a still present in index.css');

const auditedFiles = [
  'src/components/StudioInfraPanel.tsx',
  'src/components/ProductsScreen.tsx',
  'src/data/skills.ts',
  'src/components/visuals/ConceptIllustrations.tsx',
  'src/components/GlossaryVideoModal.tsx',
];
const forbiddenLegacyHexes = ['#fffaf0', '#fcfaf5', '#f6f2ea', '#fffbeb', '#eef2ff', '#f0fdfa', '#FF7152', '#ff7152'];
for (const rel of auditedFiles) {
  const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  for (const bad of forbiddenLegacyHexes) {
    assert.ok(!txt.includes(bad), `Forbidden legacy cream/orange color "${bad}" found in ${rel}`);
  }
}

const glossaryModalSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'GlossaryVideoModal.tsx'), 'utf8');
assert.ok(glossaryModalSrc.includes('AcademyVideoPlayer'), 'GlossaryVideoModal must use shared AcademyVideoPlayer');
assert.ok(!glossaryModalSrc.includes('<canvas'), 'GlossaryVideoModal must not fall back to generic HTML5 canvas loop');
console.log('✓ Global color system and shared video player audits passed with 0 legacy regressions.');
console.log('ALL GLOSSARY & COLOR SYSTEM AUDITS PASSED!');
