declare module 'react-native-sqlite-storage' {
  export interface ResultSet {
    rows: {
      length: number;
      item(i: number): Record<string, unknown>;
    };
    insertId?: number;
  }
  export interface SQLiteDatabase {
    executeSql(sql: string, params?: unknown[]): Promise<[ResultSet]>;
    close(): Promise<void>;
  }
  export function enablePromise(enable: boolean): void;
  export function openDatabase(options: { name: string; location?: string }): Promise<SQLiteDatabase>;
  export function openDatabase(name: string, version: string, displayName: string, size: number): Promise<SQLiteDatabase>;
}
