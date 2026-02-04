/**
 * PLATOS DEL DIA: seleccionas de todos los platos cuáles se podrán elegir en PEDIDOS.
 * Los que marques aquí serán los únicos disponibles al tomar un pedido.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { getDB, type PlatoBebida } from '../database/db';
import { ScreenWithMenuButton } from '../components/ScreenWithMenuButton';
import { colors } from '../theme/colors';

type Grupo = { titulo: string; subtipo: string | null; items: PlatoBebida[] };

export function PlatosDelDiaScreen() {
  const [list, setList] = useState<PlatoBebida[]>([]);
  const [seleccionados, setSeleccionados] = useState<Record<number, number>>({});
  const [saldoInicial, setSaldoInicial] = useState('20.00');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const db = await getDB();
    const [res] = await db.executeSql(
      'SELECT * FROM TPlatosBebidas WHERE Activo = 1 ORDER BY Tipo, SubTipo, Nombre'
    );
    const arr: PlatoBebida[] = [];
    for (let i = 0; i < res.rows.length; i++) {
      const row = res.rows.item(i) as unknown as PlatoBebida & { PlatoDelDia?: number };
      arr.push({
        ...row,
        PlatoDelDia: row.PlatoDelDia ?? 0,
      });
    }
    setList(arr);
    const sel: Record<number, number> = {};
    arr.forEach(p => { sel[p.IDPlatosBebidas] = p.PlatoDelDia; });
    setSeleccionados(sel);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const toggle = (id: number) => {
    setSeleccionados(prev => ({
      ...prev,
      [id]: prev[id] ? 0 : 1,
    }));
  };

  const guardar = async () => {
    const db = await getDB();
    for (const [idStr, valor] of Object.entries(seleccionados)) {
      const id = parseInt(idStr, 10);
      await db.executeSql('UPDATE TPlatosBebidas SET PlatoDelDia = ? WHERE IDPlatosBebidas = ?', [valor, id]);
    }
    Alert.alert('Guardado', 'Los platos del día se actualizaron. Solo estos podrán elegirse en PEDIDOS.');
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

  return (
    <ScreenWithMenuButton>
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.section}>
          <Text style={styles.title}>PLATOS DEL DIA</Text>
          <Text style={styles.saldo}>SALDO INICIAL: S/. {saldoInicial}</Text>
          <Text style={styles.subtitle}>
            Marca los platos que se podrán elegir hoy en PEDIDOS. Guarda los cambios al terminar.
          </Text>
        </View>
        {list.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No hay platos. Crea platos en PLATOS Y BEBIDAS.</Text>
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
                    <View style={[styles.checkbox, seleccionados[p.IDPlatosBebidas] ? styles.checkboxOn : null]}>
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
          <TouchableOpacity style={styles.btnGuardar} onPress={guardar}>
            <Text style={styles.btnGuardarText}>GUARDAR</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </ScreenWithMenuButton>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  section: { padding: 16 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 8, color: colors.text },
  saldo: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 4 },
  subtitle: { fontSize: 12, color: colors.textLight },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { color: colors.textLight },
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
  btnGuardarText: { color: colors.white, fontWeight: '700', fontSize: 16 },
});
