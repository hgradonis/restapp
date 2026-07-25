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
import { getDB, type Mesa } from '../database/db';
import { ScreenWithMenuButton } from '../components/ScreenWithMenuButton';
import { colors } from '../theme/colors';

const ESTADO_COLOR: Record<string, string> = {
  LIBRE: colors.success,
  OCUPADO: colors.error,
};

export function MesasScreen() {
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const db = await getDB();
    const [res] = await db.executeSql('SELECT * FROM TMesa ORDER BY NumeroMesa');
    const arr: Mesa[] = [];
    for (let i = 0; i < res.rows.length; i++)
      arr.push(res.rows.item(i) as unknown as Mesa);
    setMesas(arr);
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const agregarMesa = async () => {
    const db = await getDB();
    const nextNum =
      mesas.length > 0 ? Math.max(...mesas.map(m => m.NumeroMesa)) + 1 : 1;
    await db.executeSql(
      'INSERT INTO TMesa (NumeroMesa, Estado) VALUES (?, ?)',
      [nextNum, 'LIBRE']
    );
    load();
  };

  const eliminarMesa = (m: Mesa) => {
    if (m.Estado === 'OCUPADO') {
      Alert.alert('Aviso', 'No se puede eliminar una mesa ocupada.');
      return;
    }
    Alert.alert('Eliminar Mesa', `¿Eliminar Mesa ${m.NumeroMesa}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const db = await getDB();
          const [res] = await db.executeSql(
            "SELECT COUNT(*) as c FROM TOrden WHERE IDMesa = ? AND Estado IN ('ANOTADO','LISTO','SERVIDO')",
            [m.IDMesa]
          );
          const count = (res.rows.item(0) as { c: number }).c;
          if (count > 0) {
            Alert.alert('Aviso', 'Esta mesa tiene pedidos activos y no se puede eliminar.');
            return;
          }
          // Eliminar historial de órdenes e ítems de la mesa (limpieza en cascada)
          const [ordRes] = await db.executeSql(
            'SELECT IDOrden FROM TOrden WHERE IDMesa = ?', [m.IDMesa]
          );
          for (let i = 0; i < ordRes.rows.length; i++) {
            const oid = (ordRes.rows.item(i) as { IDOrden: number }).IDOrden;
            await db.executeSql('DELETE FROM TOrdenItem WHERE IDOrden = ?', [oid]);
          }
          await db.executeSql('DELETE FROM TOrden WHERE IDMesa = ?', [m.IDMesa]);
          await db.executeSql('DELETE FROM TMesa WHERE IDMesa = ?', [m.IDMesa]);
          load();
        },
      },
    ]);
  };

  const liberarMesa = (m: Mesa) => {
    Alert.alert('Liberar Mesa', `¿Marcar Mesa ${m.NumeroMesa} como LIBRE?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Confirmar',
        onPress: async () => {
          const db = await getDB();
          await db.executeSql(
            'UPDATE TMesa SET Estado = ? WHERE IDMesa = ?',
            ['LIBRE', m.IDMesa]
          );
          load();
        },
      },
    ]);
  };

  const resetearTodas = () => {
    Alert.alert('Resetear Todas', '¿Marcar todas las mesas como LIBRE?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Confirmar',
        style: 'destructive',
        onPress: async () => {
          const db = await getDB();
          await db.executeSql('UPDATE TMesa SET Estado = ?', ['LIBRE']);
          load();
        },
      },
    ]);
  };

  const libres = mesas.filter(m => m.Estado === 'LIBRE').length;
  const ocupadas = mesas.filter(m => m.Estado === 'OCUPADO').length;

  return (
    <ScreenWithMenuButton>
      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.section}>
          <Text style={styles.title}>GESTIÓN DE MESAS</Text>

          {/* Resumen */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{mesas.length}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={[styles.statCard, styles.statLibre]}>
              <Text style={[styles.statNum, { color: colors.success }]}>{libres}</Text>
              <Text style={styles.statLabel}>Libres</Text>
            </View>
            <View style={[styles.statCard, styles.statOcupada]}>
              <Text style={[styles.statNum, { color: colors.error }]}>{ocupadas}</Text>
              <Text style={styles.statLabel}>Ocupadas</Text>
            </View>
          </View>

          {/* Acciones */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.btnAgregar} onPress={agregarMesa}>
              <Text style={styles.btnAgregarText}>+ AGREGAR MESA</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnReset} onPress={resetearTodas}>
              <Text style={styles.btnResetText}>RESETEAR TODAS</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Lista de mesas */}
        <View style={styles.list}>
          {mesas.map(m => (
            <View key={m.IDMesa} style={styles.card}>
              <View
                style={[
                  styles.estadoBar,
                  { backgroundColor: ESTADO_COLOR[m.Estado] || colors.border },
                ]}
              />
              <View style={styles.cardLeft}>
                <Text style={styles.mesaNum}>Mesa {m.NumeroMesa}</Text>
                <Text
                  style={[
                    styles.mesaEstado,
                    { color: ESTADO_COLOR[m.Estado] || colors.text },
                  ]}
                >
                  {m.Estado}
                </Text>
              </View>
              <View style={styles.cardActions}>
                {m.Estado === 'OCUPADO' && (
                  <TouchableOpacity style={styles.btnLiberar} onPress={() => liberarMesa(m)}>
                    <Text style={styles.btnLiberarText}>Liberar</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.btnEliminar}
                  onPress={() => eliminarMesa(m)}
                >
                  <Text style={styles.btnEliminarText}>Eliminar</Text>
                </TouchableOpacity>
              </View>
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
  title: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 16 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statLibre: {
    backgroundColor: colors.success + '11',
    borderColor: colors.success + '44',
  },
  statOcupada: {
    backgroundColor: colors.error + '11',
    borderColor: colors.error + '44',
  },
  statNum: { fontSize: 24, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 11, color: colors.textLight, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10 },
  btnAgregar: {
    flex: 1,
    backgroundColor: colors.primary,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnAgregarText: { color: colors.white, fontWeight: '700' },
  btnReset: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnResetText: { color: colors.text, fontWeight: '700' },
  list: { padding: 16, paddingTop: 0, gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  estadoBar: { width: 6, alignSelf: 'stretch' },
  cardLeft: { flex: 1, padding: 14 },
  mesaNum: { fontSize: 16, fontWeight: '700', color: colors.text },
  mesaEstado: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  cardActions: { flexDirection: 'row', gap: 8, padding: 12 },
  btnLiberar: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: colors.success + '22',
    borderWidth: 1,
    borderColor: colors.success + '66',
  },
  btnLiberarText: { fontSize: 12, color: colors.success, fontWeight: '600' },
  btnEliminar: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.error + '66',
  },
  btnEliminarText: { fontSize: 12, color: colors.error, fontWeight: '600' },
});
