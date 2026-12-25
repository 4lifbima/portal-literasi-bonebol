import React, { createContext, useContext, useState } from 'react';
import type { UserRole } from '../routes/routeConfig';

export interface AuthUser {
  name: string;
  role: UserRole;
  username?: string;
}

interface AuthContextValue {
  currentUser: AuthUser | null;
  login: (user: AuthUser) => void;
  logout: () => void;
  updateUser: (patch: Partial<{ name: string; username?: string }>) => void;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
}

const STORAGE_USER_KEY = 'portal_current_user';
const STORAGE_VIEW_KEY = 'portal_view_mode';

const AuthContext = createContext<AuthContextValue | null>(null);

function loadSavedUser(): AuthUser | null {
  try {
    const saved = localStorage.getItem(STORAGE_USER_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    if (
      parsed &&
      typeof parsed.name === 'string' &&
      ['admin', 'petugas', 'kontributor', 'pengelola_perpus'].includes(parsed.role)
    ) {
      return parsed as AuthUser;
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(loadSavedUser);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const login = (user: AuthUser) => {
    setCurrentUser(user);
    try {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
      localStorage.setItem(STORAGE_VIEW_KEY, 'dashboard');
    } catch {}
  };

  const logout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem(STORAGE_USER_KEY);
      localStorage.removeItem(STORAGE_VIEW_KEY);
    } catch {}
  };

  const updateUser = (patch: Partial<{ name: string; username?: string }>) => {
    setCurrentUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        login,
        logout,
        updateUser,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}

