import { Component, type ErrorInfo, type ReactNode } from 'react';
import { clearGameState } from '../engine/storage';
import { isVietnameseLocale, normalizeLocale } from '../i18n';
import type { SupportedLocale } from '../i18n/types';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

function detectSavedLocale(): SupportedLocale {
  try {
    const rawSettings = window.localStorage.getItem('ai_factory_app_settings_v1');
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings) as { locale?: string };
      if (parsed?.locale) return normalizeLocale(parsed.locale, 'en-US');
    }
    const raw = window.localStorage.getItem('ivcs_life_sim_save_v2');
    if (raw) {
      const parsed = JSON.parse(raw) as { locale?: string };
      if (parsed?.locale) return normalizeLocale(parsed.locale, 'en-US');
    }
    return normalizeLocale(navigator.language || 'en-US', 'en-US');
  } catch {
    return 'en-US';
  }
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected runtime error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Vibe Code Simulator ErrorBoundary:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    clearGameState();
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isVi = isVietnameseLocale(detectSavedLocale());

    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          background: 'var(--surface-app, #F3E9D4)',
          color: 'var(--text-primary, #3A2B1D)',
        }}
      >
        <div
          style={{
            maxWidth: 520,
            width: '100%',
            background: 'var(--surface-panel, #FAF3E3)',
            border: '1px solid var(--border-default, #CBB38B)',
            borderRadius: 16,
            padding: 24,
            boxShadow: 'var(--shadow-modal, 0 16px 38px rgba(68, 48, 26, 0.18))',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: 'var(--text-primary, #3A2B1D)' }}>
            {isVi
              ? 'Vibe Code Simulator gặp sự cố hiển thị'
              : 'Vibe Code Simulator Encountered an Unexpected Error'}
          </h2>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: 'var(--text-secondary, #624D38)' }}>
            {isVi
              ? 'Ứng dụng đã ghi nhận lỗi và bảo toàn dữ liệu lưu trữ của bạn. Bạn có thể tải lại cửa sổ ngay hoặc đặt lại bản lưu nếu tệp dữ liệu bị hỏng.'
              : 'The app caught an unexpected error while keeping your saved progress intact. Reload the window to continue, or reset your local save if the save data is corrupted.'}
          </p>
          <div
            className="mono allow-select"
            data-selectable="true"
            style={{
              background: 'var(--status-danger-bg, #F7DFDC)',
              border: '1px solid var(--status-danger-border, #E0ABA4)',
              color: 'var(--status-danger-text, #9B2C24)',
              padding: '8px 10px',
              borderRadius: 8,
              fontSize: 12,
              wordBreak: 'break-word',
            }}
          >
            {this.state.errorMessage}
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={this.handleReload}
            >
              {isVi ? 'Tải lại Ứng dụng' : 'Reload App'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={this.handleResetAndReload}
            >
              {isVi ? 'Đặt lại Bản lưu An toàn' : 'Safe Reset Save'}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
