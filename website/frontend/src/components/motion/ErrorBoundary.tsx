import { Component, type ErrorInfo, type ReactNode } from "react";
import { isChunkLoadError } from "./lazyWithRetry";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

const EB_RELOAD_KEY = "radha_eb_chunk_reload_at";

/**
 * Graceful fallback boundary catching runtime render errors or failed
 * lazy-loaded route chunks on flaky mobile networks or after deploys.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: "" };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected render error",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Application render error:", error, info.componentStack);
    if (isChunkLoadError(error)) {
      try {
        const last = Number(window.sessionStorage.getItem(EB_RELOAD_KEY) || "0");
        if (Date.now() - last > 15_000) {
          window.sessionStorage.setItem(EB_RELOAD_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // Ignore storage errors
      }
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: "" });
    if (window.location.pathname && window.location.pathname !== "/") {
      window.history.replaceState(null, "", "/");
    }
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
          {this.state.errorMessage && (
            <p className="mt-2 rounded-lg bg-[#faf7f2] border border-[#efe7da] px-3 py-1.5 font-mono text-[11px] text-[#5a6270] break-words">
              {this.state.errorMessage}
            </p>
          )}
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
