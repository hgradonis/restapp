import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../theme/colors';

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'back'],
];

interface PinKeyboardProps {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
}

export function PinKeyboard({ onDigit, onBackspace }: PinKeyboardProps) {
  return (
    <View style={styles.container}>
      {ROWS.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((key, j) => (
            <TouchableOpacity
              key={j}
              style={[styles.key, !key && styles.keyEmpty]}
              onPress={() => (key === 'back' ? onBackspace() : key && onDigit(key))}
              disabled={!key}
            >
              {key === 'back' ? (
                <Text style={styles.backText}>⌫</Text>
              ) : key ? (
                <Text style={styles.digit}>{key}</Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  key: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyEmpty: { backgroundColor: 'transparent', borderWidth: 0 },
  digit: { fontSize: 22, fontWeight: '600', color: colors.text },
  backText: { fontSize: 22, color: colors.text },
});
