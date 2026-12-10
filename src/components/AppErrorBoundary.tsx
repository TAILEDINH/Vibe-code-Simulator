import { Component, type ErrorInfo, type ReactNode } from 'react';
import { clearGameState } from '../engine/storage';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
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
    console.error('AI Factory Simulator ErrorBoundary:', error, info);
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

    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          background: 'linear-gradient(160deg, #e9e2d5 0%, #c7d2c1 100%)',
          color: '#333d4b',
        }}
      >
        <div
          style={{
            maxWidth: 520,
            width: '100%',
            background: '#fcfaf5',
            border: '2px solid #333d4b',
            borderRadius: 16,
            padding: 24,
            boxShadow: '0 12px 30px rgba(36, 44, 55, 0.16)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
            AI Factory Simulator gặp sự cố hiển thị / Unexpected Error
          </h2>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: '#546070' }}>
            Ứng dụng đã ghi nhận lỗi và bảo toàn dữ liệu lưu trữ của bạn. Bạn có thể
            tải lại cửa sổ ngay hoặc đặt lại bản lưu nếu tệp dữ liệu bị hỏng.
          </p>
          <div
            className="mono"
            style={{
              background: '#fbe9e7',
              color: '#8f291e',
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
              Tải lại Ứng dụng / Reload App
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={this.handleResetAndReload}
            >
              Đặt lại Bản lưu An toàn / Safe Reset
            </button>
          </div>
        </div>
      </div>
    );
  }
}
