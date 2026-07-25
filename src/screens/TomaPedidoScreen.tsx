import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
  Alert,
  Modal,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getDB, type PlatoBebida, type OrdenItem } from '../database/db';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';
import { BluetoothPrinterModal } from '../components/BluetoothPrinterModal';
import type { ReceiptData } from '../services/PrinterService';

interface LineaPedido {
  product: PlatoBebida;
  cantidad: number;
}

const ESTADO_COLOR: Record<string, string> = {
  ANOTADO: colors.warning,
  LISTO:   colors.primary,
  SERVIDO: colors.success,
  PAGADO:  '#6BB5E8',
  CANCELADO: colors.error,
};

export function TomaPedidoScreen({ route, navigation }: any) {
  const { user } = useAuth();
  const { mesaId, numeroMesa, ordenId } = route.params || {};
  const insets = useSafeAreaInsets();
  const mesaNum = numeroMesa ?? 0;

  // — Estado principal —
  const [productos, setProductos]     = useState<PlatoBebida[]>([]);
  const [carrito, setCarrito]         = useState<LineaPedido[]>([]);
  const [ordenActual, setOrdenActual] = useState<number | null>(ordenId ?? null);
  const [ordenEstado, setOrdenEstado] = useState<string>('ANOTADO');

  // — Nuevas funcionalidades —
  const [busqueda, setBusqueda]       = useState('');
  const [nota, setNota]               = useState('');
  const [comensales, setComensales]   = useState(1);
  const [notaVisible, setNotaVisible] = useState(false);

  // — Guard contra doble-tap en PAGAR —
  const isPaying = useRef(false);

  // — Ticket —
  const [ticketVisible, setTicketVisible] = useState(false);
  const [ticketData, setTicketData] = useState<{
    idOrden: number;
    items: OrdenItem[];
    total: number;
  } | null>(null);
  const [metodoPago, setMetodoPago] = useState<'EFECTIVO' | 'YAPE' | 'PLIN'>('EFECTIVO');

  // — Impresora Bluetooth —
  const [btPrinterVisible, setBtPrinterVisible] = useState(false);

  // ── Carga productos del día ─────────────────────────────────────────────
  const loadData = useCallback(async () => {
    const db = await getDB();
    const [prodRes] = await db.executeSql(
      'SELECT * FROM TPlatosBebidas WHERE Activo = 1 AND PlatoDelDia = 1 ORDER BY Tipo, SubTipo, Nombre'
    );
    const prods: PlatoBebida[] = [];
    for (let i = 0; i < prodRes.rows.length; i++)
      prods.push(prodRes.rows.item(i) as unknown as PlatoBebida);
    setProductos(prods);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Carga orden existente ───────────────────────────────────────────────
  useEffect(() => {
    if (ordenId) {
      setOrdenActual(ordenId);
      (async () => {
        try {
          const db = await getDB();
          const [sr] = await db.executeSql(
            'SELECT Estado, Nota FROM TOrden WHERE IDOrden = ?', [ordenId]
          );
          if (sr.rows.length > 0) {
            const r = sr.rows.item(0) as { Estado: string; Nota: string | null };
            setOrdenEstado(r.Estado);
            setNota(r.Nota || '');
          }
          const [ir] = await db.executeSql(
            'SELECT * FROM TOrdenItem WHERE IDOrden = ?', [ordenId]
          );
          const items: LineaPedido[] = [];
          for (let i = 0; i < ir.rows.length; i++) {
            const r = ir.rows.item(i) as {
              Tipo: string; SubTipo: string | null;
              Nombre: string; Precio: number; Cantidad: number;
            };
            items.push({
              product: {
                IDPlatosBebidas: 0, Tipo: r.Tipo, SubTipo: r.SubTipo,
                Nombre: r.Nombre, Unidades: 0, CostoProduccion: 0,
                PrecioVenta: r.Precio, Activo: 1, PlatoDelDia: 1,
              },
              cantidad: r.Cantidad,
            });
          }
          setCarrito(items);
        } catch (e) {
          console.warn('Error cargando orden existente:', e);
        }
      })();
    } else {
      setCarrito([]);
      setOrdenActual(null);
      setOrdenEstado('ANOTADO');
      setNota('');
      setComensales(1);
    }
  }, [ordenId]);

  // ── Helpers ─────────────────────────────────────────────────────────────
  const addItem = (p: PlatoBebida, delta: number) => {
    setCarrito(prev => {
      const idx = prev.findIndex(
        l => l.product.Nombre === p.Nombre && l.product.Tipo === p.Tipo &&
             (l.product.SubTipo || '') === (p.SubTipo || '')
      );
      let next = [...prev];
      if (idx >= 0) {
        const newQty = prev[idx].cantidad + delta;
        if (newQty <= 0) next = next.filter((_, i) => i !== idx);
        else next[idx] = { ...prev[idx], cantidad: newQty };
      } else if (delta > 0) {
        next.push({ product: p, cantidad: delta });
      }
      return next;
    });
  };

  const total = carrito.reduce((s, l) => s + l.cantidad * l.product.PrecioVenta, 0);
  const isPagadoOCancelado = ['PAGADO', 'CANCELADO'].includes(ordenEstado);
  const estadoColor = ESTADO_COLOR[ordenEstado] || colors.border;

  // ── Filtrado de productos ────────────────────────────────────────────────
  const productosFiltrados = busqueda.trim()
    ? productos.filter(p => p.Nombre.toLowerCase().includes(busqueda.toLowerCase()))
    : productos;

  const secciones = (() => {
    const keys = new Map<string, PlatoBebida[]>();
    for (const p of productosFiltrados) {
      const key = `${p.Tipo} / ${p.SubTipo}`;
      if (!keys.has(key)) keys.set(key, []);
      keys.get(key)!.push(p);
    }
    return Array.from(keys.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  })();

  // ── Acciones ─────────────────────────────────────────────────────────────
  const cancelarPedido = () => {
    Alert.alert('Cancelar', '¿Cancelar el pedido? Se marcará como CANCELADO.', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Sí',
        style: 'destructive',
        onPress: async () => {
          if (ordenActual) {
            const db = await getDB();
            await db.executeSql(
              'UPDATE TOrden SET Estado=?, Observaciones=?, FechaCierre=? WHERE IDOrden=?',
              ['CANCELADO', 'Pedido cancelado por el usuario.', new Date().toISOString(), ordenActual]
            );
            if (mesaId)
              await db.executeSql('UPDATE TMesa SET Estado=? WHERE IDMesa=?', ['LIBRE', mesaId]);
          }
          setCarrito([]);
          setOrdenActual(null);
          navigation.goBack();
        },
      },
    ]);
  };

  const guardarPedido = async (silent = false): Promise<number | null> => {
    if (!user || carrito.length === 0) {
      if (!silent) Alert.alert('Aviso', 'Agrega al menos un ítem al pedido.');
      return null;
    }
    const db = await getDB();
    let idOrden = ordenActual;
    if (!idOrden && mesaId) {
      const fecha = new Date().toISOString();
      await db.executeSql(
        'INSERT INTO TOrden (NumeroMesa, Estado, FechaCreacion, IDMesa, IDUsuario, Nota) VALUES (?,?,?,?,?,?)',
        [mesaNum, 'ANOTADO', fecha, mesaId, user.IDUsuario, nota]
      );
      const [res] = await db.executeSql('SELECT last_insert_rowid() as id');
      idOrden = (res.rows.item(0) as { id: number }).id;
      await db.executeSql('UPDATE TMesa SET Estado=? WHERE IDMesa=?', ['OCUPADO', mesaId]);
      setOrdenActual(idOrden);
      setOrdenEstado('ANOTADO');
    } else if (idOrden) {
      // Actualiza nota si ya existe la orden
      await db.executeSql('UPDATE TOrden SET Nota=? WHERE IDOrden=?', [nota, idOrden]);
    }
    if (idOrden) {
      await db.executeSql('DELETE FROM TOrdenItem WHERE IDOrden=?', [idOrden]);
      for (const l of carrito) {
        await db.executeSql(
          'INSERT INTO TOrdenItem (Tipo, SubTipo, Nombre, Cantidad, Precio, IDOrden) VALUES (?,?,?,?,?,?)',
          [l.product.Tipo, l.product.SubTipo ?? '', l.product.Nombre,
           l.cantidad, l.product.PrecioVenta, idOrden]
        );
      }
      if (!silent) Alert.alert('Guardado', 'Pedido generado correctamente.');
    }
    return idOrden;
  };

  const marcarEstado = async (nuevoEstado: 'LISTO' | 'SERVIDO') => {
    if (!ordenActual) return;
    const db = await getDB();
    await db.executeSql('UPDATE TOrden SET Estado=? WHERE IDOrden=?', [nuevoEstado, ordenActual]);
    setOrdenEstado(nuevoEstado);
  };

  const pagar = async () => {
    if (isPaying.current) return;
    if (carrito.length === 0) { Alert.alert('Aviso', 'No hay ítems en el pedido.'); return; }
    isPaying.current = true;
    try {
    const idOrden = ordenActual ?? (await guardarPedido(true));
    if (!idOrden) { isPaying.current = false; return; }
    if (!ordenActual) setOrdenActual(idOrden);
    setTicketData({
      idOrden,
      items: carrito.map(l => ({
        IDOrdenItem: 0, IDOrden: idOrden,
        Tipo: l.product.Tipo, SubTipo: l.product.SubTipo,
        Nombre: l.product.Nombre, Cantidad: l.cantidad, Precio: l.product.PrecioVenta,
      })),
      total,
    });
    setMetodoPago('EFECTIVO');
    setTicketVisible(true);
    } finally {
      isPaying.current = false;
    }
  };

  const confirmarPago = async () => {
    const idOrden = ordenActual ?? ticketData?.idOrden;
    if (!idOrden) { setTicketVisible(false); setTicketData(null); return; }
    const db = await getDB();
    await db.executeSql(
      'UPDATE TOrden SET Estado=?, FechaCierre=?, TipoPago=? WHERE IDOrden=?',
      ['PAGADO', new Date().toISOString(), metodoPago, idOrden]
    );
    if (mesaId)
      await db.executeSql('UPDATE TMesa SET Estado=? WHERE IDMesa=?', ['LIBRE', mesaId]);
    setTicketVisible(false);
    setTicketData(null);
    setCarrito([]);
    setOrdenActual(null);
    navigation.goBack();
  };

  // ── IMPRIMIR — abre el modal de impresora Bluetooth ──────────────────────
  const imprimirTicket = () => {
    if (!ticketData) return;
    setBtPrinterVisible(true);
  };

  /** Datos del recibo para el servicio de impresión */
  const getReceiptData = (): ReceiptData => ({
    idOrden:    ticketData?.idOrden ?? 0,
    mesaNum,
    comensales,
    nota:       nota || undefined,
    items:      (ticketData?.items ?? []).map(i => ({
      nombre:   i.Nombre,
      cantidad: i.Cantidad,
      precio:   i.Precio,
    })),
    total:      ticketData?.total ?? 0,
    metodoPago,
  });

  /** Fallback: compartir como texto plano (Share nativo) */
  const imprimirComoTexto = async () => {
    if (!ticketData) return;
    const ahora = new Date();
    const fecha =
      `${ahora.getDate().toString().padStart(2,'0')}/` +
      `${(ahora.getMonth()+1).toString().padStart(2,'0')}/` +
      `${ahora.getFullYear()} ` +
      `${ahora.getHours().toString().padStart(2,'0')}:` +
      `${ahora.getMinutes().toString().padStart(2,'0')}`;
    const sep  = '================================';
    const sep2 = '--------------------------------';
    const fmtLinea = (item: OrdenItem) => {
      const n = item.Nombre.length > 17 ? item.Nombre.substring(0, 16) + '.' : item.Nombre;
      return `${n.padEnd(18)}${String(item.Cantidad).padStart(3)}  S/.${(item.Precio * item.Cantidad).toFixed(2).padStart(6)}`;
    };
    const texto = [
      sep, '          RESTAPP',
      `    Pedido N° ${ticketData.idOrden}`,
      `    Mesa: ${mesaNum}  |  Personas: ${comensales}`,
      nota ? `    Nota: ${nota}` : null,
      `    Fecha: ${fecha}`, sep,
      'PRODUCTO           CANT   TOTAL', sep2,
      ...ticketData.items.map(fmtLinea), sep2,
      `${'TOTAL A PAGAR:'.padEnd(20)} S/. ${ticketData.total.toFixed(2)}`,
      `${'Método:'.padEnd(20)} ${metodoPago}`,
      sep, '  * Precios incluyen IGV', sep,
    ].filter(Boolean).join('\n');
    try {
      await Share.share({ title: `Ticket N°${ticketData.idOrden}`, message: texto });
    } catch (_) {}
  };

  // ── RENDER ───────────────────────────────────────────────────────────────
  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.back}>← Volver</Text>
        </TouchableOpacity>

        <View style={[styles.mesaBadge, { backgroundColor: estadoColor }]}>
          <Text style={styles.mesaNum}>{mesaNum}</Text>
        </View>

        {ordenActual ? (
          <View style={[styles.estadoBadge, { backgroundColor: estadoColor + '22', borderColor: estadoColor }]}>
            <Text style={[styles.estadoText, { color: estadoColor }]}>{ordenEstado}</Text>
          </View>
        ) : <View style={{ flex: 1 }} />}

        {/* Comensales */}
        {!isPagadoOCancelado && (
          <View style={styles.comensalesWrap}>
            <Text style={styles.comensalesLabel}>👥</Text>
            <TouchableOpacity
              style={styles.cBtn}
              onPress={() => setComensales(c => Math.max(1, c - 1))}
            >
              <Text style={styles.cBtnText}>−</Text>
            </TouchableOpacity>
            <Text style={styles.comensalesNum}>{comensales}</Text>
            <TouchableOpacity
              style={styles.cBtn}
              onPress={() => setComensales(c => c + 1)}
            >
              <Text style={styles.cBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* ── Botones de estado ── */}
      {ordenActual && !isPagadoOCancelado && (
        <View style={styles.statusRow}>
          <TouchableOpacity
            style={[styles.statusBtn,
              (ordenEstado === 'LISTO' || ordenEstado === 'SERVIDO') && styles.statusBtnDone]}
            onPress={() => marcarEstado('LISTO')}
            disabled={ordenEstado !== 'ANOTADO'}
          >
            <Text style={[styles.statusBtnText,
              (ordenEstado === 'LISTO' || ordenEstado === 'SERVIDO') && styles.statusBtnTextDone]}>
              {(ordenEstado === 'LISTO' || ordenEstado === 'SERVIDO') ? '✓ LISTO' : 'MARCAR LISTO'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.statusBtn, ordenEstado === 'SERVIDO' && styles.statusBtnDone]}
            onPress={() => marcarEstado('SERVIDO')}
            disabled={ordenEstado !== 'LISTO'}
          >
            <Text style={[styles.statusBtnText, ordenEstado === 'SERVIDO' && styles.statusBtnTextDone]}>
              {ordenEstado === 'SERVIDO' ? '✓ SERVIDO' : 'MARCAR SERVIDO'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Buscador ── */}
      {productos.length > 0 && !isPagadoOCancelado && (
        <View style={styles.searchWrap}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar plato o bebida..."
            placeholderTextColor={colors.textLight}
            returnKeyType="search"
          />
          {busqueda.length > 0 && (
            <TouchableOpacity onPress={() => setBusqueda('')}>
              <Text style={styles.searchClear}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* ── Lista de productos ── */}
      <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
        {secciones.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {busqueda ? 'Sin resultados' : 'Sin menú del día'}
            </Text>
            <Text style={styles.emptyText}>
              {busqueda
                ? `No se encontró "${busqueda}"`
                : 'Ve a PLATOS DEL DÍA para marcar los disponibles hoy.'}
            </Text>
          </View>
        ) : (
          secciones.map(([titulo, prods]) => (
            <View key={titulo} style={styles.categoria}>
              <Text style={styles.catTitle}>{titulo}</Text>
              {prods.map(p => {
                const qty = carrito.find(
                  l => l.product.Nombre === p.Nombre && l.product.Tipo === p.Tipo &&
                       (l.product.SubTipo || '') === (p.SubTipo || '')
                )?.cantidad ?? 0;
                return (
                  <View key={p.IDPlatosBebidas} style={styles.filaProducto}>
                    <View style={styles.filaLeft}>
                      <Text style={styles.prodNombre}>{p.Nombre}</Text>
                      <Text style={styles.precio}>S/. {Number(p.PrecioVenta).toFixed(2)}</Text>
                    </View>
                    <View style={styles.cantidadWrap}>
                      <TouchableOpacity
                        style={[styles.btnCant, isPagadoOCancelado && styles.btnCantDisabled]}
                        onPress={() => addItem(p, -1)}
                        disabled={isPagadoOCancelado}
                      >
                        <Text style={styles.btnCantText}>−</Text>
                      </TouchableOpacity>
                      <Text style={[styles.cantNum, qty > 0 && styles.cantNumActive]}>{qty}</Text>
                      <TouchableOpacity
                        style={[styles.btnCant, isPagadoOCancelado && styles.btnCantDisabled]}
                        onPress={() => addItem(p, 1)}
                        disabled={isPagadoOCancelado}
                      >
                        <Text style={styles.btnCantText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          ))
        )}

        {/* Nota del pedido (expandible) */}
        {!isPagadoOCancelado && (
          <View style={styles.notaWrap}>
            <TouchableOpacity
              style={styles.notaHeader}
              onPress={() => setNotaVisible(v => !v)}
            >
              <Text style={styles.notaHeaderText}>
                📝 {nota ? `Nota: ${nota.substring(0, 30)}${nota.length > 30 ? '…' : ''}` : 'Agregar nota especial'}
              </Text>
              <Text style={styles.notaChevron}>{notaVisible ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {notaVisible && (
              <TextInput
                style={styles.notaInput}
                value={nota}
                onChangeText={setNota}
                placeholder="Ej: sin cebolla, alergia al mariscos, poco picante..."
                placeholderTextColor={colors.textLight}
                multiline
                numberOfLines={3}
                returnKeyType="done"
              />
            )}
          </View>
        )}
      </ScrollView>

      {/* ── Footer ── */}
      {!isPagadoOCancelado ? (
        <>
          {carrito.length > 0 && (
            <View style={styles.totalBar}>
              <Text style={styles.totalBarLabel}>
                {carrito.reduce((s, l) => s + l.cantidad, 0)} ítems
                {nota ? ' · Con nota' : ''}
              </Text>
              <Text style={styles.totalBarAmount}>S/. {total.toFixed(2)}</Text>
            </View>
          )}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.footerBtnCancel} onPress={cancelarPedido}>
              <Text style={styles.footerBtnTextCancel}>CANCELAR</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.footerBtnPay} onPress={pagar}>
              <Text style={styles.footerBtnText}>PAGAR</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.guardarBtn} onPress={() => guardarPedido(false)}>
            <Text style={styles.guardarBtnText}>GENERAR PEDIDO</Text>
          </TouchableOpacity>
        </>
      ) : (
        <View style={styles.cerradoWrap}>
          <Text style={styles.cerradoText}>Pedido {ordenEstado}</Text>
        </View>
      )}

      {/* ── Modal de impresora Bluetooth ── */}
      {ticketData && (
        <BluetoothPrinterModal
          visible={btPrinterVisible}
          receiptData={getReceiptData()}
          onClose={() => setBtPrinterVisible(false)}
          onFallback={() => {
            setBtPrinterVisible(false);
            imprimirComoTexto();
          }}
        />
      )}

      {/* ── Ticket Modal ── */}
      <Modal visible={ticketVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <View style={styles.modalContent}>
              <Text style={styles.ticketTitle}>PEDIDO N° {ticketData?.idOrden ?? '—'}</Text>
              <Text style={styles.ticketSub}>Mesa {mesaNum}  ·  {comensales} persona{comensales > 1 ? 's' : ''}</Text>
              {nota ? <Text style={styles.ticketNota}>📝 {nota}</Text> : null}

              {/* Items */}
              <View style={styles.ticketTable}>
                <View style={styles.ticketTableHeader}>
                  <Text style={[styles.ticketTh, styles.ticketThDetalle]}>DETALLE</Text>
                  <Text style={styles.ticketTh}>CANT</Text>
                  <Text style={styles.ticketTh}>PRECIO</Text>
                  <Text style={styles.ticketTh}>TOTAL</Text>
                </View>
                {ticketData?.items.map((item, i) => (
                  <View key={i} style={styles.ticketTableRow}>
                    <Text style={[styles.ticketTd, styles.ticketTdDetalle]} numberOfLines={2}>
                      {item.Nombre}
                    </Text>
                    <Text style={styles.ticketTd}>{item.Cantidad}</Text>
                    <Text style={styles.ticketTd}>S/.{Number(item.Precio).toFixed(2)}</Text>
                    <Text style={styles.ticketTd}>
                      S/.{(Number(item.Precio) * item.Cantidad).toFixed(2)}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Total */}
              <View style={styles.totalesWrap}>
                <View style={[styles.totalLine, styles.totalLineFinal]}>
                  <Text style={styles.totalLineLabelBold}>TOTAL A PAGAR</Text>
                  <Text style={styles.totalLineValBold}>S/. {ticketData?.total.toFixed(2)}</Text>
                </View>
                <Text style={styles.igvNota}>* Precios incluyen IGV</Text>
              </View>

              {/* Método pago */}
              <View style={styles.metodoPagoRow}>
                {(['EFECTIVO', 'YAPE', 'PLIN'] as const).map(m => (
                  <TouchableOpacity key={m} style={styles.radioRow} onPress={() => setMetodoPago(m)}>
                    <View style={[styles.radio, metodoPago === m && styles.radioOn]}>
                      {metodoPago === m && <View style={styles.radioDot} />}
                    </View>
                    <Text style={styles.radioLabel}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Botones del ticket */}
              <View style={styles.ticketBtns}>
                <TouchableOpacity style={styles.btnVolver} onPress={() => setTicketVisible(false)}>
                  <Text style={styles.btnVolverText}>VOLVER</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnImprimir} onPress={imprimirTicket}>
                  <Text style={styles.btnImprimirText}>🖨️ BT</Text>
                  <Text style={styles.btnImprimirSub}>Bluetooth</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnPagado} onPress={confirmarPago}>
                  <Text style={styles.btnPagadoText}>✓ PAGAR</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  // Header
  header: { flexDirection: 'row', alignItems: 'center', padding: 12,
    backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 8 },
  backBtn: { paddingRight: 4 },
  back: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  mesaBadge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  mesaNum: { color: colors.white, fontWeight: '700', fontSize: 16 },
  estadoBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1 },
  estadoText: { fontSize: 11, fontWeight: '700' },
  comensalesWrap: { flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.background, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
    borderWidth: 1, borderColor: colors.border },
  comensalesLabel: { fontSize: 14 },
  cBtn: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center' },
  cBtnText: { color: colors.white, fontSize: 16, fontWeight: '700', lineHeight: 18 },
  comensalesNum: { fontSize: 15, fontWeight: '700', color: colors.text, minWidth: 20, textAlign: 'center' },

  // Status row
  statusRow: { flexDirection: 'row', gap: 8, padding: 10,
    backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  statusBtn: { flex: 1, padding: 9, borderRadius: 8, backgroundColor: colors.background,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  statusBtnDone: { backgroundColor: colors.success + '22', borderColor: colors.success },
  statusBtnText: { fontSize: 11, fontWeight: '600', color: colors.textLight },
  statusBtnTextDone: { color: colors.success },

  // Buscador
  searchWrap: { flexDirection: 'row', alignItems: 'center', margin: 10, marginBottom: 4,
    backgroundColor: colors.white, borderRadius: 10, borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 10, gap: 6 },
  searchIcon: { fontSize: 14 },
  searchInput: { flex: 1, paddingVertical: 8, fontSize: 13, color: colors.text },
  searchClear: { fontSize: 14, color: colors.textLight, paddingLeft: 4 },

  // Contenido
  content: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  empty: { padding: 40, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  emptyText: { color: colors.textLight, textAlign: 'center', lineHeight: 22 },
  categoria: { marginBottom: 16 },
  catTitle: { fontSize: 14, fontWeight: '700', color: colors.primary, marginBottom: 6,
    paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: colors.primary + '33' },
  filaProducto: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.border },
  filaLeft: { flex: 1 },
  prodNombre: { fontSize: 13, color: colors.text },
  precio: { fontSize: 11, color: colors.textLight },
  cantidadWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnCant: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center' },
  btnCantDisabled: { backgroundColor: colors.border },
  btnCantText: { color: colors.white, fontSize: 18, fontWeight: '700', lineHeight: 22 },
  cantNum: { minWidth: 22, textAlign: 'center', fontWeight: '600', fontSize: 14, color: colors.textLight },
  cantNumActive: { color: colors.primary, fontSize: 16 },

  // Nota
  notaWrap: { marginVertical: 8, borderRadius: 8, borderWidth: 1,
    borderColor: colors.border, overflow: 'hidden' },
  notaHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 10, backgroundColor: colors.surface },
  notaHeaderText: { fontSize: 12, color: colors.textLight, flex: 1 },
  notaChevron: { fontSize: 10, color: colors.textLight },
  notaInput: { padding: 10, fontSize: 13, color: colors.text,
    backgroundColor: colors.white, minHeight: 70, textAlignVertical: 'top' },

  // Total bar
  totalBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 8,
    backgroundColor: colors.primary + '15', borderTopWidth: 1, borderTopColor: colors.primary + '30' },
  totalBarLabel: { fontSize: 12, color: colors.textLight },
  totalBarAmount: { fontSize: 16, fontWeight: '700', color: colors.primary },

  // Footer
  footer: { flexDirection: 'row', padding: 12, gap: 10,
    borderTopWidth: 1, borderTopColor: colors.border },
  footerBtnCancel: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  footerBtnPay: { flex: 1, padding: 12, borderRadius: 8,
    backgroundColor: colors.primary, alignItems: 'center' },
  footerBtnText: { fontWeight: '700', color: colors.white },
  footerBtnTextCancel: { fontWeight: '700', color: colors.text },
  guardarBtn: { padding: 13, marginHorizontal: 12, marginBottom: 8,
    backgroundColor: colors.success, borderRadius: 8, alignItems: 'center' },
  guardarBtnText: { color: colors.white, fontWeight: '700' },
  cerradoWrap: { padding: 14, alignItems: 'center',
    borderTopWidth: 1, borderTopColor: colors.border },
  cerradoText: { fontSize: 15, fontWeight: '700', color: colors.textLight },

  // Modal ticket
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  modalScroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: colors.white, borderRadius: 14, padding: 18 },
  ticketTitle: { fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'center' },
  ticketSub: { fontSize: 12, color: colors.textLight, textAlign: 'center', marginBottom: 4 },
  ticketNota: { fontSize: 12, color: colors.primary, textAlign: 'center',
    marginBottom: 10, fontStyle: 'italic' },
  ticketTable: { marginBottom: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 8 },
  ticketTableHeader: { flexDirection: 'row', backgroundColor: colors.surface,
    paddingVertical: 8, paddingHorizontal: 10,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  ticketTh: { fontSize: 10, fontWeight: '700', color: colors.text, width: 50, textAlign: 'right' },
  ticketThDetalle: { flex: 1, width: undefined, textAlign: 'left' },
  ticketTableRow: { flexDirection: 'row', paddingVertical: 7,
    paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  ticketTd: { fontSize: 12, color: colors.text, width: 50, textAlign: 'right' },
  ticketTdDetalle: { flex: 1, width: undefined, textAlign: 'left' },
  totalesWrap: { marginBottom: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border },
  totalLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  totalLineFinal: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 4, paddingTop: 8 },
  totalLineLabelBold: { fontSize: 15, fontWeight: '700', color: colors.text },
  totalLineValBold: { fontSize: 15, fontWeight: '700', color: colors.primary },
  igvNota: { fontSize: 10, color: colors.textLight, marginTop: 3, fontStyle: 'italic' },
  metodoPagoRow: { flexDirection: 'row', alignItems: 'center', gap: 24, marginBottom: 14 },
  radioRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2,
    borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.success },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.success },
  radioLabel: { fontSize: 13, fontWeight: '600', color: colors.text },

  // Botones ticket
  ticketBtns: { flexDirection: 'row', gap: 8 },
  btnVolver: { flex: 1, padding: 12, backgroundColor: colors.surface,
    borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  btnVolverText: { fontWeight: '700', color: colors.text, fontSize: 12 },
  btnImprimir: { flex: 1, padding: 12, backgroundColor: colors.warning + '22',
    borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: colors.warning },
  btnImprimirText: { fontWeight: '700', color: colors.text, fontSize: 12 },
  btnImprimirSub: { fontSize: 9, color: colors.textLight, marginTop: 1 },
  btnPagado: { flex: 1, padding: 12, backgroundColor: colors.primary,
    borderRadius: 8, alignItems: 'center' },
  btnPagadoText: { color: colors.white, fontWeight: '700', fontSize: 13 },
});
