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
import { getDB, type Usuario } from '../database/db';
import { useAuth } from '../context/AuthContext';
import { ScreenWithMenuButton } from '../components/ScreenWithMenuButton';
import { colors } from '../theme/colors';

const TIPOS = ['Administrador', 'Mesero', 'Cajero'];

export function UsuariosScreen() {
  const { user: currentUser } = useAuth();
  const [list, setList] = useState<Usuario[]>([]);
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState('Mesero');
  const [password, setPassword] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const db = await getDB();
    const [res] = await db.executeSql('SELECT * FROM TUsuario ORDER BY Nombre');
    const arr: Usuario[] = [];
    for (let i = 0; i < res.rows.length; i++) arr.push(res.rows.item(i) as unknown as Usuario);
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

  const clearForm = () => {
    setNombre('');
    setTipo('Mesero');
    setPassword('');
    setEditingId(null);
  };

  const crear = async () => {
    if (!nombre.trim() || !password.trim()) return;
    const db = await getDB();
    await db.executeSql(
      'INSERT INTO TUsuario (Nombre, Tipo, Password) VALUES (?, ?, ?)',
      [nombre.trim(), tipo, password.trim()]
    );
    clearForm();
    load();
  };

  const modificar = async () => {
    if (editingId == null || !nombre.trim()) return;
    if (!password.trim()) {
      Alert.alert('Aviso', 'La contraseña (PIN) no puede estar vacía.');
      return;
    }
    const db = await getDB();
    await db.executeSql(
      'UPDATE TUsuario SET Nombre=?, Tipo=?, Password=? WHERE IDUsuario=?',
      [nombre.trim(), tipo, password.trim(), editingId]
    );
    clearForm();
    load();
  };

  const eliminar = (id: number) => {
    if (currentUser && id === currentUser.IDUsuario) {
      Alert.alert('Aviso', 'No puedes eliminar tu propia cuenta mientras estás conectado.');
      return;
    }
    if (list.length <= 1) {
      Alert.alert('Aviso', 'Debe haber al menos un usuario en el sistema.');
      return;
    }
    Alert.alert('Eliminar', '¿Eliminar este usuario?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const db = await getDB();
          await db.executeSql('DELETE FROM TUsuario WHERE IDUsuario = ?', [id]);
          clearForm();
          load();
        },
      },
    ]);
  };

  const editar = (u: Usuario) => {
    setNombre(u.Nombre);
    setTipo(u.Tipo);
    setPassword(u.Password);
    setEditingId(u.IDUsuario);
  };

  return (
    <ScreenWithMenuButton>
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.section}>
        <Text style={styles.title}>MODULO USUARIO</Text>
        <Text style={styles.label}>Nombre</Text>
        <TextInput style={styles.input} value={nombre} onChangeText={setNombre} placeholder="Nombre" placeholderTextColor={colors.textLight} />
        <Text style={styles.label}>Tipo de Usuario</Text>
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
        <Text style={styles.label}>Contraseña (para ingresar)</Text>
        <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Ej: 123456" secureTextEntry placeholderTextColor={colors.textLight} />
        <View style={styles.buttons}>
          <TouchableOpacity style={styles.btn} onPress={crear}>
            <Text style={styles.btnText}>CREAR</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btn} onPress={modificar}>
            <Text style={styles.btnText}>MODIFICAR</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, styles.btnDelete]} onPress={() => editingId != null && eliminar(editingId)}>
            <Text style={styles.btnText}>ELIMINAR</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.tableWrap}>
        <View style={styles.rowHeader}>
          <Text style={[styles.cell, styles.cellId]}>ID</Text>
          <Text style={[styles.cell, styles.cellName]}>Nombre</Text>
          <Text style={[styles.cell, styles.cellType]}>Tipo</Text>
          <Text style={[styles.cell, styles.cellAction]}>Editar</Text>
          <Text style={[styles.cell, styles.cellAction]}>Eliminar</Text>
        </View>
        {list.map(u => (
          <View key={u.IDUsuario} style={styles.row}>
            <Text style={[styles.cell, styles.cellId]}>{u.IDUsuario}</Text>
            <Text style={[styles.cell, styles.cellName]}>{u.Nombre}</Text>
            <Text style={[styles.cell, styles.cellType]}>{u.Tipo}</Text>
            <TouchableOpacity style={styles.cellAction} onPress={() => editar(u)}>
              <Text style={styles.link}>Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cellAction} onPress={() => eliminar(u.IDUsuario)}>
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
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginBottom: 12, backgroundColor: colors.white },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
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
  cellName: { width: 80 },
  cellType: { width: 90 },
  cellAction: { width: 56, justifyContent: 'center' },
  link: { color: colors.primary, fontWeight: '600', fontSize: 12 },
  linkDanger: { color: colors.error },
});
