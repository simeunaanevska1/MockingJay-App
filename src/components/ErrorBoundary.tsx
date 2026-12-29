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
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#121212] text-[#F4F4F5]">
          <div className="max-w-md w-full rounded-2xl bg-[#1A1A1A] border border-[#2C2C2E] p-8 space-y-4 text-center">
            <h1 className="text-xl font-bold text-[#E5D854]">Something went wrong</h1>
            <p className="text-sm text-[#A1A1AA]">
              The workspace encountered an error while loading or saving data.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#DD8B26] text-[#121212] text-sm font-semibold hover:brightness-105 cursor-pointer"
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
