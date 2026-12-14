import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

/**
 * Stops a rendering error from blanking the whole editor. Shows what went
 * wrong and offers a way back, instead of an empty page.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Editor crashed:', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <div className="bg-white rounded-lg shadow-sheet max-w-xl w-full p-8">
          <h1 className="text-xl font-semibold text-ink mb-2">The editor stopped working</h1>
          <p className="text-sm text-gray-600 mb-4">
            Something in the record could not be displayed. Reload the page to start again. If this keeps
            happening, report the message below with the record you were editing.
          </p>
          <pre className="text-xs font-mono bg-red-50 text-red-800 rounded-md p-3 mb-6 whitespace-pre-wrap [overflow-wrap:anywhere]">
            {error.name}: {error.message}
            {error.stack ? `\n\n${error.stack.split('\n').slice(1, 6).join('\n')}` : ''}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-9 px-4 rounded-md text-sm font-semibold text-on-accent bg-blue-600 hover:bg-blue-700"
          >
            Reload the editor
          </button>
        </div>
      </div>
    );
  }
}
