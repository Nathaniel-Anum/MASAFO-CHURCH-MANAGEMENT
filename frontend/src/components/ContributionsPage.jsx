import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  AutoComplete,
  DatePicker,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  Tooltip,
  message
} from 'antd';
import {
  CheckCircleOutlined,
  EditOutlined,
  FileTextOutlined,
  FilterOutlined,
  SafetyCertificateOutlined,
  WalletOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../lib/apiClient.js';

const { RangePicker } = DatePicker;
const contributionCategories = [
  { value: 'OFFERING', label: 'Offering' },
  { value: 'THANKSGIVING', label: 'Thanksgiving' },
  { value: 'TITHE', label: 'Tithe' },
  { value: 'PLEDGE', label: 'Pledge' },
  { value: 'WELFARE', label: 'Welfare' },
  { value: 'DONATION', label: 'Donation' },
  { value: 'DUE', label: 'Dues' },
  { value: 'OTHER', label: 'Other Contributions' }
];
const memberCategories = ['TITHE', 'WELFARE', 'DUE'];

function categoryLabel(category) {
  return contributionCategories.find((item) => item.value === category)?.label || category;
}

function memberName(member) {
  return `${member?.otherNames || member?.firstName || ''} ${member?.lastName || ''}`.trim();
}

function money(value) {
  return Number(value || 0);
}

function formatAmount(value) {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(money(value));
}

function pledgeBalance(contribution) {
  return Math.max(money(contribution.amount) - money(contribution.paidAmount), 0);
}

function toFormValues(contribution) {
  return {
    category: contribution.category,
    date: contribution.contributionDate ? dayjs(contribution.contributionDate) : dayjs(),
    amount: money(contribution.amount),
    name: contribution.contributor,
    phone: contribution.phone,
    memberId: contribution.memberId,
    title: contribution.title,
    description: contribution.description,
    comment: contribution.notes,
    notes: contribution.notes,
    dueDate: contribution.dueDate ? dayjs(contribution.dueDate) : undefined
  };
}

function typedMemberOptions(members) {
  return members.map((member) => ({
    value: memberName(member),
    label: (
      <div>
        <p className="m-0 font-bold text-[#1E3A8A]">{memberName(member)}</p>
        <p className="m-0 text-xs text-[#1E3A8A]/60">{member.membershipNumber || member.phone || 'Member record'}</p>
      </div>
    ),
    memberId: member.id,
    phone: member.phone,
    searchText: `${memberName(member)} ${member.membershipNumber || ''} ${member.phone || ''}`.toLowerCase()
  }));
}

function MemberNameField({ members, form, label = 'Name' }) {
  return (
    <>
      <Form.Item name="memberId" hidden><Input /></Form.Item>
      <Form.Item name="name" label={label}>
        <AutoComplete
          allowClear
          options={typedMemberOptions(members)}
          placeholder="Type a name or choose a member"
          filterOption={(input, option) => option.searchText.includes(input.toLowerCase())}
          onChange={(value) => form.setFieldsValue({ name: value || undefined, memberId: null })}
          onSelect={(value, option) => {
            form.setFieldsValue({
              name: value || undefined,
              memberId: option?.memberId || null,
              phone: option?.phone || form.getFieldValue('phone')
            });
          }}
          onClear={() => form.setFieldsValue({ name: undefined, memberId: null })}
        />
      </Form.Item>
    </>
  );
}

function ContributionFields({ category, memberOptions, members, form }) {
  if (category === 'OFFERING') {
    return (
      <>
        <Form.Item name="date" label="Date"><DatePicker className="!w-full" /></Form.Item>
        <Form.Item name="amount" label="Amount"><InputNumber min={0} className="!w-full" /></Form.Item>
        <Form.Item name="comment" label="Comment" className="sm:col-span-2"><Input.TextArea rows={4} /></Form.Item>
      </>
    );
  }

  if (category === 'THANKSGIVING') {
    return (
      <>
        <Form.Item name="date" label="Date"><DatePicker className="!w-full" /></Form.Item>
        <MemberNameField members={members} form={form} />
        <Form.Item name="phone" label="Number"><Input /></Form.Item>
        <Form.Item name="amount" label="Amount"><InputNumber min={0} className="!w-full" /></Form.Item>
        <Form.Item name="description" label="Description" className="sm:col-span-2"><Input.TextArea rows={4} /></Form.Item>
      </>
    );
  }

  if (memberCategories.includes(category)) {
    return (
      <>
        <Form.Item name="date" label="Date"><DatePicker className="!w-full" /></Form.Item>
        <Form.Item name="memberId" label="Member"><Select showSearch optionFilterProp="label" options={memberOptions} placeholder="Search member" /></Form.Item>
        <Form.Item name="amount" label="Amount"><InputNumber min={0} className="!w-full" /></Form.Item>
        <Form.Item name="notes" label="Notes" className="sm:col-span-2"><Input.TextArea rows={4} /></Form.Item>
      </>
    );
  }

  if (category === 'PLEDGE') {
    return (
      <>
        <Form.Item name="date" label="Date"><DatePicker className="!w-full" /></Form.Item>
        <MemberNameField members={members} form={form} />
        <Form.Item name="phone" label="Phone Number"><Input /></Form.Item>
        <Form.Item name="amount" label="Amount"><InputNumber min={0} className="!w-full" /></Form.Item>
        <Form.Item name="dueDate" label="Due Date"><DatePicker className="!w-full" /></Form.Item>
        <Form.Item name="description" label="Description"><Input /></Form.Item>
      </>
    );
  }

  if (category === 'DONATION') {
    return (
      <>
        <MemberNameField members={members} form={form} />
        <Form.Item name="amount" label="Amount"><InputNumber min={0} className="!w-full" /></Form.Item>
        <Form.Item name="date" label="Date"><DatePicker className="!w-full" /></Form.Item>
        <Form.Item name="comment" label="Comment"><Input /></Form.Item>
      </>
    );
  }

  return (
    <>
      <Form.Item name="title" label="Title"><Input /></Form.Item>
      <Form.Item name="amount" label="Amount"><InputNumber min={0} className="!w-full" /></Form.Item>
      <Form.Item name="description" label="Description" className="sm:col-span-2"><Input.TextArea rows={4} /></Form.Item>
    </>
  );
}

function ContributionModal({ contribution, members, onClose, onSaved }) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();
  const [category, setCategory] = useState(contribution?.category || 'OFFERING');
  const memberOptions = members.map((member) => ({ value: member.id, label: `${memberName(member)}${member.membershipNumber ? ` - ${member.membershipNumber}` : ''}` }));
  const selectedCategory = contributionCategories.find((item) => item.value === category);

  const saveMutation = useMutation({
    mutationFn: (payload) => contribution
      ? apiClient.patch(`/finance/contributions/${contribution.id}`, payload).then((response) => response.data.data)
      : apiClient.post('/finance/contributions', payload).then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contributions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      onSaved(contribution ? 'Contribution updated successfully' : 'Contribution created successfully');
      onClose();
    },
    onError: (error) => messageApi.error(error.response?.data?.error?.message || 'Unable to save contribution.')
  });

  const submitContribution = (values) => {
    saveMutation.mutate({
      ...values,
      category,
      date: values.date?.format('YYYY-MM-DD') || null,
      dueDate: values.dueDate?.format('YYYY-MM-DD') || null,
      amount: values.amount ?? 0
    });
  };

  return (
    <Modal
      open
      title={null}
      width="min(980px, calc(100vw - 24px))"
      onCancel={onClose}
      okText={contribution ? 'Save contribution' : 'Create contribution'}
      confirmLoading={saveMutation.isPending}
      onOk={() => form.submit()}
      destroyOnClose
      styles={{ content: { overflow: 'hidden', padding: 0, background: '#FFFFFF', fontFamily: 'Quicksand, sans-serif' }, footer: { marginTop: 0, padding: '18px 24px', background: '#FFFFFF', borderTop: '1px solid rgba(30,58,138,0.14)' } }}
      className="[&_.ant-btn-primary]:!border-[#1E3A8A] [&_.ant-btn-primary]:!bg-[#1E3A8A] [&_.ant-btn-primary]:!font-quicksand [&_.ant-form-item-label>label]:!font-quicksand [&_.ant-input]:!font-quicksand [&_.ant-input-number]:!font-quicksand [&_.ant-modal-close]:!text-[#FFFFFF] [&_.ant-modal-close:hover]:!text-[#FFFFFF] [&_.ant-modal-content]:!font-quicksand [&_.ant-select-selection-item]:!font-quicksand [&_.ant-select-selection-placeholder]:!font-quicksand"
    >
      {contextHolder}
      <div className="border-b border-[#1E3A8A]/15 bg-[#1E3A8A] px-5 py-5 text-[#FFFFFF] sm:px-7">
        <div className="flex items-start gap-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#FFFFFF]/25 bg-[#FFFFFF]/10 text-xl"><WalletOutlined /></div>
          <div>
            <p className="m-0 text-xl font-bold">{contribution ? 'Update contribution' : 'Add contribution'}</p>
            <p className="mb-0 mt-1 max-w-xl text-sm text-[#FFFFFF]/72">Choose a contribution type and complete the tailored transaction details.</p>
          </div>
        </div>
      </div>

      <Form form={form} layout="vertical" initialValues={contribution ? toFormValues(contribution) : { category, date: dayjs(), amount: 0 }} onFinish={submitContribution}>
        <div className="grid gap-0 lg:grid-cols-[300px_1fr]">
          <aside className="border-b border-[#1E3A8A]/15 bg-[#1E3A8A]/[0.04] p-5 lg:border-b-0 lg:border-r">
            <div className="mb-5 rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-4 shadow-[0_14px_32px_rgba(30,58,138,0.08)]">
              <p className="m-0 text-xs font-bold uppercase text-[#1E3A8A]/55">Transaction Type</p>
              <Form.Item name="category" className="!mb-0 !mt-3">
                <Select size="large" options={contributionCategories} onChange={(value) => setCategory(value)} disabled={Boolean(contribution)} />
              </Form.Item>
            </div>

            <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-4 text-[#FFFFFF] shadow-[0_16px_34px_rgba(30,58,138,0.16)]">
              <div className="mb-5 flex items-center justify-between gap-3">
                <SafetyCertificateOutlined className="text-lg text-[#FFFFFF]/85" />
                <span className="rounded-full border border-[#FFFFFF]/25 px-3 py-1 text-xs font-bold text-[#FFFFFF]/85">Receipt ready</span>
              </div>
              <p className="m-0 text-xs uppercase text-[#FFFFFF]/58">Selected category</p>
              <p className="mb-0 mt-2 text-2xl font-bold">{selectedCategory?.label}</p>
              <p className="mb-0 mt-4 text-xs leading-5 text-[#FFFFFF]/68">Receipt numbers are generated after saving and attached to this record automatically.</p>
            </div>
          </aside>

          <section className="p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#1E3A8A]/15 pb-4">
              <div>
                <p className="m-0 text-base font-bold text-[#1E3A8A]">Transaction details</p>
                <p className="mb-0 mt-1 text-xs text-[#1E3A8A]/60">Fields change based on the selected category.</p>
              </div>
              <Tag className="!m-0 !border-[#1E3A8A]/20 !bg-[#FFFFFF] !font-quicksand !font-bold !text-[#1E3A8A]">{selectedCategory?.label}</Tag>
            </div>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <ContributionFields category={category} memberOptions={memberOptions} members={members} form={form} />
            </div>
          </section>
        </div>
      </Form>
    </Modal>
  );
}

function PaymentModal({ contribution, onClose, onSaved }) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();
  const balance = pledgeBalance(contribution);

  const paymentMutation = useMutation({
    mutationFn: (values) => apiClient.post(`/finance/contributions/${contribution.id}/payments`, values).then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contributions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      onSaved('Pledge payment confirmed');
      onClose();
    },
    onError: (error) => messageApi.error(error.response?.data?.error?.message || 'Unable to confirm payment.')
  });

  return (
    <Modal open title="Confirm pledge payment" onCancel={onClose} onOk={() => form.submit()} confirmLoading={paymentMutation.isPending} okText="Confirm payment">
      {contextHolder}
      <p className="mt-0 text-sm text-[#1E3A8A]/70">Outstanding balance: <strong>{formatAmount(balance)}</strong></p>
      <Form form={form} layout="vertical" initialValues={{ amount: balance }} onFinish={(values) => paymentMutation.mutate(values)}>
        <Form.Item name="amount" label="Payment Amount" rules={[{ required: true, message: 'Enter payment amount' }]}>
          <InputNumber min={0.01} max={balance} className="!w-full" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function ContributionsPage() {
  const [filters, setFilters] = useState({ category: undefined, dates: null });
  const [modal, setModal] = useState(null);
  const [paymentModal, setPaymentModal] = useState(null);
  const [messageApi, contextHolder] = message.useMessage();

  const contributionsQuery = useQuery({
    queryKey: ['contributions', filters.category, filters.dates?.[0]?.format('YYYY-MM-DD'), filters.dates?.[1]?.format('YYYY-MM-DD')],
    queryFn: () => apiClient.get('/finance/contributions', {
      params: {
        category: filters.category,
        dateFrom: filters.dates?.[0]?.format('YYYY-MM-DD'),
        dateTo: filters.dates?.[1]?.format('YYYY-MM-DD')
      }
    }).then((response) => response.data.data)
  });
  const membersQuery = useQuery({
    queryKey: ['members', 'contribution-options'],
    queryFn: () => apiClient.get('/members').then((response) => response.data.data)
  });

  const contributions = contributionsQuery.data || [];
  const members = membersQuery.data || [];
  const totalPaid = contributions.reduce((sum, contribution) => sum + (contribution.category === 'PLEDGE' ? money(contribution.paidAmount) : money(contribution.amount)), 0);
  const pledgeBalanceTotal = contributions.filter((item) => item.category === 'PLEDGE').reduce((sum, contribution) => sum + pledgeBalance(contribution), 0);

  const columns = [
    { title: 'Date', key: 'date', render: (_, item) => dayjs(item.contributionDate).format('D MMM YYYY') },
    { title: 'Category', dataIndex: 'category', render: (category) => <Tag>{categoryLabel(category)}</Tag> },
    { title: 'Receipt No.', dataIndex: 'receiptNumber', responsive: ['md'], render: (value) => value || '-' },
    { title: 'Name / Member', key: 'name', render: (_, item) => item.member ? memberName(item.member) : item.contributor || item.title || '-' },
    { title: 'Amount', dataIndex: 'amount', render: (value) => formatAmount(value) },
    {
      title: 'Status',
      key: 'status',
      render: (_, item) => item.category === 'PLEDGE' ? (
        <Tooltip title={`Balance: ${formatAmount(pledgeBalance(item))}`}>
          <Tag color={item.pledgeStatus === 'FULLY_PAID' ? 'success' : item.pledgeStatus === 'PART_PAID' ? 'warning' : 'default'}>
            {item.pledgeStatus === 'FULLY_PAID' ? 'Fully paid' : item.pledgeStatus === 'PART_PAID' ? 'Part paid' : 'Unpaid'}
          </Tag>
        </Tooltip>
      ) : <Tag color="success">Recorded</Tag>
    },
    { title: 'Description / Comment', key: 'description', responsive: ['lg'], render: (_, item) => item.description || item.notes || '-' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, item) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined />} onClick={() => setModal(item)} aria-label="Edit contribution" />
          {item.category === 'PLEDGE' && item.pledgeStatus !== 'FULLY_PAID' && <Button type="text" icon={<CheckCircleOutlined />} onClick={() => setPaymentModal(item)}>Confirm</Button>}
        </Space>
      )
    }
  ];

  return (
    <div>
      {contextHolder}
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="m-0 text-xl font-bold text-[#1E3A8A]">Contributions</h2>
          <p className="mb-0 mt-1 text-sm text-[#1E3A8A]/70">Record offerings, tithes, pledges, welfare, dues, donations, and other giving from one place.</p>
        </div>
        <Button icon={<WalletOutlined />} onClick={() => setModal({})} className="!border-[#1E3A8A] !bg-[#1E3A8A] !font-quicksand !font-bold !text-[#FFFFFF]">Add contribution</Button>
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-5 text-[#FFFFFF]">
          <p className="m-0 text-xs font-semibold uppercase text-[#FFFFFF]/70">Recorded value</p>
          <p className="mb-0 mt-2 text-3xl font-bold">{formatAmount(totalPaid)}</p>
        </div>
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-5 shadow-[0_10px_24px_rgba(30,58,138,0.08)]">
          <p className="m-0 text-xs font-semibold uppercase text-[#1E3A8A]/65">Receipts</p>
          <p className="mb-0 mt-2 text-3xl font-bold text-[#1E3A8A]">{contributions.length}</p>
        </div>
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-5 shadow-[0_10px_24px_rgba(30,58,138,0.08)]">
          <p className="m-0 text-xs font-semibold uppercase text-[#1E3A8A]/65">Pledge balance</p>
          <p className="mb-0 mt-2 text-3xl font-bold text-[#1E3A8A]">{formatAmount(pledgeBalanceTotal)}</p>
        </div>
      </div>

      <div className="mb-5 rounded-lg border border-[#1E3A8A]/15 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1E3A8A]"><FilterOutlined /> Filters</div>
        <div className="grid gap-3 lg:grid-cols-[260px_1fr_auto]">
          <Select allowClear value={filters.category} options={contributionCategories} placeholder="Contribution type" onChange={(category) => setFilters((current) => ({ ...current, category }))} />
          <RangePicker value={filters.dates} onChange={(dates) => setFilters((current) => ({ ...current, dates }))} className="!w-full" />
          <Button onClick={() => setFilters({ category: undefined, dates: null })} className="!font-quicksand">Clear filters</Button>
        </div>
      </div>

      {contributionsQuery.isLoading ? <Skeleton active paragraph={{ rows: 10 }} /> : contributionsQuery.isError ? (
        <div className="border border-[#1E3A8A]/30 p-5 text-[#1E3A8A]">Unable to load contributions.</div>
      ) : contributions.length === 0 ? (
        <Empty image={<FileTextOutlined />} description="No contributions found" />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#1E3A8A]/15">
          <Table rowKey="id" columns={columns} dataSource={contributions} pagination={{ pageSize: 8, hideOnSinglePage: true }} className="!font-quicksand [&_.ant-table]:!bg-[#FFFFFF] [&_.ant-table-cell]:!font-quicksand [&_.ant-table-thead>tr>th]:!bg-[#FFFFFF] [&_.ant-table-thead>tr>th]:!font-quicksand" />
        </div>
      )}

      {modal && <ContributionModal contribution={modal.id ? modal : null} members={members} onClose={() => setModal(null)} onSaved={(text) => messageApi.success(text)} />}
      {paymentModal && <PaymentModal contribution={paymentModal} onClose={() => setPaymentModal(null)} onSaved={(text) => messageApi.success(text)} />}
    </div>
  );
}

export default ContributionsPage;
