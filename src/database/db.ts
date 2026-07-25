/**
 * Servicio SQLite para restapp
 */
import SQLite from 'react-native-sqlite-storage';
import { SCHEMA_STATEMENTS, SEED_PLATOS } from './schema';

SQLite.enablePromise(true);

const DB_NAME = 'restapp_v5.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  dbInstance = await SQLite.openDatabase({
    name: DB_NAME,
    location: 'default',
  });
  return dbInstance;
}

/** Elimina registros duplicados: deja uno por NumeroMesa (TMesa), uno por Tipo+SubTipo+Nombre (TPlatosBebidas), uno por Nombre+Tipo (TUsuario). */
export async function cleanupDuplicates(): Promise<void> {
  const db = await getDB();
  try {
    const [r] = await db.executeSql('SELECT NumeroMesa, MIN(IDMesa) as id FROM TMesa GROUP BY NumeroMesa');
    const keep: number[] = [];
    for (let i = 0; i < r.rows.length; i++) keep.push((r.rows.item(i) as { id: number }).id);
    if (keep.length > 0) {
      const placeholders = keep.map(() => '?').join(',');
      await db.executeSql(`DELETE FROM TMesa WHERE IDMesa NOT IN (${placeholders})`, keep);
    }
  } catch (_) {}
  try {
    const [r] = await db.executeSql('SELECT MIN(IDPlatosBebidas) as id FROM TPlatosBebidas GROUP BY Tipo, SubTipo, Nombre');
    const keep: number[] = [];
    for (let i = 0; i < r.rows.length; i++) keep.push((r.rows.item(i) as { id: number }).id);
    if (keep.length > 0) {
      const placeholders = keep.map(() => '?').join(',');
      await db.executeSql(`DELETE FROM TPlatosBebidas WHERE IDPlatosBebidas NOT IN (${placeholders})`, keep);
    }
  } catch (_) {}
  try {
    const [r] = await db.executeSql('SELECT Nombre, Tipo, MIN(IDUsuario) as id FROM TUsuario GROUP BY Nombre, Tipo');
    const keep: number[] = [];
    for (let i = 0; i < r.rows.length; i++) keep.push((r.rows.item(i) as { id: number }).id);
    if (keep.length > 0) {
      const placeholders = keep.map(() => '?').join(',');
      await db.executeSql(`DELETE FROM TUsuario WHERE IDUsuario NOT IN (${placeholders})`, keep);
    }
  } catch (_) {}
}

/** Devuelve true si la tabla tiene al menos un registro. */
async function tableHasData(table: string): Promise<boolean> {
  const db = await getDB();
  const [res] = await db.executeSql(`SELECT COUNT(*) as c FROM ${table}`);
  const c = (res.rows.item(0) as { c: number }).c;
  return c > 0;
}

export async function initDB(): Promise<void> {
  const db = await getDB();
  for (const stmt of SCHEMA_STATEMENTS) {
    await db.executeSql(stmt);
  }
  await cleanupDuplicates();
  if (!(await tableHasData('TMesa'))) {
    for (let i = 0; i < 6; i++) {
      await db.executeSql('INSERT INTO TMesa (NumeroMesa, Estado) VALUES (?, ?)', [i + 1, 'LIBRE']);
    }
  }
  if (!(await tableHasData('TUsuario'))) {
    await db.executeSql('INSERT INTO TUsuario (Nombre, Tipo, Password) VALUES (?, ?, ?)', ['Admin', 'Administrador', '123456']);
  }
  if (!(await tableHasData('TPlatosBebidas'))) {
    for (const row of SEED_PLATOS) {
      await db.executeSql(
        'INSERT INTO TPlatosBebidas (Tipo, SubTipo, Nombre, Unidades, CostoProduccion, PrecioVenta, Activo, PlatoDelDia) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
        [row.Tipo, row.SubTipo, row.Nombre, row.Unidades, row.CostoProduccion, row.PrecioVenta, row.PlatoDelDia ?? 0]
      );
    }
  }
  try {
    await db.executeSql('ALTER TABLE TPlatosBebidas ADD COLUMN PlatoDelDia INTEGER NOT NULL DEFAULT 0');
  } catch (_) {}
  // Migración: garantizar que todos los Platos Fuertes de Almuerzo estén a S/. 8.00
  try {
    await db.executeSql(
      "UPDATE TPlatosBebidas SET PrecioVenta = 8.0, CostoProduccion = 3.5 WHERE Tipo = 'Almuerzo' AND SubTipo = 'Plato Fuerte'"
    );
  } catch (_) {}
  await migrateTOrdenAddCancelado(db);
}

/** Permite Estado CANCELADO en TOrden (recrea la tabla si hace falta). */
async function migrateTOrdenAddCancelado(db: SQLite.SQLiteDatabase): Promise<void> {
  try {
    await db.executeSql('DROP TABLE IF EXISTS TOrden_new');
    await db.executeSql(
      `CREATE TABLE TOrden_new (
        IDOrden INTEGER PRIMARY KEY AUTOINCREMENT,
        NumeroMesa INTEGER NOT NULL,
        Estado TEXT NOT NULL CHECK (Estado IN ('ANOTADO','LISTO','SERVIDO','PAGADO','CANCELADO')),
        FechaCreacion TEXT NOT NULL,
        FechaCierre TEXT,
        TipoPago TEXT,
        Nota TEXT,
        Observaciones TEXT,
        IDMesa INTEGER NOT NULL,
        IDUsuario INTEGER NOT NULL,
        FOREIGN KEY (IDMesa) REFERENCES TMesa(IDMesa),
        FOREIGN KEY (IDUsuario) REFERENCES TUsuario(IDUsuario))`
    );
    await db.executeSql(
      'INSERT INTO TOrden_new (IDOrden, NumeroMesa, Estado, FechaCreacion, FechaCierre, TipoPago, Nota, Observaciones, IDMesa, IDUsuario) SELECT IDOrden, NumeroMesa, Estado, FechaCreacion, FechaCierre, TipoPago, Nota, Observaciones, IDMesa, IDUsuario FROM TOrden'
    );
    await db.executeSql('DROP TABLE TOrden');
    await db.executeSql('ALTER TABLE TOrden_new RENAME TO TOrden');
    await db.executeSql('CREATE INDEX IF NOT EXISTS idx_orden_estado ON TOrden(Estado)');
    await db.executeSql('CREATE INDEX IF NOT EXISTS idx_orden_mesa ON TOrden(IDMesa)');
  } catch (_) {}
}

export function closeDB(): Promise<void> {
  if (dbInstance) {
    const d = dbInstance;
    dbInstance = null;
    return d.close();
  }
  return Promise.resolve();
}

// Tipos para las entidades
export interface Usuario {
  IDUsuario: number;
  Nombre: string;
  Tipo: string;
  Password: string;
}

export interface PlatoBebida {
  IDPlatosBebidas: number;
  Tipo: string;
  SubTipo: string | null;
  Nombre: string;
  Unidades: number;
  CostoProduccion: number;
  PrecioVenta: number;
  Activo: number;
  PlatoDelDia: number;
}

export interface Mesa {
  IDMesa: number;
  NumeroMesa: number;
  Estado: string;
}

export interface Orden {
  IDOrden: number;
  NumeroMesa: number;
  Estado: string;
  FechaCreacion: string;
  FechaCierre: string | null;
  TipoPago: string | null;
  Nota: string | null;
  Observaciones: string | null;
  IDMesa: number;
  IDUsuario: number;
}

export interface OrdenItem {
  IDOrdenItem: number;
  Tipo: string;
  SubTipo: string | null;
  Nombre: string;
  Cantidad: number;
  Precio: number;
  IDOrden: number;
}
