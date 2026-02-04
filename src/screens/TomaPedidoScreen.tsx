import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
  Alert,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getDB, type PlatoBebida, type OrdenItem } from '../database/db';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';

interface LineaPedido {
  product: PlatoBebida;
  cantidad: number;
}

export function TomaPedidoScreen({ route, navigation }: any) {
  const { user } = useAuth();
  const { mesaId, numeroMesa, ordenId } = route.params || {};
  const [productos, setProductos] = useState<PlatoBebida[]>([]);
  const [carrito, setCarrito] = useState<LineaPedido[]>([]);
  const [ordenActual, setOrdenActual] = useState<number | null>(ordenId ?? null);
  const [ticketVisible, setTicketVisible] = useState(false);
  const [ticketData, setTicketData] = useState<{ idOrden: number; items: OrdenItem[]; subtotal: number; total: number } | null>(null);
  const [metodoPago, setMetodoPago] = useState<'EFECTIVO' | 'YAPE'>('EFECTIVO');

  const mesaNum = numeroMesa ?? 0;
  const insets = useSafeAreaInsets();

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

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (ordenId) {
      setOrdenActual(ordenId);
      const db = getDB();
      db.then(database => {
        database.executeSql('SELECT * FROM TOrdenItem WHERE IDOrden = ?', [ordenId]).then(([res]) => {
          const items: LineaPedido[] = [];
          for (let i = 0; i < res.rows.length; i++) {
            const row = res.rows.item(i) as { Tipo: string; SubTipo: string | null; Nombre: string; Precio: number; Cantidad: number };
            const prodFake: PlatoBebida = {
              IDPlatosBebidas: 0,
              Tipo: row.Tipo,
              SubTipo: row.SubTipo,
              Nombre: row.Nombre,
              Unidades: 0,
              CostoProduccion: 0,
              PrecioVenta: row.Precio,
              Activo: 1,
              PlatoDelDia: 1,
            };
            items.push({ product: prodFake, cantidad: row.Cantidad });
          }
          setCarrito(items);
        });
      });
    } else {
      setCarrito([]);
      setOrdenActual(null);
    }
  }, [ordenId]);

  const addItem = (p: PlatoBebida, delta: number) => {
    setCarrito(prev => {
      const idx = prev.findIndex(
        l => l.product.Nombre === p.Nombre && l.product.Tipo === p.Tipo && (l.product.SubTipo || '') === (p.SubTipo || '')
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

  const subtotal = carrito.reduce((s, l) => s + l.cantidad * l.product.PrecioVenta, 0);
  const impuesto = subtotal * 0.1;
  const total = subtotal + impuesto;

  const cancelarPedido = () => {
    Alert.alert('Cancelar', '¿Cancelar pedido actual? Se marcará la orden como CANCELADA y se dejará una observación.', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Sí',
        onPress: async () => {
          const idOrden = ordenActual;
          if (idOrden) {
            const db = await getDB();
            const observacion = 'Pedido cancelado por el usuario.';
            await db.executeSql(
              'UPDATE TOrden SET Estado = ?, Observaciones = ?, FechaCierre = ? WHERE IDOrden = ?',
              ['CANCELADO', observacion, new Date().toISOString(), idOrden]
            );
            if (mesaId) await db.executeSql('UPDATE TMesa SET Estado = ? WHERE IDMesa = ?', ['LIBRE', mesaId]);
          }
          setCarrito([]);
          setOrdenActual(null);
          navigation.goBack();
        },
      },
    ]);
  };

  /** Guarda el pedido y devuelve el IDOrden (o el actual si ya existía). */
  const guardarPedido = async (): Promise<number | null> => {
    if (!user || carrito.length === 0) return null;
    if (!mesaId && !ordenActual) {
      Alert.alert('Error', 'Seleccione una mesa');
      return null;
    }
    const db = await getDB();
    let idOrden = ordenActual;
    if (!idOrden && mesaId) {
      const fecha = new Date().toISOString();
      await db.executeSql(
        'INSERT INTO TOrden (NumeroMesa, Estado, FechaCreacion, IDMesa, IDUsuario) VALUES (?, ?, ?, ?, ?)',
        [numeroMesa ?? 0, 'ANOTADO', fecha, mesaId, user.IDUsuario]
      );
      const [res] = await db.executeSql('SELECT last_insert_rowid() as id');
      idOrden = (res.rows.item(0) as { id: number }).id;
      await db.executeSql('UPDATE TMesa SET Estado = ? WHERE IDMesa = ?', ['OCUPADO', mesaId]);
      setOrdenActual(idOrden);
    }
    if (idOrden) {
      await db.executeSql('DELETE FROM TOrdenItem WHERE IDOrden = ?', [idOrden]);
      for (const l of carrito) {
        await db.executeSql(
          'INSERT INTO TOrdenItem (Tipo, SubTipo, Nombre, Cantidad, Precio, IDOrden) VALUES (?, ?, ?, ?, ?, ?)',
          [l.product.Tipo, l.product.SubTipo ?? '', l.product.Nombre, l.cantidad, l.product.PrecioVenta, idOrden]
        );
      }
    }
    if (!ordenActual) Alert.alert('Guardado', 'Pedido guardado');
    return idOrden;
  };

  const pagar = async () => {
    if (carrito.length === 0) {
      Alert.alert('Aviso', 'No hay ítems en el pedido.');
      return;
    }
    if (!mesaId && !ordenActual) {
      Alert.alert('Error', 'Seleccione una mesa');
      return;
    }
    const idOrden = ordenActual ?? (await guardarPedido());
    if (!idOrden) return;
    if (!ordenActual) setOrdenActual(idOrden);
    setTicketData({
      idOrden,
      items: carrito.map(l => ({
        IDOrdenItem: 0,
        IDOrden: idOrden,
        Tipo: l.product.Tipo,
        SubTipo: l.product.SubTipo,
        Nombre: l.product.Nombre,
        Cantidad: l.cantidad,
        Precio: l.product.PrecioVenta,
      })),
      subtotal,
      total,
    });
    setMetodoPago('EFECTIVO');
    setTicketVisible(true);
  };

  const confirmarPago = async () => {
    const idOrden = ordenActual ?? ticketData?.idOrden;
    if (!idOrden) {
      setTicketVisible(false);
      setTicketData(null);
      return;
    }
    const db = await getDB();
    await db.executeSql(
      'UPDATE TOrden SET Estado = ?, FechaCierre = ?, TipoPago = ? WHERE IDOrden = ?',
      ['PAGADO', new Date().toISOString(), metodoPago, idOrden]
    );
    if (mesaId) await db.executeSql('UPDATE TMesa SET Estado = ? WHERE IDMesa = ?', ['LIBRE', mesaId]);
    setTicketVisible(false);
    setTicketData(null);
    setCarrito([]);
    setOrdenActual(null);
    navigation.goBack();
  };

  const secciones = (() => {
    const keys = new Map<string, PlatoBebida[]>();
    for (const p of productos) {
      const key = `${p.Tipo} / ${p.SubTipo}`;
      if (!keys.has(key)) keys.set(key, []);
      keys.get(key)!.push(p);
    }
    return Array.from(keys.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  })();

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>← Volver</Text>
        </TouchableOpacity>
        <View style={styles.mesaBadge}>
          <Text style={styles.mesaNum}>Mesa {mesaNum}</Text>
        </View>
        <View style={styles.leyenda}>
          <View style={styles.leyendaItem}>
            <View style={[styles.dot, { backgroundColor: colors.success }]} />
            <Text style={styles.leyendaText}>ANOTADO</Text>
          </View>
          <View style={styles.leyendaItem}>
            <View style={[styles.dot, { backgroundColor: colors.error }]} />
            <Text style={styles.leyendaText}>PAGADO</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {secciones.map(([titulo, prods]) => (
            <View key={titulo} style={styles.categoria}>
              <Text style={styles.catTitle}>{titulo}</Text>
              {prods.map(p => (
                <View key={p.IDPlatosBebidas} style={styles.filaProducto}>
                  <View style={styles.filaLeft}>
                    <Text style={styles.prodNombre}>{p.Nombre}</Text>
                    <Text style={styles.precio}>S/. {p.PrecioVenta.toFixed(2)}</Text>
                  </View>
                  <View style={styles.cantidadWrap}>
                    <TouchableOpacity style={styles.btnCant} onPress={() => addItem(p, -1)}>
                      <Text style={styles.btnCantText}>−</Text>
                    </TouchableOpacity>
                    <Text style={styles.cantNum}>
                      {carrito.find(l => l.product.Nombre === p.Nombre && l.product.Tipo === p.Tipo && (l.product.SubTipo || '') === (p.SubTipo || ''))?.cantidad ?? 0}
                    </Text>
                    <TouchableOpacity style={styles.btnCant} onPress={() => addItem(p, 1)}>
                      <Text style={styles.btnCantText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.footerBtnCancel} onPress={cancelarPedido}>
          <Text style={styles.footerBtnTextCancel}>CANCELAR PEDIDO</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.footerBtnPay} onPress={pagar}>
          <Text style={styles.footerBtnText}>PAGAR</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.guardarBtn} onPress={guardarPedido}>
        <Text style={styles.guardarBtnText}>GENERAR PEDIDO</Text>
      </TouchableOpacity>

      <Modal visible={ticketVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.ticketTitle}>PEDIDO N {ticketData?.idOrden ?? ordenActual ?? '—'}</Text>
            <View style={styles.ticketTable}>
              <View style={styles.ticketTableHeader}>
                <Text style={[styles.ticketTh, styles.ticketThDetalle]}>DETALLE</Text>
                <Text style={styles.ticketTh}>CANT</Text>
                <Text style={styles.ticketTh}>PRECIO</Text>
                <Text style={styles.ticketTh}>TOTAL</Text>
              </View>
              {ticketData?.items.map((item, i) => (
                <View key={i} style={styles.ticketTableRow}>
                  <Text style={[styles.ticketTd, styles.ticketTdDetalle]} numberOfLines={1}>{item.Nombre}</Text>
                  <Text style={styles.ticketTd}>{item.Cantidad}</Text>
                  <Text style={styles.ticketTd}>S/. {item.Precio.toFixed(2)}</Text>
                  <Text style={styles.ticketTd}>S/. {(item.Precio * item.Cantidad).toFixed(2)}</Text>
                </View>
              ))}
            </View>
            <View style={styles.metodoPagoRow}>
              <TouchableOpacity style={styles.radioRow} onPress={() => setMetodoPago('EFECTIVO')}>
                <View style={[styles.radio, metodoPago === 'EFECTIVO' && styles.radioOn]}>
                  {metodoPago === 'EFECTIVO' && <View style={styles.radioDot} />}
                </View>
                <Text style={styles.radioLabel}>EFECTIVO</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.radioRow} onPress={() => setMetodoPago('YAPE')}>
                <View style={[styles.radio, metodoPago === 'YAPE' && styles.radioOn]}>
                  {metodoPago === 'YAPE' && <View style={styles.radioDot} />}
                </View>
                <Text style={styles.radioLabel}>YAPE</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.printBtn} onPress={() => {}}>
              <Text style={styles.printIcon}>🖨</Text>
            </TouchableOpacity>
            <View style={styles.ticketTotalRow}>
              <Text style={styles.ticketTotalLabel}>TOTAL S/. {ticketData?.total.toFixed(2) ?? '0.00'}</Text>
            </View>
            <View style={styles.ticketButtons}>
              <TouchableOpacity style={styles.btnPagado} onPress={confirmarPago}>
                <Text style={styles.btnPagadoText}>PAGADO</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { color: colors.primary, fontWeight: '600', marginRight: 12 },
  mesaBadge: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  mesaNum: { color: colors.white, fontWeight: '700', fontSize: 16 },
  leyenda: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 16 },
  leyendaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  leyendaText: { fontSize: 12, color: colors.textLight },
  content: { flex: 1, padding: 16 },
  categoria: { marginBottom: 20 },
  catTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 8 },
  filaProducto: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  filaLeft: { flex: 1 },
  prodNombre: { fontSize: 14, color: colors.text },
  precio: { fontSize: 12, color: colors.textLight },
  cantidadWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnCant: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  btnCantText: { color: colors.white, fontSize: 18, fontWeight: '700' },
  cantNum: { minWidth: 24, textAlign: 'center', fontWeight: '600' },
  footer: { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1, borderTopColor: colors.border },
  footerBtnCancel: { flex: 1, padding: 14, borderRadius: 8, backgroundColor: colors.surface, alignItems: 'center' },
  footerBtnPay: { flex: 1, padding: 14, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center' },
  footerBtnText: { fontWeight: '700', color: colors.white },
  footerBtnTextCancel: { fontWeight: '700', color: colors.text },
  guardarBtn: { padding: 12, marginHorizontal: 16, marginBottom: 16, backgroundColor: colors.success, borderRadius: 8, alignItems: 'center' },
  guardarBtnText: { color: colors.white, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalContent: { backgroundColor: colors.white, borderRadius: 12, padding: 24 },
  ticketTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16, color: colors.text },
  ticketTable: { marginBottom: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 8 },
  ticketTableHeader: { flexDirection: 'row', backgroundColor: colors.surface, paddingVertical: 10, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  ticketTh: { fontSize: 12, fontWeight: '700', color: colors.text, width: 60, textAlign: 'right' },
  ticketThDetalle: { flex: 1, width: undefined, textAlign: 'left' },
  ticketTableRow: { flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  ticketTd: { fontSize: 13, color: colors.text, width: 60, textAlign: 'right' },
  ticketTdDetalle: { flex: 1, width: undefined, textAlign: 'left' },
  metodoPagoRow: { flexDirection: 'row', alignItems: 'center', gap: 24, marginBottom: 12 },
  radioRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.success },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.success },
  radioLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  printBtn: { alignSelf: 'flex-start', width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  printIcon: { fontSize: 22 },
  ticketTotalRow: { alignItems: 'flex-end', marginBottom: 16 },
  ticketTotalLabel: { fontSize: 16, fontWeight: '700', color: colors.text },
  ticketButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  btnPagado: { flex: 1, padding: 14, backgroundColor: '#6BB5E8', borderRadius: 8, alignItems: 'center' },
  btnPagadoText: { color: colors.white, fontWeight: '700', fontSize: 16 },
});
