import React, { useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { PinKeyboard } from '../components/PinKeyboard';
import { colors } from '../theme/colors';

export function LoginScreen() {
  const { loginByPin } = useAuth();
  const insets = useSafeAreaInsets();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDigit = async (digit: string) => {
    if (loading) return;
    if (pin.length >= 6) return;
    const next = pin + digit;
    setPin(next);
    setError('');
    if (next.length === 6) {
      setLoading(true);
      const ok = await loginByPin(next);
      if (!ok) {
        setError('PIN incorrecto');
        setPin('');
      }
      setLoading(false);
    }
  };

  const handleBackspace = () => {
    setPin(p => p.slice(0, -1));
    setError('');
  };

  const handleIngresar = async () => {
    if (loading) return;
    if (pin.length !== 6) { setError('Ingrese 6 dígitos'); return; }
    setLoading(true);
    const ok = await loginByPin(pin);
    if (!ok) { setError('PIN incorrecto'); setPin(''); }
    setLoading(false);
  };

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      {/* Mitad izquierda — logo */}
      <View style={styles.logoSection}>
        <Image
          source={require('../assets/logorestapp.png')}
          style={styles.logoImg}
          resizeMode="contain"
        />
      </View>

      {/* Mitad derecha — formulario */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.form}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Text style={styles.label}>PIN</Text>
        <TextInput
          style={styles.pinInput}
          value={pin.replace(/./g, '•')}
          placeholder="••••••"
          placeholderTextColor={colors.textLight}
          editable={false}
        />

        {error
          ? <Text style={styles.error}>{error}</Text>
          : <Text style={styles.errorPlaceholder}> </Text>
        }

        <PinKeyboard onDigit={handleDigit} onBackspace={handleBackspace} />

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleIngresar}
          activeOpacity={0.8}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? 'VERIFICANDO...' : 'INGRESAR'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.background,
  },
  logoSection: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImg: {
    width: 220,
    height: 220,
  },
  scroll: { flex: 1 },
  form: {
    padding: 20,
    paddingTop: 16,
  },
  label: {
    fontSize: 13,
    color: colors.text,
    marginBottom: 6,
    fontWeight: '600',
  },
  pinInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 22,
    letterSpacing: 8,
    marginBottom: 4,
    backgroundColor: colors.white,
    color: colors.text,
  },
  error: { color: colors.error, fontSize: 12, marginBottom: 8, height: 18 },
  errorPlaceholder: { fontSize: 12, marginBottom: 8, height: 18 },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 14,
  },
  buttonDisabled: { backgroundColor: colors.textLight },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
