import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDB, initDB, type Usuario } from '../database/db';

const STORAGE_KEY = '@restapp_user';

interface AuthContextType {
  user: Usuario | null;
  isLoading: boolean;
  loginByPin: (pin: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loginByPin = useCallback(async (pin: string): Promise<boolean> => {
    try {
      const db = await getDB();
      const [res] = await db.executeSql(
        'SELECT * FROM TUsuario WHERE Password = ? LIMIT 1',
        [pin]
      );
      if (res.rows.length > 0) {
        const row = res.rows.item(0) as unknown as Usuario;
        const u: Usuario = {
          IDUsuario: row.IDUsuario,
          Nombre: row.Nombre,
          Tipo: row.Tipo,
          Password: row.Password,
        };
        setUser(u);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(u));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    setUser(null);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await initDB();
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (mounted && stored) {
          const u = JSON.parse(stored) as Usuario;
          setUser(u);
        }
      } catch (e) {
        console.warn('Init DB or restore session failed', e);
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, loginByPin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
