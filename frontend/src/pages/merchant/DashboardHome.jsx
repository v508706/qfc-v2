import React, { useEffect, useState } from 'react';
import { Typography, Row, Col, Card, Statistic, List, Badge, Space, Button } from 'antd';
import { ShoppingCartOutlined, UserOutlined, RiseOutlined, WarningOutlined, AppstoreAddOutlined, SettingOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';

const { Title, Text } = Typography;

const DashboardHome = () => {
  const [metrics, setMetrics] = useState({ today: { total_orders: 0, revenue: 0 }, total: { total_orders: 0, revenue: 0 }, lowStock: [], customers: { total_customers: 0 } });
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const res = await api.get('/analytics');
        setMetrics(res.data);
      } catch (err) {
        console.error('Failed to fetch analytics');
      }
    };
    fetchMetrics();
  }, []);

  return (
    <>
      <Title level={2}>Merchant Dashboard</Title>
      <Text type="secondary">Welcome to your command center. Here's how your business is doing.</Text>
      
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="Today's Revenue" value={metrics.today.revenue} prefix="₹" valueStyle={{ color: '#3f8600' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="Today's Orders" value={metrics.today.total_orders} prefix={<ShoppingCartOutlined />} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="Total Unique Customers" value={metrics.customers?.total_customers || 0} prefix={<UserOutlined />} valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="All-Time Revenue" value={metrics.total.revenue} prefix={<RiseOutlined />} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={16}>
          <Card title={<><WarningOutlined style={{ color: '#faad14' }} /> Low Stock Alerts</>} style={{ height: '100%' }}>
            <List
              itemLayout="horizontal"
              dataSource={metrics.lowStock}
              renderItem={item => (
                <List.Item>
                  <List.Item.Meta
                    title={<Text strong>{item.name}</Text>}
                    description={`Threshold: ${item.low_stock_threshold}`}
                  />
                  <Badge count={`${item.stock_quantity} left`} color={item.stock_quantity === 0 ? 'red' : 'gold'} />
                </List.Item>
              )}
            />
            {metrics.lowStock?.length === 0 && <Text type="secondary">All stock levels are healthy.</Text>}
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="Quick Actions" style={{ height: '100%' }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button type="primary" block icon={<ShoppingCartOutlined />} onClick={() => navigate('/merchant/orders')}>
                Process Orders
              </Button>
              <Button block icon={<AppstoreAddOutlined />} onClick={() => navigate('/merchant/products')}>
                Manage Inventory
              </Button>
              <Button block icon={<SettingOutlined />} onClick={() => navigate('/merchant/settings')}>
                Store Settings
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>
    </>
  );
};

export default DashboardHome;
