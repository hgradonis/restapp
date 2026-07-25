import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useAuth } from '../context/AuthContext';
import { DrawerContent } from '../components/DrawerContent';
import { LoginScreen } from '../screens/LoginScreen';
import { PedidosScreen } from '../screens/PedidosScreen';
import { PlatosBebidasScreen } from '../screens/PlatosBebidasScreen';
import { PlatosDelDiaScreen } from '../screens/PlatosDelDiaScreen';
import { InformesScreen } from '../screens/InformesScreen';
import { UsuariosScreen } from '../screens/UsuariosScreen';
import { TomaPedidoScreen } from '../screens/TomaPedidoScreen';
import { MesasScreen } from '../screens/MesasScreen';
import { colors } from '../theme/colors';
import { StyleSheet } from 'react-native';

const loadingStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
});

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

function MainDrawer() {
  return (
    <Drawer.Navigator
      initialRouteName="Pedidos"
      drawerContent={props => <DrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: { width: 260, backgroundColor: colors.sidebar },
        swipeEnabled: false,
      }}
    >
      <Drawer.Screen name="Pedidos" component={PedidosScreen} />
      <Drawer.Screen name="PlatosBebidas" component={PlatosBebidasScreen} />
      <Drawer.Screen name="PlatosDelDia" component={PlatosDelDiaScreen} />
      <Drawer.Screen name="Mesas" component={MesasScreen} />
      <Drawer.Screen name="Informes" component={InformesScreen} />
      <Drawer.Screen name="Usuarios" component={UsuariosScreen} />
    </Drawer.Navigator>
  );
}

export function AppNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={loadingStyles.container}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainDrawer} />
            <Stack.Screen name="TomaPedido" component={TomaPedidoScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
