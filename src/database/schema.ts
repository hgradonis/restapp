/**
 * Esquema SQLite para restapp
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

/**
 * Platos y bebidas peruanos predefinidos.
 * PlatoDelDia=1 → aparece en el menú del día por defecto.
 */
export const SEED_PLATOS: {
  Tipo: string;
  SubTipo: string;
  Nombre: string;
  Unidades: number;
  CostoProduccion: number;
  PrecioVenta: number;
  PlatoDelDia: number;
}[] = [
  // ─── SOPAS ───────────────────────────────────────────────────────────────
  { Tipo: 'Almuerzo', SubTipo: 'Sopa', Nombre: 'Caldo de Pollo',      Unidades: 30, CostoProduccion: 3.0, PrecioVenta: 6.0,  PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Sopa', Nombre: 'Caldo de Gallina',    Unidades: 20, CostoProduccion: 3.5, PrecioVenta: 7.0,  PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Sopa', Nombre: 'Aguadito de Pollo',   Unidades: 20, CostoProduccion: 3.5, PrecioVenta: 7.0,  PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Sopa', Nombre: 'Caldo de Res',        Unidades: 20, CostoProduccion: 3.5, PrecioVenta: 7.0,  PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Sopa', Nombre: 'Sopa a la Minuta',    Unidades: 15, CostoProduccion: 3.0, PrecioVenta: 6.0,  PlatoDelDia: 0 },

  // ─── PLATOS FUERTES (precio base S/. 8.00 — el dueño ajusta según su costo) ──
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Lomo Saltado',              Unidades: 20, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Ají de Gallina',            Unidades: 20, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Seco de Pollo',             Unidades: 20, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Pollo Guisado',             Unidades: 20, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Estofado de Pollo',         Unidades: 20, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Arroz con Pollo',           Unidades: 20, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Pollo a la Plancha',        Unidades: 20, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Pollo a la Brasa (1/4)',    Unidades: 15, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Carne Asada',               Unidades: 15, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Bistec a lo Pobre',         Unidades: 15, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Bistec Encebollado',        Unidades: 15, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Pescado Frito',             Unidades: 15, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Sudado de Pescado',          Unidades: 10, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Chicharrón de Cerdo',       Unidades: 10, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Carapulcra con Sopa Seca',  Unidades: 10, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Chaufa de Pollo',            Unidades: 15, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Tallarín Saltado con Pollo', Unidades: 15, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Tacu Tacu con Lomo',         Unidades: 10, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Plato Fuerte', Nombre: 'Cabrito con Frijoles',       Unidades: 10, CostoProduccion: 3.5, PrecioVenta: 8.0, PlatoDelDia: 0 },

  // ─── ENTRADAS ────────────────────────────────────────────────────────────
  { Tipo: 'Almuerzo', SubTipo: 'Entrada', Nombre: 'Papa a la Huancaína',  Unidades: 20, CostoProduccion: 2.0, PrecioVenta: 5.0,  PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Entrada', Nombre: 'Causa Limeña',          Unidades: 15, CostoProduccion: 2.5, PrecioVenta: 6.0,  PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Entrada', Nombre: 'Ceviche de Pescado',    Unidades: 10, CostoProduccion: 6.0, PrecioVenta: 13.0, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Entrada', Nombre: 'Ensalada Mixta',        Unidades: 20, CostoProduccion: 1.5, PrecioVenta: 4.0,  PlatoDelDia: 0 },

  // ─── ACOMPAÑAMIENTOS ─────────────────────────────────────────────────────
  { Tipo: 'Almuerzo', SubTipo: 'Acompañamiento', Nombre: 'Arroz Blanco',   Unidades: 100, CostoProduccion: 0.5, PrecioVenta: 2.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Acompañamiento', Nombre: 'Papas Fritas',   Unidades: 80,  CostoProduccion: 1.0, PrecioVenta: 3.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Acompañamiento', Nombre: 'Yuca Frita',     Unidades: 40,  CostoProduccion: 1.0, PrecioVenta: 3.0, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Acompañamiento', Nombre: 'Menestra',       Unidades: 50,  CostoProduccion: 0.8, PrecioVenta: 2.5, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Acompañamiento', Nombre: 'Ensalada',       Unidades: 80,  CostoProduccion: 0.6, PrecioVenta: 2.0, PlatoDelDia: 1 },
  { Tipo: 'Almuerzo', SubTipo: 'Acompañamiento', Nombre: 'Cancha Serrana', Unidades: 60,  CostoProduccion: 0.3, PrecioVenta: 1.5, PlatoDelDia: 0 },

  // ─── POSTRES ─────────────────────────────────────────────────────────────
  { Tipo: 'Almuerzo', SubTipo: 'Postre', Nombre: 'Arroz con Leche',    Unidades: 30, CostoProduccion: 1.2, PrecioVenta: 3.0, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Postre', Nombre: 'Mazamorra Morada',   Unidades: 30, CostoProduccion: 1.2, PrecioVenta: 3.0, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Postre', Nombre: 'Flan de Leche',      Unidades: 20, CostoProduccion: 1.5, PrecioVenta: 3.5, PlatoDelDia: 0 },
  { Tipo: 'Almuerzo', SubTipo: 'Postre', Nombre: 'Gelatina',           Unidades: 30, CostoProduccion: 0.5, PrecioVenta: 2.0, PlatoDelDia: 0 },

  // ─── BEBIDAS FRÍAS ───────────────────────────────────────────────────────
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Chicha Morada',        Unidades: 80,  CostoProduccion: 0.8, PrecioVenta: 2.5, PlatoDelDia: 1 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Limonada',             Unidades: 60,  CostoProduccion: 0.7, PrecioVenta: 2.5, PlatoDelDia: 1 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Refresco de Maracuyá', Unidades: 60,  CostoProduccion: 0.7, PrecioVenta: 2.5, PlatoDelDia: 1 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Refresco de Piña',     Unidades: 60,  CostoProduccion: 0.7, PrecioVenta: 2.0, PlatoDelDia: 0 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Inca Kola 500ml',      Unidades: 100, CostoProduccion: 1.2, PrecioVenta: 3.0, PlatoDelDia: 1 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Coca Cola 500ml',      Unidades: 100, CostoProduccion: 1.2, PrecioVenta: 3.0, PlatoDelDia: 1 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Sprite 500ml',         Unidades: 80,  CostoProduccion: 1.2, PrecioVenta: 3.0, PlatoDelDia: 0 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Agua sin Gas 625ml',   Unidades: 120, CostoProduccion: 0.5, PrecioVenta: 2.0, PlatoDelDia: 1 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Agua con Gas 625ml',   Unidades: 80,  CostoProduccion: 0.5, PrecioVenta: 2.0, PlatoDelDia: 0 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Emoliente',            Unidades: 50,  CostoProduccion: 0.5, PrecioVenta: 2.0, PlatoDelDia: 0 },
  { Tipo: 'Bebida', SubTipo: 'Fría', Nombre: 'Chicha de Jora',       Unidades: 30,  CostoProduccion: 0.8, PrecioVenta: 2.5, PlatoDelDia: 0 },

  // ─── BEBIDAS CALIENTES ───────────────────────────────────────────────────
  { Tipo: 'Bebida', SubTipo: 'Caliente', Nombre: 'Café',           Unidades: 80, CostoProduccion: 0.4, PrecioVenta: 2.0, PlatoDelDia: 1 },
  { Tipo: 'Bebida', SubTipo: 'Caliente', Nombre: 'Café con Leche', Unidades: 60, CostoProduccion: 0.6, PrecioVenta: 2.5, PlatoDelDia: 0 },
  { Tipo: 'Bebida', SubTipo: 'Caliente', Nombre: 'Té',             Unidades: 80, CostoProduccion: 0.3, PrecioVenta: 1.5, PlatoDelDia: 0 },
  { Tipo: 'Bebida', SubTipo: 'Caliente', Nombre: 'Manzanilla',     Unidades: 80, CostoProduccion: 0.3, PrecioVenta: 1.5, PlatoDelDia: 0 },

  // ─── EXTRAS ADICIONALES ──────────────────────────────────────────────────
  { Tipo: 'Extra', SubTipo: 'Adicional', Nombre: 'Huevo Frito',          Unidades: 60, CostoProduccion: 0.6, PrecioVenta: 1.5, PlatoDelDia: 1 },
  { Tipo: 'Extra', SubTipo: 'Adicional', Nombre: 'Huevo Sancochado',     Unidades: 60, CostoProduccion: 0.5, PrecioVenta: 1.5, PlatoDelDia: 0 },
  { Tipo: 'Extra', SubTipo: 'Adicional', Nombre: 'Pan Francés',          Unidades: 100,CostoProduccion: 0.2, PrecioVenta: 0.5, PlatoDelDia: 1 },
  { Tipo: 'Extra', SubTipo: 'Adicional', Nombre: 'Porción de Arroz',     Unidades: 50, CostoProduccion: 0.5, PrecioVenta: 2.0, PlatoDelDia: 0 },
  { Tipo: 'Extra', SubTipo: 'Adicional', Nombre: 'Porción de Papas Fritas', Unidades: 40, CostoProduccion: 0.8, PrecioVenta: 2.5, PlatoDelDia: 0 },
  { Tipo: 'Extra', SubTipo: 'Adicional', Nombre: 'Queso Extra',          Unidades: 50, CostoProduccion: 0.8, PrecioVenta: 2.0, PlatoDelDia: 0 },
  { Tipo: 'Extra', SubTipo: 'Adicional', Nombre: 'Aguacate / Palta',     Unidades: 40, CostoProduccion: 1.0, PrecioVenta: 2.5, PlatoDelDia: 0 },

  // ─── SALSAS ──────────────────────────────────────────────────────────────
  { Tipo: 'Extra', SubTipo: 'Salsa', Nombre: 'Ají Amarillo',       Unidades: 200, CostoProduccion: 0.1, PrecioVenta: 0.5, PlatoDelDia: 1 },
  { Tipo: 'Extra', SubTipo: 'Salsa', Nombre: 'Crema de Ají',       Unidades: 200, CostoProduccion: 0.1, PrecioVenta: 0.5, PlatoDelDia: 1 },
  { Tipo: 'Extra', SubTipo: 'Salsa', Nombre: 'Salsa Criolla',      Unidades: 150, CostoProduccion: 0.2, PrecioVenta: 0.5, PlatoDelDia: 1 },
  { Tipo: 'Extra', SubTipo: 'Salsa', Nombre: 'Rocoto',             Unidades: 100, CostoProduccion: 0.1, PrecioVenta: 0.5, PlatoDelDia: 0 },
  { Tipo: 'Extra', SubTipo: 'Salsa', Nombre: 'Salsa de Huacatay',  Unidades: 100, CostoProduccion: 0.2, PrecioVenta: 0.5, PlatoDelDia: 0 },
  { Tipo: 'Extra', SubTipo: 'Salsa', Nombre: 'Mayonesa',           Unidades: 200, CostoProduccion: 0.1, PrecioVenta: 0.5, PlatoDelDia: 0 },
  { Tipo: 'Extra', SubTipo: 'Salsa', Nombre: 'Ketchup',            Unidades: 200, CostoProduccion: 0.1, PrecioVenta: 0.5, PlatoDelDia: 0 },
];
