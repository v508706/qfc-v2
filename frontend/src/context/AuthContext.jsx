import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [adminToken, setAdminToken] = useState(localStorage.getItem('admin_token'));
  const [merchantToken, setMerchantToken] = useState(localStorage.getItem('merchant_token'));
  const [customerToken, setCustomerToken] = useState(localStorage.getItem('customer_token'));
  
  const [merchantHasStore, setMerchantHasStore] = useState(localStorage.getItem('merchant_has_store') === 'true');
  const [merchantStoreRole, setMerchantStoreRole] = useState(localStorage.getItem('merchant_store_role'));
  const [userName, setUserName] = useState(localStorage.getItem('user_name'));

  const handleStorageChange = () => {
    setAdminToken(localStorage.getItem('admin_token'));
    setMerchantToken(localStorage.getItem('merchant_token'));
    setCustomerToken(localStorage.getItem('customer_token'));
    setMerchantHasStore(localStorage.getItem('merchant_has_store') === 'true');
    setMerchantStoreRole(localStorage.getItem('merchant_store_role'));
    setUserName(localStorage.getItem('user_name'));
  };

  useEffect(() => {
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const login = (newToken, newHasStore, newStoreRole, newUserName) => {
    let role = 'merchant';
    try {
      const payload = JSON.parse(atob(newToken.split('.')[1]));
      role = payload.role;
    } catch (e) {}

    if (role === 'admin') {
      localStorage.setItem('admin_token', newToken);
    } else if (role === 'customer') {
      localStorage.setItem('customer_token', newToken);
    } else {
      localStorage.setItem('merchant_token', newToken);
      localStorage.setItem('merchant_has_store', newHasStore ? 'true' : 'false');
      if (newStoreRole) localStorage.setItem('merchant_store_role', newStoreRole);
    }
    
    if (newUserName) {
      localStorage.setItem('user_name', newUserName);
    } else {
      localStorage.removeItem('user_name');
    }
    
    handleStorageChange();
  };

  const logout = (role) => {
    if (role === 'admin') {
      localStorage.removeItem('admin_token');
    } else if (role === 'customer') {
      localStorage.removeItem('customer_token');
    } else {
      localStorage.removeItem('merchant_token');
      localStorage.removeItem('merchant_has_store');
      localStorage.removeItem('merchant_store_role');
    }
    localStorage.removeItem('user_name');
    handleStorageChange();
  };

  const value = {
    adminToken,
    merchantToken,
    customerToken,
    hasStore: merchantHasStore,
    storeRole: merchantStoreRole,
    login,
    logout,
    // Provide a generic isAuthenticated for backwards compatibility temporarily
    isAuthenticated: !!(merchantToken || adminToken),
    token: merchantToken || adminToken,
    user: { name: userName }
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
