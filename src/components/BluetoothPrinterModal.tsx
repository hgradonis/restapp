/**
 * BluetoothPrinterModal
 * Muestra la lista de impresoras BT disponibles, permite seleccionar una
 * y lanza la impresión del recibo.
 */
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors } from '../theme/colors';
import {
  BTDevice,
  ReceiptData,
  clearPreferredPrinter,
  connectPrinter,
  disconnectPrinter,
  getPreferredPrinter,
  printReceipt,
  requestBluetoothPermissions,
  savePreferredPrinter,
  scanDevices,
} from '../services/PrinterService';

interface Props {
  visible: boolean;
  receiptData: ReceiptData;
  onClose: () => void;
  onFallback: () => void; // usa Share.share como alternativa
}

type Phase =
  | 'checking'       // verificando permisos / impresora guardada
  | 'connecting'     // conectando a la impresora preferida
  | 'printing'       // imprimiendo
  | 'scanning'       // buscando impresoras BT
  | 'select'         // lista de dispositivos para elegir
  | 'done'           // impresión exitosa
  | 'error';         // error

export function BluetoothPrinterModal({ visible, receiptData, onClose, onFallback }: Props) {
  const [phase, setPhase]               = useState<Phase>('checking');
  const [devices, setDevices]           = useState<BTDevice[]>([]);
  const [preferred, setPreferred]       = useState<BTDevice | null>(null);
  const [errorMsg, setErrorMsg]         = useState('');
  const [connecting, setConnecting]     = useState<string | null>(null); // address en curso

  // ── Al abrirse el modal ─────────────────────────────────────────────────
  useEffect(() => {
    if (!visible) return;
    setPhase('checking');
    setErrorMsg('');
    setDevices([]);

    if (Platform.OS !== 'android') {
      // iOS no soporta Bluetooth Clásico con esta librería
      setPhase('error');
      setErrorMsg('La impresión Bluetooth solo está disponible en Android.\nUsa "Compartir" para enviar el ticket.');
      return;
    }

    (async () => {
      const ok = await requestBluetoothPermissions();
      if (!ok) {
        setPhase('error');
        setErrorMsg('Se necesitan permisos Bluetooth para imprimir.\nVe a Ajustes > Aplicaciones > restapp > Permisos.');
        return;
      }

      const pref = await getPreferredPrinter();
      if (pref) {
        setPreferred(pref);
        await tryConnect(pref);
      } else {
        await doScan();
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // ── Conexión y impresión ─────────────────────────────────────────────────
  const tryConnect = async (device: BTDevice) => {
    setPhase('connecting');
    setConnecting(device.address);
    try {
      await connectPrinter(device.address);
      await doPrint();
    } catch {
      // Impresora preferida no disponible → mostrar selector
      setConnecting(null);
      await doScan();
    }
  };

  const doPrint = async () => {
    setPhase('printing');
    try {
      await printReceipt(receiptData);
      setPhase('done');
    } catch (e: any) {
      setPhase('error');
      setErrorMsg(e?.message ?? 'Error al imprimir. Verifica que la impresora esté encendida.');
    } finally {
      try { await disconnectPrinter(); } catch { /* ok */ }
      setConnecting(null);
    }
  };

  const doScan = async () => {
    setPhase('scanning');
    try {
      const found = await scanDevices();
      setDevices(found);
      setPhase('select');
    } catch (e: any) {
      setPhase('error');
      setErrorMsg(e?.message ?? 'No se pudo escanear dispositivos Bluetooth.');
    }
  };

  const selectDevice = async (device: BTDevice) => {
    await savePreferredPrinter(device);
    setPreferred(device);
    await tryConnect(device);
  };

  const handleChangeDevice = async () => {
    await clearPreferredPrinter();
    setPreferred(null);
    await doScan();
  };

  // ── Renderizado ──────────────────────────────────────────────────────────
  const renderContent = () => {
    switch (phase) {

      case 'checking':
      case 'connecting':
        return (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>
              {phase === 'checking'
                ? 'Iniciando Bluetooth...'
                : `Conectando con\n${preferred?.name ?? connecting ?? '...'}`}
            </Text>
          </View>
        );

      case 'scanning':
        return (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Buscando impresoras...</Text>
            <Text style={styles.hintText}>Asegúrate de que la impresora esté{'\n'}encendida y emparejada con este dispositivo.</Text>
          </View>
        );

      case 'printing':
        return (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.success} />
            <Text style={styles.loadingText}>Imprimiendo boleta...</Text>
          </View>
        );

      case 'done':
        return (
          <View style={styles.centered}>
            <Text style={styles.doneIcon}>✅</Text>
            <Text style={styles.doneText}>¡Boleta impresa!</Text>
            {preferred && (
              <Text style={styles.deviceName}>{preferred.name ?? preferred.address}</Text>
            )}
            <TouchableOpacity style={styles.btnPrimary} onPress={onClose}>
              <Text style={styles.btnPrimaryText}>CERRAR</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnLink} onPress={handleChangeDevice}>
              <Text style={styles.btnLinkText}>Cambiar impresora</Text>
            </TouchableOpacity>
          </View>
        );

      case 'error':
        return (
          <View style={styles.centered}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorText}>{errorMsg}</Text>
            <TouchableOpacity style={styles.btnPrimary} onPress={onFallback}>
              <Text style={styles.btnPrimaryText}>📤 COMPARTIR COMO TEXTO</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnLink} onPress={onClose}>
              <Text style={styles.btnLinkText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        );

      case 'select':
        return (
          <View style={styles.selectWrap}>
            <Text style={styles.selectTitle}>Selecciona tu impresora</Text>
            <Text style={styles.hintText}>
              {devices.length === 0
                ? 'No se encontraron dispositivos.\nEmpareja la impresora en Ajustes > Bluetooth y vuelve a intentar.'
                : `${devices.length} dispositivo${devices.length > 1 ? 's' : ''} encontrado${devices.length > 1 ? 's' : ''}.`}
            </Text>
            <ScrollView style={styles.deviceList}>
              {devices.map(d => (
                <TouchableOpacity
                  key={d.address}
                  style={styles.deviceRow}
                  onPress={() => selectDevice(d)}
                  disabled={connecting === d.address}
                >
                  <View style={styles.deviceIcon}>
                    <Text style={styles.deviceIconText}>🖨️</Text>
                  </View>
                  <View style={styles.deviceInfo}>
                    <Text style={styles.deviceName}>{d.name ?? 'Dispositivo sin nombre'}</Text>
                    <Text style={styles.deviceAddress}>{d.address}</Text>
                  </View>
                  {connecting === d.address
                    ? <ActivityIndicator size="small" color={colors.primary} />
                    : <Text style={styles.deviceArrow}>›</Text>
                  }
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.btnSecondary} onPress={doScan}>
              <Text style={styles.btnSecondaryText}>🔄 Buscar de nuevo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnLink} onPress={onFallback}>
              <Text style={styles.btnLinkText}>📤 Compartir como texto en su lugar</Text>
            </TouchableOpacity>
          </View>
        );
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Handle */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>🖨️ Imprimir boleta</Text>
            {phase !== 'printing' && phase !== 'connecting' && (
              <TouchableOpacity onPress={onClose}>
                <Text style={styles.closeBtn}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          {renderContent()}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
    minHeight: 280,
    maxHeight: '75%',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  closeBtn: { fontSize: 18, color: colors.textLight, padding: 4 },

  centered: { padding: 24, alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 15, color: colors.text, textAlign: 'center', fontWeight: '600' },
  hintText: { fontSize: 12, color: colors.textLight, textAlign: 'center', lineHeight: 18 },

  doneIcon: { fontSize: 48 },
  doneText: { fontSize: 18, fontWeight: '700', color: colors.success },

  errorIcon: { fontSize: 40 },
  errorText: { fontSize: 13, color: colors.error, textAlign: 'center', lineHeight: 20 },

  selectWrap: { padding: 16, flex: 1 },
  selectTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 6 },
  deviceList: { maxHeight: 220, marginVertical: 10 },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10,
  },
  deviceIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceIconText: { fontSize: 18 },
  deviceInfo: { flex: 1 },
  deviceName: { fontSize: 14, fontWeight: '600', color: colors.text },
  deviceAddress: { fontSize: 11, color: colors.textLight },
  deviceArrow: { fontSize: 22, color: colors.textLight },

  btnPrimary: {
    backgroundColor: colors.primary,
    paddingVertical: 13,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
    width: '100%',
  },
  btnPrimaryText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  btnSecondary: {
    backgroundColor: colors.surface,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  btnSecondaryText: { color: colors.text, fontWeight: '600', fontSize: 13 },
  btnLink: { paddingVertical: 10, alignItems: 'center' },
  btnLinkText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
});
