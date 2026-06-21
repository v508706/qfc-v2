import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Tag, Space, message, Typography, Popconfirm, Modal, Form, Input, Drawer, Row, Col, Statistic, Select, Divider } from 'antd';
import { StopOutlined, CheckCircleOutlined, PlusOutlined, EditOutlined, EyeOutlined, DeleteOutlined, SaveOutlined } from '@ant-design/icons';
import api from '../../api/api';

const { Title } = Typography;
const { Option } = Select;

const AdminStores = () => {
  const [stores, setStores] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchText, setSearchText] = useState('');
  
  // Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [viewingStore, setViewingStore] = useState(null);
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [form] = Form.useForm();

  useEffect(() => {
    fetchStores();
    fetchMerchants();
  }, []);

  const fetchStores = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/stores');
      setStores(res.data);
    } catch (err) {
      message.error('Failed to load stores');
    } finally {
      setLoading(false);
    }
  };

  const fetchMerchants = async () => {
    try {
      const res = await api.get('/admin/merchants');
      setMerchants(res.data);
    } catch (err) {
      console.error('Failed to load merchants for dropdown', err);
    }
  };

  const updateStatus = async (id, newStatus) => {
    try {
      await api.put(`/admin/stores/${id}/status`, { status: newStatus });
      message.success(`Store ${newStatus}`);
      fetchStores();
    } catch (err) {
      message.error('Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/stores/${id}`);
      message.success('Store deleted successfully');
      fetchStores();
    } catch (err) {
      message.error('Failed to delete store');
    }
  };

  const handleViewDetails = async (record) => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/stores/${record.id}`);
      setViewingStore(res.data);
      setNotes(res.data.admin_notes || '');
      setIsDrawerOpen(true);
    } catch (err) {
      message.error('Failed to fetch store details');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotes = async () => {
    try {
      setSavingNotes(true);
      await api.put(`/admin/stores/${viewingStore.id}/notes`, { notes });
      message.success('Notes saved successfully');
    } catch (err) {
      message.error('Failed to save notes');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingStore(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (record) => {
    setEditingStore(record);
    form.setFieldsValue({
      name: record.store_name,
      subdomain: record.subdomain,
      address: record.address,
      city: record.city,
      pincode: record.pincode,
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingStore(null);
    form.resetFields();
  };

  const handleSaveStore = async (values) => {
    try {
      setSubmitting(true);
      if (editingStore) {
        await api.put(`/admin/stores/${editingStore.id}`, values);
        message.success('Store updated successfully');
      } else {
        await api.post('/admin/stores', values);
        message.success('Store created successfully');
      }
      handleCloseModal();
      fetchStores();
    } catch (err) {
      message.error(err.response?.data?.error || (editingStore ? 'Failed to update store' : 'Failed to create store'));
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { title: 'Store Name', dataIndex: 'store_name', key: 'store_name' },
    { title: 'Merchant', dataIndex: 'business_name', key: 'business_name' },
    { title: 'City', dataIndex: 'city', key: 'city', render: val => val || 'N/A' },
    { 
      title: 'Store Link', 
      key: 'store_link',
      render: (_, record) => record.subdomain ? <a href={`/store/${record.subdomain}`} target="_blank" rel="noopener noreferrer">Visit Store</a> : 'Not Setup'
    },
    { 
      title: 'Status', 
      dataIndex: 'status', 
      key: 'status',
      render: status => (
        <Tag color={status === 'open' ? 'green' : (status === 'disabled' ? 'red' : (status === 'closed' ? 'gold' : 'blue'))}>
          {status ? status.toUpperCase() : 'UNKNOWN'}
        </Tag>
      )
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button size="small" icon={<EyeOutlined />} onClick={() => handleViewDetails(record)}>View</Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>Edit</Button>
          {record.status !== 'disabled' && (
            <Popconfirm title="Disable this store?" onConfirm={() => updateStatus(record.id, 'disabled')}>
              <Button danger size="small" icon={<StopOutlined />}>Disable</Button>
            </Popconfirm>
          )}
          {record.status === 'disabled' && (
            <Popconfirm title="Restore this store to Open?" onConfirm={() => updateStatus(record.id, 'open')}>
              <Button type="primary" size="small" icon={<CheckCircleOutlined />}>Restore</Button>
            </Popconfirm>
          )}
          <Popconfirm title="Delete this store permanently?" onConfirm={() => handleDelete(record.id)} okText="Yes" cancelText="No">
            <Button danger type="text" size="small" icon={<DeleteOutlined />}></Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  const filteredStores = stores.filter(s => 
    (s.store_name?.toLowerCase() || '').includes(searchText.toLowerCase()) ||
    (s.business_name?.toLowerCase() || '').includes(searchText.toLowerCase()) ||
    (s.city?.toLowerCase() || '').includes(searchText.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>Store Management</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenAdd}>
          Create Store
        </Button>
      </div>
      <Card>
        <div style={{ marginBottom: 16 }}>
          <Input.Search 
            placeholder="Search by store, merchant, or city..." 
            style={{ maxWidth: 400 }} 
            onChange={e => setSearchText(e.target.value)} 
            allowClear
          />
        </div>
        <Table 
          columns={columns} 
          dataSource={filteredStores} 
          rowKey="id" 
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title={editingStore ? "Edit Store" : "Create New Store"}
        open={isModalOpen}
        onCancel={handleCloseModal}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSaveStore}>
          {!editingStore && (
            <Form.Item name="merchant_id" label="Assign to Merchant" rules={[{ required: true, message: 'Please select a merchant' }]}>
              <Select placeholder="Select a merchant" showSearch optionFilterProp="children">
                {merchants.map(m => (
                  <Option key={m.id} value={m.id}>{m.business_name} ({m.login_phone})</Option>
                ))}
              </Select>
            </Form.Item>
          )}
          <Form.Item name="name" label="Store Name" rules={[{ required: true, message: 'Store name is required' }]}>
            <Input placeholder="e.g. Acme Supermarket - Downtown" />
          </Form.Item>
          <Form.Item name="subdomain" label="Store Subdomain" rules={[{ required: true, message: 'Subdomain is required' }]}>
            <Input placeholder="e.g. acme-downtown" addonBefore="qfc.com/store/" />
          </Form.Item>
          <Form.Item name="address" label="Street Address">
            <Input.TextArea rows={2} placeholder="e.g. 123 Market St" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="city" label="City">
                <Input placeholder="e.g. Mumbai" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="pincode" label="Pincode">
                <Input placeholder="e.g. 400001" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item style={{ marginTop: 24, marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={handleCloseModal}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>{editingStore ? "Save Changes" : "Create Store"}</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Store Details"
        width={600}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
      >
        {viewingStore && (
          <div>
            <Row gutter={16} style={{ marginBottom: 24 }}>
              <Col span={8}>
                <Card size="small">
                  <Statistic title="Total Orders" value={viewingStore.total_orders} />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Statistic title="Total Revenue" value={viewingStore.total_revenue} prefix="₹" />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Statistic title="Total Products" value={viewingStore.total_products} />
                </Card>
              </Col>
            </Row>
            
            <Title level={5}>Store Profile</Title>
            <p><strong>Store Name:</strong> {viewingStore.name}</p>
            <p><strong>Store URL:</strong> <a href={`/store/${viewingStore.subdomain}`} target="_blank" rel="noreferrer">qfc.com/store/{viewingStore.subdomain}</a></p>
            <p><strong>Merchant:</strong> {viewingStore.business_name} ({viewingStore.login_phone})</p>
            <p><strong>Platform Status:</strong> <Tag color={viewingStore.status === 'open' ? 'green' : 'red'}>{viewingStore.status.toUpperCase()}</Tag></p>
            <p><strong>Merchant Status (Accepting Orders):</strong> {viewingStore.is_open ? <Tag color="green">Yes</Tag> : <Tag color="gold">No</Tag>}</p>
            
            <Divider />
            
            <Title level={5}>Location & Contact</Title>
            <p><strong>Address:</strong> {viewingStore.address || 'N/A'}</p>
            <p><strong>City:</strong> {viewingStore.city || 'N/A'}</p>
            <p><strong>Pincode:</strong> {viewingStore.pincode || 'N/A'}</p>

            <Divider />
            
            <Title level={5}>Payment Configuration</Title>
            <p><strong>Accepts COD:</strong> {viewingStore.accepts_cod ? 'Yes' : 'No'}</p>
            <p><strong>Accepts UPI:</strong> {viewingStore.accepts_upi ? 'Yes' : 'No'}</p>
            <p><strong>Auto Accept Orders:</strong> {viewingStore.auto_accept_orders ? 'Yes' : 'No'}</p>

            <Divider />

            <Title level={5}>Internal Admin Notes</Title>
            <Input.TextArea 
              rows={4} 
              value={notes} 
              onChange={e => setNotes(e.target.value)}
              placeholder="Add internal notes about this store here. This is not visible to the merchant."
              style={{ marginBottom: 12 }}
            />
            <Button type="primary" icon={<SaveOutlined />} onClick={handleSaveNotes} loading={savingNotes}>
              Save Notes
            </Button>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default AdminStores;
