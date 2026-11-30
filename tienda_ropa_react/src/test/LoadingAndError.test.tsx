import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ErrorBoundary from '../components/ErrorBoundary';
import {
  OverlayProcesando,
  SpinnerPantalla
} from '../components/LoadingState';

const ComponenteConError = () => {
  throw new Error('Fallo controlado de prueba');
};

describe('LoadingState y ErrorBoundary (resiliencia y pantallas de carga)', () => {
  it('SpinnerPantalla renderiza mensaje, subtítulo y rol accesible status', () => {
    render(
      <SpinnerPantalla
        mensaje="Cargando tu bolsa de compras..."
        subtitulo="Sincronizando prendas y stock."
      />
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(
      screen.getByText('Cargando tu bolsa de compras...')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Sincronizando prendas y stock.')
    ).toBeInTheDocument();
  });

  it('OverlayProcesando solo se renderiza cuando visible es true', () => {
    const { rerender } = render(
      <OverlayProcesando visible={false} titulo="Procesando pago..." />
    );

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    rerender(<OverlayProcesando visible={true} titulo="Procesando pago..." />);

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByText('Procesando pago...')).toBeInTheDocument();
  });

  it('ErrorBoundary captura excepciones en hijos y muestra pantalla de recuperación', () => {
    const spyConsole = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <ComponenteConError />
      </ErrorBoundary>
    );

    expect(
      screen.getByText('Algo salió mal al mostrar esta vista')
    ).toBeInTheDocument();
    expect(screen.getByText('Fallo controlado de prueba')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Recargar página/i })
    ).toBeInTheDocument();

    spyConsole.mockRestore();
  });
});
