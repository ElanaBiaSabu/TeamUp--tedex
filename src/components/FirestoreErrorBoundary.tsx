import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getFriendlyFirebaseError } from '../lib/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class FirestoreErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: getFriendlyFirebaseError(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught application error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-16 max-w-lg rounded-[8px] border border-[var(--glass-border)] bg-[var(--glass-fallback-bg)] p-8 text-center shadow-sm">
          <h1 className="font-serif text-2xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
            Something went wrong
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#473138] dark:text-[#D4C3C9]">
            {this.state.message || 'An unexpected database error occurred.'}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              window.location.reload();
            }}
            className="mt-6 inline-flex min-h-[40px] items-center justify-center rounded-[6px] bg-[#8E2C4A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#702038]"
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
