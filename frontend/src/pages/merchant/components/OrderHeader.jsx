import React from 'react';
import { Space, Typography, Switch } from 'antd';

const { Title, Text } = Typography;

const OrderHeader = ({ settings, updateSetting }) => {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
      <Title level={2} style={{ margin: 0 }}>Live Orders Queue</Title>
      {settings && (
        <Space size="large">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Switch
              checked={settings.is_open === 1}
              onChange={(checked) => updateSetting('is_open', checked)}
              style={{ background: settings.is_open ? '#10b981' : undefined }}
            />
            <Text strong>Store: {settings.is_open ? 'OPEN' : 'CLOSED'}</Text>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Switch
              checked={settings.auto_accept_orders === 1}
              onChange={(checked) => updateSetting('auto_accept_orders', checked)}
            />
            <Text strong>Auto Accept</Text>
          </div>
        </Space>
      )}
    </div>
  );
};

export default OrderHeader;
