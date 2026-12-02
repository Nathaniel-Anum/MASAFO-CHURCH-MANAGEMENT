import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Calendar,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Skeleton,
  Space,
  Tag,
  message
} from 'antd';
import {
  CalendarOutlined,
  EditOutlined,
  LeftOutlined,
  PlusOutlined,
  RightOutlined,
  ScheduleOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../lib/apiClient.js';

function eventRange(event) {
  return {
    start: dayjs(event.startsAt),
    end: event.endsAt ? dayjs(event.endsAt) : dayjs(event.startsAt)
  };
}

function eventTouchesDay(event, date) {
  const { start, end } = eventRange(event);
  const dayStart = date.startOf('day');
  const dayEnd = date.endOf('day');
  return start.isBefore(dayEnd) && end.isAfter(dayStart);
}

function toEventFormValues(event, selectedDate) {
  return event ? {
    title: event.title,
    startsAt: dayjs(event.startsAt),
    endsAt: event.endsAt ? dayjs(event.endsAt) : undefined,
    notes: event.notes || event.description
  } : {
    startsAt: selectedDate ? selectedDate.hour(9).minute(0).second(0) : dayjs().hour(9).minute(0).second(0),
    endsAt: selectedDate ? selectedDate.hour(11).minute(0).second(0) : dayjs().hour(11).minute(0).second(0)
  };
}

function EventModal({ event, selectedDate, onClose, onSaved }) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();

  const saveMutation = useMutation({
    mutationFn: (payload) => event
      ? apiClient.patch(`/events/${event.id}`, payload).then((response) => response.data.data)
      : apiClient.post('/events', payload).then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      onSaved(event ? 'Event updated successfully' : 'Event created successfully');
      onClose();
    },
    onError: (error) => messageApi.error(error.response?.data?.error?.message || 'Unable to save this event.')
  });

  const submitEvent = (values) => {
    saveMutation.mutate({
      title: values.title,
      startsAt: values.startsAt.toISOString(),
      endsAt: values.endsAt ? values.endsAt.toISOString() : null,
      notes: values.notes || null
    });
  };

  return (
    <Modal
      open
      title={null}
      width="min(900px, calc(100vw - 24px))"
      onCancel={onClose}
      okText={event ? 'Save event' : 'Create event'}
      confirmLoading={saveMutation.isPending}
      onOk={() => form.submit()}
      destroyOnClose
      styles={{ content: { overflow: 'hidden', padding: 0, background: '#FFFFFF', fontFamily: 'Quicksand, sans-serif' }, footer: { marginTop: 0, padding: '16px 24px', background: '#FFFFFF', borderTop: '1px solid rgba(30,58,138,0.14)' } }}
      className="[&_.ant-btn-primary]:!border-[#1E3A8A] [&_.ant-btn-primary]:!bg-[#1E3A8A] [&_.ant-btn-primary]:!font-quicksand [&_.ant-form-item-label>label]:!font-quicksand [&_.ant-input]:!font-quicksand [&_.ant-modal-close]:!text-[#FFFFFF] [&_.ant-modal-close:hover]:!text-[#FFFFFF] [&_.ant-modal-content]:!font-quicksand [&_.ant-picker]:!font-quicksand"
    >
      {contextHolder}
      <div className="border-b border-[#1E3A8A]/15 bg-[#1E3A8A] px-5 py-5 text-[#FFFFFF] sm:px-7">
        <div className="flex items-start gap-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#FFFFFF]/25 bg-[#FFFFFF]/10 text-xl"><CalendarOutlined /></div>
          <div>
            <p className="m-0 text-xl font-bold">{event ? 'Update event' : 'Create event'}</p>
            <p className="mb-0 mt-1 max-w-xl text-sm text-[#FFFFFF]/72">Schedule church events and let the calendar highlight every event day.</p>
          </div>
        </div>
      </div>

      <Form form={form} layout="vertical" requiredMark initialValues={toEventFormValues(event, selectedDate)} onFinish={submitEvent} className="[&_.ant-form-item-required:before]:!text-[#c53030]">
        <div className="grid gap-0 lg:grid-cols-[280px_1fr]">
          <aside className="border-b border-[#1E3A8A]/15 bg-[#1E3A8A]/[0.04] p-5 lg:border-b-0 lg:border-r">
            <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-4 text-[#FFFFFF] shadow-[0_16px_34px_rgba(30,58,138,0.16)]">
              <ScheduleOutlined className="text-xl text-[#FFFFFF]/85" />
              <p className="mb-0 mt-4 text-xs uppercase text-[#FFFFFF]/58">Calendar block</p>
              <p className="mb-0 mt-2 text-2xl font-bold">Multi-day ready</p>
              <p className="mb-0 mt-4 text-xs leading-5 text-[#FFFFFF]/68">Events spanning two or more days appear on every day they cover.</p>
            </div>
          </aside>

          <section className="p-5 sm:p-7">
            <div className="mb-5 border-b border-[#1E3A8A]/15 pb-4">
              <p className="m-0 text-base font-bold text-[#1E3A8A]">Event information</p>
              <p className="mb-0 mt-1 text-xs text-[#1E3A8A]/60">Set the title, start time, end time, and notes.</p>
            </div>
            <Form.Item name="title" label="Title" rules={[{ required: true, message: 'Title is required' }]}>
              <Input />
            </Form.Item>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Form.Item name="startsAt" label="Start Date and Time" rules={[{ required: true, message: 'Start date and time is required' }]}>
                <DatePicker showTime className="!w-full" />
              </Form.Item>
              <Form.Item name="endsAt" label="End Date and Time">
                <DatePicker showTime className="!w-full" />
              </Form.Item>
            </div>
            <Form.Item name="notes" label="Notes">
              <Input.TextArea rows={4} placeholder="Optional notes" />
            </Form.Item>
          </section>
        </div>
      </Form>
    </Modal>
  );
}

function EventCalendarPage() {
  const [calendarDate, setCalendarDate] = useState(dayjs());
  const [modal, setModal] = useState(null);
  const [messageApi, contextHolder] = message.useMessage();
  const monthStart = calendarDate.startOf('month').startOf('week');
  const monthEnd = calendarDate.endOf('month').endOf('week');

  const eventsQuery = useQuery({
    queryKey: ['events', monthStart.format('YYYY-MM-DD'), monthEnd.format('YYYY-MM-DD')],
    queryFn: () => apiClient.get('/events', {
      params: {
        dateFrom: monthStart.format('YYYY-MM-DD'),
        dateTo: monthEnd.format('YYYY-MM-DD')
      }
    }).then((response) => response.data.data)
  });

  const events = eventsQuery.data || [];
  const upcomingEvents = useMemo(() => events.filter((event) => dayjs(event.endsAt || event.startsAt).isAfter(dayjs().subtract(1, 'day'))).slice(0, 4), [events]);

  const dateCellRender = (date) => {
    const dayEvents = events.filter((event) => eventTouchesDay(event, date));
    const isToday = date.isSame(dayjs(), 'day');

    return (
      <div className={`min-h-[86px] rounded-lg p-1 ${isToday ? 'bg-[#1E3A8A]/10' : ''}`}>
        <div className="space-y-1">
          {dayEvents.slice(0, 2).map((event) => (
            <button key={event.id} type="button" onClick={(clickEvent) => { clickEvent.stopPropagation(); setModal({ event }); }} className="block w-full truncate rounded-md border border-[#1E3A8A]/15 bg-[#1E3A8A] px-2 py-1 text-left text-[11px] font-bold text-[#FFFFFF]">
              {event.title}
            </button>
          ))}
          {dayEvents.length > 2 && <span className="block text-[11px] font-bold text-[#1E3A8A]/65">+{dayEvents.length - 2} more</span>}
        </div>
      </div>
    );
  };

  return (
    <div>
      {contextHolder}
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="m-0 text-xl font-bold text-[#1E3A8A]">Event Calendar</h2>
          <p className="mb-0 mt-1 text-sm text-[#1E3A8A]/70">Plan services, programs, and church activities across the calendar.</p>
        </div>
        <Button icon={<PlusOutlined />} onClick={() => setModal({ selectedDate: dayjs() })} className="!border-[#1E3A8A] !bg-[#1E3A8A] !font-quicksand !font-bold !text-[#FFFFFF]">Create event</Button>
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-5 text-[#FFFFFF]">
          <p className="m-0 text-xs font-semibold uppercase text-[#FFFFFF]/70">Events this view</p>
          <p className="mb-0 mt-2 text-3xl font-bold">{events.length}</p>
        </div>
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-5 shadow-[0_10px_24px_rgba(30,58,138,0.08)]">
          <p className="m-0 text-xs font-semibold uppercase text-[#1E3A8A]/65">Viewing</p>
          <p className="mb-0 mt-2 text-2xl font-bold text-[#1E3A8A]">{calendarDate.format('MMMM YYYY')}</p>
        </div>
        <div className="rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] p-5 shadow-[0_10px_24px_rgba(30,58,138,0.08)]">
          <p className="m-0 text-xs font-semibold uppercase text-[#1E3A8A]/65">Today</p>
          <p className="mb-0 mt-2 text-2xl font-bold text-[#1E3A8A]">{dayjs().format('D MMM YYYY')}</p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_310px]">
        <div className="overflow-hidden rounded-lg border border-[#1E3A8A]/15 bg-[#FFFFFF] shadow-[0_12px_28px_rgba(30,58,138,0.08)]">
          <div className="flex flex-col justify-between gap-3 border-b border-[#1E3A8A]/15 p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <Button icon={<LeftOutlined />} onClick={() => setCalendarDate((date) => date.subtract(1, 'month'))} />
              <Button onClick={() => setCalendarDate(dayjs())}>Today</Button>
              <Button icon={<RightOutlined />} onClick={() => setCalendarDate((date) => date.add(1, 'month'))} />
            </div>
            <p className="m-0 text-lg font-bold text-[#1E3A8A]">{calendarDate.format('MMMM YYYY')}</p>
          </div>
          {eventsQuery.isLoading ? <div className="p-5"><Skeleton active paragraph={{ rows: 12 }} /></div> : (
            <Calendar
              fullscreen
              value={calendarDate}
              headerRender={() => null}
              onPanelChange={(date) => setCalendarDate(date)}
              onSelect={(date) => {
                setCalendarDate(date);
                setModal({ selectedDate: date });
              }}
              cellRender={(current, info) => info.type === 'date' ? dateCellRender(current) : info.originNode}
              className="!bg-[#FFFFFF] !font-quicksand [&_.ant-picker-calendar-date]:!min-h-[112px] [&_.ant-picker-calendar-date-content]:!h-auto [&_.ant-picker-content_th]:!font-quicksand"
            />
          )}
        </div>

        <aside className="rounded-lg border border-[#1E3A8A]/15 bg-[#1E3A8A] p-5 text-[#FFFFFF] shadow-[0_16px_34px_rgba(30,58,138,0.16)]">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="m-0 text-base font-bold">Coming up</p>
              <p className="mb-0 mt-1 text-xs text-[#FFFFFF]/65">Upcoming events in this view</p>
            </div>
            <CalendarOutlined className="text-xl text-[#FFFFFF]/85" />
          </div>
          {upcomingEvents.length ? (
            <div className="space-y-3">
              {upcomingEvents.map((event) => (
                <button key={event.id} type="button" onClick={() => setModal({ event })} className="w-full rounded-lg border border-[#FFFFFF]/15 bg-[#FFFFFF]/10 p-3 text-left">
                  <p className="m-0 text-sm font-bold text-[#FFFFFF]">{event.title}</p>
                  <p className="mb-0 mt-1 text-xs text-[#FFFFFF]/65">{dayjs(event.startsAt).format('D MMM, h:mm A')}</p>
                </button>
              ))}
            </div>
          ) : <Empty description={<span className="text-[#FFFFFF]/70">No upcoming events</span>} />}
        </aside>
      </div>

      {modal && <EventModal event={modal.event || null} selectedDate={modal.selectedDate} onClose={() => setModal(null)} onSaved={(text) => messageApi.success(text)} />}
    </div>
  );
}

export default EventCalendarPage;
