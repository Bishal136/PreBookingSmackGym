import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '../components/ui';

export interface GlobalErrorBoundaryProps {
  children: ReactNode;
  onGoHome?: () => void;
}

interface GlobalErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Root safety net catching unexpected render or lazy-chunk runtime failures.
 */
export class GlobalErrorBoundary extends Component<
  GlobalErrorBoundaryProps,
  GlobalErrorBoundaryState
> {
  state: GlobalErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): GlobalErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('[GlobalErrorBoundary]', error, errorInfo);
    }
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleBackToWaitlist = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onGoHome) {
      this.props.onGoHome();
      return;
    }
    window.location.assign('/');
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main
        role="alert"
        className="flex min-h-screen items-center justify-center bg-canvas-deep px-6 py-12 text-primary"
      >
        <section className="w-full max-w-md rounded-2xl border border-line bg-surface-card p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-safety-red/40 bg-danger-surface text-safety-red">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>

          <p className="mt-5 text-[11px] font-semibold tracking-[0.2em] text-subtle uppercase">
            SMACKGYM · RECOVERY
          </p>
          <h1 className="mt-2 font-display text-3xl tracking-wide text-primary">
            SOMETHING INTERRUPTED THIS VIEW
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            We could not finish rendering this screen safely. Return to the waitlist
            or retry loading the workspace.
          </p>
          {this.state.errorMessage ? (
            <p className="mt-3 rounded-lg border border-line-subtle bg-surface-input px-3 py-2 text-xs text-subtle">
              {this.state.errorMessage}
            </p>
          ) : null}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button variant="primary" onClick={this.handleBackToWaitlist}>
              Back to waitlist
            </Button>
            <Button variant="secondary" onClick={this.handleRetry}>
              Try again
            </Button>
          </div>
        </section>
      </main>
    );
  }
}
