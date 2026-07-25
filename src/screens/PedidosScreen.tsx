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
  ordenEstado?: string;
}

const ESTADO_COLOR: Record<string, string> = {
  ANOTADO: colors.warning,
  LISTO: colors.primary,
  SERVIDO: colors.success,
};

const LEYENDA = [
  { estado: 'LIBRE', label: 'Libre', color: colors.border },
  { estado: 'ANOTADO', label: 'Anotado', color: colors.warning },
  { estado: 'LISTO', label: 'Listo', color: colors.primary },
  { estado: 'SERVIDO', label: 'Servido', color: colors.success },
];

export function PedidosScreen({ navigation }: any) {
  const [mesas, setMesas] = useState<MesaConOrden[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const db = await getDB();
    const [mesaRes] = await db.executeSql('SELECT * FROM TMesa ORDER BY NumeroMesa');
    const list: MesaConOrden[] = [];
    for (let i = 0; i < mesaRes.rows.length; i++)
      list.push(mesaRes.rows.item(i) as unknown as MesaConOrden);

    const [ordenRes] = await db.executeSql(
      'SELECT IDOrden, IDMesa, FechaCreacion, Estado FROM TOrden WHERE Estado IN (?,?,?) ORDER BY FechaCreacion DESC',
      ['ANOTADO', 'LISTO', 'SERVIDO']
    );
    const ordenPorMesa: Record<number, { fecha: string; idOrden: number; estado: string }> = {};
    for (let i = 0; i < ordenRes.rows.length; i++) {
      const row = ordenRes.rows.item(i) as {
        IDOrden: number; IDMesa: number; FechaCreacion: string; Estado: string;
      };
      if (!ordenPorMesa[row.IDMesa]) {
        ordenPorMesa[row.IDMesa] = { fecha: row.FechaCreacion, idOrden: row.IDOrden, estado: row.Estado };
      }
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
        ordenEstado: orden?.estado,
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

  const isActiva = (m: MesaConOrden) => m.tieneOrden || m.Estado === 'OCUPADO';

  const getColor = (m: MesaConOrden) => {
    if (m.ordenEstado && ESTADO_COLOR[m.ordenEstado]) return ESTADO_COLOR[m.ordenEstado];
    return isActiva(m) ? colors.primary : colors.border;
  };

  return (
    <ScreenWithMenuButton>
      <View style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <View style={styles.leyenda}>
            {LEYENDA.map(l => (
              <View key={l.estado} style={styles.leyendaItem}>
                <View style={[styles.leyendaDot, { backgroundColor: l.color }]} />
                <Text style={styles.leyendaText}>{l.label}</Text>
              </View>
            ))}
          </View>
          <View style={styles.grid}>
            {mesas.map(m => {
              const color = getColor(m);
              return (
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
                  <View
                    style={[
                      styles.timerBadge,
                      isActiva(m)
                        ? { backgroundColor: color + '22' }
                        : styles.timerInactivo,
                    ]}
                  >
                    <Text
                      style={[
                        styles.timerText,
                        isActiva(m) ? { color } : { color: colors.textLight },
                      ]}
                    >
                      ⏰ {m.minutosActivo ?? 0}m
                    </Text>
                  </View>
                  <View style={[styles.mesaCircle, { backgroundColor: color }]}>
                    <Text style={styles.mesaNum}>{m.NumeroMesa}</Text>
                  </View>
                  {m.ordenEstado ? (
                    <Text style={[styles.estadoTag, { color }]}>{m.ordenEstado}</Text>
                  ) : (
                    <Text style={styles.libreTag}>LIBRE</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </ScreenWithMenuButton>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { flexGrow: 1, padding: 16 },
  leyenda: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12 },
  leyendaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  leyendaDot: { width: 10, height: 10, borderRadius: 5 },
  leyendaText: { fontSize: 11, color: colors.textLight, fontWeight: '500' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 12,
    padding: 12,
  },
  cell: {
    width: '30%',
    aspectRatio: 0.85,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 8,
    gap: 6,
  },
  cellInactiva: { backgroundColor: colors.background },
  timerBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  timerInactivo: { backgroundColor: colors.border },
  timerText: { fontSize: 11, fontWeight: '600' },
  mesaCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mesaNum: { fontSize: 22, fontWeight: '700', color: colors.white },
  estadoTag: { fontSize: 10, fontWeight: '700' },
  libreTag: { fontSize: 10, fontWeight: '600', color: colors.textLight },
});
