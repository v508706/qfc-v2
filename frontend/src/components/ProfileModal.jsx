import React, { useEffect } from 'react';
import { Modal, Form, Input, Button, message } from 'antd';
import api from '../api/api';

const ProfileModal = ({ isOpen, onClose }) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (isOpen) {
      const currentName = localStorage.getItem('user_name');
      form.setFieldsValue({ name: currentName || '' });
    }
  }, [isOpen, form]);

  const onFinish = async (values) => {
    try {
      await api.put('/user/profile', {
        name: values.name,
        new_password: values.new_password
      });
      if (values.name) {
        localStorage.setItem('user_name', values.name);
        window.dispatchEvent(new Event('storage'));
      }
      message.success('Profile updated successfully! You may need to log in again if you changed your password.');
      onClose();
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to update profile');
    }
  };

  return (
    <Modal
      title="Edit Profile"
      open={isOpen}
      onCancel={onClose}
      footer={null}
    >
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Form.Item name="name" label="Name">
          <Input placeholder="Enter your full name" />
        </Form.Item>
        
        <Form.Item 
          name="new_password" 
          label="New Password"
          rules={[
            { min: 6, message: 'Password must be at least 6 characters' }
          ]}
        >
          <Input.Password placeholder="Leave blank to keep current password" />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" block>Save Changes</Button>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ProfileModal;
