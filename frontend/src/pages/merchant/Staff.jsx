import React, { useState, useEffect } from 'react';
import { Table, Button, Form, Input, Select, message, Card, Popconfirm, Tag } from 'antd';
import { UserAddOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../../api/api';

const { Option } = Select;

const Staff = () => {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const fetchStaff = async () => {
    try {
      const res = await api.get('/staff');
      setStaff(res.data);
    } catch (err) {
      message.error('Failed to load staff list');
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const onAddStaff = async (values) => {
    setLoading(true);
    try {
      await api.post('/staff', values);
      message.success('Staff added successfully');
      form.resetFields();
      fetchStaff();
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to add staff');
    } finally {
      setLoading(false);
    }
  };

  const removeStaff = async (id) => {
    try {
      await api.delete(`/staff/${id}`);
      message.success('Staff removed');
      fetchStaff();
    } catch (err) {
      message.error('Failed to remove staff');
    }
  };

  const columns = [
    { title: 'Phone Number', dataIndex: 'phone', key: 'phone' },
    { 
      title: 'Role', 
      dataIndex: 'store_role', 
      key: 'store_role',
      render: (role) => (
        <Tag color={role === 'manager' ? 'blue' : 'green'}>{role.toUpperCase()}</Tag>
      )
    },
    { title: 'Added On', dataIndex: 'created_at', key: 'created_at', render: val => new Date(val).toLocaleDateString() },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Popconfirm title="Are you sure?" onConfirm={() => removeStaff(record.id)}>
          <Button danger icon={<DeleteOutlined />} />
        </Popconfirm>
      )
    }
  ];

  return (
    <div>
      <h2>Team Management</h2>
      <Card title="Add New Staff Member" style={{ marginBottom: 24 }}>
        <Form form={form} layout="inline" onFinish={onAddStaff}>
          <Form.Item name="phone" rules={[{ required: true, message: 'Please input phone number' }]}>
            <Input placeholder="Phone Number (e.g. 9999999999)" />
          </Form.Item>
          <Form.Item name="role" rules={[{ required: true, message: 'Please select a role' }]}>
            <Select placeholder="Select Role" style={{ width: 120 }}>
              <Option value="manager">Manager</Option>
              <Option value="staff">Staff</Option>
            </Select>
          </Form.Item>
          <Form.Item name="password">
            <Input.Password placeholder="Password (Defaults to: 123456)" style={{ width: 220 }} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" icon={<UserAddOutlined />} loading={loading}>
              Add Staff
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Table 
        dataSource={staff} 
        columns={columns} 
        rowKey="id" 
      />
    </div>
  );
};

export default Staff;
