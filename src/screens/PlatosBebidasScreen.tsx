/**
 * PLATOS Y BEBIDAS: CRUD con Tipo y SubTipo (sin Categoría).
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
  Alert,
  RefreshControl,
} from 'react-native';
import { getDB, type PlatoBebida } from '../database/db';
import { ScreenWithMenuButton } from '../components/ScreenWithMenuButton';
import { colors } from '../theme/colors';

const TIPOS = ['Almuerzo', 'Bebida', 'Extra'];
const SUBTIPOS_ALMUERZO = ['Plato Fuerte', 'Acompañamiento', 'Entrada'];
const SUBTIPOS_BEBIDA = ['Fría', 'Caliente'];
const SUBTIPOS_EXTRA = ['Adicional', 'Salsa'];

export function PlatosBebidasScreen() {
  const [list, setList] = useState<PlatoBebida[]>([]);
  const [tipo, setTipo] = useState('Almuerzo');
  const [subTipo, setSubTipo] = useState('Plato Fuerte');
  const [nombre, setNombre] = useState('');
  const [unidades, setUnidades] = useState('');
  const [costoProduccion, setCostoProduccion] = useState('');
  const [precioVenta, setPrecioVenta] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const db = await getDB();
    const [res] = await db.executeSql(
      'SELECT * FROM TPlatosBebidas ORDER BY Tipo, SubTipo, Nombre'
    );
    const arr: PlatoBebida[] = [];
    for (let i = 0; i < res.rows.length; i++)
      arr.push(res.rows.item(i) as unknown as PlatoBebida);
    setList(arr);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setSubTipo(tipo === 'Almuerzo' ? 'Plato Fuerte' : tipo === 'Bebida' ? 'Fría' : 'Adicional');
  }, [tipo]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const clearForm = () => {
    setNombre('');
    setUnidades('');
    setCostoProduccion('');
    setPrecioVenta('');
    setEditingId(null);
  };

  const crear = async () => {
    if (!nombre.trim()) return;
    const db = await getDB();
    await db.executeSql(
      'INSERT INTO TPlatosBebidas (Tipo, SubTipo, Nombre, Unidades, CostoProduccion, PrecioVenta, Activo) VALUES (?, ?, ?, ?, ?, ?, 1)',
      [
        tipo,
        subTipo,
        nombre.trim(),
        parseInt(unidades, 10) || 0,
        parseFloat(costoProduccion) || 0,
        parseFloat(precioVenta) || 0,
      ]
    );
    clearForm();
    load();
  };

  const modificar = async () => {
    if (editingId == null || !nombre.trim()) return;
    const db = await getDB();
    await db.executeSql(
      'UPDATE TPlatosBebidas SET Tipo=?, SubTipo=?, Nombre=?, Unidades=?, CostoProduccion=?, PrecioVenta=? WHERE IDPlatosBebidas=?',
      [
        tipo,
        subTipo,
        nombre.trim(),
        parseInt(unidades, 10) || 0,
        parseFloat(costoProduccion) || 0,
        parseFloat(precioVenta) || 0,
        editingId,
      ]
    );
    clearForm();
    load();
  };

  const eliminar = (id: number) => {
    Alert.alert('Eliminar', '¿Eliminar este plato/bebida?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const db = await getDB();
          await db.executeSql('DELETE FROM TPlatosBebidas WHERE IDPlatosBebidas = ?', [id]);
          clearForm();
          load();
        },
      },
    ]);
  };

  const editar = (p: PlatoBebida) => {
    setTipo(p.Tipo);
    setSubTipo(p.SubTipo || '');
    setNombre(p.Nombre);
    setUnidades(String(p.Unidades));
    setCostoProduccion(String(p.CostoProduccion));
    setPrecioVenta(String(p.PrecioVenta));
    setEditingId(p.IDPlatosBebidas);
  };

  const subtipos =
  tipo === 'Almuerzo'
    ? SUBTIPOS_ALMUERZO
    : tipo === 'Bebida'
      ? SUBTIPOS_BEBIDA
      : SUBTIPOS_EXTRA;


  return (
    <ScreenWithMenuButton>
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.section}>
          <Text style={styles.title}>PLATOS Y BEBIDAS</Text>
          <Text style={styles.label}>Tipo</Text>
          <View style={styles.chipRow}>
            {TIPOS.map(t => (
              <TouchableOpacity
                key={t}
                style={[styles.chip, tipo === t && styles.chipActive]}
                onPress={() => setTipo(t)}
              >
                <Text style={[styles.chipText, tipo === t && styles.chipTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.label}>SubTipo</Text>
          <View style={styles.chipRow}>
            {subtipos.map(s => (
              <TouchableOpacity
                key={s}
                style={[styles.chip, subTipo === s && styles.chipActive]}
                onPress={() => setSubTipo(s)}
              >
                <Text style={[styles.chipText, subTipo === s && styles.chipTextActive]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.label}>Nombre</Text>
          <TextInput
            style={styles.input}
            value={nombre}
            onChangeText={setNombre}
            placeholder="Nombre"
            placeholderTextColor={colors.textLight}
          />
          <Text style={styles.label}>Unidades</Text>
          <TextInput
            style={styles.input}
            value={unidades}
            onChangeText={setUnidades}
            placeholder="0"
            keyboardType="number-pad"
            placeholderTextColor={colors.textLight}
          />
          <Text style={styles.label}>Costo producción</Text>
          <TextInput
            style={styles.input}
            value={costoProduccion}
            onChangeText={setCostoProduccion}
            placeholder="0"
            keyboardType="decimal-pad"
            placeholderTextColor={colors.textLight}
          />
          <Text style={styles.label}>Precio venta</Text>
          <TextInput
            style={styles.input}
            value={precioVenta}
            onChangeText={setPrecioVenta}
            placeholder="0.00"
            keyboardType="decimal-pad"
            placeholderTextColor={colors.textLight}
          />
          <View style={styles.buttons}>
            <TouchableOpacity style={styles.btn} onPress={crear}>
              <Text style={styles.btnText}>CREAR</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btn} onPress={modificar}>
              <Text style={styles.btnText}>MODIFICAR</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnDelete]}
              onPress={() => editingId != null && eliminar(editingId)}
            >
              <Text style={styles.btnText}>ELIMINAR</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.tableWrap}>
          <View style={styles.rowHeader}>
            <Text style={[styles.cell, styles.cellId]}>ID</Text>
            <Text style={[styles.cell, styles.cellTipo]}>Tipo</Text>
            <Text style={[styles.cell, styles.cellSub]}>SubTipo</Text>
            <Text style={[styles.cell, styles.cellName]}>Nombre</Text>
            <Text style={[styles.cell, styles.cellPrecio]}>Precio</Text>
            <Text style={[styles.cell, styles.cellAct]}>Editar</Text>
            <Text style={[styles.cell, styles.cellAct]}>Eliminar</Text>
          </View>
          {list.map(p => (
            <View key={p.IDPlatosBebidas} style={styles.row}>
              <Text style={[styles.cell, styles.cellId]}>{p.IDPlatosBebidas}</Text>
              <Text style={[styles.cell, styles.cellTipo]}>{p.Tipo}</Text>
              <Text style={[styles.cell, styles.cellSub]}>{p.SubTipo ?? '-'}</Text>
              <Text style={[styles.cell, styles.cellName]} numberOfLines={1}>{p.Nombre}</Text>
              <Text style={[styles.cell, styles.cellPrecio]}>S/. {p.PrecioVenta}</Text>
              <TouchableOpacity style={styles.cellAct} onPress={() => editar(p)}>
                <Text style={styles.link}>Editar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cellAct} onPress={() => eliminar(p.IDPlatosBebidas)}>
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
  label: { fontSize: 12, color: colors.textLight, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    backgroundColor: colors.white,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.surface },
  chipActive: { backgroundColor: colors.primary },
  chipText: { color: colors.text },
  chipTextActive: { color: colors.white },
  buttons: { flexDirection: 'row', gap: 8 },
  btn: { flex: 1, backgroundColor: colors.primary, padding: 12, borderRadius: 8, alignItems: 'center' },
  btnDelete: { backgroundColor: colors.error },
  btnText: { color: colors.white, fontWeight: '600' },
  tableWrap: { padding: 16, paddingTop: 0 },
  rowHeader: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: colors.border },
  row: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  cell: {},
  cellId: { width: 36 },
  cellTipo: { width: 56 },
  cellSub: { width: 80 },
  cellName: { flex: 1, maxWidth: 100 },
  cellPrecio: { width: 48 },
  cellAct: { width: 56, justifyContent: 'center' },
  link: { color: colors.primary, fontWeight: '600', fontSize: 12 },
  linkDanger: { color: colors.error },
});
