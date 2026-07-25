/**
 * PrinterService — Impresión por Bluetooth en impresoras térmicas ESC/POS
 *
 * Soporta las impresoras de 58mm y 80mm más comunes (Xprinter, GOOJPRT,
 * POS-5890, etc.) vía Bluetooth Clásico en Android.
 *
 * Librería: react-native-bluetooth-escpos-printer
 */
import { PermissionsAndroid, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PRINTER_KEY = '@restapp_printer';

// ── Tipos públicos ──────────────────────────────────────────────────────────

export interface BTDevice {
  name: string | null;
  address: string;
}

export interface ReceiptData {
  idOrden: number;
  mesaNum: number;
  comensales: number;
  nota?: string;
  items: Array<{ nombre: string; cantidad: number; precio: number }>;
  total: number;
  metodoPago: string;
}

// ── Carga lazy para no crashear si hay problemas de linking ─────────────────

let _BM: any = null;
let _BEP: any = null;

function getLib(): { BM: any; BEP: any } | null {
  try {
    if (!_BM) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const lib = require('react-native-bluetooth-escpos-printer');
      _BM  = lib.BluetoothManager;
      _BEP = lib.BluetoothEscposPrinter;
    }
    if (!_BM || !_BEP) return null;
    return { BM: _BM, BEP: _BEP };
  } catch {
    return null;
  }
}

// ── Permisos ────────────────────────────────────────────────────────────────

/** Solicita los permisos Bluetooth necesarios en Android. */
export async function requestBluetoothPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return false; // iOS usa BLE distinto

  try {
    if (Platform.Version >= 31) {
      // Android 12+
      const results = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      ]);
      return (
        results['android.permission.BLUETOOTH_CONNECT'] === PermissionsAndroid.RESULTS.GRANTED &&
        results['android.permission.BLUETOOTH_SCAN']    === PermissionsAndroid.RESULTS.GRANTED
      );
    } else {
      // Android 6–11 (necesita ubicación para escanear BT)
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }
  } catch {
    return false;
  }
}

// ── Bluetooth: escaneo y conexión ───────────────────────────────────────────

/** Activa BT (si está apagado) y devuelve dispositivos emparejados + encontrados. */
export async function scanDevices(): Promise<BTDevice[]> {
  const lib = getLib();
  if (!lib) throw new Error('Librería de impresora no disponible.');

  const { BM } = lib;

  const isEnabled: boolean = await BM.isBluetoothEnabled();
  if (!isEnabled) await BM.enableBluetooth();

  // El resultado puede venir como JSON string o como objeto según la versión
  const raw: any = await BM.scanDevices();

  const parse = (val: any): BTDevice[] => {
    if (!val) return [];
    if (typeof val === 'string') {
      try { return JSON.parse(val) as BTDevice[]; } catch { return []; }
    }
    if (Array.isArray(val)) return val as BTDevice[];
    return [];
  };

  // La librería devuelve { found, paired } o { devices }
  const found:  BTDevice[] = parse(raw?.found  ?? raw?.devices ?? null);
  const paired: BTDevice[] = parse(raw?.paired ?? null);

  // Unificamos y deduplicamos por dirección
  const map = new Map<string, BTDevice>();
  [...paired, ...found].forEach(d => {
    if (d?.address) map.set(d.address, d);
  });

  return Array.from(map.values()).filter(d => !!d.address);
}

/** Conecta a una impresora por su dirección MAC. */
export async function connectPrinter(address: string): Promise<void> {
  const lib = getLib();
  if (!lib) throw new Error('Librería de impresora no disponible.');
  await lib.BM.connect(address);
}

/** Desconecta la impresora activa. */
export async function disconnectPrinter(): Promise<void> {
  const lib = getLib();
  if (!lib) return;
  try { await lib.BM.disconnect(); } catch { /* ya desconectada */ }
}

// ── Preferencias ────────────────────────────────────────────────────────────

/** Guarda la impresora preferida en AsyncStorage. */
export async function savePreferredPrinter(device: BTDevice): Promise<void> {
  await AsyncStorage.setItem(PRINTER_KEY, JSON.stringify(device));
}

/** Carga la impresora preferida guardada. */
export async function getPreferredPrinter(): Promise<BTDevice | null> {
  try {
    const val = await AsyncStorage.getItem(PRINTER_KEY);
    return val ? (JSON.parse(val) as BTDevice) : null;
  } catch {
    return null;
  }
}

/** Elimina la impresora guardada (útil para "cambiar impresora"). */
export async function clearPreferredPrinter(): Promise<void> {
  await AsyncStorage.removeItem(PRINTER_KEY);
}

// ── Impresión ESC/POS ───────────────────────────────────────────────────────

const L = 0; // ALIGN_LEFT
const C = 1; // ALIGN_CENTER
const R = 2; // ALIGN_RIGHT

/**
 * Imprime un recibo de restaurante.
 * Diseñado para papel de 58mm (32 caracteres/línea).
 */
export async function printReceipt(data: ReceiptData): Promise<void> {
  const lib = getLib();
  if (!lib) throw new Error('Librería de impresora no disponible.');
  const { BEP } = lib;

  const ahora = new Date();
  const fecha =
    `${ahora.getDate().toString().padStart(2,'0')}/` +
    `${(ahora.getMonth()+1).toString().padStart(2,'0')}/` +
    `${ahora.getFullYear()} ` +
    `${ahora.getHours().toString().padStart(2,'0')}:` +
    `${ahora.getMinutes().toString().padStart(2,'0')}`;

  const opts0 = {};                          // texto normal
  const optsB = { fonttype: 1 };            // negrita
  const optsL = { widthtimes: 2, heighttimes: 2, fonttype: 1 }; // grande + negrita

  await BEP.printerInit();

  // ── Cabecera ──────────────────────────────────────────────────────────────
  await BEP.printerAlign(C);
  await BEP.printText('================================\n', opts0);
  await BEP.printText('        R E S T A P P\n', optsB);
  await BEP.printText('================================\n', opts0);

  await BEP.printText(`Pedido N°: ${data.idOrden}\n`, optsB);
  await BEP.printText(
    `Mesa: ${data.mesaNum}  |  ${data.comensales} persona${data.comensales > 1 ? 's' : ''}\n`,
    opts0
  );
  if (data.nota) {
    await BEP.printText(`Nota: ${data.nota}\n`, opts0);
  }
  await BEP.printText(`${fecha}\n`, opts0);
  await BEP.printText('--------------------------------\n', opts0);

  // ── Columnas (19 | 4 | 9 = 32 chars) ────────────────────────────────────
  await BEP.printerAlign(L);
  await BEP.printColumn(
    [19, 4, 9],
    [L,  C,  R],
    ['PRODUCTO', 'CANT', 'TOTAL'],
    optsB
  );
  await BEP.printText('--------------------------------\n', opts0);

  for (const item of data.items) {
    const nombre =
      item.nombre.length > 19
        ? item.nombre.substring(0, 18) + '.'
        : item.nombre;
    await BEP.printColumn(
      [19, 4, 9],
      [L,  C,  R],
      [
        nombre,
        String(item.cantidad),
        `S/.${(item.precio * item.cantidad).toFixed(2)}`,
      ],
      opts0
    );
  }

  // ── Total ─────────────────────────────────────────────────────────────────
  await BEP.printText('--------------------------------\n', opts0);
  await BEP.printerAlign(R);
  await BEP.printText(`TOTAL: S/. ${data.total.toFixed(2)}\n`, optsL);
  await BEP.printerAlign(L);
  await BEP.printText(`Metodo: ${data.metodoPago}\n`, optsB);

  // ── Pie ───────────────────────────────────────────────────────────────────
  await BEP.printerAlign(C);
  await BEP.printText('================================\n', opts0);
  await BEP.printText('  * Precios incluyen IGV\n',         opts0);
  await BEP.printText('   Gracias por su visita!\n',        opts0);
  await BEP.printText('================================\n', opts0);

  // Avance de papel para que el operario pueda cortar
  await BEP.printNewLine();
  await BEP.printNewLine();
  await BEP.printNewLine();
}
