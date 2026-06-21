import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, message, Layout } from 'antd';
import { MobileOutlined, LockOutlined, ShopOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../api/api';
import { useAuth } from '../../context/AuthContext';

const { Title, Text } = Typography;
const { Content } = Layout;

const CustomerLogin = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('login'); // 'login' or 'signup'
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  const handleAuth = async (values) => {
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login-password' : '/auth/signup';
      const payload = mode === 'login' 
        ? { phone: values.phone, password: values.password, role: 'customer' } 
        : { phone: values.phone, password: values.password, name: values.name, role: 'customer' };

      const res = await api.post(endpoint, payload);
      
      login(res.data.token, res.data.has_store, res.data.store_role, res.data.user?.name);
      
      message.success(mode === 'login' ? 'Login successful' : 'Account created successfully');
      const redirectUrl = searchParams.get('redirect') || '/stores';
      navigate(redirectUrl);
    } catch (err) {
      message.error(err.response?.data?.error || `Failed to ${mode}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      <Content style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '24px' }}>
        <Card style={{ width: 400, borderRadius: 16, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ width: 64, height: 64, background: '#1677ff', borderRadius: '50%', margin: '0 auto 16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShopOutlined style={{ fontSize: 32, color: 'white' }} />
            </div>
            <Title level={3} style={{ margin: 0 }}>Checkout {mode === 'login' ? 'Login' : 'Signup'}</Title>
            <Text type="secondary">{mode === 'login' ? 'Login to place your order' : 'Create an account to continue'}</Text>
          </div>

          <Form form={form} layout="vertical" onFinish={handleAuth}>
            {mode === 'signup' && (
              <Form.Item 
                name="name" 
                rules={[{ required: true, message: 'Please enter your name' }]}
              >
                <Input 
                  prefix={<UserOutlined />} 
                  placeholder="Full Name" 
                  size="large" 
                  style={{ borderRadius: 8 }}
                />
              </Form.Item>
            )}

            <Form.Item 
              name="phone" 
              rules={[
                { required: true, message: 'Please enter your phone number' },
                ...(mode === 'signup' ? [{ pattern: /^\d{10}$/, message: 'Phone number must be exactly 10 digits' }] : [])
              ]}
            >
              <Input 
                prefix={<MobileOutlined />} 
                placeholder="Phone Number" 
                size="large" 
                style={{ borderRadius: 8 }}
              />
            </Form.Item>

            <Form.Item 
              name="password" 
              rules={[{ required: true, message: 'Please enter your password' }]}
            >
              <Input.Password 
                prefix={<LockOutlined />} 
                placeholder="Password" 
                size="large" 
                style={{ borderRadius: 8 }}
              />
            </Form.Item>

            <Button type="primary" htmlType="submit" size="large" block loading={loading} style={{ borderRadius: 8 }}>
              {mode === 'login' ? 'Login' : 'Sign Up'}
            </Button>
          </Form>

          <div style={{ textAlign: 'center', marginTop: 16 }}>
            {mode === 'login' ? (
              <Text>
                New user? <Button type="link" style={{ padding: 0 }} onClick={() => { setMode('signup'); form.resetFields(); }}>Sign up here</Button>
              </Text>
            ) : (
              <Text>
                Already have an account? <Button type="link" style={{ padding: 0 }} onClick={() => { setMode('login'); form.resetFields(); }}>Login</Button>
              </Text>
            )}
          </div>
        </Card>
      </Content>
    </Layout>
  );
};

export default CustomerLogin;
