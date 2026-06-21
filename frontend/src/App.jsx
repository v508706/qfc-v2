import React, { useState } from 'react';
import { ConfigProvider, Layout, Typography, Card, Button, Form, Input, Space, theme, message, Row, Col, Statistic, List, Badge, Divider } from 'antd';
import { BrowserRouter as Router, Route, Routes, Link, useNavigate, Outlet } from 'react-router-dom';
import { ShoppingOutlined, UserOutlined, LockOutlined, DashboardOutlined, TagsOutlined, AppstoreAddOutlined, OrderedListOutlined, SettingOutlined, NotificationOutlined, TeamOutlined, RiseOutlined, ShoppingCartOutlined, WarningOutlined, LineChartOutlined, FileTextOutlined, ShopOutlined } from '@ant-design/icons';
import Categories from './pages/merchant/Categories';
import Products from './pages/merchant/Products';
import Orders from './pages/merchant/Orders';
import Storefront from './pages/customer/Storefront';
import Onboarding from './pages/merchant/Onboarding';
import Settings from './pages/merchant/Settings';
import Notifications from './pages/merchant/Notifications';
import Staff from './pages/merchant/Staff';
import Analytics from './pages/merchant/Analytics';
import Reports from './pages/merchant/Reports';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminMerchants from './pages/admin/AdminMerchants';
import AdminStores from './pages/admin/AdminStores';
import CustomerLogin from './pages/customer/CustomerLogin';
import Checkout from './pages/customer/Checkout';
import StoreList from './pages/customer/StoreList';
import RoutesIndex from './pages/RoutesIndex';
import CustomerOrders from './pages/customer/CustomerOrders';
import './index.css';

const { Header, Content, Footer, Sider } = Layout;
const { Title, Text } = Typography;

import { Navigate } from 'react-router-dom';
import api from './api/api';
import { AuthProvider } from './context/AuthContext';

import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/merchant/Login';
import DashboardLayout from './layouts/DashboardLayout';
import AdminLayout from './layouts/AdminLayout';
import DashboardHome from './pages/merchant/DashboardHome';

// App Component with Ant Design ConfigProvider (Light mode)
const App = () => {
  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm, // Light mode
        token: {
          colorPrimary: '#1677ff',
          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        },
      }}
    >
      <AuthProvider>
        <Router>
          <Routes>
          <Route path="/" element={<Navigate to="/stores" replace />} />
          <Route path="/routes" element={<RoutesIndex />} />

          <Route path="/stores" element={<StoreList />} />
          <Route path="/store/:subdomain" element={<Storefront />} />
          <Route path="/login" element={<CustomerLogin />} />
          <Route path="/orders" element={<CustomerOrders />} />
          <Route path="/store/:subdomain/checkout" element={<Checkout />} />
          
          <Route path="/merchant/login" element={<Login />} />
          <Route path="/merchant" element={<ProtectedRoute requiredRole="merchant"><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="orders" replace />} />
            <Route path="dashboard" element={<DashboardHome />} />
            <Route path="onboarding" element={<Onboarding />} />
            <Route path="categories" element={<Categories />} />
            <Route path="products" element={<Products />} />
            <Route path="orders" element={<Orders />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="reports" element={<Reports />} />
            <Route path="staff" element={<Staff />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminLayout /></ProtectedRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="merchants" element={<AdminMerchants />} />
            <Route path="stores" element={<AdminStores />} />
          </Route>
        </Routes>
      </Router>
      </AuthProvider>
    </ConfigProvider>
  );
};

export default App;
