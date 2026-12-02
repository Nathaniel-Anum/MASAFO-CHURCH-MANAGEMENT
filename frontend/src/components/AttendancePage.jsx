import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Checkbox,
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
  CalendarOutlined,
  CheckSquareOutlined,
  EditOutlined,
  FilterOutlined,
  PlusOutlined,
  SearchOutlined,
  TeamOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../lib/apiClient.js';

const { RangePicker } = DatePicker;
const attendanceTypes = [
  { value: 'SERVICE', label: 'Service' },
  { value: 'GROUP', label: 'Group' },
  { value: 'EVENT', label: 'Event' }
];

function memberName(member) {
  return `${member.otherNames || member.firstName || ''} ${member.lastName || ''}`.trim();
}

function sessionDate(session) {
  return session.sessionDate ? dayjs(session.sessionDate).format('D MMMM YYYY') : '-';
}

function presentRecords(session) {
  return (session.records || []).filter((record) => record.present);
}

function AttendanceFormModal({ session, members, onClose, onSaved }) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState(() => presentRecords(session || {}).map((record) => record.memberId));

  const saveMutation = useMutation({
    mutationFn: (payload) => session
      ? apiClient.patch(`/attendance/sessions/${session.id}`, payload).then((response) => response.data.data)
      : apiClient.post('/attendance/sessions', payload).then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      onSaved(session ? 'Attendance updated successfully' : 'Attendance created successfully');
      onClose();
    },
    onError: (error) => messageApi.error(error.response?.data?.error?.message || 'Unable to save attendance.')
  });

  const filteredMembers = useMemo(() => {
    const term = memberSearch.trim().toLowerCase();
    if (!term) return members;
    return members.filter((member) => memberName(member).toLowerCase().includes(term) || member.membershipNumber?.toLowerCase().includes(term));
  }, [memberSearch, members]);

  const submitAttendance = (values) => {
    saveMutation.mutate({
      sessionDate: values.sessionDate?.format('YYYY-MM-DD') || null,
      description: values.description || null,
      headCount: values.headCount ?? null,
      comments: values.comments || null,
      type: values.type || null,
      memberAttendance: selectedMemberIds.map((memberId) => ({ memberId, present: true }))
    });
  };

  return (
    <Modal
      open
      title={<div><p className="m-0 text-lg font-bold text-[#1E3A8A]">{session ? 'Update attendance' : 'Create attendance'}</p><p className="mb-0 mt-1 text-xs font-medium text-[#1E3A8A]/65">Record the service count and mark members who attended.</p></div>}
      width="min(980px, calc(100vw - 24px))"
      onCancel={onClose}
      okText={session ? 'Save attendance' : 'Create attendance'}
      confirmLoading={saveMutation.isPending}
      onOk={() => form.submit()}
      destroyOnClose
      styles={{ content: { background: '#FFFFFF', fontFamily: 'Quicksand, sans-serif' }, header: { background: '#FFFFFF' }, footer: { background: '#FFFFFF' } }}
      className="[&_.ant-btn-primary]:!border-[#1E3A8A] [&_.ant-btn-primary]:!bg-[#1E3A8A] [&_.ant-btn-primary]:!font-quicksand [&_.ant-form-item-label>label]:!font-quicksand [&_.ant-input]:!font-quicksand [&_.ant-modal-content]:!font-quicksand [&_.ant-select-selection-item]:!font-quicksand [&_.ant-select-selection-placeholder]:!font-quicksand"
    >
      {contextHolder}
      <Form
        form={form}
        layout="vertical"
        initialValues={session ? {
          sessionDate: session.sessionDate ? dayjs(session.sessionDate) : undefined,
          description: session.description,
          headCount: session.totalCount,
          comments: session.comments,
          type: session.type
        } : { sessionDate: dayjs(), type: 'SERVICE' }}
        onFinish={submitAttendance}
      >
        <div className="grid gap-x-4 lg:grid-cols-[1fr_0.95fr]">
          <section className="rounded-lg border border-[#1E3A8A]/15 p-4">
            <div className="mb-4 flex items-center gap-3 border-b border-[#1E3A8A]/15 pb-4">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#1E3A8A] text-[#FFFFFF]"><CalendarOutlined /></div>
              <div>
                <h3 className="m-0 text-base font-bold text-[#1E3A8A]">Session details</h3>
                <p className="m-0 text-xs text-[#1E3A8A]/65">All fields are optional; today and Service are used by default.</p>
              </div>
            </div>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Form.Item name="sessionDate" label="Date">
                <DatePicker className="!w-full" />
              </Form.Item>
              <Form.Item name="type" label="Service Type">
                <Select allowClear options={attendanceTypes} placeholder="Choose type" />
              </Form.Item>
              <Form.Item name="headCount" label="HeadCount">
                <InputNumber min={0} className="!w-full" placeholder="Total people counted" />
              </Form.Item>
              <Form.Item name="description" label="Description">
                <Input placeholder="e.g. Sunday celebration" />
              </Form.Item>
            </div>
            <Form.Item name="comments" label="Comments">
              <Input.TextArea rows={5} placeholder="Optional comments" />
            </Form.Item>
          </section>

          <section className="mt-4 rounded-lg border border-[#1E3A8A]/15 p-4 lg:mt-0">
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#1E3A8A]/15 pb-4">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#1E3A8A] text-[#FFFFFF]"><TeamOutlined /></div>
                <div>
                  <h3 className="m-0 text-base font-bold text-[#1E3A8A]">Member attendance</h3>
                  <p className="m-0 text-xs text-[#1E3A8A]/65">{selectedMemberIds.length} members marked present</p>
                </div>
              </div>
            </div>
            <Input allowClear prefix={<SearchOutlined />} placeholder="Search member or membership number" value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} className="mb-4 !font-quicksand [&_input]:!font-quicksand" />
            <div className="max-h-[310px] space-y-2 overflow-y-auto pr-1">
              {filteredMembers.length ? filteredMembers.map((member) => (
                <label key={member.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#1E3A8A]/10 px-3 py-2 transition-colors hover:border-[#1E3A8A]/25">
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-bold text-[#1E3A8A]">{memberName(member)}</p>
                    <p className="m-0 text-xs text-[#1E3A8A]/60">{member.membershipNumber || member.phone || 'No membership number'}</p>
                  </div>
                  <Checkbox checked={selectedMemberIds.includes(member.id)} onChange={(event) => {
                    setSelectedMemberIds((ids) => event.target.checked ? [...new Set([...ids, member.id])] : ids.filter((id) => id !== member.id));
                  }} />
                </label>
              )) : <Empty description="No members found" />}
            </div>
          </section>
        </div>
      </Form>
    </Modal>
  );
}

function AttendancePage() {
  const [filters, setFilters] = useState({ type: undefined, dates: null });
  const [modal, setModal] = useState(null);
  const [messageApi, contextHolder] = message.useMessage();

  const attendanceQuery = useQuery({
    queryKey: ['attendance', filters.type, filters.dates?.[0]?.format('YYYY-MM-DD'), filters.dates?.[1]?.format('YYYY-MM-DD')],
    queryFn: () => apiClient.get('/attendance', {
      params: {
        type: filters.type,
        dateFrom: filters.dates?.[0]?.format('YYYY-MM-DD'),
        dateTo: filters.dates?.[1]?.format('YYYY-MM-DD')
      }
    }).then((response) => response.data.data)
  });
  const membersQuery = useQuery({
    queryKey: ['members', 'attendance-options'],
    queryFn: () => apiClient.get('/members').then((response) => response.data.data)
  });

  const sessions = attendanceQuery.data || [];
  const members = membersQuery.data || [];
  const totalHeadCount = sessions.reduce((sum, session) => sum + (session.totalCount ?? presentRecords(session).length), 0);
  const totalMarked = sessions.reduce((sum, session) => sum + presentRecords(session).length, 0);

  const columns = [
    { title: 'Date', key: 'date', render: (_, session) => <span className="font-semibold text-[#1E3A8A]">{sessionDate(session)}</span> },
    { title: 'Description', dataIndex: 'description', render: (value) => value || '-' },
    { title: 'HeadCount', dataIndex: 'totalCount', render: (value, session) => value ?? presentRecords(session).length },
    { title: 'Type', dataIndex: 'type', render: (type) => <Tag color="default">{attendanceTypes.find((item) => item.value === type)?.label || type}</Tag> },
    { title: 'Members Present', key: 'members', responsive: ['md'], render: (_, session) => presentRecords(session).length },
    { title: 'Actions', key: 'actions', render: (_, session) => <Button type="text" icon={<EditOutlined />} onClick={() => setModal(session)} aria-label="Edit attendance" /> }
  ];

  return (
    <div>
      {contextHolder}
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="m-0 text-xl font-bold text-[#1E3A8A]">Attendance</h2>
          <p className="mb-0 mt-1 text-sm text-[#1E3A8A]/70">Record service counts, mark members present, and filter attendance history.</p>
        </div>
        <Button icon={<PlusOutlined />} onClick={() => setModal({})} className="!border-[#1E3A8A] !bg-[#1E3A8A] !font-quicksand !font-bold !text-[#FFFFFF]">
          Create attendance
        </Button>
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-5 text-[#FFFFFF]">
          <p className="m-0 text-xs font-semibold uppercase text-[#FFFFFF]/70">Sessions</p>
          <p className="mb-0 mt-2 text-3xl font-bold">{sessions.length}</p>
        </div>
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-5 shadow-[0_10px_24px_rgba(30,58,138,0.08)]">
          <p className="m-0 text-xs font-semibold uppercase text-[#1E3A8A]/65">Total headcount</p>
          <p className="mb-0 mt-2 text-3xl font-bold text-[#1E3A8A]">{totalHeadCount}</p>
        </div>
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-5 shadow-[0_10px_24px_rgba(30,58,138,0.08)]">
          <p className="m-0 text-xs font-semibold uppercase text-[#1E3A8A]/65">Marked members</p>
          <p className="mb-0 mt-2 text-3xl font-bold text-[#1E3A8A]">{totalMarked}</p>
        </div>
      </div>

      <div className="mb-5 rounded-lg border border-[#1E3A8A]/15 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1E3A8A]"><FilterOutlined /> Filters</div>
        <div className="grid gap-3 lg:grid-cols-[220px_1fr_auto]">
          <Select allowClear value={filters.type} options={attendanceTypes} placeholder="Service type" onChange={(type) => setFilters((current) => ({ ...current, type }))} />
          <RangePicker value={filters.dates} onChange={(dates) => setFilters((current) => ({ ...current, dates }))} className="!w-full" />
          <Button onClick={() => setFilters({ type: undefined, dates: null })} className="!font-quicksand">Clear filters</Button>
        </div>
      </div>

      {attendanceQuery.isLoading ? <Skeleton active paragraph={{ rows: 10 }} /> : attendanceQuery.isError ? (
        <div className="border border-[#1E3A8A]/30 p-5 text-[#1E3A8A]">Unable to load attendance.</div>
      ) : sessions.length === 0 ? (
        <Empty description="No attendance records found" />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#1E3A8A]/15">
          <Table
            rowKey="id"
            columns={columns}
            dataSource={sessions}
            expandable={{
              expandedRowRender: (session) => (
                <div className="grid gap-4 p-2 lg:grid-cols-[1fr_1.25fr]">
                  <div>
                    <p className="mb-2 mt-0 text-sm font-bold text-[#1E3A8A]">Comments</p>
                    <p className="m-0 text-sm text-[#1E3A8A]/70">{session.comments || 'No comments added.'}</p>
                  </div>
                  <div>
                    <p className="mb-2 mt-0 text-sm font-bold text-[#1E3A8A]">Members present</p>
                    <div className="flex flex-wrap gap-2">
                      {presentRecords(session).length ? presentRecords(session).map((record) => <Tag key={record.id}>{memberName(record.member)}</Tag>) : <span className="text-sm text-[#1E3A8A]/60">No members marked.</span>}
                    </div>
                  </div>
                </div>
              )
            }}
            pagination={{ pageSize: 8, hideOnSinglePage: true }}
            className="!font-quicksand [&_.ant-table]:!bg-[#FFFFFF] [&_.ant-table-cell]:!font-quicksand [&_.ant-table-thead>tr>th]:!bg-[#FFFFFF] [&_.ant-table-thead>tr>th]:!font-quicksand"
          />
        </div>
      )}

      {modal && <AttendanceFormModal session={modal.id ? modal : null} members={members} onClose={() => setModal(null)} onSaved={(text) => messageApi.success(text)} />}
    </div>
  );
}

export default AttendancePage;
