'use client';

import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    // In production Sentry is initialized via sentry.client.config.ts (auto-captures)
    // This provides a fallback log in development
    if (process.env.NODE_ENV !== 'production') {
      console.error('[ErrorBoundary]', error, info.componentStack);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div
            className="min-h-screen flex items-center justify-center p-8"
            style={{ background: 'var(--color-bg)' }}
          >
            <div
              className="max-w-md w-full rounded-lg p-8 text-center"
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
              }}
            >
              <p
                className="text-lg font-semibold mb-2"
                style={{ color: 'var(--color-text-primary)' }}
              >
                Something went wrong
              </p>
              <p className="text-sm mb-6" style={{ color: 'var(--color-text-secondary)' }}>
                An unexpected error occurred. Please refresh the page to continue.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="btn-primary px-6 py-2 text-sm"
              >
                Refresh page
              </button>
            </div>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
