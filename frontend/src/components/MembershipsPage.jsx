import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Avatar,
  Button,
  DatePicker,
  Descriptions,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Radio,
  Segmented,
  Select,
  Skeleton,
  Space,
  Steps,
  Table,
  Tabs,
  Tag,
  Upload,
  message
} from 'antd';
import {
  AppstoreOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  FileImageOutlined,
  HistoryOutlined,
  PlusOutlined,
  SearchOutlined,
  UnorderedListOutlined,
  UploadOutlined,
  UserOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { nationalityOptions } from '../constants/countryOptions.js';
import apiClient from '../lib/apiClient.js';

const maritalStatuses = ['SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED', 'SEPARATED'];

function memberName(member) {
  return `${member.otherNames || member.firstName} ${member.lastName}`.trim();
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function toFormValues(member) {
  return {
    lastName: member.lastName,
    otherNames: member.otherNames || member.firstName,
    gender: member.gender,
    dateOfBirth: member.dateOfBirth ? dayjs(member.dateOfBirth) : undefined,
    nationality: member.nationality,
    phoneNumbers: member.phoneNumbers?.length ? member.phoneNumbers : [{ number: member.phone || '', label: 'Mobile' }],
    email: member.email,
    tribe: member.tribe,
    hometown: member.hometown,
    maritalStatus: member.maritalStatus,
    joinDate: member.joinDate ? dayjs(member.joinDate) : undefined,
    ministry: member.ministry,
    groupIds: member.groupMemberships?.map(({ groupId }) => groupId) || [],
    occupation: member.occupation,
    placeOfWork: member.placeOfWork,
    educationalLevel: member.educationalLevel,
    relatives: member.relativesFrom?.map(({ relativeMemberId, relationship }) => ({ relativeMemberId, relationship })) || []
  };
}

function money(value) {
  return Number(value || 0);
}

function formatAmount(value) {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(money(value));
}

function contributionCategoryLabel(category) {
  const labels = {
    OFFERING: 'Offering',
    THANKSGIVING: 'Thanksgiving',
    TITHE: 'Tithe',
    PLEDGE: 'Pledge',
    WELFARE: 'Welfare',
    DONATION: 'Donation',
    DUE: 'Dues',
    OTHER: 'Other Contributions'
  };
  return labels[category] || category;
}

function pledgeBalance(contribution) {
  return Math.max(money(contribution.amount) - money(contribution.paidAmount), 0);
}

function MemberContributionsPanel({ memberId }) {
  const contributionsQuery = useQuery({
    queryKey: ['member-contributions', memberId],
    queryFn: () => apiClient.get('/finance/contributions', { params: { memberId } }).then((response) => response.data.data),
    enabled: Boolean(memberId)
  });
  const contributions = contributionsQuery.data || [];
  const totalPaid = contributions.reduce((sum, contribution) => sum + (contribution.category === 'PLEDGE' ? money(contribution.paidAmount) : money(contribution.amount)), 0);
  const pledgeBalanceTotal = contributions.filter((contribution) => contribution.category === 'PLEDGE').reduce((sum, contribution) => sum + pledgeBalance(contribution), 0);
  const columns = [
    { title: 'Date', key: 'date', render: (_, contribution) => dayjs(contribution.contributionDate).format('D MMM YYYY') },
    { title: 'Category', dataIndex: 'category', render: (category) => <Tag>{contributionCategoryLabel(category)}</Tag> },
    { title: 'Receipt', dataIndex: 'receiptNumber', responsive: ['md'], render: (value) => value || '-' },
    { title: 'Amount', dataIndex: 'amount', render: (value) => formatAmount(value) },
    { title: 'Paid', key: 'paid', responsive: ['md'], render: (_, contribution) => contribution.category === 'PLEDGE' ? formatAmount(contribution.paidAmount) : formatAmount(contribution.amount) },
    { title: 'Notes', key: 'notes', responsive: ['lg'], render: (_, contribution) => contribution.description || contribution.notes || '-' }
  ];

  return (
    <section className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-4">
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#1E3A8A]/15 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#1E3A8A] text-[#FFFFFF]"><HistoryOutlined /></div>
          <div>
            <p className="m-0 text-base font-bold text-[#1E3A8A]">Contributions history</p>
            <p className="mb-0 mt-1 text-xs text-[#1E3A8A]/60">Tithes, pledges, welfare, dues, donations, and other linked giving.</p>
          </div>
        </div>
      </div>

      <div className="mb-4 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-4 text-[#FFFFFF]">
          <p className="m-0 text-xs font-semibold uppercase text-[#FFFFFF]/70">Total paid</p>
          <p className="mb-0 mt-2 text-2xl font-bold">{formatAmount(totalPaid)}</p>
        </div>
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-4">
          <p className="m-0 text-xs font-semibold uppercase text-[#1E3A8A]/65">Transactions</p>
          <p className="mb-0 mt-2 text-2xl font-bold text-[#1E3A8A]">{contributions.length}</p>
        </div>
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-4">
          <p className="m-0 text-xs font-semibold uppercase text-[#1E3A8A]/65">Pledge balance</p>
          <p className="mb-0 mt-2 text-2xl font-bold text-[#1E3A8A]">{formatAmount(pledgeBalanceTotal)}</p>
        </div>
      </div>

      {contributionsQuery.isLoading ? <Skeleton active paragraph={{ rows: 5 }} /> : contributions.length ? (
        <div className="overflow-x-auto rounded-lg border border-[#1E3A8A]/15">
          <Table rowKey="id" columns={columns} dataSource={contributions} pagination={{ pageSize: 5, hideOnSinglePage: true }} className="!font-quicksand [&_.ant-table]:!bg-[#FFFFFF] [&_.ant-table-cell]:!font-quicksand [&_.ant-table-thead>tr>th]:!bg-[#FFFFFF] [&_.ant-table-thead>tr>th]:!font-quicksand" />
        </div>
      ) : <Empty description="No linked contributions found for this member" />}
    </section>
  );
}

// MemberFormModal powers create, read-only, and edit flows with one form definition.
function MemberFormModal({ mode, member, groups, relativeMembers, onClose, onSaved }) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();
  const [photoPreview, setPhotoPreview] = useState(member?.profilePhotoUrl || '');
  const [currentStep, setCurrentStep] = useState(0);
  const readOnly = mode === 'view';

  const saveMutation = useMutation({
    mutationFn: (payload) => member
      ? apiClient.patch(`/members/${member.id}`, payload).then((response) => response.data.data)
      : apiClient.post('/members', payload).then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['member-lookup'] });
      onSaved(member ? 'Member updated successfully' : 'Member created successfully');
      onClose();
    },
    onError: (error) => messageApi.error(error.response?.data?.error?.message || 'Unable to save this member.')
  });

  const handlePhoto = async ({ file }) => {
    const image = file.originFileObj || file;
    if (!image) return;
    if (image.size > 700 * 1024) {
      messageApi.error('Please choose an image smaller than 700 KB.');
      return;
    }
    setPhotoPreview(await fileToDataUrl(image));
  };

  const submit = (values) => {
    saveMutation.mutate({
      ...values,
      dateOfBirth: values.dateOfBirth?.format('YYYY-MM-DD'),
      joinDate: values.joinDate.format('YYYY-MM-DD'),
      phoneNumbers: values.phoneNumbers.filter((phone) => phone?.number),
      groupIds: values.groupIds || [],
      relatives: (values.relatives || []).filter((relative) => relative?.relativeMemberId && relative?.relationship),
      profilePhotoUrl: photoPreview || null
    });
  };

  const groupOptions = groups.filter((group) => group.type === 'GROUP').map((group) => ({ value: group.id, label: group.name }));
  const ministryOptions = groups.filter((group) => group.type === 'MINISTRY').map((group) => ({ value: group.name, label: group.name }));
  const relativeOptions = relativeMembers.filter((candidate) => candidate.id !== member?.id).map((candidate) => ({ value: candidate.id, label: memberName(candidate) }));
  const steps = [
    { title: 'Personal', description: 'Identity and photo' },
    { title: 'Contact', description: 'Reach the member' },
    { title: 'Church & Work', description: 'Membership details' },
    { title: 'Family', description: 'Link relatives' }
  ];
  const stepFields = [
    ['lastName', 'otherNames', 'gender', 'nationality'],
    ['phoneNumbers', 'maritalStatus'],
    ['joinDate', 'ministry'],
    []
  ];

  const nextStep = () => {
    form.validateFields(stepFields[currentStep]).then(() => setCurrentStep((step) => step + 1));
  };

  const saveMember = () => {
    const values = form.getFieldsValue(true);
    // Empty relative rows are optional; remove them before running final validation.
    submit({
      ...values,
      relatives: (values.relatives || []).filter((relative) => relative?.relativeMemberId && relative?.relationship)
    });
  };

  const modalFooter = readOnly ? [<Button key="close" onClick={onClose}>Close</Button>] : [
    currentStep > 0 && <Button key="back" onClick={() => setCurrentStep((step) => step - 1)}>Back</Button>,
    currentStep < steps.length - 1
      ? <Button key="next" type="primary" onClick={nextStep} className="!border-[#1E3A8A] !bg-[#1E3A8A] !font-bold !text-[#FFFFFF]">Continue</Button>
      : <Button key="save" type="primary" loading={saveMutation.isPending} onClick={saveMember} className="!border-[#1E3A8A] !bg-[#1E3A8A] !font-bold !text-[#FFFFFF]">{member ? 'Save member' : 'Create member'}</Button>
  ];

  return (
    <Modal
      open
      title={<div><p className="m-0 text-lg font-bold text-[#1E3A8A]">{mode === 'create' ? 'Create member' : mode === 'edit' ? 'Update member' : 'Member profile'}</p><p className="mb-0 mt-1 text-xs font-medium text-[#1E3A8A]/65">{readOnly ? 'Member information at a glance' : 'Build a complete and connected member record.'}</p></div>}
      width="min(940px, calc(100vw - 24px))"
      onCancel={onClose}
      footer={modalFooter}
      destroyOnClose
      className="[&_.ant-modal-content]:!font-quicksand [&_.ant-modal-title]:!font-quicksand [&_.ant-modal-body]:!font-quicksand [&_.ant-modal-footer]:!font-quicksand"
      styles={{ content: { background: '#FFFFFF', fontFamily: 'Quicksand, sans-serif' }, header: { background: '#FFFFFF', borderBottom: '1px solid rgba(58, 57, 76, 0.15)', fontFamily: 'Quicksand, sans-serif' }, body: { paddingTop: 24, fontFamily: 'Quicksand, sans-serif' }, footer: { background: '#FFFFFF', borderTop: '1px solid rgba(58, 57, 76, 0.15)', fontFamily: 'Quicksand, sans-serif' } }}
    >
      {contextHolder}
      {readOnly && member ? (
        <Tabs
          className="!font-quicksand [&_.ant-tabs-tab]:!font-quicksand [&_.ant-tabs-tab-active_.ant-tabs-tab-btn]:!text-[#1E3A8A] [&_.ant-tabs-ink-bar]:!bg-[#1E3A8A]"
          items={[
            {
              key: 'profile',
              label: 'Profile details',
              children: (
                <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small" className="[&_.ant-descriptions-item-label]:!font-bold">
                  <Descriptions.Item label="Photo"><Avatar size={64} src={member.profilePhotoUrl} icon={<UserOutlined />} /></Descriptions.Item>
                  <Descriptions.Item label="Membership Number">{member.membershipNumber || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Name">{memberName(member)}</Descriptions.Item>
                  <Descriptions.Item label="Gender">{member.gender === 'MALE' ? 'Male' : 'Female'}</Descriptions.Item>
                  <Descriptions.Item label="Date of Birth">{member.dateOfBirth ? dayjs(member.dateOfBirth).format('D MMMM YYYY') : '-'}</Descriptions.Item>
                  <Descriptions.Item label="Nationality">{member.nationality || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Phone Numbers" span={2}>{member.phoneNumbers?.map((phone) => `${phone.number}${phone.label ? ` (${phone.label})` : ''}`).join(', ') || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Email">{member.email || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Tribe">{member.tribe || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Hometown">{member.hometown || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Marital Status">{member.maritalStatus ? member.maritalStatus[0] + member.maritalStatus.slice(1).toLowerCase() : '-'}</Descriptions.Item>
                  <Descriptions.Item label="Date Joined">{member.joinDate ? dayjs(member.joinDate).format('D MMMM YYYY') : '-'}</Descriptions.Item>
                  <Descriptions.Item label="Ministry">{member.ministry || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Groups" span={2}>{member.groupMemberships?.map(({ group }) => group.name).join(', ') || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Occupation">{member.occupation || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Place of Work">{member.placeOfWork || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Educational Level" span={2}>{member.educationalLevel || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Relatives" span={2}>{member.relativesFrom?.map(({ relativeMember, relationship }) => `${memberName(relativeMember)} (${relationship})`).join(', ') || '-'}</Descriptions.Item>
                </Descriptions>
              )
            },
            {
              key: 'transactions',
              label: 'Transactions',
              children: <MemberContributionsPanel memberId={member.id} />
            }
          ]}
        />
      ) : (
        <>
        <div className="mb-6 rounded-lg border border-[#1E3A8A]/15 p-4"><Steps current={currentStep} items={steps} size="small" responsive /></div>
        <Form className="[&_.ant-form-item-label>label]:!font-quicksand [&_.ant-form-item-required:before]:!text-[#c53030] [&_.ant-input]:!font-quicksand [&_.ant-picker-input>input]:!font-quicksand [&_.ant-radio-wrapper]:!font-quicksand [&_.ant-select-selection-item]:!font-quicksand [&_.ant-select-selection-placeholder]:!font-quicksand [&_.ant-btn]:!font-quicksand" form={form} layout="vertical" initialValues={member ? toFormValues(member) : { phoneNumbers: [{ number: '', label: 'Mobile' }], groupIds: [], relatives: [] }} onFinish={submit} requiredMark scrollToFirstError>
          {currentStep === 0 && <section className="rounded-lg border border-[#1E3A8A]/15 p-4 min-[460px]:p-5">
          <div className="mb-6 flex flex-col gap-4 border-b border-[#1E3A8A]/15 pb-5 min-[460px]:flex-row min-[460px]:items-center">
            <Avatar size={80} src={photoPreview} icon={<UserOutlined />} className="!bg-[#1E3A8A]" />
            <div>
              <Upload accept="image/*" maxCount={1} showUploadList={false} beforeUpload={() => false} onChange={handlePhoto}>
                <Button icon={<UploadOutlined />} className="!border-[#1E3A8A] !bg-[#FFFFFF] !text-[#1E3A8A]">Choose profile photo</Button>
              </Upload>
              <p className="mb-0 mt-2 text-xs text-[#1E3A8A]/70">A clear photo helps your team recognize the member. JPG or PNG, up to 700 KB.</p>
            </div>
          </div>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="lastName" label="Last Name" rules={[{ required: true, message: 'Last name is required' }]}><Input /></Form.Item>
            <Form.Item name="otherNames" label="Other Names" rules={[{ required: true, message: 'Other names are required' }]}><Input /></Form.Item>
            <Form.Item name="gender" label="Gender" rules={[{ required: true, message: 'Choose a gender' }]}><Radio.Group><Radio value="MALE">Male</Radio><Radio value="FEMALE">Female</Radio></Radio.Group></Form.Item>
            <Form.Item name="dateOfBirth" label="Date of Birth"><DatePicker className="!w-full" /></Form.Item>
            <Form.Item name="nationality" label="Nationality" rules={[{ required: true, message: 'Nationality is required' }]}><Select showSearch options={nationalityOptions} placeholder="Type to select Ghana" optionFilterProp="label" /></Form.Item>
          </div>
          </section>}

          {currentStep === 1 && <section className="rounded-lg border border-[#1E3A8A]/15 p-4 min-[460px]:p-5">
          <div className="mb-5 border-b border-[#1E3A8A]/15 pb-4"><h3 className="mb-1 text-base font-bold text-[#1E3A8A]">Contact details</h3><p className="m-0 text-sm text-[#1E3A8A]/70">Keep at least one phone number for follow-ups and church communication.</p></div>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Enter a valid email' }]}><Input /></Form.Item>
            <Form.Item name="tribe" label="Tribe"><Input /></Form.Item>
            <Form.Item name="hometown" label="Hometown"><Input /></Form.Item>
            <Form.Item name="maritalStatus" label="Marital Status" rules={[{ required: true, message: 'Choose marital status' }]}><Select options={maritalStatuses.map((status) => ({ value: status, label: status[0] + status.slice(1).toLowerCase() }))} /></Form.Item>
          </div>
          <div className="border-t border-[#1E3A8A]/15 pt-5">
            <h3 className="mb-3 text-base font-bold text-[#1E3A8A]">Phone numbers</h3>
            <Form.List name="phoneNumbers">
              {(fields, { add, remove }) => <>
                {fields.map((field) => <div key={field.key} className="grid gap-x-3 sm:grid-cols-[1fr_150px_auto]">
                  <Form.Item {...field} name={[field.name, 'number']} rules={[{ required: true, message: 'Phone number is required' }]}><Input placeholder="Phone number" /></Form.Item>
                  <Form.Item {...field} name={[field.name, 'label']}><Input placeholder="Label" /></Form.Item>
                  <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(field.name)} aria-label="Remove phone number" />
                </div>)}
                <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ number: '', label: 'Mobile' })}>Add another number</Button>
              </>}
            </Form.List>
          </div>
          </section>}

          {currentStep === 2 && <section className="rounded-lg border border-[#1E3A8A]/15 p-4 min-[460px]:p-5">
          <div className="mb-5 border-b border-[#1E3A8A]/15 pb-4"><h3 className="mb-1 text-base font-bold text-[#1E3A8A]">Church and work life</h3><p className="m-0 text-sm text-[#1E3A8A]/70">Place the member in the ministry and groups that make follow-up simpler.</p></div>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="joinDate" label="Date Joined" rules={[{ required: true, message: 'Date joined is required' }]}><DatePicker className="!w-full" /></Form.Item>
            <Form.Item name="ministry" label="Ministry" rules={[{ required: true, message: 'Choose a ministry' }]}><Select showSearch options={ministryOptions} placeholder="Choose ministry" optionFilterProp="label" /></Form.Item>
            <Form.Item name="groupIds" label="Groups"><Select mode="multiple" options={groupOptions} placeholder="Choose member groups" /></Form.Item>
            <Form.Item name="occupation" label="Occupation"><Input /></Form.Item>
            <Form.Item name="placeOfWork" label="Place of Work"><Input /></Form.Item>
            <Form.Item name="educationalLevel" label="Educational Level"><Input /></Form.Item>
          </div>
          </section>}

          {currentStep === 3 && <section className="rounded-lg border border-[#1E3A8A]/15 p-4 min-[460px]:p-5">
          <div>
            <h3 className="mb-1 text-base font-bold text-[#1E3A8A]">Family links</h3><p className="mb-4 text-sm text-[#1E3A8A]/70">Optional. Connect people already in the directory so family relationships are easy to find.</p>
            <Form.List name="relatives">
              {(fields, { add, remove }) => <>
                {fields.map((field) => <div key={field.key} className="grid gap-x-3 sm:grid-cols-[1fr_180px_auto]">
                  <Form.Item {...field} name={[field.name, 'relativeMemberId']} rules={[{ required: true, message: 'Select a member' }]}><Select showSearch optionFilterProp="label" options={relativeOptions} placeholder="Search existing member" /></Form.Item>
                  <Form.Item {...field} name={[field.name, 'relationship']} rules={[{ required: true, message: 'Relationship is required' }]}><Input placeholder="e.g. Spouse" /></Form.Item>
                  <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(field.name)} aria-label="Remove relative" />
                </div>)}
                <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ relativeMemberId: '', relationship: '' })}>Link a relative</Button>
              </>}
            </Form.List>
          </div>
          </section>}
        </Form>
        </>
      )}
    </Modal>
  );
}

// MembershipsPage is the searchable member directory and its create/edit workflow.
function MembershipsPage() {
  const [search, setSearch] = useState('');
  const [view, setView] = useState('cards');
  const [modal, setModal] = useState(null);
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();

  const membersQuery = useQuery({
    queryKey: ['members', search],
    queryFn: () => apiClient.get('/members', { params: { search } }).then((response) => response.data.data)
  });
  const groupsQuery = useQuery({ queryKey: ['member-groups'], queryFn: () => apiClient.get('/groups').then((response) => response.data.data) });
  const lookupQuery = useQuery({ queryKey: ['member-lookup'], queryFn: () => apiClient.get('/members/lookup').then((response) => response.data.data) });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiClient.delete(`/members/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['member-lookup'] });
      messageApi.success('Member removed');
    },
    onError: () => messageApi.error('Unable to remove this member.')
  });

  const members = membersQuery.data || [];
  const groups = groupsQuery.data || [];
  const relativeMembers = useMemo(() => lookupQuery.data || members, [lookupQuery.data, members]);
  const openModal = (mode, member = null) => setModal({ mode, member });

  const columns = [
    { title: 'Membership No.', dataIndex: 'membershipNumber', responsive: ['md'], render: (value) => value || '-' },
    { title: 'Member', key: 'member', render: (_, member) => <Space><Avatar src={member.profilePhotoUrl} icon={<UserOutlined />} className="!bg-[#1E3A8A]" /><span className="font-bold text-[#1E3A8A]">{memberName(member)}</span></Space> },
    { title: 'Gender', dataIndex: 'gender', responsive: ['md'] },
    { title: 'Phone', key: 'phone', render: (_, member) => member.phoneNumbers?.[0]?.number || '-' },
    { title: 'Ministry', dataIndex: 'ministry', responsive: ['lg'] },
    { title: 'Actions', key: 'actions', render: (_, member) => <Space size="small"><Button type="text" icon={<EyeOutlined />} onClick={() => openModal('view', member)} aria-label="View member" /><Button type="text" icon={<EditOutlined />} onClick={() => openModal('edit', member)} aria-label="Edit member" /><Popconfirm title="Remove this member?" onConfirm={() => deleteMutation.mutate(member.id)}><Button type="text" danger icon={<DeleteOutlined />} aria-label="Delete member" /></Popconfirm></Space> }
  ];

  return (
    <div>
      {contextHolder}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div><h2 className="m-0 text-xl font-bold text-[#1E3A8A]">Member directory</h2><p className="mb-0 mt-1 text-sm text-[#1E3A8A]/70">Create, search, and maintain your church member records.</p></div>
        <Button icon={<PlusOutlined />} onClick={() => openModal('create')} className="!border-[#1E3A8A] !bg-[#1E3A8A] !font-quicksand !font-bold !text-[#FFFFFF]">Create member</Button>
      </div>

      <div className="mb-5 flex flex-col gap-3 min-[460px]:flex-row min-[460px]:items-center min-[460px]:justify-between">
        <Input allowClear prefix={<SearchOutlined />} placeholder="Search by membership no., name, email, or phone" value={search} onChange={(event) => setSearch(event.target.value)} className="!font-quicksand min-[460px]:max-w-md [&_input]:!font-quicksand" style={{ fontFamily: 'Quicksand, sans-serif' }} />
          <Segmented value={view} onChange={setView} options={[{ value: 'cards', icon: <AppstoreOutlined /> }, { value: 'list', icon: <UnorderedListOutlined /> }]} />
      </div>

      {membersQuery.isLoading ? <Skeleton active paragraph={{ rows: 10 }} /> : membersQuery.isError ? <div className="border border-[#1E3A8A]/30 p-5 text-[#1E3A8A]">Unable to load members.</div> : members.length === 0 ? <Empty image={<FileImageOutlined />} description="No members found" /> : view === 'cards' ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {members.map((member) => <article key={member.id} className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-5">
            <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><Avatar size={52} src={member.profilePhotoUrl} icon={<UserOutlined />} className="!shrink-0 !bg-[#1E3A8A]" /><div className="min-w-0"><h3 className="m-0 truncate text-base font-bold text-[#1E3A8A]">{memberName(member)}</h3><p className="m-0 mt-1 text-sm font-semibold text-[#1E3A8A]">{member.membershipNumber || 'Membership no. pending'}</p><p className="m-0 mt-1 text-sm text-[#1E3A8A]/70">{member.ministry || 'No ministry'}</p></div></div><Tag color="default">{member.gender}</Tag></div>
            <div className="mt-5 space-y-1 text-sm text-[#1E3A8A]/70"><p className="m-0 truncate">{member.phoneNumbers?.[0]?.number || '-'}</p><p className="m-0 truncate">{member.email || 'No email address'}</p></div>
            <div className="mt-5 flex gap-1 border-t border-[#1E3A8A]/15 pt-3"><Button type="text" icon={<EyeOutlined />} onClick={() => openModal('view', member)}>View</Button><Button type="text" icon={<EditOutlined />} onClick={() => openModal('edit', member)}>Edit</Button><Popconfirm title="Remove this member?" onConfirm={() => deleteMutation.mutate(member.id)}><Button type="text" danger icon={<DeleteOutlined />}>Delete</Button></Popconfirm></div>
          </article>)}
        </div>
      ) : <div className="overflow-x-auto"><Table rowKey="id" columns={columns} dataSource={members} pagination={{ pageSize: 8, hideOnSinglePage: true }} /></div>}

      {modal && <MemberFormModal mode={modal.mode} member={modal.member} groups={groups} relativeMembers={relativeMembers} onClose={() => setModal(null)} onSaved={(text) => messageApi.success(text)} />}
    </div>
  );
}

export default MembershipsPage;
