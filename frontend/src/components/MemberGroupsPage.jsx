import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Skeleton,
  Space,
  Table,
  Tag,
  message
} from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  TeamOutlined,
  UsergroupAddOutlined
} from '@ant-design/icons';
import apiClient from '../lib/apiClient.js';

const groupTypeLabels = {
  MINISTRY: 'Ministry',
  GROUP: 'Group'
};

function GroupFormModal({ type, group, onClose, onSaved }) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();
  const label = groupTypeLabels[type];

  const saveMutation = useMutation({
    mutationFn: (values) => {
      const payload = { ...values, type };
      return group
        ? apiClient.patch(`/groups/${group.id}`, payload).then((response) => response.data.data)
        : apiClient.post('/groups', payload).then((response) => response.data.data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['member-groups'] });
      onSaved(`${label} ${group ? 'updated' : 'created'} successfully`);
      onClose();
    },
    onError: (error) => messageApi.error(error.response?.data?.error?.message || `Unable to save this ${label.toLowerCase()}.`)
  });

  return (
    <Modal
      open
      title={<span className="font-quicksand text-lg font-bold text-[#1E3A8A]">{group ? `Update ${label}` : `Create ${label}`}</span>}
      okText={group ? `Save ${label.toLowerCase()}` : `Create ${label.toLowerCase()}`}
      confirmLoading={saveMutation.isPending}
      onCancel={onClose}
      onOk={() => form.submit()}
      destroyOnClose
      styles={{ content: { background: '#FFFFFF' }, header: { background: '#FFFFFF' }, footer: { background: '#FFFFFF' } }}
      className="[&_.ant-btn-primary]:!border-[#1E3A8A] [&_.ant-btn-primary]:!bg-[#1E3A8A] [&_.ant-btn-primary]:!font-quicksand [&_.ant-form-item-label>label]:!font-quicksand [&_.ant-input]:!font-quicksand [&_.ant-modal-content]:!font-quicksand"
    >
      {contextHolder}
      <Form
        form={form}
        layout="vertical"
        requiredMark
        initialValues={group || { name: '', description: '', leaderName: '' }}
        onFinish={(values) => saveMutation.mutate(values)}
      >
        <Form.Item name="name" label={`${label} Name`} rules={[{ required: true, message: `${label} name is required` }]}>
          <Input placeholder={type === 'MINISTRY' ? 'e.g. Music Ministry' : 'e.g. Young Adults'} />
        </Form.Item>
        <Form.Item name="leaderName" label="Leader Name">
          <Input placeholder="Optional leader name" />
        </Form.Item>
        <Form.Item name="description" label="Description">
          <Input.TextArea rows={4} placeholder={`Short note about this ${label.toLowerCase()}`} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function GroupTable({ title, subtitle, type, icon, rows, loading, onCreate, onEdit, onDelete, deletingId }) {
  const columns = [
    {
      title: title.slice(0, -1),
      dataIndex: 'name',
      render: (name, group) => (
        <div>
          <p className="m-0 font-bold text-[#1E3A8A]">{name}</p>
          <p className="m-0 text-xs text-[#1E3A8A]/65">{group.description || 'No description added'}</p>
        </div>
      )
    },
    { title: 'Leader', dataIndex: 'leaderName', responsive: ['md'], render: (value) => value || '-' },
    {
      title: 'Members',
      key: 'members',
      responsive: ['sm'],
      render: (_, group) => <Tag color="default">{group._count?.members || 0}</Tag>
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, group) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined />} onClick={() => onEdit(type, group)} aria-label={`Edit ${group.name}`} />
          <Popconfirm title={`Delete ${group.name}?`} onConfirm={() => onDelete(group.id)}>
            <Button type="text" danger icon={<DeleteOutlined />} loading={deletingId === group.id} aria-label={`Delete ${group.name}`} />
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <section className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-4 min-[520px]:p-5">
      <div className="mb-5 flex flex-col justify-between gap-3 min-[520px]:flex-row min-[520px]:items-center">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-[#1E3A8A] text-lg text-[#FFFFFF]">{icon}</div>
          <div>
            <h2 className="m-0 text-lg font-bold text-[#1E3A8A]">{title}</h2>
            <p className="m-0 text-sm text-[#1E3A8A]/70">{subtitle}</p>
          </div>
        </div>
        <Button icon={<PlusOutlined />} onClick={() => onCreate(type)} className="!border-[#1E3A8A] !bg-[#1E3A8A] !font-quicksand !font-bold !text-[#FFFFFF]">
          Create {groupTypeLabels[type].toLowerCase()}
        </Button>
      </div>

      {loading ? <Skeleton active paragraph={{ rows: 5 }} /> : rows.length ? (
        <div className="overflow-x-auto">
          <Table
            rowKey="id"
            columns={columns}
            dataSource={rows}
            pagination={{ pageSize: 6, hideOnSinglePage: true }}
            className="!font-quicksand [&_.ant-table]:!bg-[#FFFFFF] [&_.ant-table-cell]:!font-quicksand [&_.ant-table-thead>tr>th]:!bg-[#FFFFFF] [&_.ant-table-thead>tr>th]:!font-quicksand"
          />
        </div>
      ) : (
        <Empty description={`No ${title.toLowerCase()} created yet`} />
      )}
    </section>
  );
}

function MemberGroupsPage() {
  const [modal, setModal] = useState(null);
  const [messageApi, contextHolder] = message.useMessage();
  const queryClient = useQueryClient();

  const groupsQuery = useQuery({
    queryKey: ['member-groups'],
    queryFn: () => apiClient.get('/groups').then((response) => response.data.data)
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiClient.delete(`/groups/${id}`).then(() => id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['member-groups'] });
      messageApi.success('Record deleted successfully');
    },
    onError: (error) => messageApi.error(error.response?.data?.error?.message || 'Unable to delete this record.')
  });

  const { ministries, memberGroups } = useMemo(() => {
    const allGroups = groupsQuery.data || [];

    return {
      ministries: allGroups.filter((group) => group.type === 'MINISTRY'),
      memberGroups: allGroups.filter((group) => group.type === 'GROUP')
    };
  }, [groupsQuery.data]);

  return (
    <div>
      {contextHolder}
      <div className="mb-6">
        <h2 className="m-0 text-xl font-bold text-[#1E3A8A]">Member groups</h2>
        <p className="mb-0 mt-1 text-sm text-[#1E3A8A]/70">Create ministries and groups here. They will appear automatically when creating or updating members.</p>
      </div>

      <div className="grid gap-5">
        <GroupTable
          title="Ministries"
          subtitle="Church service departments and ministry teams."
          type="MINISTRY"
          icon={<TeamOutlined />}
          rows={ministries}
          loading={groupsQuery.isLoading}
          onCreate={(type) => setModal({ type })}
          onEdit={(type, group) => setModal({ type, group })}
          onDelete={(id) => deleteMutation.mutate(id)}
          deletingId={deleteMutation.isPending ? deleteMutation.variables : null}
        />
        <GroupTable
          title="Groups"
          subtitle="Small groups, classes, fellowships, and member circles."
          type="GROUP"
          icon={<UsergroupAddOutlined />}
          rows={memberGroups}
          loading={groupsQuery.isLoading}
          onCreate={(type) => setModal({ type })}
          onEdit={(type, group) => setModal({ type, group })}
          onDelete={(id) => deleteMutation.mutate(id)}
          deletingId={deleteMutation.isPending ? deleteMutation.variables : null}
        />
      </div>

      {modal && <GroupFormModal type={modal.type} group={modal.group} onClose={() => setModal(null)} onSaved={(text) => messageApi.success(text)} />}
    </div>
  );
}

export default MemberGroupsPage;
