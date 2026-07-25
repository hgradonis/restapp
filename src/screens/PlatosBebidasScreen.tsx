import React, { useCallback, useEffect, useRef, useState } from 'react';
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

// ⚠️ Incluye todos los SubTipos que usa el seed (Sopa, Postre, etc.)
const SUBTIPOS: Record<string, string[]> = {
  Almuerzo: ['Plato Fuerte', 'Sopa', 'Entrada', 'Acompañamiento', 'Postre'],
  Bebida:   ['Fría', 'Caliente'],
  Extra:    ['Adicional', 'Salsa'],
};

const DEFAULT_SUBTIPO: Record<string, string> = {
  Almuerzo: 'Plato Fuerte',
  Bebida:   'Fría',
  Extra:    'Adicional',
};

export function PlatosBebidasScreen() {
  const scrollRef = useRef<ScrollView>(null);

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

  useEffect(() => { load(); }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  /** Cambia el tipo desde los chips → resetea subTipo al default */
  const handleTipoChange = (newTipo: string) => {
    setTipo(newTipo);
    setSubTipo(DEFAULT_SUBTIPO[newTipo] ?? '');
  };

  const clearForm = () => {
    setNombre('');
    setUnidades('');
    setCostoProduccion('');
    setPrecioVenta('');
    setTipo('Almuerzo');
    setSubTipo('Plato Fuerte');
    setEditingId(null);
  };

  const crear = async () => {
    if (!nombre.trim()) {
      Alert.alert('Aviso', 'Ingresa el nombre del plato.');
      return;
    }
    const db = await getDB();
    await db.executeSql(
      'INSERT INTO TPlatosBebidas (Tipo, SubTipo, Nombre, Unidades, CostoProduccion, PrecioVenta, Activo, PlatoDelDia) VALUES (?, ?, ?, ?, ?, ?, 1, 0)',
      [tipo, subTipo, nombre.trim(), parseInt(unidades, 10) || 0,
       parseFloat(costoProduccion) || 0, parseFloat(precioVenta) || 0]
    );
    clearForm();
    load();
  };

  const modificar = async () => {
    if (editingId == null) {
      Alert.alert('Aviso', 'Selecciona un plato de la lista para modificar.');
      return;
    }
    if (!nombre.trim()) {
      Alert.alert('Aviso', 'Ingresa el nombre del plato.');
      return;
    }
    const db = await getDB();
    await db.executeSql(
      'UPDATE TPlatosBebidas SET Tipo=?, SubTipo=?, Nombre=?, Unidades=?, CostoProduccion=?, PrecioVenta=? WHERE IDPlatosBebidas=?',
      [tipo, subTipo, nombre.trim(), parseInt(unidades, 10) || 0,
       parseFloat(costoProduccion) || 0, parseFloat(precioVenta) || 0, editingId]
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
    // Fija directamente tipo + subTipo SIN pasar por handleTipoChange
    // (handleTipoChange resetea subTipo al default, aquí queremos el del plato)
    setTipo(p.Tipo);
    setSubTipo(p.SubTipo || '');
    setNombre(p.Nombre);
    setUnidades(String(p.Unidades));
    setCostoProduccion(String(p.CostoProduccion));
    setPrecioVenta(String(p.PrecioVenta));
    setEditingId(p.IDPlatosBebidas);
    // Scroll al formulario para que sea visible
    scrollRef.current?.scrollTo({ x: 0, y: 0, animated: true });
  };

  const toggleActivo = async (p: PlatoBebida) => {
    const db = await getDB();
    await db.executeSql(
      'UPDATE TPlatosBebidas SET Activo = ? WHERE IDPlatosBebidas = ?',
      [p.Activo ? 0 : 1, p.IDPlatosBebidas]
    );
    load();
  };

  const subtipos = SUBTIPOS[tipo] ?? [];

  return (
    <ScreenWithMenuButton>
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        keyboardShouldPersistTaps="handled"
      >
        {/* Formulario */}
        <View style={[styles.section, editingId != null && styles.sectionEditing]}>
          {editingId != null ? (
            <View style={styles.editingBanner}>
              <Text style={styles.editingText}>✏️ Editando plato ID {editingId}</Text>
              <TouchableOpacity onPress={clearForm}>
                <Text style={styles.cancelEdit}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.title}>PLATOS Y BEBIDAS</Text>
          )}

          <Text style={styles.label}>Tipo</Text>
          <View style={styles.chipRow}>
            {TIPOS.map(t => (
              <TouchableOpacity
                key={t}
                style={[styles.chip, tipo === t && styles.chipActive]}
                onPress={() => handleTipoChange(t)}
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
            placeholder="Nombre del plato"
            placeholderTextColor={colors.textLight}
          />

          <View style={styles.row2}>
            <View style={styles.halfField}>
              <Text style={styles.label}>Costo producción</Text>
              <TextInput
                style={styles.input}
                value={costoProduccion}
                onChangeText={setCostoProduccion}
                placeholder="0.00"
                keyboardType="decimal-pad"
                placeholderTextColor={colors.textLight}
              />
            </View>
            <View style={styles.halfField}>
              <Text style={styles.label}>Precio venta</Text>
              <TextInput
                style={styles.input}
                value={precioVenta}
                onChangeText={setPrecioVenta}
                placeholder="0.00"
                keyboardType="decimal-pad"
                placeholderTextColor={colors.textLight}
              />
            </View>
            <View style={styles.halfField}>
              <Text style={styles.label}>Unidades</Text>
              <TextInput
                style={styles.input}
                value={unidades}
                onChangeText={setUnidades}
                placeholder="0"
                keyboardType="number-pad"
                placeholderTextColor={colors.textLight}
              />
            </View>
          </View>

          <View style={styles.buttons}>
            <TouchableOpacity
              style={[styles.btn, editingId != null && styles.btnSecondary]}
              onPress={crear}
              disabled={editingId != null}
            >
              <Text style={styles.btnText}>CREAR</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, editingId == null && styles.btnDisabled]}
              onPress={modificar}
            >
              <Text style={styles.btnText}>MODIFICAR</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnDelete, editingId == null && styles.btnDisabled]}
              onPress={() => editingId != null && eliminar(editingId)}
            >
              <Text style={styles.btnText}>ELIMINAR</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tabla */}
        <View style={styles.tableWrap}>
          <View style={styles.rowHeader}>
            <Text style={[styles.cell, styles.cellTipo]}>Tipo / Sub</Text>
            <Text style={[styles.cell, styles.cellName]}>Nombre</Text>
            <Text style={[styles.cell, styles.cellPrecio]}>S/.</Text>
            <Text style={[styles.cell, styles.cellAct]}>Activo</Text>
            <Text style={[styles.cell, styles.cellAction]}>Editar</Text>
          </View>
          {list.map(p => (
            <TouchableOpacity
              key={p.IDPlatosBebidas}
              style={[
                styles.row,
                !p.Activo && styles.rowInactiva,
                editingId === p.IDPlatosBebidas && styles.rowEditing,
              ]}
              onPress={() => editar(p)}
              activeOpacity={0.7}
            >
              <View style={styles.cellTipo}>
                <Text style={styles.cellSubText}>{p.Tipo}</Text>
                <Text style={styles.cellSubSmall}>{p.SubTipo ?? '-'}</Text>
              </View>
              <Text style={[styles.cell, styles.cellName]} numberOfLines={2}>{p.Nombre}</Text>
              <Text style={[styles.cell, styles.cellPrecio]}>{Number(p.PrecioVenta).toFixed(2)}</Text>
              <TouchableOpacity style={styles.cellAct} onPress={() => toggleActivo(p)}>
                <View style={[styles.activoBadge, p.Activo ? styles.activoBadgeOn : styles.activoBadgeOff]}>
                  <Text style={[styles.activoText, p.Activo ? styles.activoTextOn : styles.activoTextOff]}>
                    {p.Activo ? 'ON' : 'OFF'}
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cellAction}
                onPress={() => editar(p)}
              >
                <Text style={styles.link}>Editar</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </ScreenWithMenuButton>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  section: { padding: 16 },
  sectionEditing: {
    backgroundColor: colors.primary + '08',
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  },
  editingBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.primary + '18',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary + '44',
  },
  editingText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  cancelEdit: { fontSize: 13, color: colors.error, fontWeight: '600' },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: colors.text },
  label: { fontSize: 12, color: colors.textLight, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    backgroundColor: colors.white,
    color: colors.text,
    fontSize: 14,
  },
  row2: { flexDirection: 'row', gap: 10 },
  halfField: { flex: 1 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 12 },
  chipTextActive: { color: colors.white },
  buttons: { flexDirection: 'row', gap: 8, marginTop: 4 },
  btn: { flex: 1, backgroundColor: colors.primary, padding: 12, borderRadius: 8, alignItems: 'center' },
  btnSecondary: { backgroundColor: colors.border },
  btnDisabled: { backgroundColor: colors.border },
  btnDelete: { backgroundColor: colors.error },
  btnText: { color: colors.white, fontWeight: '700', fontSize: 12 },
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
  rowInactiva: { opacity: 0.45 },
  rowEditing: {
    backgroundColor: colors.primary + '12',
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  cell: { color: colors.text, fontSize: 12 },
  cellTipo: { width: 72 },
  cellSubText: { fontSize: 11, color: colors.text, fontWeight: '600' },
  cellSubSmall: { fontSize: 10, color: colors.textLight },
  cellName: { flex: 1, paddingRight: 4, fontSize: 12 },
  cellPrecio: { width: 44, textAlign: 'right', fontSize: 12 },
  cellAct: { width: 48, alignItems: 'center' },
  cellAction: { width: 44, alignItems: 'center' },
  activoBadge: { paddingHorizontal: 6, paddingVertical: 3, borderRadius: 10, borderWidth: 1 },
  activoBadgeOn: { backgroundColor: colors.success + '22', borderColor: colors.success },
  activoBadgeOff: { backgroundColor: colors.border, borderColor: colors.textLight },
  activoText: { fontSize: 10, fontWeight: '700' },
  activoTextOn: { color: colors.success },
  activoTextOff: { color: colors.textLight },
  link: { color: colors.primary, fontWeight: '600', fontSize: 12 },
});
