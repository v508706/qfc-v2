import React from 'react';
import { Layout, Typography, List, Card, Tag } from 'antd';
import { Link } from 'react-router-dom';

const { Content } = Layout;
const { Title, Text } = Typography;

const routesList = [
  { path: '/merchant/login', name: 'Merchant Login', desc: 'Main login page for merchants', auth: 'Public' },

  { path: '/stores', name: 'Store Network', desc: 'List of all active stores', auth: 'Public' },
  { path: '/store/super-mart-central', name: 'Storefront (Example)', desc: 'Example customer storefront', auth: 'Public' },
  { path: '/login?redirect=/store/super-mart-central/checkout', name: 'Customer Login', desc: 'OTP login for customers', auth: 'Public' },
  { path: '/orders', name: 'My Orders', desc: 'Global customer order history', auth: 'Customer' },
  { path: '/store/super-mart-central/checkout', name: 'Checkout', desc: 'Customer checkout page', auth: 'Customer' },
  { path: '/merchant', name: 'Merchant Dashboard', desc: 'Home of merchant portal', auth: 'Merchant' },
  { path: '/merchant/onboarding', name: 'Merchant Onboarding', desc: 'Setup flow for new merchants', auth: 'Merchant' },
  { path: '/merchant/categories', name: 'Categories', desc: 'Manage products categories', auth: 'Merchant' },
  { path: '/merchant/products', name: 'Products', desc: 'Manage products', auth: 'Merchant' },
  { path: '/merchant/orders', name: 'Orders', desc: 'Manage incoming orders', auth: 'Merchant' },
  { path: '/merchant/notifications', name: 'Notifications', desc: 'Setup notification channels', auth: 'Merchant' },
  { path: '/merchant/analytics', name: 'Analytics', desc: 'View sales data', auth: 'Merchant' },
  { path: '/merchant/reports', name: 'Reports', desc: 'Export sales reports', auth: 'Merchant' },
  { path: '/merchant/staff', name: 'Staff Management', desc: 'Manage staff roles', auth: 'Merchant' },
  { path: '/merchant/settings', name: 'Settings', desc: 'Store settings and configurations', auth: 'Merchant' },
  { path: '/admin', name: 'Super Admin Dashboard', desc: 'Global platform metrics', auth: 'Admin' },
  { path: '/admin/merchants', name: 'Admin Merchants', desc: 'Manage all merchants', auth: 'Admin' },
  { path: '/admin/stores', name: 'Admin Stores', desc: 'Manage all stores', auth: 'Admin' },
];

const RoutesIndex = () => {
  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      <Content style={{ padding: '40px 24px', maxWidth: 800, margin: '0 auto', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={2}>QFC Application Routes</Title>
          <Text type="secondary">Development Site Map</Text>
        </div>
        <Card style={{ borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <List
            itemLayout="horizontal"
            dataSource={routesList}
            renderItem={item => (
              <List.Item
                actions={[<Link to={item.path}>Visit</Link>]}
              >
                <List.Item.Meta
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Link to={item.path}>{item.name}</Link>
                      <Tag color={
                        item.auth === 'Public' ? 'green' : 
                        item.auth.includes('Public') ? 'cyan' : 
                        item.auth === 'Admin' ? 'red' :
                        item.auth === 'Merchant' ? 'blue' : 'gold'
                      }>
                        {item.auth}
                      </Tag>
                    </div>
                  }
                  description={
                    <>
                      <Text type="secondary">{item.desc}</Text><br/>
                      <Text type="secondary" style={{ fontFamily: 'monospace' }}>{item.path}</Text>
                    </>
                  }
                />
              </List.Item>
            )}
          />
        </Card>
      </Content>
    </Layout>
  );
};

export default RoutesIndex;
