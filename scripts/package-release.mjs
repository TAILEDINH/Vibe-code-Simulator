import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const releaseDir = path.join(root, 'release');
const builtExe = path.join(root, 'src-tauri', 'target', 'release', 'vibe-code-simulator.exe');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

let gitCommit = 'unknown';
let gitBranch = 'unknown';
try {
  gitCommit = execSync('git rev-parse HEAD', { cwd: root }).toString().trim();
  gitBranch = execSync('git branch --show-current', { cwd: root }).toString().trim();
} catch {
  // Ignore if git metadata is unavailable
}

console.log('[release:win] Running clean Full Game Tauri v2 production build...');
const buildEnv = {
  ...process.env,
  VITE_APP_EDITION: 'full',
};
const res = spawnSync('npm', ['run', 'tauri:build'], {
  cwd: root,
  stdio: 'inherit',
  shell: true,
  env: buildEnv,
});
if (res.status !== 0) {
  process.exit(res.status ?? 1);
}

if (!fs.existsSync(builtExe)) {
  console.error(`[release:win] Expected executable not found: ${builtExe}`);
  process.exit(1);
}

// Replace release/ with exactly ONE authoritative Full Game Windows x64 package
try {
  if (fs.existsSync(releaseDir)) {
    fs.rmSync(releaseDir, { recursive: true, force: true });
  }
} catch (err) {
  console.error(
    `[release:win] FAILED to replace "${releaseDir}". Close any running "Vibe Code Simulator.exe" instance and re-run.`
  );
  console.error(err);
  process.exit(1);
}
fs.mkdirSync(releaseDir, { recursive: true });

const destExe = path.join(releaseDir, 'Vibe Code Simulator.exe');
fs.copyFileSync(builtExe, destExe);
const stat = fs.statSync(destExe);

const readmeContent = [
  'Vibe Code Simulator — Official Full Game (Windows x64 Release)',
  '==============================================================',
  '',
  `Version: ${pkg.version}`,
  `Edition: full (VITE_APP_EDITION=full)`,
  `Identifier: com.aifactory.simulator`,
  `Git Branch: ${gitBranch}`,
  `Git Commit: ${gitCommit}`,
  `Built At: ${new Date().toISOString()}`,
  `Executable: Vibe Code Simulator.exe (${stat.size} bytes)`,
  '',
  'How to Run:',
  '- Double-click "Vibe Code Simulator.exe" to launch directly (no installer or dev server required).',
  '- Requires Microsoft Edge WebView2 Evergreen Runtime (pre-installed on Windows 10/11).',
  '',
  'Save Data & Steam Auto-Cloud:',
  '- Save Location: %APPDATA%\\com.aifactory.simulator\\saves\\save_v2.json',
  '- Steamworks: Optional. Place Valve redistributable steam_api64.dll next to the executable',
  '  when distributing via Steam. Without it, the game runs cleanly in standalone offline mode.',
  '',
].join('\n');

fs.writeFileSync(path.join(releaseDir, 'README_RELEASE.txt'), readmeContent, 'utf8');
console.log(`[release:win] Canonical release ready at: ${destExe} (${stat.size} bytes)`);
