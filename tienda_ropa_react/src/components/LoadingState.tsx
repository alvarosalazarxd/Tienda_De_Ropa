interface SpinnerPantallaProps {
  mensaje?: string;
  subtitulo?: string;
  alturaMinima?: string;
}

export const SpinnerPantalla = ({
  mensaje = 'Cargando...',
  subtitulo,
  alturaMinima = '280px'
}: SpinnerPantallaProps) => {
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center text-center py-5 px-3"
      style={{ minHeight: alturaMinima }}
      role="status"
      aria-live="polite"
    >
      <div className="loading-ring-gold mb-3" aria-hidden="true"></div>
      <span className="section-eyebrow mb-1">Moda &amp; Estilo</span>
      <p className="fw-semibold text-dark mb-1">{mensaje}</p>
      {subtitulo && <p className="text-muted small mb-0">{subtitulo}</p>}
    </div>
  );
};

interface SpinnerBotonProps {
  texto: string;
}

export const SpinnerBoton = ({ texto }: SpinnerBotonProps) => {
  return (
    <span className="d-inline-flex align-items-center justify-content-center">
      <span
        className="spinner-border spinner-border-sm me-2"
        role="status"
        aria-hidden="true"
      ></span>
      {texto}
    </span>
  );
};

interface OverlayProcesandoProps {
  visible: boolean;
  titulo?: string;
  subtitulo?: string;
}

export const OverlayProcesando = ({
  visible,
  titulo = 'Procesando operación...',
  subtitulo = 'Por favor espera un momento, no cierres esta ventana.'
}: OverlayProcesandoProps) => {
  if (!visible) return null;

  return (
    <div
      className="loading-overlay-fullscreen"
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-label={titulo}
    >
      <div className="loading-overlay-card text-center">
        <div className="loading-ring-gold mx-auto mb-3" aria-hidden="true"></div>
        <span className="hero-eyebrow mb-2">Moda &amp; Estilo</span>
        <h5 className="fw-bold text-white mb-2">{titulo}</h5>
        <p className="text-white-50 small mb-0">{subtitulo}</p>
      </div>
    </div>
  );
};

interface SkeletonProductosGridProps {
  cantidad?: number;
  columnas?: string;
}

export const SkeletonProductosGrid = ({
  cantidad = 4,
  columnas = 'col-12 col-sm-6 col-lg-3 d-flex'
}: SkeletonProductosGridProps) => {
  return (
    <div className="row g-4" role="status" aria-label="Cargando productos">
      {Array.from({ length: cantidad }, (_, idx) => (
        <div key={idx} className={columnas}>
          <div className="card producto-card shadow-sm w-100 overflow-hidden">
            <div className="skeleton-box" style={{ height: '250px' }}></div>
            <div className="card-body d-flex flex-column p-3">
              <div
                className="skeleton-box rounded-pill mb-2"
                style={{ width: '92px', height: '20px' }}
              ></div>
              <div
                className="skeleton-box rounded mb-2"
                style={{ width: '78%', height: '20px' }}
              ></div>
              <div
                className="skeleton-box rounded mb-1"
                style={{ width: '100%', height: '13px' }}
              ></div>
              <div
                className="skeleton-box rounded mb-3"
                style={{ width: '68%', height: '13px' }}
              ></div>
              <div className="d-flex justify-content-between align-items-center pt-2 mt-auto border-top border-light-subtle">
                <div
                  className="skeleton-box rounded"
                  style={{ width: '74px', height: '22px' }}
                ></div>
                <div
                  className="skeleton-box rounded-pill"
                  style={{ width: '96px', height: '32px' }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const SkeletonDetalleProducto = () => {
  return (
    <main
      className="container my-5"
      role="status"
      aria-label="Cargando detalle del producto"
    >
      <div
        className="skeleton-box rounded mb-4"
        style={{ width: '240px', height: '18px' }}
      ></div>

      <section className="card card-custom border-0 shadow-sm p-4 p-lg-5">
        <div className="row g-4 g-lg-5 align-items-center">
          <div className="col-md-6">
            <div
              className="skeleton-box rounded-4"
              style={{ height: '420px' }}
            ></div>
          </div>
          <div className="col-md-6">
            <div
              className="skeleton-box rounded-pill mb-3"
              style={{ width: '120px', height: '24px' }}
            ></div>
            <div
              className="skeleton-box rounded mb-2"
              style={{ width: '82%', height: '38px' }}
            ></div>
            <div
              className="skeleton-box rounded mb-4"
              style={{ width: '160px', height: '16px' }}
            ></div>
            <div
              className="skeleton-box rounded mb-4"
              style={{ width: '150px', height: '34px' }}
            ></div>
            <div
              className="skeleton-box rounded mb-2"
              style={{ width: '100%', height: '15px' }}
            ></div>
            <div
              className="skeleton-box rounded mb-4"
              style={{ width: '86%', height: '15px' }}
            ></div>
            <div className="d-flex gap-2 mb-4">
              {Array.from({ length: 4 }, (_, idx) => (
                <div
                  key={idx}
                  className="skeleton-box rounded-pill"
                  style={{ width: '70px', height: '36px' }}
                ></div>
              ))}
            </div>
            <div className="d-flex gap-2">
              <div
                className="skeleton-box rounded-pill"
                style={{ width: '190px', height: '46px' }}
              ></div>
              <div
                className="skeleton-box rounded-pill"
                style={{ width: '170px', height: '46px' }}
              ></div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

interface SkeletonPedidosListProps {
  cantidad?: number;
}

export const SkeletonPedidosList = ({
  cantidad = 3
}: SkeletonPedidosListProps) => {
  return (
    <div role="status" aria-label="Cargando historial de pedidos">
      {Array.from({ length: cantidad }, (_, idx) => (
        <div key={idx} className="card mb-3 border-0 shadow-sm">
          <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <div className="d-flex align-items-center gap-2">
              <div
                className="skeleton-box rounded"
                style={{ width: '96px', height: '20px' }}
              ></div>
              <div
                className="skeleton-box rounded"
                style={{ width: '130px', height: '14px' }}
              ></div>
            </div>
            <div
              className="skeleton-box rounded-pill"
              style={{ width: '90px', height: '24px' }}
            ></div>
          </div>
          <div className="card-body">
            <div className="d-flex justify-content-between mb-3">
              <div
                className="skeleton-box rounded"
                style={{ width: '48%', height: '14px' }}
              ></div>
              <div
                className="skeleton-box rounded"
                style={{ width: '28%', height: '14px' }}
              ></div>
            </div>
            <div
              className="skeleton-box rounded mb-2"
              style={{ width: '100%', height: '28px' }}
            ></div>
            <div
              className="skeleton-box rounded mb-3"
              style={{ width: '92%', height: '28px' }}
            ></div>
            <div className="d-flex justify-content-end pt-2 border-top">
              <div
                className="skeleton-box rounded"
                style={{ width: '160px', height: '24px' }}
              ></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const SkeletonMetricasAdmin = () => {
  return (
    <div role="status" aria-label="Cargando métricas del panel">
      <div className="row g-3 mb-4">
        {Array.from({ length: 4 }, (_, idx) => (
          <div key={idx} className="col-md-6 col-xl-3">
            <div className="p-3 card-metric-admin shadow-sm">
              <div
                className="skeleton-box-dark rounded mb-2"
                style={{ width: '65%', height: '13px' }}
              ></div>
              <div
                className="skeleton-box-dark rounded"
                style={{ width: '48%', height: '30px' }}
              ></div>
            </div>
          </div>
        ))}
      </div>
      <div className="card border-0 shadow-sm p-4">
        <div
          className="skeleton-box rounded mb-4"
          style={{ width: '220px', height: '20px' }}
        ></div>
        <div className="skeleton-box rounded" style={{ height: '200px' }}></div>
      </div>
    </div>
  );
};

interface SpinnerTablaFilaProps {
  colSpan: number;
  mensaje?: string;
}

export const SpinnerTablaFila = ({
  colSpan,
  mensaje = 'Cargando registros...'
}: SpinnerTablaFilaProps) => {
  return (
    <tr>
      <td colSpan={colSpan} className="text-center py-5">
        <div
          className="d-inline-flex flex-column align-items-center gap-2"
          role="status"
          aria-live="polite"
        >
          <div className="loading-ring-gold loading-ring-sm" aria-hidden="true"></div>
          <span className="text-muted small fw-semibold">{mensaje}</span>
        </div>
      </td>
    </tr>
  );
};
