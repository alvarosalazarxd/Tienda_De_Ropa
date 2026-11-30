import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Ocurrió un error inesperado en la interfaz.'
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary capturó un error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="container py-5 text-center" style={{ maxWidth: '560px' }}>
          <div className="card card-custom border-0 shadow-sm p-4 p-md-5 mt-4">
            <i className="bi bi-exclamation-octagon-fill text-danger display-3 mb-3"></i>
            <span className="section-eyebrow mb-1">Moda &amp; Estilo</span>
            <h2 className="font-editorial fw-bold mb-2">
              Algo salió mal al mostrar esta vista
            </h2>
            <p className="text-muted small mb-4">
              {this.state.errorMessage}
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-2">
              <button
                type="button"
                className="btn btn-fashion rounded-pill px-4"
                onClick={() => window.location.reload()}
              >
                <i className="bi bi-arrow-clockwise me-2"></i>
                Recargar página
              </button>
              <button
                type="button"
                className="btn btn-outline-dark rounded-pill px-4"
                onClick={() => {
                  window.location.href = '/';
                }}
              >
                Volver al inicio
              </button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
