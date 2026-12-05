import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/authApi';
import { cartApi } from '../api/cartApi';
import { AUTH_EXPIRED_EVENT, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/axiosClient';
import { useToast } from '../components/Toast';

export const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const toast = useToast();
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => readStoredUser());
  const [cart, setCart] = useState(null);
  const [cartLoading, setCartLoading] = useState(false);

  const isAuthenticated = Boolean(token && user);
  const isAdmin = user?.role === 'ADMIN';
  const isCustomer = user?.role === 'CUSTOMER';

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setCart(null);
  }, []);

  const refreshCart = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    const storedUser = readStoredUser();
    if (!storedToken || storedUser?.role !== 'CUSTOMER') {
      setCart(null);
      return null;
    }
    setCartLoading(true);
    try {
      const data = await cartApi.getCart();
      setCart(data);
      return data;
    } catch {
      return null;
    } finally {
      setCartLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isCustomer) {
      refreshCart();
    } else {
      setCart(null);
    }
  }, [isCustomer, refreshCart]);

  useEffect(() => {
    const handleAuthExpired = (event) => {
      clearSession();
      const message =
        event?.detail?.errorCode === 'ACCOUNT_LOCKED'
          ? 'Tài khoản của bạn đã bị khóa bởi quản trị viên'
          : 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại';
      toast.error(message);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
  }, [clearSession, toast]);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    return authApi.register(payload);
  }, []);

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem(TOKEN_STORAGE_KEY)) {
        await authApi.logout();
      }
    } catch {
      // Vẫn xóa phiên cục bộ nếu token đã hết hạn trên server
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const updateUser = useCallback((nextUser) => {
    setUser((prev) => {
      const merged = typeof nextUser === 'function' ? nextUser(prev) : { ...prev, ...nextUser };
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(merged));
      return merged;
    });
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated,
      isAdmin,
      isCustomer,
      cart,
      cartCount: cart?.totalQuantity ?? 0,
      cartLoading,
      setCart,
      refreshCart,
      login,
      register,
      logout,
      updateUser,
      clearSession,
    }),
    [
      token,
      user,
      isAuthenticated,
      isAdmin,
      isCustomer,
      cart,
      cartLoading,
      refreshCart,
      login,
      register,
      logout,
      updateUser,
      clearSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

