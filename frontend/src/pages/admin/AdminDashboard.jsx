import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Typography, message } from 'antd';
import { ShopOutlined, ShoppingOutlined, DollarCircleOutlined, UserOutlined } from '@ant-design/icons';
import api from '../../api/api';

const { Title, Text } = Typography;

const AdminDashboard = () => {
  const [metrics, setMetrics] = useState({
    total_merchants: 0,
    total_stores: 0,
    total_orders: 0,
    total_revenue: 0
  });

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setMetrics(res.data);
    } catch (err) {
      message.error('Failed to load global metrics');
    }
  };

  return (
    <div>
      <Title level={2}>Global Platform Dashboard</Title>
      <Text type="secondary">System-wide metrics and KPIs</Text>
      
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="Total Merchants" value={metrics.total_merchants} prefix={<UserOutlined />} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="Total Stores" value={metrics.total_stores} prefix={<ShopOutlined />} valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="Total Orders" value={metrics.total_orders} prefix={<ShoppingOutlined />} valueStyle={{ color: '#fa8c16' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="Total Platform Revenue" value={metrics.total_revenue} prefix={<DollarCircleOutlined />} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default AdminDashboard;
