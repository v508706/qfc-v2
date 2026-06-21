import React from 'react';
import { Tag, Radio, Switch, Typography } from 'antd';

const { Text } = Typography;

const OrderFilters = ({ filter, handleFilterChange, counts, scheduledOnly, toggleScheduledOnly }) => {
  return (
    <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
      <Radio.Group value={filter} onChange={handleFilterChange} buttonStyle="solid" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <Radio.Button value="PLACED" style={{ borderRadius: 20 }}>Placed <Tag style={{ marginLeft: 8, borderRadius: 10, background: filter === 'PLACED' ? 'rgba(255,255,255,0.2)' : '#f0f0f0', border: 0, color: filter === 'PLACED' ? '#fff' : '#666' }}>{counts.PLACED || 0}</Tag></Radio.Button>
        <Radio.Button value="ACCEPTED" style={{ borderRadius: 20 }}>Accepted <Tag style={{ marginLeft: 8, borderRadius: 10, background: filter === 'ACCEPTED' ? 'rgba(255,255,255,0.2)' : '#f0f0f0', border: 0, color: filter === 'ACCEPTED' ? '#fff' : '#666' }}>{counts.ACCEPTED || 0}</Tag></Radio.Button>
        <Radio.Button value="PREPARING" style={{ borderRadius: 20 }}>Preparing <Tag style={{ marginLeft: 8, borderRadius: 10, background: filter === 'PREPARING' ? 'rgba(255,255,255,0.2)' : '#f0f0f0', border: 0, color: filter === 'PREPARING' ? '#fff' : '#666' }}>{counts.PREPARING || 0}</Tag></Radio.Button>
        <Radio.Button value="READY_FOR_PICKUP" style={{ borderRadius: 20 }}>Ready <Tag style={{ marginLeft: 8, borderRadius: 10, background: filter === 'READY_FOR_PICKUP' ? 'rgba(255,255,255,0.2)' : '#f0f0f0', border: 0, color: filter === 'READY_FOR_PICKUP' ? '#fff' : '#666' }}>{counts.READY_FOR_PICKUP || 0}</Tag></Radio.Button>
        <Radio.Button value="COMPLETED" style={{ borderRadius: 20 }}>Completed <Tag style={{ marginLeft: 8, borderRadius: 10, background: filter === 'COMPLETED' ? 'rgba(255,255,255,0.2)' : '#f0f0f0', border: 0, color: filter === 'COMPLETED' ? '#fff' : '#666' }}>{counts.COMPLETED || 0}</Tag></Radio.Button>
        <Radio.Button value="ALL" style={{ borderRadius: 20 }}>All <Tag style={{ marginLeft: 8, borderRadius: 10, background: filter === 'ALL' ? 'rgba(255,255,255,0.2)' : '#f0f0f0', border: 0, color: filter === 'ALL' ? '#fff' : '#666' }}>{counts.ALL || 0}</Tag></Radio.Button>
      </Radio.Group>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f5f5f5', padding: '6px 12px', borderRadius: 20 }}>
        <Switch checked={scheduledOnly} onChange={toggleScheduledOnly} />
        <Text strong style={{ color: '#555' }}>Scheduled Only</Text>
      </div>
    </div>
  );
};

export default OrderFilters;
