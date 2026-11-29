import { Component, type ReactElement, type ReactNode } from 'react';
import { PRIMARY_BUTTON_CLASS, SURFACE_CARD_CLASS } from '../constants/uiClasses';

export interface ErrorBoundaryProps {
  children: ReactNode;
  onReload?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches unexpected React render errors and renders an accessible recovery card.
 */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  handleReload = (): void => {
    this.setState({ hasError: false });
    if (this.props.onReload) {
      this.props.onReload();
    } else {
      window.location.reload();
    }
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#FAF9F6] p-6 text-[#18181B]">
          <section
            role="alert"
            aria-labelledby="error-boundary-heading"
            className={`${SURFACE_CARD_CLASS} w-full max-w-md p-6 text-center`}
          >
            <h1 id="error-boundary-heading" className="text-lg font-bold text-[#18181B]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#52525B]">
              VayuShield ran into an unexpected display error. Reload to restore your guide.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className={`mt-5 ${PRIMARY_BUTTON_CLASS}`}
            >
              Reload VayuShield
            </button>
          </section>
        </main>
      );
    }
    return this.props.children as ReactElement;
  }
}
