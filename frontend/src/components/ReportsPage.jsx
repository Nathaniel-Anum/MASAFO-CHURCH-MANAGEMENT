import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, DatePicker, Empty, Input, Select, Skeleton, Table, Tag } from 'antd';
import {
  CreditCardOutlined,
  FileTextOutlined,
  TeamOutlined,
  WalletOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../lib/apiClient.js';

const { RangePicker } = DatePicker;

const reportCards = [
  {
    key: 'members',
    title: 'Membership List',
    description: 'Detailed member records with ministry, group, contacts, and joining dates.',
    icon: <TeamOutlined />
  },
  {
    key: 'contributions',
    title: 'Contributions',
    description: 'Offerings, tithes, pledges, welfare, donations, dues, and other income.',
    icon: <WalletOutlined />
  },
  {
    key: 'expenses',
    title: 'Expenses',
    description: 'Expense activity by receipt, type, date, amount, and comment.',
    icon: <CreditCardOutlined />
  }
];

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

const expenseTypes = [
  'Utilities',
  'Welfare',
  'Maintenance',
  'Honorarium',
  'Office Supplies',
  'Transport',
  'Media',
  'Other'
];

function formatMoney(amount) {
  return new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    maximumFractionDigits: 2
  }).format(Number(amount || 0));
}

function formatDate(value) {
  return value ? dayjs(value).format('MMM D, YYYY') : 'Not set';
}

function pledgeBalance(contribution) {
  return Math.max(Number(contribution.amount || 0) - Number(contribution.paidAmount || 0), 0);
}

function fullName(member = {}) {
  return [member.otherNames, member.lastName].filter(Boolean).join(' ') || 'Unknown member';
}

function contributionName(item) {
  return item.member ? fullName(item.member) : item.contributor || item.title || 'Church contribution';
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportAsExcel({ filename, title, columns, rows }) {
  const tableHead = columns.map((column) => `<th>${escapeHtml(column.title)}</th>`).join('');
  const tableRows = rows
    .map((row) => `<tr>${columns.map((column) => `<td>${escapeHtml(row[column.key])}</td>`).join('')}</tr>`)
    .join('');
  const html = `
    <html>
      <head><meta charset="utf-8" /></head>
      <body>
        <h2>${escapeHtml(title)}</h2>
        <table border="1">
          <thead><tr>${tableHead}</tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
      </body>
    </html>
  `;

  downloadBlob(`${filename}.xls`, new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' }));
}

function exportAsPdf({ title, columns, rows, summary }) {
  const printWindow = window.open('', '_blank');

  if (!printWindow) {
    window.alert('Please allow pop-ups so the PDF report can open.');
    return;
  }

  const summaryHtml = summary
    .map((item) => `<div><strong>${escapeHtml(item.label)}</strong><span>${escapeHtml(item.value)}</span></div>`)
    .join('');
  const tableHead = columns.map((column) => `<th>${escapeHtml(column.title)}</th>`).join('');
  const tableRows = rows
    .map((row) => `<tr>${columns.map((column) => `<td>${escapeHtml(row[column.key])}</td>`).join('')}</tr>`)
    .join('');

  printWindow.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>${escapeHtml(title)}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #272633; margin: 32px; }
          h1 { margin: 0 0 8px; font-size: 24px; }
          .date { color: #666; margin-bottom: 24px; }
          .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 24px; }
          .summary div { border: 1px solid #ddd; padding: 12px; border-radius: 8px; }
          .summary strong { display: block; font-size: 12px; color: #666; margin-bottom: 6px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; vertical-align: top; }
          th { background: #f4efe7; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(title)}</h1>
        <div class="date">Generated ${escapeHtml(dayjs().format('MMM D, YYYY h:mm A'))}</div>
        <section class="summary">${summaryHtml}</section>
        <table>
          <thead><tr>${tableHead}</tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
        <script>window.onload = function () { window.print(); };</script>
      </body>
    </html>
  `);
  printWindow.document.close();
}

function ReportsPage() {
  const [activeReport, setActiveReport] = useState('members');
  const [memberSearch, setMemberSearch] = useState('');
  const [contributionCategory, setContributionCategory] = useState();
  const [contributionDates, setContributionDates] = useState([]);
  const [expenseType, setExpenseType] = useState();
  const [expenseDates, setExpenseDates] = useState([]);

  const membersQuery = useQuery({
    queryKey: ['reports', 'members', memberSearch],
    enabled: activeReport === 'members',
    queryFn: () => apiClient.get('/members', { params: { search: memberSearch || undefined } }).then((response) => response.data.data)
  });

  const contributionsQuery = useQuery({
    queryKey: ['reports', 'contributions', contributionCategory, contributionDates?.[0]?.toISOString(), contributionDates?.[1]?.toISOString()],
    enabled: activeReport === 'contributions',
    queryFn: () =>
      apiClient
        .get('/finance/contributions', {
          params: {
            category: contributionCategory,
            dateFrom: contributionDates?.[0]?.format('YYYY-MM-DD'),
            dateTo: contributionDates?.[1]?.format('YYYY-MM-DD')
          }
        })
        .then((response) => response.data.data)
  });

  const expensesQuery = useQuery({
    queryKey: ['reports', 'expenses', expenseType, expenseDates?.[0]?.toISOString(), expenseDates?.[1]?.toISOString()],
    enabled: activeReport === 'expenses',
    queryFn: () =>
      apiClient
        .get('/finance/expenses', {
          params: {
            type: expenseType,
            dateFrom: expenseDates?.[0]?.format('YYYY-MM-DD'),
            dateTo: expenseDates?.[1]?.format('YYYY-MM-DD')
          }
        })
        .then((response) => response.data.data)
  });

  const members = membersQuery.data || [];
  const contributions = contributionsQuery.data || [];
  const expenses = expensesQuery.data || [];

  const memberRows = useMemo(
    () =>
      members.map((member) => ({
        key: member.id,
        membershipNumber: member.membershipNumber || 'Pending',
        name: fullName(member),
        gender: member.gender || 'Not set',
        phone: member.phoneNumbers?.[0]?.number || 'Not set',
        email: member.email || 'Not set',
        ministry: member.ministry?.name || 'Not set',
        group: member.group?.name || 'Not set',
        dateJoined: formatDate(member.dateJoined)
      })),
    [members]
  );

  const contributionRows = useMemo(
    () =>
      contributions.map((item) => {
        const balance = item.category === 'PLEDGE' ? pledgeBalance(item) : 0;

        return {
          key: item.id,
          receiptNumber: item.receiptNumber || 'Pending',
          date: formatDate(item.contributionDate),
          category: contributionCategories.find((category) => category.value === item.category)?.label || item.category,
          contributor: contributionName(item),
          amount: formatMoney(item.amount),
          paid: formatMoney(item.category === 'PLEDGE' ? item.paidAmount : item.amount),
          balance: balance > 0 ? formatMoney(balance) : '-',
          status: item.category === 'PLEDGE' ? item.pledgeStatus || 'UNPAID' : 'RECORDED',
          notes: item.notes || item.description || 'No notes'
        };
      }),
    [contributions]
  );

  const expenseRows = useMemo(
    () =>
      expenses.map((expense) => ({
        key: expense.id,
        receiptNumber: expense.receiptNumber || 'Not set',
        date: formatDate(expense.expenseDate),
        type: expense.type || 'Other',
        amount: formatMoney(expense.amount),
        comment: expense.comment || 'No comment'
      })),
    [expenses]
  );

  const activeData = {
    members: {
      title: 'Membership List Report',
      filename: 'membership-list-report',
      rows: memberRows,
      loading: membersQuery.isLoading,
      summary: [
        { label: 'Total Members', value: members.length },
        { label: 'Male', value: members.filter((member) => member.gender === 'MALE').length },
        { label: 'Female', value: members.filter((member) => member.gender === 'FEMALE').length }
      ],
      columns: [
        { title: 'Membership No.', key: 'membershipNumber', dataIndex: 'membershipNumber' },
        { title: 'Name', key: 'name', dataIndex: 'name' },
        { title: 'Gender', key: 'gender', dataIndex: 'gender' },
        { title: 'Phone', key: 'phone', dataIndex: 'phone' },
        { title: 'Email', key: 'email', dataIndex: 'email' },
        { title: 'Ministry', key: 'ministry', dataIndex: 'ministry' },
        { title: 'Group', key: 'group', dataIndex: 'group' },
        { title: 'Date Joined', key: 'dateJoined', dataIndex: 'dateJoined' }
      ]
    },
    contributions: {
      title: 'Contributions Report',
      filename: 'contributions-report',
      rows: contributionRows,
      loading: contributionsQuery.isLoading,
      summary: [
        { label: 'Records', value: contributions.length },
        { label: 'Total Amount', value: formatMoney(contributions.reduce((total, item) => total + Number(item.amount || 0), 0)) },
        { label: 'Pledge Balance', value: formatMoney(contributions.filter((item) => item.category === 'PLEDGE').reduce((total, item) => total + pledgeBalance(item), 0)) }
      ],
      columns: [
        { title: 'Receipt No.', key: 'receiptNumber', dataIndex: 'receiptNumber' },
        { title: 'Date', key: 'date', dataIndex: 'date' },
        { title: 'Type', key: 'category', dataIndex: 'category' },
        { title: 'Name', key: 'contributor', dataIndex: 'contributor' },
        { title: 'Amount', key: 'amount', dataIndex: 'amount' },
        { title: 'Paid', key: 'paid', dataIndex: 'paid' },
        { title: 'Balance', key: 'balance', dataIndex: 'balance', render: (balance) => balance === '-' ? <span className="text-[#1E3A8A]/45">-</span> : <span className="font-bold text-[#1E3A8A]">{balance}</span> },
        { title: 'Status', key: 'status', dataIndex: 'status', render: (status) => <Tag color={status === 'FULLY_PAID' ? 'green' : 'gold'}>{status}</Tag> },
        { title: 'Notes', key: 'notes', dataIndex: 'notes' }
      ]
    },
    expenses: {
      title: 'Expenses Report',
      filename: 'expenses-report',
      rows: expenseRows,
      loading: expensesQuery.isLoading,
      summary: [
        { label: 'Records', value: expenses.length },
        { label: 'Total Amount', value: formatMoney(expenses.reduce((total, item) => total + Number(item.amount || 0), 0)) },
        { label: 'Expense Types', value: new Set(expenses.map((expense) => expense.type || 'Other')).size }
      ],
      columns: [
        { title: 'Receipt No.', key: 'receiptNumber', dataIndex: 'receiptNumber' },
        { title: 'Date', key: 'date', dataIndex: 'date' },
        { title: 'Type', key: 'type', dataIndex: 'type' },
        { title: 'Amount', key: 'amount', dataIndex: 'amount' },
        { title: 'Comment', key: 'comment', dataIndex: 'comment' }
      ]
    }
  }[activeReport];

  const hasRows = activeData.rows.length > 0;

  return (
    <div className="space-y-6 font-quicksand">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="m-0 text-xs font-bold uppercase tracking-[0.18em] text-[#1E3A8A]/60">Reports center</p>
          <h2 className="m-0 text-2xl font-bold text-[#1E3A8A]">Export church records with confidence</h2>
          <p className="m-0 max-w-2xl text-sm leading-6 text-[#1E3A8A]/70">Choose a report, filter the records, then download an Excel copy or open the PDF print view.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<FileTextOutlined />}
            disabled={!hasRows}
            className="!h-10 !border-[#1E3A8A] !bg-[#1E3A8A] !font-quicksand !font-bold !text-[#FFFFFF]"
            onClick={() => exportAsExcel(activeData)}
          >
            Download Excel
          </Button>
          <Button
            icon={<FileTextOutlined />}
            disabled={!hasRows}
            className="!h-10 !border-[#1E3A8A]/30 !bg-transparent !font-quicksand !font-bold !text-[#1E3A8A]"
            onClick={() => exportAsPdf(activeData)}
          >
            Download PDF
          </Button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {reportCards.map((card) => {
          const isActive = activeReport === card.key;

          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setActiveReport(card.key)}
              className={`min-h-[150px] rounded-lg border p-5 text-left font-quicksand transition ${
                isActive ? 'border-[#1E3A8A] bg-[#1E3A8A] text-[#FFFFFF] shadow-[0_18px_38px_rgba(30,58,138,0.22)]' : 'border-[#1E3A8A]/15 bg-[#FFFFFF] text-[#1E3A8A]'
              }`}
            >
              <span className={`mb-4 grid h-11 w-11 place-items-center rounded-lg text-xl ${isActive ? 'bg-[#FFFFFF] text-[#1E3A8A]' : 'bg-[#1E3A8A] text-[#FFFFFF]'}`}>{card.icon}</span>
              <span className="block text-base font-bold">{card.title}</span>
              <span className={`mt-2 block text-sm leading-6 ${isActive ? 'text-[#FFFFFF]/80' : 'text-[#1E3A8A]/70'}`}>{card.description}</span>
            </button>
          );
        })}
      </div>

      <section className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-4 shadow-[0_12px_28px_rgba(30,58,138,0.08)]">
        <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h3 className="m-0 text-lg font-bold text-[#1E3A8A]">{activeData.title}</h3>
            <p className="m-0 text-sm text-[#1E3A8A]/65">Preview the exact information that will be exported.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            {activeReport === 'members' && (
              <Input.Search
                allowClear
                placeholder="Search member name, phone, email, or membership number"
                className="font-quicksand sm:!w-[360px]"
                onSearch={setMemberSearch}
                onChange={(event) => !event.target.value && setMemberSearch('')}
              />
            )}

            {activeReport === 'contributions' && (
              <>
                <Select
                  allowClear
                  placeholder="Contribution type"
                  className="font-quicksand sm:!w-[220px]"
                  options={contributionCategories}
                  value={contributionCategory}
                  onChange={setContributionCategory}
                />
                <RangePicker className="font-quicksand sm:!w-[280px]" value={contributionDates.length ? contributionDates : null} onChange={(dates) => setContributionDates(dates || [])} />
              </>
            )}

            {activeReport === 'expenses' && (
              <>
                <Select
                  allowClear
                  showSearch
                  placeholder="Expense type"
                  className="font-quicksand sm:!w-[220px]"
                  options={expenseTypes.map((type) => ({ value: type, label: type }))}
                  value={expenseType}
                  onChange={setExpenseType}
                />
                <RangePicker className="font-quicksand sm:!w-[280px]" value={expenseDates.length ? expenseDates : null} onChange={(dates) => setExpenseDates(dates || [])} />
              </>
            )}
          </div>
        </div>

        <div className="mb-4 grid gap-3 md:grid-cols-3">
          {activeData.summary.map((item) => (
            <div key={item.label} className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-4 text-[#FFFFFF]">
              <p className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-[#FFFFFF]/60">{item.label}</p>
              <p className="m-0 mt-2 text-2xl font-bold">{item.value}</p>
            </div>
          ))}
        </div>

        <Skeleton active loading={activeData.loading}>
          {hasRows ? (
            <Table
              rowKey="key"
              columns={activeData.columns}
              dataSource={activeData.rows}
              pagination={{ pageSize: 8, showSizeChanger: false }}
              scroll={{ x: 'max-content' }}
              className="!font-quicksand [&_.ant-table]:!bg-[#FFFFFF] [&_.ant-table-cell]:!font-quicksand [&_.ant-table-thead>tr>th]:!bg-[#FFFFFF] [&_.ant-table-thead>tr>th]:!font-quicksand"
            />
          ) : (
            <Empty description="No records found for this report." />
          )}
        </Skeleton>
      </section>
    </div>
  );
}

export default ReportsPage;
