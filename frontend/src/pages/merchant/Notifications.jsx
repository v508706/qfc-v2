import React, { useState, useEffect } from 'react';
import { List, Typography, Card, Tag, Space, message, Skeleton } from 'antd';
import { MailOutlined, WhatsAppOutlined } from '@ant-design/icons';
import api from '../../api/api';

const { Title, Text } = Typography;

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data);
    } catch (err) {
      message.error('Failed to load notification logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  return (
    <Card title="Notification Simulator Logs" style={{ margin: '0 auto', maxWidth: 800 }}>
      <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>
        This page acts as a simulated inbox. In production, these messages are sent via Twilio/SendGrid.
      </Text>
      
      {loading ? (
        <Skeleton active />
      ) : (
        <List
          itemLayout="vertical"
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item style={{ borderBottom: '1px solid #f0f0f0', padding: '16px 0' }}>
              <List.Item.Meta
                avatar={
                  item.channel === 'whatsapp' ? (
                    <WhatsAppOutlined style={{ fontSize: 24, color: '#25D366' }} />
                  ) : (
                    <MailOutlined style={{ fontSize: 24, color: '#1890ff' }} />
                  )
                }
                title={
                  <Space>
                    <Text strong>{item.title}</Text>
                    <Tag color={item.recipient_type === 'customer' ? 'geekblue' : 'orange'}>
                      To: {item.recipient_type.toUpperCase()}
                    </Tag>
                  </Space>
                }
                description={
                  <Space direction="vertical" size={2}>
                    <Text type="secondary">Via: {item.channel.toUpperCase()} | To: {item.recipient_address}</Text>
                    <Text type="secondary" style={{ fontSize: '0.85em' }}>{new Date(item.created_at).toLocaleString()}</Text>
                  </Space>
                }
              />
              <div style={{ background: '#fafafa', padding: 12, borderRadius: 6, border: '1px solid #e8e8e8', whiteSpace: 'pre-wrap' }}>
                {item.message}
              </div>
            </List.Item>
          )}
        />
      )}
    </Card>
  );
};

export default Notifications;
