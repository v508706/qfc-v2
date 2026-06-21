import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { message } from 'antd';

const ProtectedRoute = ({ children, requiredRole = 'merchant' }) => {
  const { adminToken, merchantToken } = useAuth();
  
  // Choose token based on required role
  const token = requiredRole === 'admin' ? adminToken : merchantToken;
  const isAuthenticated = !!token;

  if (!isAuthenticated) {
    if (requiredRole === 'admin') {
      return <Navigate to="/merchant/login" replace />;
    }
    return <Navigate to="/" replace />;
  }

  let globalRole = null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    globalRole = payload.role;
  } catch (e) {
    console.error('Failed to parse token payload', e);
  }

  if (requiredRole === 'admin' && globalRole !== 'admin') {
    message.error('Access Denied: Admin permissions required.');
    return <Navigate to="/merchant/login" replace />;
  }

  if (requiredRole === 'merchant' && !['merchant', 'staff', 'admin'].includes(globalRole)) {
    message.error('Access Denied: You do not have permission to access this page.');
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
