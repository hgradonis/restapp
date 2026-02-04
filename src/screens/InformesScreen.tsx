/**
 * INFORMES / REPORTES: listado de pedidos y resumen.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
  Alert,
  RefreshControl,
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
  Total: number;
}

export function InformesScreen({ navigation }: any) {
  const [list, setList] = useState<PedidoRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const db = await getDB();
    const [res] = await db.executeSql(`
      SELECT o.IDOrden, o.IDMesa, o.Estado, o.FechaCreacion, m.NumeroMesa,
        COALESCE((SELECT SUM(oi.Cantidad * oi.Precio) FROM TOrdenItem oi WHERE oi.IDOrden = o.IDOrden), 0) as Total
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

  const eliminar = (id: number) => {
    Alert.alert('Eliminar', '¿Eliminar este pedido?', [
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

  const totalVentas = list
    .filter(r => r.Estado === 'PAGADO')
    .reduce((s, r) => s + r.Total, 0);

  return (
    <ScreenWithMenuButton>
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.section}>
          <Text style={styles.title}>INFORMES / REPORTES</Text>
          <View style={styles.resumen}>
            <Text style={styles.resumenLabel}>Total ventas (PAGADO)</Text>
            <Text style={styles.resumenValor}>S/. {totalVentas.toFixed(2)}</Text>
          </View>
        </View>
        <View style={styles.tableWrap}>
          <View style={styles.rowHeader}>
            <Text style={[styles.cell, styles.cellId]}>ID</Text>
            <Text style={[styles.cell, styles.cellEstado]}>Estado</Text>
            <Text style={[styles.cell, styles.cellMesa]}>Mesa</Text>
            <Text style={[styles.cell, styles.cellFecha]}>Fecha</Text>
            <Text style={[styles.cell, styles.cellTotal]}>Total</Text>
            <Text style={[styles.cell, styles.cellAction]}>Ver</Text>
            <Text style={[styles.cell, styles.cellAction]}>Eliminar</Text>
          </View>
          {list.map(row => (
            <View key={row.IDOrden} style={styles.row}>
              <Text style={[styles.cell, styles.cellId]}>{row.IDOrden}</Text>
              <Text style={[styles.cell, styles.cellEstado]}>{row.Estado}</Text>
              <Text style={[styles.cell, styles.cellMesa]}>{row.NumeroMesa}</Text>
              <Text style={[styles.cell, styles.cellFecha]}>
                {row.FechaCreacion?.slice(0, 16) || '-'}
              </Text>
              <Text style={[styles.cell, styles.cellTotal]}>
                S/. {row.Total?.toFixed(2) || '0.00'}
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
                <Text style={[styles.link, styles.linkDanger]}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenWithMenuButton>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  section: { padding: 16 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 16, color: colors.text },
  resumen: {
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resumenLabel: { fontSize: 12, color: colors.textLight },
  resumenValor: { fontSize: 20, fontWeight: '700', color: colors.text, marginTop: 4 },
  tableWrap: { padding: 16, paddingTop: 0 },
  rowHeader: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
  },
  row: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cell: {},
  cellId: { width: 40 },
  cellEstado: { width: 70 },
  cellMesa: { width: 40 },
  cellFecha: { width: 100 },
  cellTotal: { width: 60 },
  cellAction: { width: 50, justifyContent: 'center' },
  link: { color: colors.primary, fontWeight: '600', fontSize: 12 },
  linkDanger: { color: colors.error },
});
