/**
 * Pantalla PEDIDOS: grid de mesas con círculos, timer ⏰ y puntos de estado (diseño referido).
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { getDB, type Mesa } from '../database/db';
import { ScreenWithMenuButton } from '../components/ScreenWithMenuButton';
import { colors } from '../theme/colors';

interface MesaConOrden extends Mesa {
  minutosActivo?: number;
  tieneOrden?: boolean;
  ordenId?: number;
}

const ESTADO_DOTS = [
  { key: 'a', color: colors.warning },
  { key: 'b', color: colors.primary },
  { key: 'c', color: colors.error },
  { key: 'd', color: colors.success },
];

export function PedidosScreen({ navigation }: any) {
  const [mesas, setMesas] = useState<MesaConOrden[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const db = await getDB();
    const [mesaRes] = await db.executeSql('SELECT * FROM TMesa ORDER BY NumeroMesa');
    const list: MesaConOrden[] = [];
    for (let i = 0; i < mesaRes.rows.length; i++) {
      list.push(mesaRes.rows.item(i) as unknown as MesaConOrden);
    }
    const [ordenRes] = await db.executeSql(
      'SELECT IDOrden, IDMesa, FechaCreacion FROM TOrden WHERE Estado = ?',
      ['ANOTADO']
    );
    const ordenPorMesa: Record<number, { fecha: string; idOrden: number }> = {};
    for (let i = 0; i < ordenRes.rows.length; i++) {
      const row = ordenRes.rows.item(i) as { IDOrden: number; IDMesa: number; FechaCreacion: string };
      ordenPorMesa[row.IDMesa] = { fecha: row.FechaCreacion, idOrden: row.IDOrden };
    }
    const now = Date.now();
    const listWithTimer = list.map(m => {
      const orden = ordenPorMesa[m.IDMesa];
      const minutos = orden
        ? Math.floor((now - new Date(orden.fecha).getTime()) / 60000)
        : 0;
      return {
        ...m,
        minutosActivo: minutos,
        tieneOrden: !!orden,
        ordenId: orden?.idOrden,
      };
    });
    setMesas(listWithTimer);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const isActiva = (m: MesaConOrden) => m.Estado === 'OCUPADO' || m.tieneOrden;

  return (
    <ScreenWithMenuButton>
      <View style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <View style={styles.grid}>
            {mesas.map(m => (
              <TouchableOpacity
                key={m.IDMesa}
                style={[styles.cell, !isActiva(m) && styles.cellInactiva]}
                onPress={() =>
                  (navigation.getParent() as any)?.navigate('TomaPedido', {
                    mesaId: m.IDMesa,
                    numeroMesa: m.NumeroMesa,
                    ordenId: m.ordenId ?? undefined,
                  })
                }
              >
                <View style={styles.dotsRow}>
                  {ESTADO_DOTS.map(d => (
                    <View
                      key={d.key}
                      style={[
                        styles.dot,
                        {
                          backgroundColor: isActiva(m) ? d.color : colors.border,
                        },
                      ]}
                    />
                  ))}
                </View>
                <View
                  style={[
                    styles.timerBadge,
                    !isActiva(m) && styles.timerInactivo,
                  ]}
                >
                  <Text style={styles.timerText}>
                    ⏰: {m.minutosActivo ?? 0}
                  </Text>
                </View>
                <View
                  style={[
                    styles.mesaCircle,
                    !isActiva(m) && styles.mesaCircleInactiva,
                  ]}
                >
                  <Text
                    style={[
                      styles.mesaNum,
                      !isActiva(m) && styles.mesaNumInactiva,
                    ]}
                  >
                    {m.NumeroMesa}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>
    </ScreenWithMenuButton>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { flexGrow: 1, padding: 16 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 1,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 8,
    overflow: 'hidden',
    padding: 8,
  },
  cell: {
    width: '32%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 8,
  },
  cellInactiva: { backgroundColor: colors.background },
  dotsRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  timerBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: colors.surface,
    marginBottom: 8,
  },
  timerInactivo: { backgroundColor: colors.border },
  timerText: { fontSize: 12, fontWeight: '600', color: colors.text },
  mesaCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mesaCircleInactiva: { backgroundColor: colors.border },
  mesaNum: { fontSize: 22, fontWeight: '700', color: colors.white },
  mesaNumInactiva: { color: colors.textLight },
});
