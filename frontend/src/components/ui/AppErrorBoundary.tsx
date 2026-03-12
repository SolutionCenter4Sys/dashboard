import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('AppErrorBoundary:', error, errorInfo);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-text-primary flex items-center justify-center p-6">
          <div className="max-w-xl rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6">
            <h1 className="text-lg font-bold mb-2">Erro ao carregar a aplicação</h1>
            <p className="text-sm text-[var(--text-secondary)] mb-3">
              Atualize a página com Ctrl+F5. Se persistir, me envie esta mensagem:
            </p>
            <pre className="text-xs whitespace-pre-wrap">{this.state.message || 'Erro desconhecido'}</pre>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
