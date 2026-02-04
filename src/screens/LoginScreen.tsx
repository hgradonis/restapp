import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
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

  const handleDigit = (digit: string) => {
    if (pin.length < 6) {
      setPin(p => p + digit);
      setError('');
    }
  };

  const handleBackspace = () => setPin(p => p.slice(0, -1));

  const handleIngresar = async () => {
    if (pin.length !== 6) {
      setError('Ingrese 6 dígitos');
      return;
    }
    const ok = await loginByPin(pin);
    if (!ok) {
      setError('PIN incorrecto');
      setPin('');
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.logoSection}>
        <View style={styles.logoBox}>
          <Text style={styles.logoText}>LOGO</Text>
        </View>
      </View>
      <View style={styles.formSection}>
        <Text style={styles.label}>PIN</Text>
        <TextInput
          style={styles.pinInput}
          value={pin.replace(/./g, '•')}
          placeholder="••••••"
          placeholderTextColor={colors.textLight}
          editable={false}
          maxLength={6}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PinKeyboard onDigit={handleDigit} onBackspace={handleBackspace} />
        <TouchableOpacity style={styles.button} onPress={handleIngresar}>
          <Text style={styles.buttonText}>INGRESAR</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    flexDirection: 'row',
  },
  logoSection: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBox: {
    width: 120,
    height: 120,
    backgroundColor: colors.primaryDark,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: colors.white, fontSize: 18, fontWeight: '700' },
  formSection: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  label: {
    fontSize: 14,
    color: colors.text,
    marginBottom: 8,
    fontWeight: '600',
  },
  pinInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 14,
    fontSize: 24,
    letterSpacing: 8,
    marginBottom: 16,
    backgroundColor: colors.white,
  },
  error: { color: colors.error, marginBottom: 8, fontSize: 12 },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: 16 },
});
