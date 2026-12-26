import { Component, type ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

/**
 * Shows a way out when a page cannot be drawn. The usual reason is a new release:
 * an open tab then asks for files that the server no longer has.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { hasFailed: boolean }> {
  override state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  override render() {
    if (!this.state.hasFailed) return this.props.children;
    return (
      <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <TriangleAlert size={40} strokeWidth={1.5} className="text-crimson" aria-hidden />
        <p className="mt-4 text-lg font-bold text-navy">This page could not be shown</p>
        <p className="mt-1 max-w-md">There may be a new version of the app. Reload the page to get it.</p>
        <Button variant="secondary" className="mt-6" onClick={() => window.location.reload()}>
          Reload the page
        </Button>
      </div>
    );
  }
}
