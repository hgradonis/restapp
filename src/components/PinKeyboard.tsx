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
              activeOpacity={0.7}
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
  container: { gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  key: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyEmpty: { backgroundColor: 'transparent', borderWidth: 0 },
  digit: { fontSize: 20, fontWeight: '600', color: colors.text },
  backText: { fontSize: 18, color: colors.text },
});
