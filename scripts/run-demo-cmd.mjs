import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const binDir = path.join(projectRoot, 'node_modules', '.bin');

const mode = process.argv[2];
const extraArgs = process.argv.slice(3);
const env = {
  ...process.env,
  VITE_APP_EDITION: 'demo',
};

function runBin(binName, args) {
  const isWin = process.platform === 'win32';
  const localBin = path.join(binDir, isWin ? `${binName}.cmd` : binName);
  if (fs.existsSync(localBin)) {
    const res = spawnSync(localBin, args, {
      stdio: 'inherit',
      cwd: projectRoot,
      shell: isWin,
      env,
    });
    return res.status ?? 1;
  }
  const res = spawnSync('npx', [binName, ...args], {
    stdio: 'inherit',
    cwd: projectRoot,
    shell: isWin,
    env,
  });
  return res.status ?? 1;
}

if (mode === 'dev') {
  process.exit(runBin('vite', extraArgs));
} else if (mode === 'preview') {
  process.exit(runBin('vite', ['preview', ...extraArgs]));
} else if (mode === 'build') {
  const tscStatus = runBin('tsc', ['-b']);
  if (tscStatus !== 0) process.exit(tscStatus);
  process.exit(runBin('vite', ['build', ...extraArgs]));
} else if (mode === 'tauri-dev') {
  process.exit(
    runBin('tauri', ['dev', '--config', 'src-tauri/tauri.demo.conf.json', ...extraArgs])
  );
} else if (mode === 'tauri-build') {
  process.exit(
    runBin('tauri', ['build', '--config', 'src-tauri/tauri.demo.conf.json', ...extraArgs])
  );
} else {
  console.error(
    'Usage: node scripts/run-demo-cmd.mjs <dev|preview|build|tauri-dev|tauri-build> [...args]'
  );
  process.exit(1);
}
