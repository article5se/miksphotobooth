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
    return {
      hasError: true,
      message: error.message || 'Something went wrong in the photo booth.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Photo Booth ErrorBoundary:', error, info);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="mx-auto flex min-h-screen max-w-[540px] flex-col items-center justify-center px-6 text-center">
          <span className="mb-3 text-[40px] leading-none text-accent">✳</span>
          <h1 className="m-0 font-serif text-[32px] font-semibold text-ink">
            A tiny hiccup.
          </h1>
          <p className="mt-3 mb-6 text-[13px] leading-relaxed text-muted">
            {this.state.message.startsWith('{')
              ? 'We ran into a permission or connection error while syncing your booth session.'
              : this.state.message}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="cursor-pointer rounded-[5px] border-0 bg-accent px-5 py-3 font-sans text-[12px] font-semibold text-white hover:bg-accent-hover"
          >
            Back to photo booth
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
