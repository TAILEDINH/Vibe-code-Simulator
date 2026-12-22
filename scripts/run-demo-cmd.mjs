import { spawnSync } from 'node:child_process';

const mode = process.argv[2];
const env = {
  ...process.env,
  VITE_APP_EDITION: 'demo',
};

function run(cmd, args) {
  const res = spawnSync(cmd, args, {
    stdio: 'inherit',
    shell: true,
    env,
  });
  process.exit(res.status ?? 1);
}

if (mode === 'build') {
  run('npm', ['run', 'build']);
} else if (mode === 'tauri-dev') {
  run('npx', ['tauri', 'dev', '--config', 'src-tauri/tauri.demo.conf.json']);
} else if (mode === 'tauri-build') {
  run('npx', ['tauri', 'build', '--config', 'src-tauri/tauri.demo.conf.json']);
} else {
  console.error('Usage: node scripts/run-demo-cmd.mjs <build|tauri-dev|tauri-build>');
  process.exit(1);
}
