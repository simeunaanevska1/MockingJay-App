import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Mockingjay ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#0D1117] text-[#F0F3F6]">
          <div className="max-w-md w-full rounded-2xl bg-[#161B22] border border-[#262D38] p-8 space-y-4 text-center">
            <h1 className="text-xl font-bold text-[#D8B878]">Something went wrong</h1>
            <p className="text-sm text-[#A1A1AA]">
              The workspace encountered an error while loading or saving data.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#E0A44D] text-[#0D1117] text-sm font-semibold hover:brightness-105 cursor-pointer"
            >
              Reload Mockingjay
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
