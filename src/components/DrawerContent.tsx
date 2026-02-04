import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';

const MENU = [
  { name: 'PEDIDOS', key: 'Pedidos' },
  { name: 'PLATOS Y BEBIDAS', key: 'PlatosBebidas' },
  { name: 'PLATOS DEL DIA', key: 'PlatosDelDia' },
  { name: 'INFORMES / REPORTES', key: 'Informes' },
  { name: 'USUARIOS', key: 'Usuarios' },
];

export function DrawerContent(props: any) {
  const { user, logout } = useAuth();
  const state = props.state;
  const currentRoute = state?.routes?.[state.index]?.name ?? 'Pedidos';

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>restapp</Text>
        {user ? (
          <Text style={styles.user}>{user.Nombre}</Text>
        ) : null}
      </View>
      {MENU.map(item => (
        <DrawerItem
          key={item.key}
          label={item.name}
          onPress={() => props.navigation.navigate(item.key)}
          labelStyle={styles.label}
          activeTintColor={'red'}
          inactiveTintColor={colors.white}
          activeBackgroundColor={colors.primaryDark}
          focused={currentRoute === item.key}
          style={currentRoute === item.key ? styles.itemActive : styles.itemInactive}
        />
      ))}
      <DrawerItem
        label="SALIR"
        onPress={() => logout()}
        labelStyle={[styles.label, styles.salir]}
        inactiveTintColor={colors.white}
      />
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 16, backgroundColor: colors.sidebar },
  header: { paddingHorizontal: 16, paddingBottom: 16 },
  title: { fontSize: 20, fontWeight: '700', color: colors.white },
  user: { fontSize: 12, color: colors.white, opacity: 0.9, marginTop: 4 },
  label: { fontSize: 14, fontWeight: '600' },
  itemActive: { backgroundColor: colors.surface, marginHorizontal: 8, borderRadius: 8 },
  itemInactive: {},
  salir: { marginTop: 'auto' },
});
