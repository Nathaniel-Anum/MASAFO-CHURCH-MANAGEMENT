import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Skeleton,
  Tag,
  message
} from 'antd';
import {
  EditOutlined,
  NotificationOutlined,
  PlusOutlined,
  ReadOutlined,
  SoundOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../lib/apiClient.js';

const { RangePicker } = DatePicker;

function toAnnouncementFormValues(announcement) {
  return announcement ? {
    title: announcement.title,
    message: announcement.message || announcement.body,
    startsAt: dayjs(announcement.startsAt || announcement.publishAt),
    endsAt: announcement.endsAt || announcement.expiresAt ? dayjs(announcement.endsAt || announcement.expiresAt) : undefined
  } : {
    startsAt: dayjs().hour(8).minute(0).second(0)
  };
}

function AnnouncementModal({ announcement, onClose, onSaved }) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();

  const saveMutation = useMutation({
    mutationFn: (payload) => announcement
      ? apiClient.patch(`/content/announcements/${announcement.id}`, payload).then((response) => response.data.data)
      : apiClient.post('/content/announcements', payload).then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
      onSaved(announcement ? 'Announcement updated successfully' : 'Announcement created successfully');
      onClose();
    },
    onError: (error) => messageApi.error(error.response?.data?.error?.message || 'Unable to save this announcement.')
  });

  const submitAnnouncement = (values) => {
    saveMutation.mutate({
      title: values.title,
      message: values.message,
      startsAt: values.startsAt.toISOString(),
      endsAt: values.endsAt ? values.endsAt.toISOString() : null
    });
  };

  return (
    <Modal
      open
      title={null}
      width="min(900px, calc(100vw - 24px))"
      onCancel={onClose}
      okText={announcement ? 'Save announcement' : 'Create announcement'}
      confirmLoading={saveMutation.isPending}
      onOk={() => form.submit()}
      destroyOnClose
      styles={{ content: { overflow: 'hidden', padding: 0, background: '#FFFFFF', fontFamily: 'Quicksand, sans-serif' }, footer: { marginTop: 0, padding: '16px 24px', background: '#FFFFFF', borderTop: '1px solid rgba(30,58,138,0.14)' } }}
      className="[&_.ant-btn-primary]:!border-[#1E3A8A] [&_.ant-btn-primary]:!bg-[#1E3A8A] [&_.ant-btn-primary]:!font-quicksand [&_.ant-form-item-label>label]:!font-quicksand [&_.ant-input]:!font-quicksand [&_.ant-modal-close]:!text-[#FFFFFF] [&_.ant-modal-close:hover]:!text-[#FFFFFF] [&_.ant-modal-content]:!font-quicksand [&_.ant-picker]:!font-quicksand"
    >
      {contextHolder}
      <div className="border-b border-[#1E3A8A]/15 bg-[#1E3A8A] px-5 py-5 text-[#FFFFFF] sm:px-7">
        <div className="flex items-start gap-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#FFFFFF]/25 bg-[#FFFFFF]/10 text-xl"><NotificationOutlined /></div>
          <div>
            <p className="m-0 text-xl font-bold">{announcement ? 'Update announcement' : 'Create announcement'}</p>
            <p className="mb-0 mt-1 max-w-xl text-sm text-[#FFFFFF]/72">Publish clear church notices with active start and end times.</p>
          </div>
        </div>
      </div>

      <Form form={form} layout="vertical" requiredMark initialValues={toAnnouncementFormValues(announcement)} onFinish={submitAnnouncement} className="[&_.ant-form-item-required:before]:!text-[#c53030]">
        <div className="grid gap-0 lg:grid-cols-[280px_1fr]">
          <aside className="border-b border-[#1E3A8A]/15 bg-[#1E3A8A]/[0.04] p-5 lg:border-b-0 lg:border-r">
            <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-4 text-[#FFFFFF] shadow-[0_16px_34px_rgba(30,58,138,0.16)]">
              <ReadOutlined className="text-xl text-[#FFFFFF]/85" />
              <p className="mb-0 mt-4 text-xs uppercase text-[#FFFFFF]/58">Announcement room</p>
              <p className="mb-0 mt-2 text-2xl font-bold">Notice board</p>
              <p className="mb-0 mt-4 text-xs leading-5 text-[#FFFFFF]/68">Use start and end dates to keep notices timely and easy to scan.</p>
            </div>
          </aside>

          <section className="p-5 sm:p-7">
            <div className="mb-5 border-b border-[#1E3A8A]/15 pb-4">
              <p className="m-0 text-base font-bold text-[#1E3A8A]">Announcement information</p>
              <p className="mb-0 mt-1 text-xs text-[#1E3A8A]/60">Write the message and set when it should be active.</p>
            </div>
            <Form.Item name="title" label="Title" rules={[{ required: true, message: 'Title is required' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="message" label="Message" rules={[{ required: true, message: 'Message is required' }]}>
              <Input.TextArea rows={5} />
            </Form.Item>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Form.Item name="startsAt" label="Start Date and Time" rules={[{ required: true, message: 'Start date and time is required' }]}>
                <DatePicker showTime className="!w-full" />
              </Form.Item>
              <Form.Item name="endsAt" label="End Date and Time">
                <DatePicker showTime className="!w-full" />
              </Form.Item>
            </div>
          </section>
        </div>
      </Form>
    </Modal>
  );
}

function AnnouncementRoomPage() {
  const [dates, setDates] = useState(null);
  const [modal, setModal] = useState(null);
  const [messageApi, contextHolder] = message.useMessage();

  const announcementsQuery = useQuery({
    queryKey: ['announcements', dates?.[0]?.format('YYYY-MM-DD'), dates?.[1]?.format('YYYY-MM-DD')],
    queryFn: () => apiClient.get('/content/announcements', {
      params: {
        dateFrom: dates?.[0]?.format('YYYY-MM-DD'),
        dateTo: dates?.[1]?.format('YYYY-MM-DD')
      }
    }).then((response) => response.data.data)
  });

  const announcements = announcementsQuery.data || [];

  return (
    <div>
      {contextHolder}
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="m-0 text-xl font-bold text-[#1E3A8A]">Announcement Room</h2>
          <p className="mb-0 mt-1 text-sm text-[#1E3A8A]/70">Create, schedule, and review church announcements in one calm workspace.</p>
        </div>
        <Button icon={<PlusOutlined />} onClick={() => setModal({})} className="!border-[#1E3A8A] !bg-[#1E3A8A] !font-quicksand !font-bold !text-[#FFFFFF]">Create announcement</Button>
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-[1fr_auto]">
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-5 text-[#FFFFFF]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="m-0 text-xs font-semibold uppercase text-[#FFFFFF]/70">Announcements</p>
              <p className="mb-0 mt-2 text-3xl font-bold">{announcements.length}</p>
            </div>
            <SoundOutlined className="text-3xl text-[#FFFFFF]/80" />
          </div>
        </div>
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-4 shadow-[0_10px_24px_rgba(30,58,138,0.08)]">
          <p className="mb-2 mt-0 text-xs font-bold uppercase text-[#1E3A8A]/65">Filter active dates</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <RangePicker value={dates} onChange={setDates} className="!w-full !font-quicksand sm:!min-w-0" />
            <Button onClick={() => setDates(null)} className="!w-full !font-quicksand sm:!w-auto">Clear</Button>
          </div>
        </div>
      </div>

      {announcementsQuery.isLoading ? <Skeleton active paragraph={{ rows: 10 }} /> : announcementsQuery.isError ? (
        <div className="border border-[#1E3A8A]/30 p-5 text-[#1E3A8A]">Unable to load announcements.</div>
      ) : announcements.length === 0 ? (
        <Empty description="No announcements found" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {announcements.map((announcement) => (
            <article key={announcement.id} className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-5 shadow-[0_12px_28px_rgba(30,58,138,0.08)]">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <Tag className="!mb-3 !border-[#1E3A8A]/20 !bg-[#1E3A8A] !font-quicksand !font-bold !text-[#FFFFFF]">Announcement</Tag>
                  <h3 className="m-0 text-lg font-bold text-[#1E3A8A]">{announcement.title}</h3>
                </div>
                <Button type="text" icon={<EditOutlined />} onClick={() => setModal({ announcement })} aria-label="Edit announcement" />
              </div>
              <p className="mb-5 mt-0 whitespace-pre-line text-sm leading-6 text-[#1E3A8A]/75">{announcement.message || announcement.body}</p>
              <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A]/[0.04] px-4 py-3 text-xs font-semibold text-[#1E3A8A]/75">
                <span>{dayjs(announcement.startsAt || announcement.publishAt).format('D MMM YYYY, h:mm A')}</span>
                <span className="mx-2">to</span>
                <span>{announcement.endsAt || announcement.expiresAt ? dayjs(announcement.endsAt || announcement.expiresAt).format('D MMM YYYY, h:mm A') : 'No end date'}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {modal && <AnnouncementModal announcement={modal.announcement || null} onClose={() => setModal(null)} onSaved={(text) => messageApi.success(text)} />}
    </div>
  );
}

export default AnnouncementRoomPage;
