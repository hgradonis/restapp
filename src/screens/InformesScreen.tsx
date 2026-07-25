import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
  Alert,
  RefreshControl,
  Share,
} from 'react-native';
import { getDB } from '../database/db';
import { ScreenWithMenuButton } from '../components/ScreenWithMenuButton';
import { colors } from '../theme/colors';

interface PedidoRow {
  IDOrden: number;
  IDMesa: number;
  Estado: string;
  NumeroMesa: number;
  FechaCreacion: string;
  TipoPago: string | null;
  Total: number;
}

type Filtro = 'hoy' | 'todo';

const ESTADO_COLOR: Record<string, string> = {
  PAGADO: colors.success,
  ANOTADO: colors.warning,
  LISTO: colors.primary,
  SERVIDO: '#6BB5E8',
  CANCELADO: colors.error,
};

export function InformesScreen({ navigation }: any) {
  const [list, setList] = useState<PedidoRow[]>([]);
  const [filtro, setFiltro] = useState<Filtro>('hoy');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const db = await getDB();
    const [res] = await db.executeSql(`
      SELECT o.IDOrden, o.IDMesa, o.Estado, o.FechaCreacion, o.TipoPago, m.NumeroMesa,
        COALESCE((SELECT SUM(oi.Cantidad * oi.Precio) FROM TOrdenItem oi WHERE oi.IDOrden = o.IDOrden), 0) AS Total
      FROM TOrden o
      JOIN TMesa m ON m.IDMesa = o.IDMesa
      ORDER BY o.FechaCreacion DESC
    `);
    const arr: PedidoRow[] = [];
    for (let i = 0; i < res.rows.length; i++)
      arr.push(res.rows.item(i) as unknown as PedidoRow);
    setList(arr);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const today = new Date().toISOString().slice(0, 10);
  const listFiltrada = filtro === 'hoy'
    ? list.filter(r => r.FechaCreacion?.startsWith(today))
    : list;

  const pagados = listFiltrada.filter(r => r.Estado === 'PAGADO');
  const totalVentas = pagados.reduce((s, r) => s + r.Total, 0);
  const totalEfectivo = pagados
    .filter(r => r.TipoPago === 'EFECTIVO')
    .reduce((s, r) => s + r.Total, 0);
  const totalYape = pagados
    .filter(r => r.TipoPago === 'YAPE')
    .reduce((s, r) => s + r.Total, 0);
  const totalPlin = pagados
    .filter(r => r.TipoPago === 'PLIN')
    .reduce((s, r) => s + r.Total, 0);
  const activos = listFiltrada.filter(r =>
    ['ANOTADO', 'LISTO', 'SERVIDO'].includes(r.Estado)
  ).length;
  const cancelados = listFiltrada.filter(r => r.Estado === 'CANCELADO').length;

  const exportarReporte = async () => {
    const sep  = '================================';
    const sep2 = '--------------------------------';
    const ahora = new Date();
    const fechaStr = `${ahora.getDate().toString().padStart(2,'0')}/${(ahora.getMonth()+1).toString().padStart(2,'0')}/${ahora.getFullYear()} ${ahora.getHours().toString().padStart(2,'0')}:${ahora.getMinutes().toString().padStart(2,'0')}`;
    const label = filtro === 'hoy' ? 'HOY' : 'HISTORIAL COMPLETO';

    const lineas = [
      sep,
      '        RESTAPP — REPORTE DE VENTAS',
      `  Período: ${label}   Generado: ${fechaStr}`,
      sep,
      `  TOTAL VENTAS   : S/. ${totalVentas.toFixed(2)}`,
      `  EFECTIVO       : S/. ${totalEfectivo.toFixed(2)}`,
      `  YAPE           : S/. ${totalYape.toFixed(2)}`,
      `  PLIN           : S/. ${totalPlin.toFixed(2)}`,
      `  Pedidos pagados: ${pagados.length}`,
      `  Activos        : ${activos}`,
      `  Cancelados     : ${cancelados}`,
      sep,
      `N°    MESA  ESTADO      FECHA           TOTAL     PAGO`,
      sep2,
      ...listFiltrada.map(r => {
        const mesa   = String(r.NumeroMesa).padStart(4);
        const estado = (r.Estado || '').padEnd(11);
        const fecha  = formatFecha(r.FechaCreacion).padEnd(15);
        const total2 = `S/. ${(r.Total || 0).toFixed(2)}`.padEnd(9);
        const pago   = r.TipoPago || '-';
        return `${String(r.IDOrden).padStart(4)}  ${mesa}  ${estado} ${fecha} ${total2} ${pago}`;
      }),
      sep2,
      `  Total de registros: ${listFiltrada.length}`,
      sep,
    ].join('\n');

    try {
      await Share.share({
        title: `Reporte RESTAPP — ${label}`,
        message: lineas,
      });
    } catch (_) {
      Alert.alert('Error', 'No se pudo compartir el reporte.');
    }
  };

  const eliminar = (id: number) => {
    Alert.alert('Eliminar', '¿Eliminar este pedido del historial?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const db = await getDB();
          await db.executeSql('DELETE FROM TOrdenItem WHERE IDOrden = ?', [id]);
          await db.executeSql('DELETE FROM TOrden WHERE IDOrden = ?', [id]);
          load();
        },
      },
    ]);
  };

  const ver = (id: number, idMesa: number, numeroMesa: number) => {
    (navigation.getParent() as any)?.navigate('TomaPedido', {
      ordenId: id,
      mesaId: idMesa,
      numeroMesa,
    });
  };

  const formatFecha = (iso: string) => {
    if (!iso) return '-';
    const d = new Date(iso);
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1)
      .toString()
      .padStart(2, '0')} ${d.getHours().toString().padStart(2, '0')}:${d
      .getMinutes()
      .toString()
      .padStart(2, '0')}`;
  };

  return (
    <ScreenWithMenuButton>
      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.section}>
          <Text style={styles.title}>INFORMES / REPORTES</Text>

          {/* Filtro hoy / todo + exportar */}
          <View style={styles.filtroRow}>
            {(['hoy', 'todo'] as Filtro[]).map(f => (
              <TouchableOpacity
                key={f}
                style={[styles.filtroBtn, filtro === f && styles.filtroBtnActive]}
                onPress={() => setFiltro(f)}
              >
                <Text style={[styles.filtroBtnText, filtro === f && styles.filtroBtnTextActive]}>
                  {f === 'hoy' ? 'Hoy' : 'Todo'}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.exportBtn} onPress={exportarReporte}>
              <Text style={styles.exportBtnText}>📤 Exportar</Text>
            </TouchableOpacity>
          </View>

          {/* Stats cards */}
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, styles.statCardMain]}>
              <Text style={styles.statLabel}>TOTAL VENTAS</Text>
              <Text style={styles.statValueMain}>S/. {totalVentas.toFixed(2)}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>EFECTIVO</Text>
              <Text style={styles.statValue}>S/. {totalEfectivo.toFixed(2)}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>YAPE</Text>
              <Text style={styles.statValue}>S/. {totalYape.toFixed(2)}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>PLIN</Text>
              <Text style={styles.statValue}>S/. {totalPlin.toFixed(2)}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>ACTIVOS</Text>
              <Text style={[styles.statValue, { color: colors.warning }]}>{activos}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>CANCELADOS</Text>
              <Text style={[styles.statValue, { color: colors.error }]}>{cancelados}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>PEDIDOS</Text>
              <Text style={styles.statValue}>{pagados.length}</Text>
            </View>
          </View>
        </View>

        {/* Table */}
        <View style={styles.tableWrap}>
          <View style={styles.rowHeader}>
            <Text style={[styles.cell, styles.cellId]}>N°</Text>
            <Text style={[styles.cell, styles.cellEstado]}>Estado</Text>
            <Text style={[styles.cell, styles.cellMesa]}>Mesa</Text>
            <Text style={[styles.cell, styles.cellFecha]}>Fecha</Text>
            <Text style={[styles.cell, styles.cellTotal]}>Total</Text>
            <Text style={[styles.cell, styles.cellAction]}>Ver</Text>
            <Text style={[styles.cell, styles.cellAction]}>Del.</Text>
          </View>
          {listFiltrada.length === 0 ? (
            <View style={styles.emptyTable}>
              <Text style={styles.emptyTableText}>Sin registros para este período.</Text>
            </View>
          ) : (
            listFiltrada.map(row => (
              <View key={row.IDOrden} style={styles.row}>
                <Text style={[styles.cell, styles.cellId]}>{row.IDOrden}</Text>
                <Text
                  style={[
                    styles.cell,
                    styles.cellEstado,
                    { color: ESTADO_COLOR[row.Estado] || colors.text },
                  ]}
                  numberOfLines={1}
                >
                  {row.Estado}
                </Text>
                <Text style={[styles.cell, styles.cellMesa]}>{row.NumeroMesa}</Text>
                <Text style={[styles.cell, styles.cellFecha]}>
                  {formatFecha(row.FechaCreacion)}
                </Text>
                <Text style={[styles.cell, styles.cellTotal]}>
                  S/.{row.Total?.toFixed(2) || '0.00'}
                </Text>
                <TouchableOpacity
                  style={styles.cellAction}
                  onPress={() => ver(row.IDOrden, row.IDMesa, row.NumeroMesa)}
                >
                  <Text style={styles.link}>Ver</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cellAction}
                  onPress={() => eliminar(row.IDOrden)}
                >
                  <Text style={[styles.link, styles.linkDanger]}>Del.</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </ScreenWithMenuButton>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  section: { padding: 16 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: colors.text },
  filtroRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  filtroBtn: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  filtroBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filtroBtnText: { fontWeight: '600', color: colors.textLight },
  filtroBtnTextActive: { color: colors.white },
  exportBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary + '66',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportBtnText: { fontWeight: '700', color: colors.primary, fontSize: 12 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: '28%',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statCardMain: {
    width: '100%',
    flex: 0,
    backgroundColor: colors.primary + '11',
    borderColor: colors.primary + '44',
  },
  statLabel: { fontSize: 10, color: colors.textLight, fontWeight: '600', marginBottom: 4 },
  statValue: { fontSize: 18, fontWeight: '700', color: colors.text },
  statValueMain: { fontSize: 26, fontWeight: '700', color: colors.primary },
  tableWrap: { padding: 16, paddingTop: 0 },
  rowHeader: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  cell: { color: colors.text, fontSize: 12 },
  cellId: { width: 32 },
  cellEstado: { width: 66, fontSize: 11 },
  cellMesa: { width: 36 },
  cellFecha: { flex: 1 },
  cellTotal: { width: 58, textAlign: 'right' },
  cellAction: { width: 36, alignItems: 'center' },
  link: { color: colors.primary, fontWeight: '600', fontSize: 12 },
  linkDanger: { color: colors.error },
  emptyTable: { padding: 24, alignItems: 'center' },
  emptyTableText: { color: colors.textLight },
});
