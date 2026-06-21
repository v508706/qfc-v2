import React, { useState } from 'react';
import { Card, Button, Form, Input, Typography, Divider, message } from 'antd';
import { ShoppingOutlined, UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import { useAuth } from '../../context/AuthContext';

const { Title, Text } = Typography;

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);

  const onLogin = async (values) => {
    try {
      setLoading(true);
      const res = await api.post('/auth/login-password', { phone: values.phone, password: values.password });
      login(res.data.token, res.data.has_store, res.data.store_role || 'owner', res.data.user?.name);
      message.success('Logged in successfully');
      if (res.data.user.role === 'admin') {
        navigate('/admin');
      } else if (res.data.has_store) {
        navigate('/merchant');
      } else {
        navigate('/merchant/onboarding');
      }
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f0f2f5' }}>
      <Card style={{ width: 400, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', borderRadius: '12px' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <ShoppingOutlined style={{ fontSize: 48, color: '#1677ff' }} />
          <Title level={3} style={{ marginTop: 12 }}>QFC Platform</Title>
          <Text type="secondary">Queue-Free Commerce Merchant Login</Text>
        </div>
        <Form name="login" onFinish={onLogin} size="large" layout="vertical">
          <Form.Item 
            name="phone" 
            rules={[
              { required: true, message: 'Please input your Phone Number!' }
            ]}
          >
            <Input prefix={<UserOutlined />} placeholder="Phone Number" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: 'Please input your Password!' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="Password" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>Login</Button>
          </Form.Item>
        </Form>

      </Card>
    </div>
  );
};

export default Login;
