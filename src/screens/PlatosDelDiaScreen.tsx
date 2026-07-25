import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDB, type PlatoBebida } from '../database/db';
import { ScreenWithMenuButton } from '../components/ScreenWithMenuButton';
import { colors } from '../theme/colors';

const SALDO_KEY = '@restapp_saldo_inicial';

type Grupo = { titulo: string; subtipo: string | null; items: PlatoBebida[] };

export function PlatosDelDiaScreen() {
  const [list, setList] = useState<PlatoBebida[]>([]);
  const [seleccionados, setSeleccionados] = useState<Record<number, number>>({});
  const [saldoInicial, setSaldoInicial] = useState('20.00');
  const [editandoSaldo, setEditandoSaldo] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hayDirty, setHayDirty] = useState(false);

  const load = useCallback(async () => {
    const db = await getDB();
    const [res] = await db.executeSql(
      'SELECT * FROM TPlatosBebidas WHERE Activo = 1 ORDER BY Tipo, SubTipo, Nombre'
    );
    const arr: PlatoBebida[] = [];
    for (let i = 0; i < res.rows.length; i++) {
      const row = res.rows.item(i) as unknown as PlatoBebida & { PlatoDelDia?: number };
      arr.push({ ...row, PlatoDelDia: row.PlatoDelDia ?? 0 });
    }
    setList(arr);
    const sel: Record<number, number> = {};
    arr.forEach(p => { sel[p.IDPlatosBebidas] = p.PlatoDelDia; });
    setSeleccionados(sel);
  }, []);

  useEffect(() => {
    load();
    AsyncStorage.getItem(SALDO_KEY).then(val => {
      if (val) setSaldoInicial(val);
    });
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const toggle = (id: number) => {
    setSeleccionados(prev => ({ ...prev, [id]: prev[id] ? 0 : 1 }));
    setHayDirty(true);
  };

  const seleccionarTodos = (valor: 0 | 1) => {
    setSeleccionados(prev => {
      const next = { ...prev };
      list.forEach(p => { next[p.IDPlatosBebidas] = valor; });
      return next;
    });
    setHayDirty(true);
  };

  const guardar = async () => {
    const db = await getDB();
    for (const [idStr, valor] of Object.entries(seleccionados)) {
      const id = parseInt(idStr, 10);
      await db.executeSql(
        'UPDATE TPlatosBebidas SET PlatoDelDia = ? WHERE IDPlatosBebidas = ?',
        [valor, id]
      );
    }
    await AsyncStorage.setItem(SALDO_KEY, saldoInicial);
    setHayDirty(false);
    Alert.alert('Guardado', 'Los platos del día se actualizaron correctamente.');
    load();
  };

  const grupos: Grupo[] = (() => {
    const map = new Map<string, Grupo>();
    for (const p of list) {
      const key = `${p.Tipo}|${p.SubTipo ?? ''}`;
      const label = p.SubTipo ? `${p.Tipo} — ${p.SubTipo}` : p.Tipo;
      if (!map.has(key)) map.set(key, { titulo: label, subtipo: p.SubTipo, items: [] });
      map.get(key)!.items.push(p);
    }
    return Array.from(map.values()).sort((a, b) => a.titulo.localeCompare(b.titulo));
  })();

  const totalSeleccionados = Object.values(seleccionados).filter(Boolean).length;

  return (
    <ScreenWithMenuButton>
      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.section}>
          <Text style={styles.title}>PLATOS DEL DIA</Text>

          {/* Saldo inicial */}
          <View style={styles.saldoCard}>
            <Text style={styles.saldoLabel}>SALDO INICIAL</Text>
            {editandoSaldo ? (
              <View style={styles.saldoEditRow}>
                <Text style={styles.saldoPrefix}>S/.</Text>
                <TextInput
                  style={styles.saldoInput}
                  value={saldoInicial}
                  onChangeText={setSaldoInicial}
                  keyboardType="decimal-pad"
                  autoFocus
                  onBlur={() => setEditandoSaldo(false)}
                />
              </View>
            ) : (
              <TouchableOpacity onPress={() => setEditandoSaldo(true)} style={styles.saldoValueRow}>
                <Text style={styles.saldoValue}>S/. {saldoInicial}</Text>
                <Text style={styles.saldoEditHint}>Toca para editar</Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.subtitle}>
            Marca los platos disponibles hoy. Solo estos aparecerán al tomar pedidos.
          </Text>

          <View style={styles.contadorRow}>
            <Text style={styles.contador}>{totalSeleccionados} seleccionados</Text>
            <View style={styles.quickBtns}>
              <TouchableOpacity style={styles.quickBtn} onPress={() => seleccionarTodos(1)}>
                <Text style={styles.quickBtnText}>Todos</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickBtn} onPress={() => seleccionarTodos(0)}>
                <Text style={styles.quickBtnText}>Ninguno</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {list.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              No hay platos activos.{'\n'}Crea platos en PLATOS Y BEBIDAS.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {grupos.map(g => (
              <View key={g.titulo} style={styles.grupo}>
                <Text style={styles.grupoTitulo}>{g.titulo}</Text>
                {g.items.map(p => (
                  <TouchableOpacity
                    key={p.IDPlatosBebidas}
                    style={styles.fila}
                    onPress={() => toggle(p.IDPlatosBebidas)}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        seleccionados[p.IDPlatosBebidas] ? styles.checkboxOn : null,
                      ]}
                    >
                      {seleccionados[p.IDPlatosBebidas] ? (
                        <Text style={styles.checkMark}>✓</Text>
                      ) : null}
                    </View>
                    <Text style={styles.nombre}>{p.Nombre}</Text>
                    <Text style={styles.precio}>S/. {p.PrecioVenta.toFixed(2)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ))}
          </View>
        )}

        {list.length > 0 && (
          <TouchableOpacity
            style={[styles.btnGuardar, !hayDirty && styles.btnGuardarSaved]}
            onPress={guardar}
          >
            <Text style={styles.btnGuardarText}>
              {hayDirty ? '💾 GUARDAR CAMBIOS ●' : '✓ GUARDADO'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </ScreenWithMenuButton>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  section: { padding: 16 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: colors.text },
  saldoCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  saldoLabel: { fontSize: 11, color: colors.textLight, fontWeight: '600', marginBottom: 4 },
  saldoValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  saldoValue: { fontSize: 22, fontWeight: '700', color: colors.text },
  saldoEditHint: { fontSize: 11, color: colors.textLight },
  saldoEditRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  saldoPrefix: { fontSize: 20, fontWeight: '700', color: colors.text },
  saldoInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
    paddingVertical: 2,
  },
  subtitle: { fontSize: 12, color: colors.textLight, marginBottom: 12 },
  contadorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  contador: { fontSize: 13, color: colors.textLight, fontWeight: '600' },
  quickBtns: { flexDirection: 'row', gap: 8 },
  quickBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickBtnText: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { color: colors.textLight, textAlign: 'center', lineHeight: 22 },
  list: { padding: 16, paddingTop: 0 },
  grupo: { marginBottom: 20 },
  grupoTitulo: { fontSize: 15, fontWeight: '700', color: colors.primary, marginBottom: 8 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.border,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.success, borderColor: colors.success },
  checkMark: { color: colors.white, fontWeight: '700', fontSize: 14 },
  nombre: { flex: 1, fontSize: 15, color: colors.text },
  precio: { fontSize: 14, color: colors.textLight },
  btnGuardar: {
    margin: 16,
    marginTop: 8,
    padding: 16,
    backgroundColor: colors.primary,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnGuardarSaved: { backgroundColor: colors.success },
  btnGuardarText: { color: colors.white, fontWeight: '700', fontSize: 16 },
});
