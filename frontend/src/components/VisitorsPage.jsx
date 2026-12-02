import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  message
} from 'antd';
import {
  CalendarOutlined,
  EditOutlined,
  HomeOutlined,
  PlusOutlined,
  SearchOutlined,
  UserAddOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { nationalityOptions } from '../constants/countryOptions.js';
import apiClient from '../lib/apiClient.js';

const programOptions = [
  'Sunday Service',
  'Midweek Service',
  'Bible Study',
  'Prayer Meeting',
  'Youth Service',
  'Women Fellowship',
  'Men Fellowship',
  'Special Event'
].map((program) => ({ value: program, label: program }));

function visitorName(visitor) {
  return `${visitor.firstName || ''} ${visitor.lastName || ''}`.trim();
}

function toFormValues(visitor) {
  return {
    lastName: visitor.lastName,
    otherNames: visitor.firstName,
    visitDate: visitor.visitDate ? dayjs(visitor.visitDate) : undefined,
    residence: visitor.residence || visitor.address,
    nationality: visitor.nationality,
    phone: visitor.phone,
    email: visitor.email,
    postalAddress: visitor.postalAddress,
    program: visitor.program,
    church: visitor.church,
    notes: visitor.notes
  };
}

function VisitorFormModal({ visitor, onClose, onSaved }) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();

  const saveMutation = useMutation({
    mutationFn: (payload) => visitor
      ? apiClient.patch(`/visitors/${visitor.id}`, payload).then((response) => response.data.data)
      : apiClient.post('/visitors', payload).then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visitors'] });
      onSaved(visitor ? 'Visitor updated successfully' : 'Visitor created successfully');
      onClose();
    },
    onError: (error) => messageApi.error(error.response?.data?.error?.message || 'Unable to save this visitor.')
  });

  const submitVisitor = (values) => {
    saveMutation.mutate({
      ...values,
      visitDate: values.visitDate.format('YYYY-MM-DD')
    });
  };

  return (
    <Modal
      open
      title={null}
      width="min(980px, calc(100vw - 24px))"
      onCancel={onClose}
      okText={visitor ? 'Save visitor' : 'Create visitor'}
      confirmLoading={saveMutation.isPending}
      onOk={() => form.submit()}
      destroyOnClose
      styles={{ content: { overflow: 'hidden', padding: 0, background: '#FFFFFF', fontFamily: 'Quicksand, sans-serif' }, footer: { marginTop: 0, padding: '14px 24px', background: '#FFFFFF', borderTop: '1px solid rgba(30,58,138,0.14)' } }}
      className="[&_.ant-btn-primary]:!border-[#1E3A8A] [&_.ant-btn-primary]:!bg-[#1E3A8A] [&_.ant-btn-primary]:!font-quicksand [&_.ant-form-item-label>label]:!font-quicksand [&_.ant-form-item]:!mb-3 [&_.ant-input]:!font-quicksand [&_.ant-modal-close]:!text-[#FFFFFF] [&_.ant-modal-close:hover]:!text-[#FFFFFF] [&_.ant-modal-content]:!font-quicksand [&_.ant-picker]:!font-quicksand [&_.ant-select-selection-item]:!font-quicksand [&_.ant-select-selection-placeholder]:!font-quicksand"
    >
      {contextHolder}
      <div className="border-b border-[#1E3A8A]/15 bg-[#1E3A8A] px-5 py-4 text-[#FFFFFF] sm:px-6">
        <div className="flex items-start gap-4">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#FFFFFF]/25 bg-[#FFFFFF]/10 text-lg"><UserAddOutlined /></div>
          <div>
            <p className="m-0 text-xl font-bold">{visitor ? 'Update visitor' : 'Create visitor'}</p>
            <p className="mb-0 mt-1 max-w-xl text-xs text-[#FFFFFF]/72">Capture visitor details for follow-up, care, and reporting.</p>
          </div>
        </div>
      </div>
      <Form
        form={form}
        layout="vertical"
        requiredMark
        initialValues={visitor ? toFormValues(visitor) : { visitDate: dayjs() }}
        onFinish={submitVisitor}
        className="[&_.ant-form-item-required:before]:!text-[#c53030]"
      >
        <div className="grid gap-0 lg:grid-cols-[280px_1fr]">
          <aside className="border-b border-[#1E3A8A]/15 bg-[#1E3A8A]/[0.04] p-4 lg:border-b-0 lg:border-r">
            <div className="mb-4 rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-4 shadow-[0_14px_32px_rgba(30,58,138,0.08)]">
              <div className="mb-3 flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#1E3A8A] text-[#FFFFFF]"><CalendarOutlined /></div>
                <div>
                  <p className="m-0 text-sm font-bold text-[#1E3A8A]">Visit details</p>
                  <p className="m-0 text-xs text-[#1E3A8A]/60">Program and visit date</p>
                </div>
              </div>
              <Form.Item name="visitDate" label="Visit Date" rules={[{ required: true, message: 'Visit date is required' }]}>
                <DatePicker className="!w-full" />
              </Form.Item>
              <Form.Item name="program" label="Program" rules={[{ required: true, message: 'Choose a program' }]} className="!mb-0">
                <Select showSearch options={programOptions} placeholder="Choose program" optionFilterProp="label" />
              </Form.Item>
            </div>

            <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-4 text-[#FFFFFF] shadow-[0_16px_34px_rgba(30,58,138,0.16)]">
              <div className="mb-3 flex items-center justify-between gap-3">
                <HomeOutlined className="text-lg text-[#FFFFFF]/85" />
                <span className="rounded-full border border-[#FFFFFF]/25 px-3 py-1 text-xs font-bold text-[#FFFFFF]/85">Follow-up ready</span>
              </div>
              <p className="m-0 text-xs uppercase text-[#FFFFFF]/58">Visitor record</p>
              <p className="mb-0 mt-1 text-xl font-bold">Care details</p>
              <p className="mb-0 mt-3 text-xs leading-5 text-[#FFFFFF]/68">Optional details stay available without slowing quick registrations.</p>
            </div>
          </aside>

          <section className="p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#1E3A8A]/15 pb-3">
              <div>
                <p className="m-0 text-base font-bold text-[#1E3A8A]">Visitor information</p>
                <p className="mb-0 mt-1 text-xs text-[#1E3A8A]/60">Required fields are marked with red asterisks.</p>
              </div>
              <Tag className="!m-0 !border-[#1E3A8A]/20 !bg-[#FFFFFF] !font-quicksand !font-bold !text-[#1E3A8A]">Visitor</Tag>
            </div>

            <div className="grid gap-x-4 sm:grid-cols-2">
              <Form.Item name="lastName" label="Last Name" rules={[{ required: true, message: 'Last name is required' }]}>
                <Input />
              </Form.Item>
              <Form.Item name="otherNames" label="Other Names" rules={[{ required: true, message: 'Other names are required' }]}>
                <Input />
              </Form.Item>
              <Form.Item name="nationality" label="Nationality" rules={[{ required: true, message: 'Nationality is required' }]}>
                <Select showSearch options={nationalityOptions} placeholder="Choose nationality" optionFilterProp="label" />
              </Form.Item>
              <Form.Item name="phone" label="Number" rules={[{ required: true, message: 'Phone number is required' }]}>
                <Input />
              </Form.Item>
              <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Enter a valid email' }]}>
                <Input />
              </Form.Item>
              <Form.Item name="residence" label="Residence">
                <Input />
              </Form.Item>
              <Form.Item name="postalAddress" label="Postal Address">
                <Input />
              </Form.Item>
              <Form.Item name="church" label="Church">
                <Input />
              </Form.Item>
            </div>
            <Form.Item name="notes" label="Note" className="!mb-0">
              <Input.TextArea rows={2} placeholder="Optional note" />
            </Form.Item>
          </section>
        </div>
      </Form>
    </Modal>
  );
}

function VisitorsPage() {
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [messageApi, contextHolder] = message.useMessage();

  const visitorsQuery = useQuery({
    queryKey: ['visitors', search],
    queryFn: () => apiClient.get('/visitors', { params: { search } }).then((response) => response.data.data)
  });

  const visitors = visitorsQuery.data || [];
  const columns = [
    {
      title: 'Visitor',
      key: 'visitor',
      render: (_, visitor) => (
        <div>
          <p className="m-0 font-bold text-[#1E3A8A]">{visitorName(visitor)}</p>
          <p className="m-0 text-xs text-[#1E3A8A]/65">{visitor.visitDate ? dayjs(visitor.visitDate).format('D MMMM YYYY') : 'No visit date'}</p>
        </div>
      )
    },
    { title: 'Program', dataIndex: 'program', render: (value) => value ? <Tag color="default">{value}</Tag> : '-' },
    { title: 'Phone', dataIndex: 'phone' },
    { title: 'Nationality', dataIndex: 'nationality', responsive: ['md'] },
    { title: 'Residence', dataIndex: 'residence', responsive: ['lg'], render: (value) => value || '-' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, visitor) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined />} onClick={() => setModal(visitor)} aria-label={`Edit ${visitorName(visitor)}`} />
        </Space>
      )
    }
  ];

  return (
    <div>
      {contextHolder}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="m-0 text-xl font-bold text-[#1E3A8A]">Visitors log</h2>
          <p className="mb-0 mt-1 text-sm text-[#1E3A8A]/70">Record visitors and keep details ready for follow-up.</p>
        </div>
        <Button icon={<PlusOutlined />} onClick={() => setModal({})} className="!border-[#1E3A8A] !bg-[#1E3A8A] !font-quicksand !font-bold !text-[#FFFFFF]">
          Create visitor
        </Button>
      </div>

      <div className="mb-5 flex flex-col gap-3 min-[460px]:flex-row min-[460px]:items-center min-[460px]:justify-between">
        <Input allowClear prefix={<SearchOutlined />} placeholder="Search by name, phone, email, program, or church" value={search} onChange={(event) => setSearch(event.target.value)} className="!font-quicksand min-[460px]:max-w-md [&_input]:!font-quicksand" />
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1E3A8A]/70">
          <UserAddOutlined />
          {visitors.length} visitors
        </div>
      </div>

      {visitorsQuery.isLoading ? <Skeleton active paragraph={{ rows: 10 }} /> : visitorsQuery.isError ? (
        <div className="border border-[#1E3A8A]/30 p-5 text-[#1E3A8A]">Unable to load visitors.</div>
      ) : visitors.length === 0 ? (
        <Empty description="No visitors found" />
      ) : (
        <div className="overflow-x-auto">
          <Table
            rowKey="id"
            columns={columns}
            dataSource={visitors}
            pagination={{ pageSize: 8, hideOnSinglePage: true }}
            className="!font-quicksand [&_.ant-table]:!bg-[#FFFFFF] [&_.ant-table-cell]:!font-quicksand [&_.ant-table-thead>tr>th]:!bg-[#FFFFFF] [&_.ant-table-thead>tr>th]:!font-quicksand"
          />
        </div>
      )}

      {modal && <VisitorFormModal visitor={modal.id ? modal : null} onClose={() => setModal(null)} onSaved={(text) => messageApi.success(text)} />}
    </div>
  );
}

export default VisitorsPage;
