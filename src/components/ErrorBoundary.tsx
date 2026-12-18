import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Letztes Auffangnetz: Ein Fehler in der Oberfläche leert sonst die ganze Seite.
 * Zeigt stattdessen einen Hinweis mit „Neu laden“.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[PhiRaum] Fehler in der Oberfläche:', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return (
      <div
        role="alert"
        className="flex min-h-dvh items-center justify-center bg-[#07090e] px-6 text-center"
      >
        <div className="max-w-md space-y-4">
          <h1 className="font-display text-xl font-medium text-white">
            Da ist etwas schiefgelaufen
          </h1>
          <p className="text-sm text-neutral-400">
            PhiRaum ist auf einen unerwarteten Fehler gestoßen. Nach dem Neuladen
            geht es mit dem zuletzt gewählten Modell weiter.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
          >
            Neu laden
          </button>
        </div>
      </div>
    );
  }
}
