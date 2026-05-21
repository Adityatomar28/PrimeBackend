import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('jwt_token'));
  const [loading, setLoading] = useState(true);

  // Auto authenticate user on reload if token exists
  useEffect(() => {
    const fetchUser = async () => {
      if (token) {
        try {
          const response = await api.get('/auth/me');
          if (response.data && response.data.success) {
            setUser(response.data.data);
          } else {
            // If API reports failure, clear token
            logout();
          }
        } catch (error) {
          console.error('Failed to restore authentication session:', error);
          logout();
        }
      }
      setLoading(false);
    };

    fetchUser();
  }, [token]);

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    if (response.data && response.data.success) {
      const { token: receivedToken, user: loggedUser } = response.data.data;
      localStorage.setItem('jwt_token', receivedToken);
      setToken(receivedToken);
      setUser(loggedUser);
      return response.data;
    }
    throw new Error(response.data?.message || 'Login failed');
  };

  const register = async (name, email, password, role = 'user') => {
    const response = await api.post('/auth/register', { name, email, password, role });
    if (response.data && response.data.success) {
      // Auto login on successful register if token is returned or login API can be called
      const { token: receivedToken, user: loggedUser } = response.data.data;
      localStorage.setItem('jwt_token', receivedToken);
      setToken(receivedToken);
      setUser(loggedUser);
      return response.data;
    }
    throw new Error(response.data?.message || 'Registration failed');
  };

  const logout = () => {
    localStorage.removeItem('jwt_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
