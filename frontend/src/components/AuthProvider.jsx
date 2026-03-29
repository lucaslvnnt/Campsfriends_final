'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../lib/api';
import { resetSocket } from '../lib/socket';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = window.localStorage.getItem('token');
    if (!stored) {
      setLoading(false);
      return;
    }

    setToken(stored);

    apiFetch('/auth/me', stored)
      .then((data) => setUser(data.user))
      .catch(() => {
        window.localStorage.removeItem('token');
        setToken(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = (nextToken, nextUser) => {
    window.localStorage.setItem('token', nextToken);
    setToken(nextToken);
    setUser(nextUser);
  };

  const logout = () => {
    window.localStorage.removeItem('token');
    resetSocket();
    setToken(null);
    setUser(null);
    window.location.href = '/login';
  };

  const value = useMemo(
    () => ({ token, user, setUser, login, logout, loading }),
    [token, user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
