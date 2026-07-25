import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';

const MENU = [
  { name: 'PEDIDOS', key: 'Pedidos' },
  { name: 'PLATOS Y BEBIDAS', key: 'PlatosBebidas' },
  { name: 'PLATOS DEL DIA', key: 'PlatosDelDia' },
  { name: 'MESAS', key: 'Mesas' },
  { name: 'INFORMES / REPORTES', key: 'Informes' },
  { name: 'USUARIOS', key: 'Usuarios' },
];

export function DrawerContent(props: any) {
  const { user, logout } = useAuth();
  const state = props.state;
  const currentRoute = state?.routes?.[state.index]?.name ?? 'Pedidos';

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.scrollContent}>
      <View style={styles.inner}>
        <View>
          <View style={styles.header}>
            <Text style={styles.title}>restapp</Text>
            {user ? (
              <Text style={styles.user}>{user.Nombre} • {user.Tipo}</Text>
            ) : null}
          </View>
          {MENU.map(item => (
            <DrawerItem
              key={item.key}
              label={item.name}
              onPress={() => props.navigation.navigate(item.key)}
              labelStyle={[styles.label, currentRoute === item.key && styles.labelActive]}
              inactiveTintColor={colors.white}
              activeTintColor={colors.white}
              activeBackgroundColor={colors.primaryDark}
              focused={currentRoute === item.key}
              style={currentRoute === item.key ? styles.itemActive : styles.itemInactive}
            />
          ))}
        </View>
        <View>
          <TouchableOpacity
            style={styles.devBtn}
            onPress={() => Linking.openURL('https://elbarrabas7.com')}
            activeOpacity={0.75}
          >
            <Text style={styles.devBtnLabel}>🛠 Desarrollador</Text>
            <Text style={styles.devBtnName}>Henderson Gibaja</Text>
            <Text style={styles.devBtnLink}>elbarrabas7.com ↗</Text>
          </TouchableOpacity>

          <DrawerItem
            label="SALIR"
            onPress={() => logout()}
            labelStyle={[styles.label, styles.salirLabel]}
            inactiveTintColor={colors.white}
          />
        </View>
      </View>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1, backgroundColor: colors.sidebar },
  inner: { flex: 1, justifyContent: 'space-between', paddingBottom: 16 },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.2)',
    marginBottom: 8,
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.white },
  user: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  label: { fontSize: 14, fontWeight: '600' },
  labelActive: { color: colors.white },
  itemActive: { backgroundColor: colors.primaryDark, marginHorizontal: 8, borderRadius: 8 },
  itemInactive: {},
  salirLabel: { color: 'rgba(255,255,255,0.75)' },
  devBtn: {
    marginHorizontal: 12,
    marginBottom: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
  },
  devBtnLabel: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.5)', letterSpacing: 1.2, marginBottom: 2 },
  devBtnName: { fontSize: 13, fontWeight: '700', color: colors.white, marginBottom: 2 },
  devBtnLink: { fontSize: 11, color: colors.primary, fontWeight: '600' },
});
