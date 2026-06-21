import React from 'react';
import { Layout, Button, theme } from 'antd';
import { Link, Outlet, Navigate, useNavigate } from 'react-router-dom';
import { LockOutlined, DashboardOutlined, ShopOutlined, UserOutlined } from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';
import ProfileModal from '../components/ProfileModal';

const { Header, Content, Footer, Sider } = Layout;

const AdminLayout = () => {
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();
  const { adminToken, logout, user } = useAuth();
  const navigate = useNavigate();
  
  let isAdmin = false;
  try {
    const payload = JSON.parse(atob(adminToken.split('.')[1]));
    isAdmin = payload.role === 'admin';
  } catch(e) {}
  const [isProfileOpen, setIsProfileOpen] = React.useState(false);

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider breakpoint="lg" collapsedWidth="0">
        <div style={{ padding: '24px 16px 16px', color: 'white', marginBottom: 16, fontSize: 18, fontWeight: 'bold' }}>QFC Super Admin</div>
        <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: '8px', height: 'calc(100vh - 80px)' }}>
          <Link to="/admin"><Button type="text" style={{ color: 'white', width: '100%', textAlign: 'left' }} icon={<DashboardOutlined />}>Global Dashboard</Button></Link>
          <Link to="/admin/merchants"><Button type="text" style={{ color: 'white', width: '100%', textAlign: 'left' }} icon={<UserOutlined />}>Merchants</Button></Link>
          <Link to="/admin/stores"><Button type="text" style={{ color: 'white', width: '100%', textAlign: 'left' }} icon={<ShopOutlined />}>Stores</Button></Link>
          <div style={{ flex: 1 }} />
        </div>
      </Sider>
      <Layout>
        <Header style={{ padding: '0 24px', background: colorBgContainer, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '16px' }}>
          <Button type="text" icon={<UserOutlined />} onClick={() => setIsProfileOpen(true)}>{user?.name || 'Profile'}</Button>
          <Button type="text" danger icon={<LockOutlined />} onClick={() => {
            logout('admin');
            navigate('/');
          }}>Logout</Button>
        </Header>
        <Content style={{ margin: '24px 16px 0' }}>
          <div style={{ padding: 24, minHeight: 360, background: colorBgContainer, borderRadius: borderRadiusLG }}>
            <Outlet />
          </div>
        </Content>
        <Footer style={{ textAlign: 'center' }}>QFC ©{new Date().getFullYear()} Created for Queue-Free Commerce</Footer>
      </Layout>
      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
    </Layout>
  );
};

export default AdminLayout;
