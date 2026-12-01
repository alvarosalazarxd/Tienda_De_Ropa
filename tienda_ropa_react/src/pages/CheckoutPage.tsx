import axios from 'axios';
import { FormEvent, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  OverlayProcesando,
  SpinnerBoton,
  SpinnerPantalla
} from '../components/LoadingState';
import useCarrito from '../hooks/useCarrito';
import useProductos from '../hooks/useProductos';
import {
  obtenerTallaItemCarrito,
  obtenerUsuarioIdCarrito
} from '../services/carrito.service';
import ProductoService, {
  esProductoActivo,
  formatearPrecioCLP,
  Producto
} from '../services/producto.service';
import PedidoService, {
  guardarDespachoPedido
} from '../services/pedido.service';
import { extraerMensajeError } from '../services/api.config';
import { obtenerSesionUsuario } from '../services/usuario.service';

const comunasPorRegion: Record<string, string[]> = {
  'Arica y Parinacota': ['Arica', 'Camarones', 'Putre', 'General Lagos'],
  Tarapacá: ['Iquique', 'Alto Hospicio', 'Pozo Almonte', 'Pica', 'Huara'],
  Antofagasta: [
    'Antofagasta',
    'Calama',
    'Tocopilla',
    'Mejillones',
    'Taltal',
    'San Pedro de Atacama'
  ],
  Atacama: [
    'Copiapó',
    'Vallenar',
    'Caldera',
    'Chañaral',
    'Tierra Amarilla',
    'Diego de Almagro'
  ],
  Coquimbo: [
    'La Serena',
    'Coquimbo',
    'Ovalle',
    'Illapel',
    'Vicuña',
    'Salamanca',
    'Los Vilos'
  ],
  Valparaíso: [
    'Valparaíso',
    'Viña del Mar',
    'Quilpué',
    'Villa Alemana',
    'Concón',
    'Quillota',
    'San Antonio',
    'Los Andes',
    'San Felipe',
    'Limache',
    'La Calera'
  ],
  'Metropolitana de Santiago': [
    'Santiago',
    'Providencia',
    'Las Condes',
    'Ñuñoa',
    'La Florida',
    'Maipú',
    'Puente Alto',
    'Vitacura',
    'Lo Barnechea',
    'Peñalolén',
    'San Bernardo',
    'Quilicura',
    'Macul',
    'San Miguel',
    'Independencia',
    'Recoleta',
    'Estación Central',
    'Pudahuel',
    'Colina',
    'Melipilla'
  ],
  "Libertador General Bernardo O'Higgins": [
    'Rancagua',
    'Machalí',
    'San Fernando',
    'Rengo',
    'Santa Cruz',
    'San Vicente',
    'Pichilemu'
  ],
  Maule: [
    'Talca',
    'Curicó',
    'Linares',
    'Constitución',
    'Cauquenes',
    'Molina',
    'Parral',
    'San Javier'
  ],
  Ñuble: [
    'Chillán',
    'Chillán Viejo',
    'San Carlos',
    'Bulnes',
    'Quillón',
    'Coelemu',
    'Yungay'
  ],
  Biobío: [
    'Concepción',
    'Talcahuano',
    'San Pedro de la Paz',
    'Chiguayante',
    'Hualpén',
    'Coronel',
    'Lota',
    'Penco',
    'Tomé',
    'Los Ángeles',
    'Arauco',
    'Cañete',
    'Nacimiento',
    'Laja'
  ],
  'La Araucanía': [
    'Temuco',
    'Padre Las Casas',
    'Villarrica',
    'Pucón',
    'Angol',
    'Lautaro',
    'Victoria',
    'Nueva Imperial'
  ],
  'Los Ríos': [
    'Valdivia',
    'La Unión',
    'Río Bueno',
    'Panguipulli',
    'Paillaco',
    'Los Lagos'
  ],
  'Los Lagos': [
    'Puerto Montt',
    'Puerto Varas',
    'Osorno',
    'Castro',
    'Ancud',
    'Quellón',
    'Calbuco',
    'Frutillar'
  ],
  'Aysén del General Carlos Ibáñez del Campo': [
    'Coyhaique',
    'Puerto Aysén',
    'Chile Chico',
    'Cochrane'
  ],
  'Magallanes y de la Antártica Chilena': [
    'Punta Arenas',
    'Puerto Natales',
    'Porvenir',
    'Cabo de Hornos'
  ]
};

const regionesChile = Object.keys(comunasPorRegion);

const CheckoutPage = () => {
  const navigate = useNavigate();
  const sesion = obtenerSesionUsuario();
  const { carrito, loading: loadingCarrito, vaciar } = useCarrito();
  const { productos } = useProductos(true);

  const partesNombre = (sesion?.nombre ?? '').split(' ');
  const [nombre, setNombre] = useState(partesNombre[0] ?? '');
  const [apellido, setApellido] = useState(
    partesNombre.slice(1).join(' ') ?? ''
  );
  const [correo, setCorreo] = useState(sesion?.email ?? '');
  const [telefono, setTelefono] = useState('');
  const [region, setRegion] = useState('');
  const [comuna, setComuna] = useState('');
  const [calle, setCalle] = useState('');
  const [numero, setNumero] = useState('');
  const [depto, setDepto] = useState('');
  const [codigoPostal, setCodigoPostal] = useState('');
  const [referencia, setReferencia] = useState('');

  const [metodoPago, setMetodoPago] = useState<'tarjeta' | 'transferencia'>(
    'tarjeta'
  );
  const [numeroTarjeta, setNumeroTarjeta] = useState('');
  const [expiracion, setExpiracion] = useState('');
  const [cvv, setCvv] = useState('');

  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  const usuarioCarritoId = obtenerUsuarioIdCarrito();

  const mapaProductos = useMemo(() => {
    const mapa = new Map<number, Producto>();
    productos.forEach((p) => mapa.set(p.id, p));
    return mapa;
  }, [productos]);

  const items = carrito?.items ?? [];
  const total = carrito?.total ?? 0;
  const totalPrendas = items.reduce((acc, item) => acc + item.cantidad, 0);
  const comunasDisponibles = region ? (comunasPorRegion[region] ?? []) : [];

  const handleCambiarRegion = (nuevaRegion: string) => {
    setRegion(nuevaRegion);
    setComuna('');
  };

  const mostrarError = (mensajeError: string) => {
    setError(mensajeError);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const rellenarTarjetaDemo = () => {
    setNumeroTarjeta('4242 4242 4242 4242');
    setExpiracion('12/99');
    setCvv('123');
    setError(null);
  };

  const problemasItems = useMemo(() => {
    const lista: string[] = [];
    for (const item of items) {
      const prod = mapaProductos.get(item.productoId);
      const nombreProd =
        item.nombreProducto || prod?.nombre || `Producto #${item.productoId}`;
      if (!prod || !esProductoActivo(prod)) {
        lista.push(`"${nombreProd}" fue retirado del catálogo y no está disponible.`);
      } else if (prod.stock < item.cantidad) {
        lista.push(
          `"${nombreProd}" solo tiene ${prod.stock} unidad(es) disponible(s) (tienes ${item.cantidad} en tu bolsa).`
        );
      }
    }
    return lista;
  }, [items, mapaProductos]);

  const formatearInputTarjeta = (valor: string) => {
    const digitos = valor.replace(/\D/g, '').slice(0, 16);
    const bloques = digitos.match(/.{1,4}/g);
    setNumeroTarjeta(bloques ? bloques.join(' ') : '');
  };

  const formatearExpiracion = (valor: string) => {
    const digitos = valor.replace(/\D/g, '').slice(0, 4);
    setExpiracion(
      digitos.length >= 3
        ? `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}`
        : digitos
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (items.length === 0) {
      mostrarError('Tu carrito está vacío.');
      return;
    }

    if (problemasItems.length > 0) {
      mostrarError(
        'Revisa tu bolsa antes de pagar: hay productos sin stock suficiente o retirados del catálogo.'
      );
      return;
    }

    if (nombre.trim().length < 2 || apellido.trim().length < 2) {
      mostrarError('Por favor ingresa tu nombre y apellido completos.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      mostrarError(
        'Por favor ingresa un correo electrónico válido (ej.: nombre@correo.cl).'
      );
      return;
    }

    if (!/^\d{9}$/.test(telefono)) {
      mostrarError(
        'El número de teléfono debe tener exactamente 9 dígitos después del +56 (ej.: 912345678).'
      );
      return;
    }

    if (!region || !comuna) {
      mostrarError('Por favor selecciona tu región y ciudad o comuna de envío.');
      return;
    }

    if (!/^\d{7}$/.test(codigoPostal)) {
      mostrarError('El código postal debe tener exactamente 7 dígitos.');
      return;
    }

    if (metodoPago === 'tarjeta') {
      const tarjetaSinEspacios = numeroTarjeta.replace(/\s/g, '');
      if (tarjetaSinEspacios !== '4242424242424242') {
        mostrarError(
          'Tarjeta de demostración: usa el número de prueba 4242 4242 4242 4242.'
        );
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiracion)) {
        mostrarError('Usa el formato MM/AA para la fecha de vencimiento.');
        return;
      }
      const [mes, anio] = expiracion.split('/').map(Number);
      const fechaVenc = new Date(2000 + anio, mes, 1);
      if (fechaVenc <= new Date()) {
        mostrarError('La tarjeta ingresada se encuentra vencida.');
        return;
      }
      if (cvv !== '123') {
        mostrarError('El CVV de demostración es 123.');
        return;
      }
    }

    setProcesando(true);
    setError(null);
    setExito(null);

    // Guardamos que productos descontamos por si ocurre un error a mitad de camino
    const descontados: { productoId: number; cantidad: number }[] = [];

    try {
      // 1. Descontamos el stock en el microservicio de productos (puerto 8085)
      for (const item of items) {
        await ProductoService.descontarStock(item.productoId, item.cantidad);
        descontados.push({
          productoId: item.productoId,
          cantidad: item.cantidad
        });
      }

      // 2. Preparamos los datos históricos y de despacho para guardarlos en MySQL
      const tallasMapa: Record<string, string> = {};
      const nombresMapa: Record<string, string> = {};
      items.forEach((i) => {
        const prod = mapaProductos.get(i.productoId);
        tallasMapa[String(i.productoId)] = obtenerTallaItemCarrito(
          usuarioCarritoId,
          i.productoId
        );
        nombresMapa[String(i.productoId)] =
          i.nombreProducto || prod?.nombre || `Producto #${i.productoId}`;
      });

      const dirFormateada = `${calle.trim()} #${numero.trim()}${
        depto.trim() ? `, Depto/Casa: ${depto.trim()}` : ''
      }${referencia.trim() ? ` (Ref: ${referencia.trim()})` : ''}`;

      const metodoPagoEtiqueta =
        metodoPago === 'tarjeta'
          ? 'Tarjeta de Crédito/Débito'
          : 'Transferencia Bancaria';

      const comunaRegionTexto = `${comuna}, ${region} (CP: ${codigoPostal})`;
      const clienteNombreTexto = `${nombre.trim()} ${apellido.trim()}`.trim();
      const telefonoCompleto = `+56${telefono}`;

      // Registramos el pedido completo en el microservicio de pedidos (puerto 8083).
      // Si es tarjeta de prueba se aprueba inmediatamente (pagoInmediato: true -> PAGADO);
      // si es transferencia queda PENDIENTE hasta verificación del administrador.
      const usuarioPedidoId = sesion?.id ?? usuarioCarritoId;
      const nuevoPedido = await PedidoService.crear({
        usuarioId: usuarioPedidoId,
        pagoInmediato: metodoPago === 'tarjeta',
        metodoPago: metodoPagoEtiqueta,
        clienteNombre: clienteNombreTexto,
        clienteEmail: correo.trim(),
        clienteTelefono: telefonoCompleto,
        direccion: dirFormateada,
        comunaRegion: comunaRegionTexto,
        items: items.map((item) => ({
          productoId: item.productoId,
          nombreProducto: nombresMapa[String(item.productoId)],
          talla: tallasMapa[String(item.productoId)],
          cantidad: item.cantidad,
          precioUnitario: item.precioUnitario
        }))
      });

      // Guardamos respaldo local para compatibilidad con vistas del navegador
      guardarDespachoPedido(nuevoPedido.id, {
        clienteNombre: clienteNombreTexto,
        clienteEmail: correo.trim(),
        clienteTelefono: telefonoCompleto,
        direccion: dirFormateada,
        comunaRegion: comunaRegionTexto,
        metodoPago: metodoPagoEtiqueta,
        tallasPorProducto: tallasMapa,
        nombresPorProducto: nombresMapa
      });

      // 4. Vaciamos el carrito en el microservicio de carrito (puerto 8084)
      await vaciar();

      setExito(
        metodoPago === 'transferencia'
          ? `¡Pedido #${nuevoPedido.id} registrado! Quedó en estado PENDIENTE hasta que el administrador verifique tu transferencia.`
          : `¡Compra realizada con éxito! Tu pedido #${nuevoPedido.id} quedó PAGADO y listo para preparación.`
      );

      window.setTimeout(() => {
        navigate('/mis-compras');
      }, 1600);
    } catch (err) {
      console.error(err);
      // Si fallo la creacion del pedido devolvemos el stock que alcanzamos a descontar
      for (const mov of descontados) {
        try {
          await ProductoService.aumentarStock(mov.productoId, mov.cantidad);
        } catch {
          // ignorar error secundario
        }
      }
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        mostrarError(
          extraerMensajeError(
            err,
            'No hay suficiente stock disponible o un producto fue retirado del catálogo.'
          )
        );
      } else {
        mostrarError(
          extraerMensajeError(
            err,
            'No se pudo completar la compra. Revisa el stock disponible y que los microservicios estén activos.'
          )
        );
      }
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="container my-4">
      <OverlayProcesando
        visible={procesando}
        titulo="Procesando tu compra..."
        subtitulo="Verificando inventario, registrando tu pedido y confirmando el pago."
      />

      <Link
        to="/carrito"
        className="text-decoration-none text-secondary d-inline-block mb-3 fw-semibold"
      >
        <i className="bi bi-arrow-left me-1"></i>
        Volver al carrito
      </Link>

      <h1 className="h2 fw-bold mb-3">Finalizar compra</h1>

      <div className="alert alert-info border-0 shadow-sm mb-4">
        <i className="bi bi-info-circle-fill me-2"></i>
        Compra de demostración conectada a los microservicios. Para probar
        tarjeta: <strong>4242 4242 4242 4242</strong>, vencimiento{' '}
        <strong>12/99</strong> y CVV <strong>123</strong>.
      </div>

      {problemasItems.length > 0 && (
        <div className="alert alert-warning">
          <strong>Revisa tu bolsa antes de confirmar:</strong>
          <ul className="mb-1 mt-1">
            {problemasItems.map((msg) => (
              <li key={msg}>{msg}</li>
            ))}
          </ul>
          <Link to="/carrito" className="btn btn-sm btn-outline-dark mt-1">
            Corregir en mi bolsa
          </Link>
        </div>
      )}
      {error && <div className="alert alert-danger">{error}</div>}
      {exito && <div className="alert alert-success">{exito}</div>}

      {loadingCarrito && carrito === null && !exito ? (
        <SpinnerPantalla
          mensaje="Preparando tu checkout..."
          subtitulo="Verificando los productos y el stock de tu bolsa."
        />
      ) : items.length === 0 && !exito ? (
        <div className="card border-0 shadow-sm p-5 text-center">
          <i className="bi bi-bag-x display-3 text-muted mb-3"></i>
          <h4 className="fw-bold">Tu bolsa está vacía</h4>
          <p className="text-muted mb-4">
            Agrega al menos una prenda a tu bolsa antes de pasar al pago.
          </p>
          <div>
            <Link
              to="/productos"
              className="btn btn-fashion rounded-pill px-4 fw-bold"
            >
              Ir al Catálogo
            </Link>
          </div>
        </div>
      ) : (
      <div className="row g-4">
        <div className="col-lg-8">
          <form onSubmit={(e) => void handleSubmit(e)}>
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body p-4">
                <h2 className="h4 card-title fw-bold mb-2">
                  1. Datos de despacho
                </h2>
                <p className="text-muted small mb-4">
                  Todos los campos son obligatorios salvo los indicados como
                  opcionales.
                </p>

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-medium">Nombre</label>
                    <input
                      type="text"
                      className="form-control"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-medium">Apellido</label>
                    <input
                      type="text"
                      className="form-control"
                      value={apellido}
                      onChange={(e) => setApellido(e.target.value)}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-medium">
                      Correo electrónico
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="correo@ejemplo.com"
                      maxLength={150}
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="checkoutTelefono" className="form-label fw-medium">
                      Teléfono
                    </label>
                    <div className="input-group">
                      <span className="input-group-text fw-semibold">+56</span>
                      <input
                        id="checkoutTelefono"
                        type="tel"
                        inputMode="numeric"
                        className="form-control"
                        placeholder="912345678"
                        maxLength={9}
                        value={telefono}
                        onChange={(e) =>
                          setTelefono(
                            e.target.value.replace(/\D/g, '').slice(0, 9)
                          )
                        }
                        required
                      />
                    </div>
                    <small className="text-muted">
                      Ingresa los 9 dígitos después del +56 ({telefono.length}/9).
                    </small>
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="checkoutRegion" className="form-label fw-medium">
                      Región
                    </label>
                    <select
                      id="checkoutRegion"
                      className="form-select"
                      value={region}
                      onChange={(e) => handleCambiarRegion(e.target.value)}
                      required
                    >
                      <option value="">Selecciona una región</option>
                      {regionesChile.map((reg) => (
                        <option key={reg} value={reg}>
                          {reg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="checkoutComuna" className="form-label fw-medium">
                      Ciudad o Comuna
                    </label>
                    <select
                      id="checkoutComuna"
                      className="form-select"
                      value={comuna}
                      onChange={(e) => setComuna(e.target.value)}
                      disabled={!region}
                      required
                    >
                      <option value="">
                        {region
                          ? 'Selecciona tu ciudad o comuna'
                          : 'Primero selecciona una región'}
                      </option>
                      {comunasDisponibles.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-8">
                    <label className="form-label fw-medium">
                      Calle, avenida o camino
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ej.: Avenida O'Higgins"
                      value={calle}
                      onChange={(e) => setCalle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label fw-medium">
                      Número de domicilio
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ej.: 123"
                      value={numero}
                      onChange={(e) => setNumero(e.target.value)}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-medium">
                      Depto / Casa (opcional)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ej.: Depto. 402"
                      value={depto}
                      onChange={(e) => setDepto(e.target.value)}
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-medium">
                      Código postal (7 dígitos)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="4030000"
                      maxLength={7}
                      value={codigoPostal}
                      onChange={(e) =>
                        setCodigoPostal(
                          e.target.value.replace(/\D/g, '').slice(0, 7)
                        )
                      }
                      required
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label fw-medium">
                      Referencia de entrega (opcional)
                    </label>
                    <textarea
                      className="form-control"
                      rows={2}
                      placeholder="Ej.: Entrada por el pasaje lateral"
                      value={referencia}
                      onChange={(e) => setReferencia(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body p-4">
                <h2 className="h4 card-title fw-bold mb-3">
                  2. Método de pago
                </h2>

                <div className="form-check mb-3">
                  <input
                    className="form-check-input"
                    type="radio"
                    name="metodoPago"
                    id="pagoTarjeta"
                    checked={metodoPago === 'tarjeta'}
                    onChange={() => setMetodoPago('tarjeta')}
                  />
                  <label
                    className="form-check-label fw-semibold"
                    htmlFor="pagoTarjeta"
                  >
                    Tarjeta de Crédito / Débito (aprobación inmediata → Pagado)
                  </label>
                </div>

                {metodoPago === 'tarjeta' && (
                  <div className="p-3 bg-light rounded mb-3 border">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="small text-muted fw-semibold">
                        Datos de tarjeta de demostración
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline-dark btn-sm rounded-pill"
                        onClick={rellenarTarjetaDemo}
                      >
                        <i className="bi bi-magic me-1"></i>
                        Usar tarjeta demo
                      </button>
                    </div>
                    <div className="row g-3">
                      <div className="col-12">
                        <label
                          htmlFor="checkoutTarjeta"
                          className="form-label fw-medium"
                        >
                          Número de tarjeta de prueba
                        </label>
                        <input
                          id="checkoutTarjeta"
                          type="text"
                          className="form-control"
                          placeholder="4242 4242 4242 4242"
                          maxLength={19}
                          value={numeroTarjeta}
                          onChange={(e) => formatearInputTarjeta(e.target.value)}
                          required
                        />
                      </div>

                      <div className="col-md-6">
                        <label
                          htmlFor="checkoutExpiracion"
                          className="form-label fw-medium"
                        >
                          Vencimiento
                        </label>
                        <input
                          id="checkoutExpiracion"
                          type="text"
                          className="form-control"
                          placeholder="MM/AA"
                          maxLength={5}
                          value={expiracion}
                          onChange={(e) => formatearExpiracion(e.target.value)}
                          required
                        />
                      </div>

                      <div className="col-md-6">
                        <label
                          htmlFor="checkoutCvv"
                          className="form-label fw-medium"
                        >
                          CVV de prueba
                        </label>
                        <input
                          id="checkoutCvv"
                          type="password"
                          className="form-control"
                          placeholder="123"
                          maxLength={3}
                          value={cvv}
                          onChange={(e) =>
                            setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))
                          }
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="radio"
                    name="metodoPago"
                    id="pagoTransferencia"
                    checked={metodoPago === 'transferencia'}
                    onChange={() => setMetodoPago('transferencia')}
                  />
                  <label
                    className="form-check-label fw-semibold"
                    htmlFor="pagoTransferencia"
                  >
                    Transferencia bancaria (queda Pendiente hasta verificación del administrador)
                  </label>
                </div>

                {metodoPago === 'transferencia' && (
                  <div className="p-3 bg-light rounded mt-3 border small">
                    <div className="fw-bold mb-2">
                      <i className="bi bi-bank me-1 text-gold-deep"></i>
                      Datos para transferencia bancaria
                    </div>
                    <p className="mb-1">
                      <strong>Banco:</strong> Banco Estado ·{' '}
                      <strong>Tipo:</strong> Cuenta Corriente
                    </p>
                    <p className="mb-1">
                      <strong>N° Cuenta:</strong> 12345678-9 ·{' '}
                      <strong>RUT:</strong> 76.543.210-K
                    </p>
                    <p className="mb-1">
                      <strong>Titular:</strong> Moda &amp; Estilo SpA ·{' '}
                      <strong>Correo:</strong> pagos@modaestilo.cl
                    </p>
                    <p className="text-muted mb-0 mt-2">
                      Tu pedido se registrará en estado{' '}
                      <span className="badge bg-warning text-dark">
                        PENDIENTE
                      </span>{' '}
                      y pasará a <strong>PAGADO</strong> una vez que el
                      administrador verifique el comprobante.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-dark btn-lg w-100 fw-bold shadow-sm py-3"
              disabled={
                procesando || items.length === 0 || problemasItems.length > 0
              }
            >
              {procesando ? (
                <SpinnerBoton texto="Procesando pedido..." />
              ) : (
                'Confirmar compra'
              )}
            </button>
          </form>
        </div>

        <div className="col-lg-4">
          <div className="card border-0 shadow-sm sticky-lg-top" style={{ top: '90px' }}>
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="h4 card-title fw-bold mb-0">Resumen de compra</h2>
                <span className="badge bg-dark text-gold rounded-pill">
                  {totalPrendas} {totalPrendas === 1 ? 'prenda' : 'prendas'}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="text-muted small">
                  No hay productos en el pedido.
                </p>
              ) : (
                items.map((item) => {
                  const prod = mapaProductos.get(item.productoId);
                  const nombreProd =
                    item.nombreProducto ||
                    prod?.nombre ||
                    `Producto #${item.productoId}`;
                  const talla = obtenerTallaItemCarrito(
                    usuarioCarritoId,
                    item.productoId
                  );
                  return (
                    <div
                      key={item.id}
                      className="d-flex justify-content-between align-items-center mb-2 small"
                    >
                      <div>
                        <span className="fw-bold">{nombreProd}</span>
                        <span className="text-muted"> ({talla})</span>
                        <span className="text-muted"> x{item.cantidad}</span>
                      </div>
                      <span className="fw-semibold">
                        {formatearPrecioCLP(item.subtotal)}
                      </span>
                    </div>
                  );
                })
              )}

              <hr />

              <div className="d-flex justify-content-between align-items-center fw-bold fs-4 my-2">
                <span>Total</span>
                <span className="text-dark">{formatearPrecioCLP(total)}</span>
              </div>

              <p className="text-muted small mb-0 text-center mt-3">
                <i className="bi bi-truck me-1"></i>
                Envío gratuito en esta demostración.
              </p>
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};

export default CheckoutPage;
