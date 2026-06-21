import React, { useState } from 'react';
import { Card, Typography, Form, Input, Button, Switch, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';

const { Title, Text } = Typography;

const Onboarding = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await api.post('/onboarding', values);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('has_store', 'true');
      message.success('Store setup successfully!');
      navigate('/merchant');
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to setup store');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: '24px 0' }}>
      <Card>
        <Title level={2}>Welcome to QFC!</Title>
        <Text type="secondary">Let's set up your merchant profile and store.</Text>
        
        <Form layout="vertical" onFinish={onFinish} style={{ marginTop: 24 }}>
          <Title level={4}>Merchant Details</Title>
          <Form.Item name="business_name" label="Business/Company Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Acme Corp" />
          </Form.Item>
          <Form.Item name="email" label="Contact Email" rules={[{ type: 'email' }]}>
            <Input placeholder="merchant@example.com" />
          </Form.Item>
          <Form.Item name="upi_id" label="UPI ID for Payments">
            <Input placeholder="merchant@upi" />
          </Form.Item>

          <Title level={4} style={{ marginTop: 24 }}>Store Details</Title>
          <Form.Item name="store_name" label="Store Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Acme Supermarket" />
          </Form.Item>
          <Form.Item name="subdomain" label="Store URL (Subdomain)" rules={[{ required: true }]}>
            <Input addonBefore="qfc.com/" placeholder="acmesupermarket" />
          </Form.Item>
          <Form.Item name="is_open" label="Is Store Open Currently?" valuePropName="checked" initialValue={true}>
            <Switch />
          </Form.Item>

          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            Complete Setup
          </Button>
        </Form>
      </Card>
    </div>
  );
};

export default Onboarding;
