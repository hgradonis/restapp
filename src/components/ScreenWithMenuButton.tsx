import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { DrawerActions } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

const ROUTE_TITLES: Record<string, string> = {
  Pedidos: 'PEDIDOS',
  PlatosBebidas: 'PLATOS Y BEBIDAS',
  PlatosDelDia: 'PLATOS DEL DÍA',
  Mesas: 'MESAS',
  Informes: 'INFORMES',
  Usuarios: 'USUARIOS',
};

export function ScreenWithMenuButton({ children }: { children: React.ReactNode }) {
  const navigation = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const title = ROUTE_TITLES[route.name] ?? '';

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {/* Barra de cabecera fija */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <View style={styles.hamburger}>
            <View style={styles.line} />
            <View style={styles.line} />
            <View style={styles.line} />
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
        {/* Espaciador para centrar el título */}
        <View style={styles.headerRight} />
      </View>

      {/* Contenido de la pantalla */}
      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingBottom: 10,
    gap: 12,
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hamburger: { gap: 5 },
  line: {
    width: 20,
    height: 2,
    backgroundColor: colors.white,
    borderRadius: 1,
  },
  headerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: colors.white,
    letterSpacing: 0.5,
  },
  headerRight: { width: 40 },
  content: { flex: 1 },
});
