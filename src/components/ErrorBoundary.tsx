import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Catches render errors so a single broken view cannot blank the whole site.
 *
 * React has no hook equivalent for error boundaries, so this stays a class.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  private reset = () => {
    this.setState({ error: null });
  };

  private reload = () => {
    window.location.reload();
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center px-6" style={{ background: 'var(--bg)' }}>
        <div className="w-full max-w-lg rounded-2xl border p-8 text-center" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
          <h1 className="mb-3 text-2xl font-semibold" style={{ color: 'var(--text)' }}>
            Something went wrong
          </h1>
          <p className="mb-6 text-sm" style={{ color: 'var(--text-muted)' }}>
            This page hit an unexpected error. You can try again, or reload the site.
          </p>
          <pre className="mb-6 max-h-32 overflow-auto rounded-lg p-3 text-left text-xs" style={{ background: 'var(--bg)', color: 'var(--text-muted)' }}>
            {error.message}
          </pre>
          <div className="flex justify-center gap-3">
            <button
              onClick={this.reset}
              className="rounded-lg px-4 py-2 text-sm font-medium"
              style={{ background: 'var(--accent)', color: '#fff' }}
            >
              Try again
            </button>
            <button
              onClick={this.reload}
              className="rounded-lg border px-4 py-2 text-sm font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
