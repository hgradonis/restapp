/**
 * Esquema SQLite para restapp - según DDL del usuario
 */

export const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS TUsuario (
  IDUsuario INTEGER PRIMARY KEY AUTOINCREMENT,
  Nombre TEXT NOT NULL,
  Tipo TEXT NOT NULL,
  Password TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS TMesa (
  IDMesa INTEGER PRIMARY KEY AUTOINCREMENT,
  NumeroMesa INTEGER NOT NULL,
  Estado TEXT NOT NULL CHECK (Estado IN ('LIBRE','OCUPADO')))`,
  `CREATE TABLE IF NOT EXISTS TPlatosBebidas (
  IDPlatosBebidas INTEGER PRIMARY KEY AUTOINCREMENT,
  Tipo TEXT NOT NULL,
  SubTipo TEXT,
  Nombre TEXT NOT NULL,
  Unidades INTEGER NOT NULL,
  CostoProduccion REAL NOT NULL,
  PrecioVenta REAL NOT NULL,
  Activo INTEGER NOT NULL DEFAULT 1,
  PlatoDelDia INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS TOrden (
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
  FOREIGN KEY (IDUsuario) REFERENCES TUsuario(IDUsuario))`,
  `CREATE TABLE IF NOT EXISTS TOrdenItem (
  IDOrdenItem INTEGER PRIMARY KEY AUTOINCREMENT,
  Tipo TEXT NOT NULL,
  SubTipo TEXT,
  Nombre TEXT NOT NULL,
  Cantidad INTEGER NOT NULL,
  Precio REAL NOT NULL,
  IDOrden INTEGER NOT NULL,
  FOREIGN KEY (IDOrden) REFERENCES TOrden(IDOrden))`,
  `CREATE INDEX IF NOT EXISTS idx_orden_estado ON TOrden(Estado)`,
  `CREATE INDEX IF NOT EXISTS idx_orden_mesa ON TOrden(IDMesa)`,
  `CREATE INDEX IF NOT EXISTS idx_item_orden ON TOrdenItem(IDOrden)`,
];

/** Datos de ejemplo para TPlatosBebidas; solo se insertan si la tabla está vacía. */
export const SEED_PLATOS = [
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Arroz con Pollo', Unidades: 50, CostoProduccion: 2.5, PrecioVenta: 5 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Carne Asada', Unidades: 40, CostoProduccion: 3, PrecioVenta: 6.5 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Pollo a la Plancha', Unidades: 45, CostoProduccion: 2.8, PrecioVenta: 6 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Pescado Frito', Unidades: 30, CostoProduccion: 3.2, PrecioVenta: 7 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Chuleta', Unidades: 35, CostoProduccion: 3, PrecioVenta: 6.5 },
  { Tipo: 'Almuerzo', SubTipo: 'Acompañamiento', Nombre: 'Arroz Blanco', Unidades: 100, CostoProduccion: 0.5, PrecioVenta: 1.5 },
  { Tipo: 'Almuerzo', SubTipo: 'Acompañamiento', Nombre: 'Ensalada', Unidades: 80, CostoProduccion: 0.6, PrecioVenta: 2 },
  { Tipo: 'Almuerzo', SubTipo: 'Acompañamiento', Nombre: 'Papas Fritas', Unidades: 70, CostoProduccion: 0.8, PrecioVenta: 2.5 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Gaseosa', Unidades: 100, CostoProduccion: 0.4, PrecioVenta: 1.5 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Agua Mineral', Unidades: 120, CostoProduccion: 0.3, PrecioVenta: 1 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Jugo Natural', Unidades: 60, CostoProduccion: 0.7, PrecioVenta: 2 },
  { Tipo: 'Bebida', SubTipo: 'Caliente', Nombre: 'Café', Unidades: 90, CostoProduccion: 0.25, PrecioVenta: 1.2 },
  { Tipo: 'Bebida', SubTipo: 'Caliente', Nombre: 'Té', Unidades: 80, CostoProduccion: 0.2, PrecioVenta: 1 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Chicha', Unidades: 50, CostoProduccion: 0.5, PrecioVenta: 1.8 },
  { Tipo: 'Extra', SubTipo: 'Adicional', Nombre: 'Huevo Extra', Unidades: 60, CostoProduccion: 0.3, PrecioVenta: 1 },
  { Tipo: 'Extra', SubTipo: 'Adicional', Nombre: 'Queso Extra', Unidades: 50, CostoProduccion: 0.4, PrecioVenta: 1.2 },
  { Tipo: 'Extra', SubTipo: 'Adicional', Nombre: 'Aguacate', Unidades: 40, CostoProduccion: 0.6, PrecioVenta: 1.5 },
  { Tipo: 'Extra', SubTipo: 'Adicional', Nombre: 'Pan', Unidades: 100, CostoProduccion: 0.2, PrecioVenta: 0.8 },
  { Tipo: 'Extra', SubTipo: 'Salsa', Nombre: 'Ají', Unidades: 200, CostoProduccion: 0.05, PrecioVenta: 0.3 },
  { Tipo: 'Extra', SubTipo: 'Salsa', Nombre: 'Mayonesa', Unidades: 200, CostoProduccion: 0.05, PrecioVenta: 0.3 },
];
