import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/be-vietnam-pro/800.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import App from './App';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { installDesktopInteractionPolicy } from './core/desktop/desktopInteractionPolicy';
import { initDesktopPlatform, revealDesktopWindow } from './platform';
import { isTauriRuntime } from './platform/tauriAdapter';
import './index.css';

async function bootstrap() {
  await initDesktopPlatform();
  installDesktopInteractionPolicy();

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </StrictMode>
  );

  void revealDesktopWindow();

  if (isTauriRuntime()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const isAudit = await invoke<boolean>('tauri_get_audit_mode');
      if (isAudit) {
        const { runTauriProductionAudit } = await import('./platform/tauriAudit');
        void runTauriProductionAudit();
      }
    } catch {
      // Non-fatal outside audit mode
    }
  }
}

void bootstrap();
