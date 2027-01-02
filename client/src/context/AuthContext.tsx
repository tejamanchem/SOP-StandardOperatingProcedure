import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api } from '../api';
import { unregisterFcmToken } from '../mobile/nativeNotifications';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
  toggleShift: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (updatedUser: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchProfile = async () => {
    try {
      const res = await api.getMe();
      if (res.success) {
        setUser(res.user);
      }
    } catch {
      localStorage.removeItem('avani_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('avani_token');
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, pass: string) => {
    // Do NOT toggle global `loading` here — toggling it unmounts the login
    // screen and clears the error banner when the password is incorrect.
    const res = await api.login(email, pass);
    localStorage.setItem('avani_token', res.token);
    setUser(res.user);
  };

  const logout = () => {
    unregisterFcmToken().catch(() => {});
    localStorage.removeItem('avani_token');
    setUser(null);
  };

  const toggleShift = async () => {
    if (!user) return;
    try {
      if (user.currentShift?.isClockedIn) {
        const res = await api.clockOut();
        setUser({ ...user, currentShift: res.currentShift });
      } else {
        const res = await api.clockIn();
        setUser({ ...user, currentShift: res.currentShift });
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const updateUser = (updated: Partial<User>) => {
    setUser((prev) => (prev ? { ...prev, ...updated } : null));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        toggleShift,
        refreshUser: fetchProfile,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
