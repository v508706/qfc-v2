import React from 'react';
import { Layout, Button, theme } from 'antd';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LockOutlined, DashboardOutlined, TagsOutlined, AppstoreAddOutlined, OrderedListOutlined, SettingOutlined, NotificationOutlined, TeamOutlined, LineChartOutlined, FileTextOutlined, UserOutlined } from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';
import ProfileModal from '../components/ProfileModal';
import api from '../api/api';

const { Header, Content, Footer, Sider } = Layout;

const DashboardLayout = () => {
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();
  const { hasStore, storeRole, logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const [storeName, setStoreName] = React.useState('QFC Admin');

  React.useEffect(() => {
    document.title = 'QFC - Merchant Portal';
    if (hasStore) {
      api.get('/settings').then(res => {
        if (res.data && res.data.store_name) {
          setStoreName(res.data.store_name);
        }
      }).catch(() => {});
    }
  }, [hasStore]);

  const getButtonStyle = (path) => {
    const isActive = location.pathname.startsWith(path);
    return {
      color: 'white',
      width: '100%',
      textAlign: 'left',
      display: 'flex',
      justifyContent: 'flex-start',
      alignItems: 'center',
      background: isActive ? 'rgba(255, 255, 255, 0.2)' : 'transparent',
      fontWeight: isActive ? 'bold' : 'normal'
    };
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider breakpoint="lg" collapsedWidth="0">
        <div style={{ padding: '24px 16px 16px', color: 'white', marginBottom: 16, fontSize: 18, fontWeight: 'bold' }}>{storeName}</div>
        <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: '8px', height: 'calc(100vh - 80px)' }}>
          {hasStore && (
            <>
              <Link to="/merchant/orders"><Button type="text" style={getButtonStyle('/merchant/orders')} icon={<OrderedListOutlined />}>Orders</Button></Link>
              {storeRole !== 'staff' && (
                <>
                  <Link to="/merchant/dashboard"><Button type="text" style={getButtonStyle('/merchant/dashboard')} icon={<DashboardOutlined />}>Dashboard</Button></Link>
                  <Link to="/merchant/analytics"><Button type="text" style={getButtonStyle('/merchant/analytics')} icon={<LineChartOutlined />}>Analytics</Button></Link>
                  <Link to="/merchant/reports"><Button type="text" style={getButtonStyle('/merchant/reports')} icon={<FileTextOutlined />}>Reports</Button></Link>
                  <Link to="/merchant/categories"><Button type="text" style={getButtonStyle('/merchant/categories')} icon={<TagsOutlined />}>Categories</Button></Link>
                  <Link to="/merchant/products"><Button type="text" style={getButtonStyle('/merchant/products')} icon={<AppstoreAddOutlined />}>Products</Button></Link>
                </>
              )}
              {storeRole === 'owner' && (
                <>
                  <Link to="/merchant/notifications"><Button type="text" style={getButtonStyle('/merchant/notifications')} icon={<NotificationOutlined />}>Notification Logs</Button></Link>
                  <Link to="/merchant/staff"><Button type="text" style={getButtonStyle('/merchant/staff')} icon={<TeamOutlined />}>Team</Button></Link>
                  <Link to="/merchant/settings"><Button type="text" style={getButtonStyle('/merchant/settings')} icon={<SettingOutlined />}>Settings</Button></Link>
                </>
              )}
            </>
          )}
          <div style={{ flex: 1 }} />
        </div>
      </Sider>
      <Layout>
        <Header style={{ padding: '0 24px', background: colorBgContainer, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '16px' }}>
          <Button type="text" icon={<UserOutlined />} onClick={() => setIsProfileOpen(true)}>{user?.name || 'Profile'}</Button>
          <Button type="text" danger icon={<LockOutlined />} onClick={() => {
            logout('merchant');
            navigate('/merchant/login');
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

export default DashboardLayout;
