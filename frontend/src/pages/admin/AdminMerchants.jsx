import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Tag, Space, message, Typography, Popconfirm, Modal, Form, Input, Drawer, Row, Col, Statistic, List, Divider } from 'antd';
import { StopOutlined, CheckCircleOutlined, PlusOutlined, EditOutlined, EyeOutlined, DeleteOutlined, SaveOutlined } from '@ant-design/icons';
import api from '../../api/api';

const { Title } = Typography;

const AdminMerchants = () => {
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMerchant, setEditingMerchant] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchText, setSearchText] = useState('');
  
  // Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [viewingMerchant, setViewingMerchant] = useState(null);
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [form] = Form.useForm();

  useEffect(() => {
    fetchMerchants();
  }, []);

  const fetchMerchants = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/merchants');
      setMerchants(res.data);
    } catch (err) {
      message.error('Failed to load merchants');
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, newStatus) => {
    try {
      await api.put(`/admin/merchants/${id}/status`, { status: newStatus });
      message.success(`Merchant ${newStatus}`);
      fetchMerchants();
    } catch (err) {
      message.error('Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/merchants/${id}`);
      message.success('Merchant deleted successfully');
      fetchMerchants();
    } catch (err) {
      message.error('Failed to delete merchant');
    }
  };

  const handleViewDetails = async (record) => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/merchants/${record.id}`);
      setViewingMerchant(res.data);
      setNotes(res.data.admin_notes || '');
      setIsDrawerOpen(true);
    } catch (err) {
      message.error('Failed to fetch merchant details');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotes = async () => {
    try {
      setSavingNotes(true);
      await api.put(`/admin/merchants/${viewingMerchant.id}/notes`, { notes });
      message.success('Notes saved successfully');
    } catch (err) {
      message.error('Failed to save notes');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingMerchant(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (record) => {
    setEditingMerchant(record);
    form.setFieldsValue({
      phone: record.login_phone,
      business_name: record.business_name,
      email: record.email,
      upi_id: record.upi_id,
      store_name: record.store_name,
      subdomain: record.subdomain,
      password: '' // password is not fetched, leave blank for optional reset
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingMerchant(null);
    form.resetFields();
  };

  const handleAddMerchant = async (values) => {
    try {
      setSubmitting(true);
      if (editingMerchant) {
        // Prepare payload, only send password if provided
        const payload = { ...values };
        if (!payload.password) delete payload.password;
        
        await api.put(`/admin/merchants/${editingMerchant.id}`, payload);
        message.success('Merchant updated successfully');
      } else {
        await api.post('/admin/merchants', values);
        message.success('Merchant added successfully');
      }
      handleCloseModal();
      fetchMerchants();
    } catch (err) {
      message.error(err.response?.data?.error || (editingMerchant ? 'Failed to update merchant' : 'Failed to add merchant'));
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { title: 'Business Name', dataIndex: 'business_name', key: 'business_name' },
    { title: 'Store Name', dataIndex: 'store_name', key: 'store_name', render: val => val || 'Not Setup' },
    { 
      title: 'Store Link', 
      key: 'store_link',
      render: (_, record) => record.subdomain ? <a href={`/store/${record.subdomain}`} target="_blank" rel="noopener noreferrer">Visit Store</a> : 'Not Setup'
    },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'Login Phone', dataIndex: 'login_phone', key: 'login_phone' },
    { 
      title: 'Status', 
      dataIndex: 'status', 
      key: 'status',
      render: status => (
        <Tag color={status === 'approved' ? 'green' : (status === 'suspended' ? 'red' : 'gold')}>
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
          {record.status !== 'suspended' && (
            <Popconfirm title="Suspend this merchant?" onConfirm={() => updateStatus(record.id, 'suspended')}>
              <Button danger size="small" icon={<StopOutlined />}>Suspend</Button>
            </Popconfirm>
          )}
          {record.status === 'suspended' && (
            <Popconfirm title="Approve this merchant?" onConfirm={() => updateStatus(record.id, 'approved')}>
              <Button type="primary" size="small" icon={<CheckCircleOutlined />}>Approve</Button>
            </Popconfirm>
          )}
          <Popconfirm title="Delete this merchant permanently?" onConfirm={() => handleDelete(record.id)} okText="Yes" cancelText="No">
            <Button danger type="text" size="small" icon={<DeleteOutlined />}></Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  const filteredMerchants = merchants.filter(m => 
    (m.business_name?.toLowerCase() || '').includes(searchText.toLowerCase()) ||
    (m.store_name?.toLowerCase() || '').includes(searchText.toLowerCase()) ||
    (m.email?.toLowerCase() || '').includes(searchText.toLowerCase()) ||
    (m.login_phone || '').includes(searchText)
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>Merchant Management</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenAdd}>
          Add Merchant
        </Button>
      </div>
      <Card>
        <div style={{ marginBottom: 16 }}>
          <Input.Search 
            placeholder="Search by name, email, or phone..." 
            style={{ maxWidth: 400 }} 
            onChange={e => setSearchText(e.target.value)} 
            allowClear
          />
        </div>
        <Table 
          columns={columns} 
          dataSource={filteredMerchants} 
          rowKey="id" 
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title={editingMerchant ? "Edit Merchant" : "Onboard New Merchant"}
        open={isModalOpen}
        onCancel={handleCloseModal}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleAddMerchant}>
          <Form.Item name="phone" label="Login Phone Number" rules={[{ required: true, message: 'Phone is required' }]}>
            <Input placeholder="e.g. 9876543210" />
          </Form.Item>
          <Form.Item name="password" label="Password (Optional)" help={editingMerchant ? "Leave blank to keep existing password" : "Leave blank if not needed"}>
            <Input.Password placeholder="Secure password" />
          </Form.Item>
          <Form.Item name="business_name" label="Business Name" rules={[{ required: true, message: 'Business name is required' }]}>
            <Input placeholder="e.g. Acme Supermarket" />
          </Form.Item>
          <Form.Item name="email" label="Contact Email">
            <Input placeholder="e.g. contact@acme.com" type="email" />
          </Form.Item>
          <Form.Item name="upi_id" label="UPI ID (for payments)">
            <Input placeholder="e.g. acme@upi" />
          </Form.Item>
          <Form.Item name="store_name" label="Store Name" rules={[{ required: true, message: 'Store name is required' }]}>
            <Input placeholder="e.g. Acme Supermarket - Downtown" />
          </Form.Item>
          <Form.Item name="subdomain" label="Store Subdomain" rules={[{ required: true, message: 'Subdomain is required' }]}>
            <Input placeholder="e.g. acme-downtown" addonBefore="qfc.com/store/" />
          </Form.Item>
          <Form.Item style={{ marginTop: 24, marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={handleCloseModal}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>{editingMerchant ? "Save Changes" : "Onboard Merchant"}</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Merchant Details"
        width={600}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
      >
        {viewingMerchant && (
          <div>
            <Row gutter={16} style={{ marginBottom: 24 }}>
              <Col span={8}>
                <Card size="small">
                  <Statistic title="Total Orders" value={viewingMerchant.total_orders} />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Statistic title="Total Revenue" value={viewingMerchant.total_revenue} prefix="₹" />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Statistic title="Staff Count" value={(viewingMerchant.staff || []).length} />
                </Card>
              </Col>
            </Row>
            
            <Title level={5}>Business Profile</Title>
            <p><strong>Business Name:</strong> {viewingMerchant.business_name}</p>
            <p><strong>Store Name:</strong> {viewingMerchant.store_name} ({viewingMerchant.is_open ? <Tag color="green">Open</Tag> : <Tag color="red">Closed</Tag>})</p>
            <p><strong>Store URL:</strong> <a href={`/store/${viewingMerchant.subdomain}`} target="_blank" rel="noreferrer">qfc.com/store/{viewingMerchant.subdomain}</a></p>
            <p><strong>Status:</strong> <Tag>{viewingMerchant.status.toUpperCase()}</Tag></p>
            
            <Divider />
            
            <Title level={5}>Contact & Payments</Title>
            <p><strong>Login Phone:</strong> {viewingMerchant.login_phone}</p>
            <p><strong>Email:</strong> {viewingMerchant.email || 'N/A'}</p>
            <p><strong>UPI ID:</strong> {viewingMerchant.upi_id || 'N/A'}</p>
            <p><strong>Accepts COD:</strong> {viewingMerchant.accepts_cod ? 'Yes' : 'No'}</p>
            <p><strong>Accepts UPI:</strong> {viewingMerchant.accepts_upi ? 'Yes' : 'No'}</p>

            <Divider />

            <Title level={5}>Staff Members</Title>
            <List
              size="small"
              bordered
              dataSource={viewingMerchant.staff || []}
              renderItem={item => (
                <List.Item>
                  <List.Item.Meta
                    title={`${item.name || 'Unnamed Staff'} (${item.phone})`}
                    description={`Role: ${item.store_role.toUpperCase()}`}
                  />
                </List.Item>
              )}
              style={{ marginBottom: 24 }}
            />

            <Title level={5}>Internal Admin Notes</Title>
            <Input.TextArea 
              rows={4} 
              value={notes} 
              onChange={e => setNotes(e.target.value)}
              placeholder="Add internal notes about this merchant here. This is not visible to the merchant."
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

export default AdminMerchants;
