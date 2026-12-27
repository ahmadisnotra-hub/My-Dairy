import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Flower2, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = 'Something went wrong while opening DuoAI Diary.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        message = parsed.error.includes('Quota exceeded')
          ? 'Daily save limit reached. Please try again tomorrow after midnight Pacific.'
          : 'A permission or connection issue interrupted this action.';
      }
    } catch {
      if (error.message && error.message.length < 160) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('DuoAI Diary boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#fff8fa] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#f5d0de] rounded-2xl p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#fff0f5] text-[#e75c94] flex items-center justify-center mx-auto mb-4">
              <Flower2 className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#3d1d2e] mb-2">
              Oops, a tiny hiccup
            </h1>
            <p className="text-sm text-[#663d53] leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#e75c94] text-white text-sm font-semibold hover:bg-[#cf3d78] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e75c94]"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
