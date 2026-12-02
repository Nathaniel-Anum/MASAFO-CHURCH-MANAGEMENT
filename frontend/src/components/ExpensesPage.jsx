import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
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
  message
} from 'antd';
import {
  CreditCardOutlined,
  EditOutlined,
  FileTextOutlined,
  FilterOutlined,
  PlusOutlined,
  SafetyCertificateOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../lib/apiClient.js';

const { RangePicker } = DatePicker;

const defaultExpenseTypes = [
  'Utilities',
  'Maintenance',
  'Welfare',
  'Transport',
  'Office Supplies',
  'Honorarium',
  'Event Cost',
  'Other'
].map((type) => ({ value: type, label: type }));

function money(value) {
  return Number(value || 0);
}

function formatAmount(value) {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(money(value));
}

function toFormValues(expense) {
  return {
    date: expense.expenseDate ? dayjs(expense.expenseDate) : dayjs(),
    receiptNumber: expense.receiptNumber,
    type: expense.type || expense.category,
    amount: money(expense.amount),
    comment: expense.comment || expense.description
  };
}

function ExpenseModal({ expense, onClose, onSaved }) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();

  const saveMutation = useMutation({
    mutationFn: (payload) => expense
      ? apiClient.patch(`/finance/expenses/${expense.id}`, payload).then((response) => response.data.data)
      : apiClient.post('/finance/expenses', payload).then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      onSaved(expense ? 'Expense updated successfully' : 'Expense created successfully');
      onClose();
    },
    onError: (error) => messageApi.error(error.response?.data?.error?.message || 'Unable to save this expense.')
  });

  const submitExpense = (values) => {
    saveMutation.mutate({
      ...values,
      date: values.date?.format('YYYY-MM-DD') || null,
      amount: values.amount ?? 0
    });
  };

  return (
    <Modal
      open
      title={null}
      width="min(940px, calc(100vw - 24px))"
      onCancel={onClose}
      okText={expense ? 'Save expense' : 'Create expense'}
      confirmLoading={saveMutation.isPending}
      onOk={() => form.submit()}
      destroyOnClose
      styles={{ content: { overflow: 'hidden', padding: 0, background: '#FFFFFF', fontFamily: 'Quicksand, sans-serif' }, footer: { marginTop: 0, padding: '16px 24px', background: '#FFFFFF', borderTop: '1px solid rgba(30,58,138,0.14)' } }}
      className="[&_.ant-btn-primary]:!border-[#1E3A8A] [&_.ant-btn-primary]:!bg-[#1E3A8A] [&_.ant-btn-primary]:!font-quicksand [&_.ant-form-item-label>label]:!font-quicksand [&_.ant-input]:!font-quicksand [&_.ant-input-number]:!font-quicksand [&_.ant-modal-close]:!text-[#FFFFFF] [&_.ant-modal-close:hover]:!text-[#FFFFFF] [&_.ant-modal-content]:!font-quicksand [&_.ant-picker]:!font-quicksand [&_.ant-select-selection-item]:!font-quicksand [&_.ant-select-selection-placeholder]:!font-quicksand"
    >
      {contextHolder}
      <div className="border-b border-[#1E3A8A]/15 bg-[#1E3A8A] px-5 py-5 text-[#FFFFFF] sm:px-7">
        <div className="flex items-start gap-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#FFFFFF]/25 bg-[#FFFFFF]/10 text-xl"><CreditCardOutlined /></div>
          <div>
            <p className="m-0 text-xl font-bold">{expense ? 'Update expense' : 'Create expense'}</p>
            <p className="mb-0 mt-1 max-w-xl text-sm text-[#FFFFFF]/72">Record church spending with receipt details, type, amount, and notes.</p>
          </div>
        </div>
      </div>

      <Form form={form} layout="vertical" requiredMark initialValues={expense ? toFormValues(expense) : { date: dayjs(), amount: 0 }} onFinish={submitExpense} className="[&_.ant-form-item-required:before]:!text-[#c53030]">
        <div className="grid gap-0 lg:grid-cols-[280px_1fr]">
          <aside className="border-b border-[#1E3A8A]/15 bg-[#1E3A8A]/[0.04] p-5 lg:border-b-0 lg:border-r">
            <div className="mb-5 rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-4 shadow-[0_14px_32px_rgba(30,58,138,0.08)]">
              <div className="mb-4 flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#1E3A8A] text-[#FFFFFF]"><FileTextOutlined /></div>
                <div>
                  <p className="m-0 text-sm font-bold text-[#1E3A8A]">Receipt details</p>
                  <p className="m-0 text-xs text-[#1E3A8A]/60">Date and reference</p>
                </div>
              </div>
              <Form.Item name="date" label="Date" rules={[{ required: true, message: 'Date is required' }]}>
                <DatePicker className="!w-full" />
              </Form.Item>
              <Form.Item name="receiptNumber" label="Receipt Number" rules={[{ required: true, message: 'Receipt number is required' }]} className="!mb-0">
                <Input placeholder="e.g. EXP-2026-001" />
              </Form.Item>
            </div>

            <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-4 text-[#FFFFFF] shadow-[0_16px_34px_rgba(30,58,138,0.16)]">
              <div className="mb-5 flex items-center justify-between gap-3">
                <SafetyCertificateOutlined className="text-lg text-[#FFFFFF]/85" />
                <span className="rounded-full border border-[#FFFFFF]/25 px-3 py-1 text-xs font-bold text-[#FFFFFF]/85">Audit ready</span>
              </div>
              <p className="m-0 text-xs uppercase text-[#FFFFFF]/58">Expense record</p>
              <p className="mb-0 mt-2 text-2xl font-bold">Finance log</p>
              <p className="mb-0 mt-4 text-xs leading-5 text-[#FFFFFF]/68">Each expense keeps its receipt number, type, amount, and comment for clean reporting.</p>
            </div>
          </aside>

          <section className="p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#1E3A8A]/15 pb-4">
              <div>
                <p className="m-0 text-base font-bold text-[#1E3A8A]">Expense information</p>
                <p className="mb-0 mt-1 text-xs text-[#1E3A8A]/60">Complete the required finance details.</p>
              </div>
              <Tag className="!m-0 !border-[#1E3A8A]/20 !bg-[#FFFFFF] !font-quicksand !font-bold !text-[#1E3A8A]">Expense</Tag>
            </div>

            <div className="grid gap-x-4 sm:grid-cols-2">
              <Form.Item name="type" label="Type of Expense" rules={[{ required: true, message: 'Type of expense is required' }]}>
                <Input placeholder="e.g. Utilities, Maintenance, Welfare" />
              </Form.Item>
              <Form.Item name="amount" label="Amount" rules={[{ required: true, message: 'Amount is required' }]}>
                <InputNumber min={0} className="!w-full" />
              </Form.Item>
            </div>
            <Form.Item name="comment" label="Comment">
              <Input.TextArea rows={5} placeholder="Optional comment" />
            </Form.Item>
          </section>
        </div>
      </Form>
    </Modal>
  );
}

function ExpensesPage() {
  const [filters, setFilters] = useState({ type: undefined, dates: null });
  const [modal, setModal] = useState(null);
  const [messageApi, contextHolder] = message.useMessage();

  const expensesQuery = useQuery({
    queryKey: ['expenses', filters.type, filters.dates?.[0]?.format('YYYY-MM-DD'), filters.dates?.[1]?.format('YYYY-MM-DD')],
    queryFn: () => apiClient.get('/finance/expenses', {
      params: {
        type: filters.type,
        dateFrom: filters.dates?.[0]?.format('YYYY-MM-DD'),
        dateTo: filters.dates?.[1]?.format('YYYY-MM-DD')
      }
    }).then((response) => response.data.data)
  });

  const expenses = expensesQuery.data || [];
  const typeOptions = useMemo(() => {
    const customTypes = expenses
      .map((expense) => expense.type || expense.category)
      .filter(Boolean)
      .map((type) => ({ value: type, label: type }));
    return [...defaultExpenseTypes, ...customTypes].filter((option, index, list) => list.findIndex((item) => item.value === option.value) === index);
  }, [expenses]);
  const totalExpenses = expenses.reduce((sum, expense) => sum + money(expense.amount), 0);

  const columns = [
    { title: 'Date', key: 'date', render: (_, expense) => <span className="font-semibold text-[#1E3A8A]">{expense.expenseDate ? dayjs(expense.expenseDate).format('D MMMM YYYY') : '-'}</span> },
    { title: 'Receipt Number', dataIndex: 'receiptNumber', render: (value) => value || '-' },
    { title: 'Type', key: 'type', render: (_, expense) => <Tag color="default">{expense.type || expense.category}</Tag> },
    { title: 'Amount', dataIndex: 'amount', render: (value) => <span className="font-bold text-[#1E3A8A]">{formatAmount(value)}</span> },
    { title: 'Comment', key: 'comment', responsive: ['md'], render: (_, expense) => expense.comment || expense.description || '-' },
    { title: 'Actions', key: 'actions', render: (_, expense) => <Button type="text" icon={<EditOutlined />} onClick={() => setModal(expense)} aria-label="Edit expense" /> }
  ];

  return (
    <div>
      {contextHolder}
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="m-0 text-xl font-bold text-[#1E3A8A]">Expenses</h2>
          <p className="mb-0 mt-1 text-sm text-[#1E3A8A]/70">Record spending, filter expense history, and keep receipts ready for reporting.</p>
        </div>
        <Button icon={<PlusOutlined />} onClick={() => setModal({})} className="!border-[#1E3A8A] !bg-[#1E3A8A] !font-quicksand !font-bold !text-[#FFFFFF]">Create expense</Button>
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-5 text-[#FFFFFF]">
          <p className="m-0 text-xs font-semibold uppercase text-[#FFFFFF]/70">Total expenses</p>
          <p className="mb-0 mt-2 text-3xl font-bold">{formatAmount(totalExpenses)}</p>
        </div>
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-5 shadow-[0_10px_24px_rgba(30,58,138,0.08)]">
          <p className="m-0 text-xs font-semibold uppercase text-[#1E3A8A]/65">Records</p>
          <p className="mb-0 mt-2 text-3xl font-bold text-[#1E3A8A]">{expenses.length}</p>
        </div>
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-5 shadow-[0_10px_24px_rgba(30,58,138,0.08)]">
          <p className="m-0 text-xs font-semibold uppercase text-[#1E3A8A]/65">Expense types</p>
          <p className="mb-0 mt-2 text-3xl font-bold text-[#1E3A8A]">{new Set(expenses.map((expense) => expense.type || expense.category)).size}</p>
        </div>
      </div>

      <div className="mb-5 rounded-lg border border-[#1E3A8A]/15 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1E3A8A]"><FilterOutlined /> Filters</div>
        <div className="grid gap-3 lg:grid-cols-[260px_1fr_auto]">
          <Select allowClear value={filters.type} options={typeOptions} placeholder="Expense type" onChange={(type) => setFilters((current) => ({ ...current, type }))} />
          <RangePicker value={filters.dates} onChange={(dates) => setFilters((current) => ({ ...current, dates }))} className="!w-full" />
          <Button onClick={() => setFilters({ type: undefined, dates: null })} className="!font-quicksand">Clear filters</Button>
        </div>
      </div>

      {expensesQuery.isLoading ? <Skeleton active paragraph={{ rows: 10 }} /> : expensesQuery.isError ? (
        <div className="border border-[#1E3A8A]/30 p-5 text-[#1E3A8A]">Unable to load expenses.</div>
      ) : expenses.length === 0 ? (
        <Empty description="No expenses found" />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#1E3A8A]/15">
          <Table rowKey="id" columns={columns} dataSource={expenses} pagination={{ pageSize: 8, hideOnSinglePage: true }} className="!font-quicksand [&_.ant-table]:!bg-[#FFFFFF] [&_.ant-table-cell]:!font-quicksand [&_.ant-table-thead>tr>th]:!bg-[#FFFFFF] [&_.ant-table-thead>tr>th]:!font-quicksand" />
        </div>
      )}

      {modal && <ExpenseModal expense={modal.id ? modal : null} onClose={() => setModal(null)} onSaved={(text) => messageApi.success(text)} />}
    </div>
  );
}

export default ExpensesPage;
