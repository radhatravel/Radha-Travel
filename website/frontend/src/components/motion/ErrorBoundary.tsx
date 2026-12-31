import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Graceful fallback boundary catching runtime render errors or failed
 * lazy-loaded route chunks on flaky mobile networks.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Application render error:", error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false });
    window.location.hash = "hero-section";
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[60vh] w-full flex items-center justify-center px-4 py-12 bg-[#fdfaf3]">
        <div className="max-w-md w-full rounded-2xl border border-[#dfd6c7] bg-white p-6 sm:p-8 text-center shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#c58800]">
            Radha Travel · Recovery
          </p>
          <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-semibold text-[#06214c]">
            Unable to load this view
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#5a6270] leading-relaxed">
            A network interruption or temporary glitch prevented this section from
            loading. Reload to get the latest version cleanly.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={this.handleReload}
              className="h-10 px-5 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
            >
              Reload Page
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="h-10 px-4 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] hover:border-[#06214c] text-[#06214c] text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
            >
              Go Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}
