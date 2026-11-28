import { Component } from 'react';

/**
 * Catches unexpected React render errors and renders an accessible recovery card.
 *
 * @extends {Component<{children: import('react').ReactNode, onReload?: () => void}, {hasError: boolean}>}
 */
export default class ErrorBoundary extends Component {
  /** @param {{children: import('react').ReactNode, onReload?: () => void}} props */
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  /** @returns {{hasError: boolean}} */
  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleReload = () => {
    this.setState({ hasError: false });
    if (this.props.onReload) {
      this.props.onReload();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#FAF9F6] p-6 text-[#18181B]">
          <section
            role="alert"
            aria-labelledby="error-boundary-heading"
            className="w-full max-w-md rounded-2xl border border-[#E4E4E7] bg-white p-6 text-center shadow-xs"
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
              className="mt-5 rounded-xl bg-[#1E5631] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#164225]"
            >
              Reload VayuShield
            </button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
