#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const checkDist = process.argv.includes('--check-dist');

/**
 * Centralized list of prohibited real-world AI brands, commercial model names,
 * and former game title references in player-facing content.
 */
const FORBIDDEN_BRAND_PATTERNS = [
  /\bAI\s+Factory\s+Simulator\b/i,
  /\bAI\s+Factory\b/i,
  /Xưởng\s+AI/i,
  /\bOpenAI\b/i,
  /\bAnthropic\b/i,
  /\bGoogle\s+DeepMind\b/i,
  /\bGoogle\s+Gemini\b/i,
  /\bGoogle\s+Cloud\s+Vertex\b/i,
  /\bChatGPT\b/i,
  /\bGPT-\d/i,
  /\bClaude\b/i,
  /\bGemini\b/i,
  /\bGemma\b/i,
  /\bDeepSeek\b/i,
  /\bGrok\b/i,
  /\bMistral\b/i,
  /\bCodestral\b/i,
  /\bDevstral\b/i,
  /\bPixtral\b/i,
  /\bAlibaba\b/i,
  /\bDashScope\b/i,
  /\bQwen\b/i,
  /\bQwQ\b/i,
  /\bMoonshot\b/i,
  /\bKimi\b/i,
  /\bZhipu\b/i,
  /\bBigModel\b/i,
  /\bGLM-\d/i,
  /\bMiniMax\b/i,
  /\bABAB\b/i,
  /\bLlama\b/i,
  /\bCohere\b/i,
  /\bOpenRouter\b/i,
  /\bMicrosoft\s+Research\b/i,
  /\bPhi-4\b/i,
  /\bAmazon\s+Nova\b/i,
  /\bAWS\s+Bedrock\b/i,
  /\bAzure\s+AI\s+Foundry\b/i,
];

/**
 * Raw internal vendor/model IDs that must NEVER appear directly in player-facing JSX.
 */
const RAW_MODEL_ID_PATTERN =
  /\b(openai|anthropic|google|deepseek|xai|mistral|qwen|kimi|glm|minimax|meta|cohere|microsoft|amazon)\/[a-z0-9._-]+\b/i;

const RAW_JSX_ID_LEAK_PATTERN =
  /(?<!=)\{(proj|project|ag|team|p|entry|rec|dec|pendingConfirmation\.estimatedResources|prop\.estimatedResources)\.(mainModelId|selectedModelId|modelId|providerId|accountId)\s*\}|(?<!=)\{selectedModelId\s*(\|\||\}|\?)/;

const TARGET_FILES_AND_DIRS = [
  'index.html',
  'src/i18n/en.ts',
  'src/i18n/vi.ts',
  'src/i18n/ui.ts',
  'src/i18n/locales',
  'src/core/guide',
  'src/data/worldProgression.ts',
  'src/core/academy/mediaCatalog.ts',
  'src/core/academy/curriculum.ts',
  'src/core/academy/curricula',
  'src/core/audio/audioManifest.ts',
  'src/core/desktop/desktopInteractionPolicy.ts',
  'src/components',
  'public/academy',
];

const EXEMPT_FILES = new Set([
  'src/components/visuals/ProviderEmblem.tsx',
  'src/components/visuals/InteractiveAiLabs.tsx', // uses internal model IDs as lookup keys, renders ModelSpecCard
  'src/components/StudioProjectsPanel.tsx', // checked for JSX raw leaks; contains no real-brand strings
]);

function walkFiles(relPath, out = []) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return out;
  const stat = fs.statSync(full);
  if (stat.isFile()) {
    out.push(relPath.replace(/\\/g, '/'));
    return out;
  }
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
    walkFiles(path.join(relPath, entry.name), out);
  }
  return out;
}

const violations = [];

for (const target of TARGET_FILES_AND_DIRS) {
  for (const rel of walkFiles(target)) {
    if (!/\.(ts|tsx|html|json|vtt)$/i.test(rel)) continue;
    const full = path.join(ROOT, rel);
    const content = fs.readFileSync(full, 'utf8');
    const lines = content.split(/\r?\n/);

    lines.forEach((line, idx) => {
      // Exempt lines explicitly formatting selectedModelId via getModelDisplayName
      if (rel.endsWith('.tsx') && /getModelDisplayName\(selectedModelId/.test(line)) {
        return;
      }

      // Check raw JSX ID leaks in all .tsx files
      if (rel.endsWith('.tsx') && RAW_JSX_ID_LEAK_PATTERN.test(line)) {
        violations.push(`${rel}:${idx + 1} [RAW_ID_JSX_LEAK] ${line.trim()}`);
      }

      if (EXEMPT_FILES.has(rel)) return;
      // Exempt internal VERIFIED_MEDIA_CATALOG.* key references
      if (line.includes('VERIFIED_MEDIA_CATALOG.')) return;
      // Exempt internal router/default fallback IDs in non-UI logic
      if (rel.endsWith('.tsx') && (
        /^\s*(return\s+)?['"][a-z0-9_]+\/[a-z0-9._-]+['"]/.test(line) ||
        /useState<string>\(['"]openai['"]\)/.test(line) ||
        /\?\?\s*['"]openai\/gpt-4\.1-mini['"]/.test(line)
      )) {
        return;
      }
      // Exempt lines using getModelDisplayName(selectedModelId, ...)
      if (rel.endsWith('.tsx') && /getModelDisplayName\(selectedModelId/.test(line)) {
        return;
      }

      for (const pat of FORBIDDEN_BRAND_PATTERNS) {
        if (pat.test(line)) {
          violations.push(`${rel}:${idx + 1} [FORBIDDEN_BRAND ${pat}] ${line.trim()}`);
        }
      }
      if (RAW_MODEL_ID_PATTERN.test(line) && !rel.endsWith('.tsx')) {
        violations.push(`${rel}:${idx + 1} [RAW_MODEL_ID] ${line.trim()}`);
      }
    });
  }
}

// Verify package.json player-facing metadata
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
for (const field of ['productName', 'description', 'author']) {
  for (const pat of FORBIDDEN_BRAND_PATTERNS) {
    if (pat.test(String(pkg[field] ?? ''))) {
      violations.push(`package.json:${field} [FORBIDDEN_BRAND] ${pkg[field]}`);
    }
  }
}

// Verify all providers & developers have matching emblems in ProviderEmblem.tsx
const emblemSrc = fs.readFileSync(
  path.join(ROOT, 'src/components/visuals/ProviderEmblem.tsx'),
  'utf8'
);
const providersSrc = fs.readFileSync(
  path.join(ROOT, 'src/core/ai/providers.ts'),
  'utf8'
);
const providerRegistrySection = providersSrc.slice(
  providersSrc.indexOf('export const PROVIDER_REGISTRY'),
  providersSrc.indexOf('export const PROVIDER_LIST')
);
const providerIds = [...providerRegistrySection.matchAll(/^\s{2}([a-z_]+):\s*\{\s*\r?\n\s*id:\s*'\1'/gm)].map(
  (m) => m[1]
);
for (const pid of providerIds) {
  if (!emblemSrc.includes(`${pid}:`)) {
    violations.push(`ProviderEmblem.tsx: missing emblem style for provider "${pid}"`);
  }
}

if (checkDist) {
  const candidateDistDirs = ['dist', 'dist-demo'].filter((d) =>
    fs.existsSync(path.join(ROOT, d))
  );
  if (candidateDistDirs.length === 0) {
    violations.push('Neither dist/ nor dist-demo/ exists (run npm run build first)');
  } else {
    for (const relDir of candidateDistDirs) {
      const absDist = path.join(ROOT, relDir);
      if (fs.existsSync(path.join(absDist, 'assets', 'aistudio'))) {
        violations.push(`${relDir}/assets/aistudio still exists in production bundle!`);
      }
      for (const rel of walkFiles(relDir)) {
        if (!/\.(html|json|vtt)$/i.test(rel)) continue;
        const lines = fs.readFileSync(path.join(ROOT, rel), 'utf8').split(/\r?\n/);
        lines.forEach((line, idx) => {
          for (const pat of FORBIDDEN_BRAND_PATTERNS) {
            if (pat.test(line)) {
              violations.push(`${rel}:${idx + 1} [DIST_FORBIDDEN_BRAND ${pat}] ${line.trim()}`);
            }
          }
        });
      }
    }
  }
}

if (violations.length > 0) {
  console.error(`BRANDING AUDIT FAILED (${violations.length} violation(s)):`);
  for (const v of violations) console.error(' -', v);
  process.exit(1);
} else {
  console.log(
    `BRANDING AUDIT PASSED (providers checked: ${providerIds.length}, checkDist: ${checkDist}).`
  );
}
