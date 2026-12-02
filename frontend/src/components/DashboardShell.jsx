import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  ConfigProvider,
  Drawer,
  Dropdown,
  Input,
  Menu,
  Progress,
  Skeleton
} from 'antd';
import {
  BadgeDollarSign,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Church,
  CircleDollarSign,
  ClipboardCheck,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Menu as MenuIcon,
  MessageSquareText,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  UserPlus,
  X
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import apiClient from '../lib/apiClient.js';
import AnnouncementRoomPage from './AnnouncementRoomPage.jsx';
import AttendancePage from './AttendancePage.jsx';
import ContributionsPage from './ContributionsPage.jsx';
import EventCalendarPage from './EventCalendarPage.jsx';
import ExpensesPage from './ExpensesPage.jsx';
import MemberGroupsPage from './MemberGroupsPage.jsx';
import MembershipsPage from './MembershipsPage.jsx';
import ReportsPage from './ReportsPage.jsx';
import VisitorsPage from './VisitorsPage.jsx';

// One navigation source serves both the desktop sidebar and mobile drawer.
const navigationItems = [
  { key: 'dashboard', icon: <LayoutDashboard size={19} />, label: 'Dashboard' },
  { key: 'memberships', icon: <Users size={19} />, label: 'Memberships' },
  { key: 'visitors', icon: <UserPlus size={19} />, label: 'Visitors Log' },
  { key: 'groups', icon: <FolderKanban size={19} />, label: 'Member Groups' },
  { key: 'attendance', icon: <ClipboardCheck size={19} />, label: 'Attendance' },
  { key: 'contributions', icon: <BadgeDollarSign size={19} />, label: 'Contributions' },
  { key: 'expenses', icon: <CreditCard size={19} />, label: 'Expenses' },
  {
    key: 'connect-hub',
    icon: <Sparkles size={19} />,
    label: 'Connect Hub',
    children: [
      { key: 'events', icon: <CalendarDays size={18} />, label: 'Event Calendar' },
      { key: 'announcements', icon: <Megaphone size={18} />, label: 'Announcement Room' }
    ]
  },
  { key: 'messages', icon: <MessageSquareText size={19} />, label: 'Message Portal' },
  { key: 'reports', icon: <FolderKanban size={19} />, label: 'Reports' },
  {
    key: 'user-management',
    icon: <ShieldCheck size={19} />,
    label: 'User Management',
    children: [
      { key: 'users', label: 'Users' },
      { key: 'roles', label: 'Roles & Permissions' }
    ]
  }
];

// Keeps the header title in sync with the selected navigation item.
const pageTitles = {
  dashboard: 'Dashboard',
  memberships: 'Memberships',
  visitors: 'Visitors Log',
  groups: 'Member Groups',
  attendance: 'Attendance',
  contributions: 'Contributions',
  offering: 'Offerings',
  thanksgiving: 'Thanksgivings',
  tithe: 'Tithes',
  pledge: 'Pledges',
  welfare: 'Welfare',
  donation: 'Donations',
  due: 'Dues',
  'other-contribution': 'Other Contributions',
  expenses: 'Expenses',
  'connect-hub': 'Connect Hub',
  events: 'Event Calendar',
  announcements: 'Announcement Room',
  messages: 'Message Portal',
  reports: 'Reports',
  'user-management': 'User Management',
  users: 'Users',
  roles: 'Roles & Permissions'
};

const navigationPaths = {
  dashboard: '/dashboard',
  memberships: '/members',
  visitors: '/visitors',
  groups: '/member-groups',
  attendance: '/attendance',
  contributions: '/contributions',
  offering: '/contributions/offerings',
  thanksgiving: '/contributions/thanksgivings',
  tithe: '/contributions/tithes',
  pledge: '/contributions/pledges',
  welfare: '/contributions/welfare',
  donation: '/contributions/donations',
  due: '/contributions/dues',
  'other-contribution': '/contributions/other',
  expenses: '/expenses',
  'connect-hub': '/connect-hub',
  events: '/connect-hub/events',
  announcements: '/connect-hub/announcements',
  messages: '/messages',
  reports: '/reports',
  'user-management': '/user-management',
  users: '/user-management/users',
  roles: '/user-management/roles'
};

const keyByPath = Object.entries(navigationPaths).reduce((map, [key, path]) => ({ ...map, [path]: key }), {});

function routeKeyFromPath(pathname) {
  if (pathname.startsWith('/contributions')) return 'contributions';
  if (pathname === '/connect-hub/events') return 'events';
  if (pathname === '/connect-hub/announcements') return 'announcements';
  return keyByPath[pathname] || 'dashboard';
}

// Formats counts and financial totals consistently across dashboard widgets.
function formatAmount(amount) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(amount || 0);
}

// Reused by the fixed desktop sidebar and its mobile drawer equivalent.
function SideNavigation({ activeKey, onNavigate, onLogout, compact = false, onClose, collapsed = false, onToggleCollapse }) {
  const activeParentKey = { events: 'connect-hub', announcements: 'connect-hub', users: 'user-management', roles: 'user-management' }[activeKey];
  const [openKeys, setOpenKeys] = useState(activeParentKey ? [activeParentKey] : []);

  // Keep parent menus open when one of their child routes is selected or refreshed.
  useEffect(() => {
    if (!activeParentKey) return;
    setOpenKeys((currentKeys) => currentKeys.includes(activeParentKey) ? currentKeys : [...currentKeys, activeParentKey]);
  }, [activeParentKey]);

  return (
    <aside className="flex h-full flex-col overflow-hidden bg-gradient-to-b from-[#08111F] via-[#102A5C] to-[#0B1220] text-white/90 shadow-[18px_0_60px_rgba(15,23,42,0.22)]">
      <div className="flex h-[86px] shrink-0 items-center gap-3 border-b border-white/10 px-4">
        <motion.div whileHover={{ scale: 1.04 }} className="grid h-12 w-12 shrink-0 place-items-center rounded-[18px] border border-[#D4AF37]/40 bg-white/10 font-black text-[#D4AF37] shadow-[0_14px_34px_rgba(212,175,55,0.18)] backdrop-blur">
          <Church size={26} />
        </motion.div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="m-0 truncate text-[15px] font-black tracking-[-0.01em] text-white">Church Manager</p>
            <p className="m-0 text-xs font-semibold text-white/55">Premium Administration</p>
          </div>
        )}
        {compact && <Button type="text" icon={<X size={18} />} onClick={onClose} aria-label="Close navigation" className="!ml-auto !grid !h-10 !w-10 !place-items-center !rounded-full !text-white hover:!bg-white/10 hover:!text-white" />}
        {!compact && (
          <Button
            type="text"
            icon={collapsed ? <ChevronsRight size={17} /> : <ChevronsLeft size={17} />}
            onClick={onToggleCollapse}
            aria-label="Toggle navigation"
            className="!ml-auto !hidden !h-10 !w-10 !place-items-center !rounded-full !text-white/75 hover:!bg-white/10 hover:!text-white xl:!grid"
          />
        )}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-5" aria-label="Main navigation">
        <ConfigProvider
          theme={{
            components: {
              Menu: {
                darkItemBg: 'transparent',
                darkSubMenuItemBg: 'rgba(255,255,255,0.04)',
                darkItemColor: 'rgba(255, 255, 255, 0.72)',
                darkItemHoverColor: '#FFFFFF',
                darkItemHoverBg: 'rgba(255,255,255,0.08)',
                darkItemSelectedColor: '#FFFFFF',
                darkItemSelectedBg: 'rgba(255,255,255,0.13)',
                itemBorderRadius: 16,
                itemHeight: 46,
                itemMarginBlock: 5
              }
            }
          }}
        >
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[activeKey]}
            openKeys={openKeys}
            onOpenChange={setOpenKeys}
            items={navigationItems}
            inlineCollapsed={collapsed && !compact}
            onClick={({ key }) => onNavigate(key)}
            className="!border-0 !bg-transparent !font-sans [&_.ant-menu-item]:!relative [&_.ant-menu-item]:!font-bold [&_.ant-menu-item-icon]:!text-[18px] [&_.ant-menu-item-icon]:transition-transform [&_.ant-menu-item:hover_.ant-menu-item-icon]:scale-110 [&_.ant-menu-submenu-selected>.ant-menu-submenu-title]:!text-white [&_.ant-menu-submenu-title]:!font-bold [&_.ant-menu-title-content]:!text-[14px] [&_.ant-menu-item-selected]:!shadow-[inset_3px_0_0_#D4AF37,0_12px_26px_rgba(0,0,0,0.16)]"
          />
        </ConfigProvider>
      </nav>

      <div className="border-t border-white/10 p-3">
        {!collapsed && (
          <div className="mb-3 rounded-[18px] border border-white/10 bg-white/[0.07] p-3">
            <p className="m-0 text-xs font-bold uppercase tracking-[0.16em] text-[#D4AF37]">Workspace</p>
            <p className="mb-0 mt-1 text-sm font-bold text-white">EGCC </p>
          </div>
        )}
        <Button icon={<LogOut size={17} />} onClick={onLogout} block className="!h-11 !rounded-[14px] !border !border-white/10 !bg-white/[0.06] !text-left !font-sans !font-bold !text-white/85 hover:!border-white/20 hover:!bg-white/10 hover:!text-white">
          {!collapsed && 'Sign out'}
        </Button>
      </div>
    </aside>
  );
}

// GenderChart renders the live female/male member distribution returned by the API.
function GenderChart({ gender }) {
  const data = [
    { name: 'Female', value: gender.female, color: '#1E3A8A' },
    { name: 'Male', value: gender.male, color: '#0F766E' }
  ];
  const total = gender.female + gender.male;

  return (
    <motion.div whileHover={{ y: -4 }} className="premium-card flex min-h-[272px] flex-col justify-between p-6">
      <div className="flex items-start justify-between gap-3">
        <div><h2 className="m-0 text-lg font-black text-brand-ink">Member distribution</h2><p className="mb-0 mt-1 text-sm text-brand-muted">Female and male members</p></div>
        <div className="grid h-11 w-11 place-items-center rounded-[16px] bg-brand-navy/10 text-brand-navy"><Users size={20} /></div>
      </div>
      {total ? (
        <div className="relative mx-auto h-[146px] w-full max-w-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="name" innerRadius={46} outerRadius={66} paddingAngle={3} stroke="none">
                {data.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(value, name) => [value, name]} contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 14, boxShadow: '0 18px 45px rgba(15,23,42,0.12)' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="leading-none text-3xl font-black text-brand-ink">{total}</span>
            <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-brand-muted">Members</span>
          </div>
        </div>
      ) : <div className="flex h-[146px] items-center justify-center text-center text-sm text-brand-muted">Add members to see<br />your distribution.</div>}
      <div className="grid grid-cols-2 gap-3 text-sm">
        {data.map((entry) => <div key={entry.name} className="flex items-center gap-2 font-bold text-brand-ink"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />{entry.name} <span className="ml-auto">{entry.value}</span></div>)}
      </div>
    </motion.div>
  );
}

// DashboardOverview handles loading, error, and populated analytics states.
function DashboardOverview({ summary, isLoading, error }) {
  if (isLoading) {
    return <Skeleton active paragraph={{ rows: 12 }} />;
  }

  if (error) {
    return <div className="premium-card p-6 text-brand-ink"><p className="m-0 font-bold">Dashboard data could not be loaded</p><p className="mb-0 mt-1 text-sm text-brand-muted">Please refresh the page and try again.</p></div>;
  }

  const stats = [
    { label: 'Total Members', value: formatAmount(summary.members.active), detail: `${formatAmount(summary.members.newThisMonth)} new this month`, icon: <Users size={22} />, tone: 'from-blue-50 to-white', trend: '+12%' },
    { label: 'Visitors Today', value: formatAmount(summary.visitors.total), detail: `${formatAmount(summary.visitors.pendingFollowUps)} follow-ups pending`, icon: <UserPlus size={22} />, tone: 'from-emerald-50 to-white', trend: '+8%' },
    { label: 'Attendance', value: formatAmount(summary.attendance.latestServiceTotal), detail: `Monthly average ${formatAmount(summary.attendance.monthlyAverage)}`, icon: <ClipboardCheck size={22} />, tone: 'from-amber-50 to-white', trend: '+5%' },
    { label: 'SMS Credits', value: formatAmount(summary.messaging.smsCreditBalance), detail: `${formatAmount(summary.messaging.failedMessagesThisMonth)} delivery issues`, icon: <Mail size={22} />, tone: 'from-slate-50 to-white', trend: 'Live' }
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="space-y-8">
      <div className="grid gap-4 xl:grid-cols-[1fr_290px]">
        <div className="grid gap-4 sm:grid-cols-2">
          {stats.map((stat) => (
          <motion.div whileHover={{ y: -4 }} key={stat.label} className={`premium-stat bg-gradient-to-br ${stat.tone}`}>
            <div className="mb-5 flex items-center justify-between">
              <span className="text-sm font-bold text-brand-muted">{stat.label}</span>
              <span className="grid h-11 w-11 place-items-center rounded-[16px] bg-brand-navy text-white shadow-[0_12px_24px_rgba(30,58,138,0.18)]">{stat.icon}</span>
            </div>
            <p className="m-0 text-4xl font-black tracking-[-0.03em] text-brand-ink">{stat.value}</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="m-0 text-xs font-semibold text-brand-muted">{stat.detail}</p>
              <span className="rounded-full bg-brand-gold/15 px-2.5 py-1 text-xs font-black text-[#8A6A00]">{stat.trend}</span>
            </div>
          </motion.div>
          ))}
        </div>
        <GenderChart gender={summary.members.gender || { female: 0, male: 0 }} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <motion.div whileHover={{ y: -3 }} className="premium-card p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="m-0 text-lg font-black text-brand-ink">Financial Summary</h2>
              <p className="mb-0 mt-1 text-sm text-brand-muted">Contributions and expense overview</p>
            </div>
            <CircleDollarSign className="text-brand-emerald" size={24} />
          </div>
          <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2">
            <div className="p-5">
              <p className="m-0 text-xs font-black uppercase tracking-[0.14em] text-brand-muted">Contributions</p>
              <p className="mb-0 mt-2 text-3xl font-black text-brand-ink">{formatAmount(summary.finance.contributionsThisMonth)}</p>
            </div>
            <div className="rounded-[18px] bg-slate-50 p-5">
              <p className="m-0 text-xs font-black uppercase tracking-[0.14em] text-brand-muted">Expenses</p>
              <p className="mb-0 mt-2 text-3xl font-black text-brand-ink">{formatAmount(summary.finance.expensesThisMonth)}</p>
            </div>
          </div>
        </motion.div>

        <motion.div whileHover={{ y: -3 }} className="premium-card p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="m-0 text-lg font-black text-brand-ink">Pledge progress</h2>
              <p className="mb-0 mt-1 text-sm text-brand-muted">Current progress toward pledged giving</p>
            </div>
            <BadgeDollarSign className="text-brand-gold" size={24} />
          </div>
          <Progress percent={summary.finance.pledgeProgressPercent} strokeColor={{ '0%': '#1E3A8A', '100%': '#0F766E' }} trailColor="rgba(15, 23, 42, 0.08)" />
          <p className="mb-0 mt-4 text-sm text-brand-muted">{formatAmount(summary.members.birthdaysThisMonth)} member birthdays this month.</p>
        </motion.div>
      </div>

      <div className="premium-card p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="m-0 text-lg font-black text-brand-ink">Upcoming Events</h2>
            <p className="mb-0 mt-1 text-sm text-brand-muted">What is coming up in the church calendar</p>
          </div>
          <CalendarDays className="text-brand-navy" size={24} />
        </div>
        {summary.upcomingEvents.length ? (
          <div className="divide-y divide-slate-100">
            {summary.upcomingEvents.map((event) => (
              <div key={event.id} className="flex flex-col gap-2 px-4 py-4 min-[460px]:flex-row min-[460px]:items-center min-[460px]:justify-between min-[460px]:gap-4">
                <div><p className="m-0 font-black text-brand-ink">{event.title}</p><p className="m-0 text-sm text-brand-muted">{event.location || 'Church campus'}</p></div>
                <span className="rounded-full bg-brand-navy/10 px-3 py-1 text-sm font-black text-brand-navy">{event.date}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-[18px] border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm font-semibold text-brand-muted">No upcoming events have been added yet.</div>
        )}
      </div>
    </motion.div>
  );
}

// Placeholder keeps each sidebar destination navigable until its workspace is built.
function WorkspacePlaceholder({ title }) {
  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
      <div className="grid h-14 w-14 place-items-center rounded-[18px] bg-brand-navy text-white shadow-lift"><FolderKanban size={24} /></div>
      <h2 className="mb-2 mt-5 text-2xl font-black text-brand-ink">{title}</h2>
      <p className="m-0 max-w-md text-sm leading-6 text-brand-muted">This workspace is ready for its church records, actions, and reports.</p>
    </div>
  );
}

// DashboardShell owns navigation state and chooses the desktop or mobile navigation pattern.
function DashboardShell({ user, onLogout }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();
  const routerNavigate = useNavigate();
  const activeKey = routeKeyFromPath(location.pathname);

  // The API client attaches the saved bearer token to this protected request.
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => apiClient.get('/dashboard/summary').then((response) => response.data.data)
  });
  const title = pageTitles[activeKey] || 'Dashboard';
  const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}` || 'CM';
  const sidebarWidth = sidebarCollapsed ? 96 : 292;
  const currentDay = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date());

  const navigate = (key) => {
    // Close the mobile drawer after a selection; desktop navigation stays visible.
    routerNavigate(navigationPaths[key] || '/dashboard');
    setDrawerOpen(false);
  };

  const renderWorkspace = () => {
    if (activeKey === 'dashboard') return <DashboardOverview summary={data} isLoading={isLoading} error={error} />;
    if (activeKey === 'memberships') return <MembershipsPage />;
    if (activeKey === 'visitors') return <VisitorsPage />;
    if (activeKey === 'attendance') return <AttendancePage />;
    if (activeKey === 'contributions') return <ContributionsPage />;
    if (activeKey === 'expenses') return <ExpensesPage />;
    if (activeKey === 'events') return <EventCalendarPage />;
    if (activeKey === 'announcements') return <AnnouncementRoomPage />;
    if (activeKey === 'groups') return <MemberGroupsPage />;
    if (activeKey === 'reports') return <ReportsPage />;
    return <WorkspacePlaceholder title={title} />;
  };

  return (
    <div className="premium-page font-sans">
      <div className="relative min-h-screen overflow-hidden">
      {/* Desktop keeps the sidebar visible; smaller screens use the drawer below. */}
      <motion.div animate={{ width: sidebarWidth }} transition={{ duration: 0.24, ease: 'easeOut' }} className="absolute inset-y-0 left-0 z-20 hidden lg:block">
        <SideNavigation activeKey={activeKey} onNavigate={navigate} onLogout={onLogout} collapsed={sidebarCollapsed} onToggleCollapse={() => setSidebarCollapsed((value) => !value)} />
      </motion.div>
      <Drawer placement="left" open={drawerOpen} onClose={() => setDrawerOpen(false)} width="calc(100vw - 36px)" closable={false} styles={{ body: { padding: 0, background: '#08111F' } }}>
        <SideNavigation activeKey={activeKey} onNavigate={navigate} onLogout={onLogout} onClose={() => setDrawerOpen(false)} compact />
      </Drawer>

      <motion.div animate={{ paddingLeft: sidebarWidth }} transition={{ duration: 0.24, ease: 'easeOut' }} className="min-h-screen max-lg:!pl-0">
        <header className="sticky top-0 z-10 border-b border-white/70 bg-white/80 px-4 shadow-[0_12px_34px_rgba(15,23,42,0.06)] backdrop-blur-xl sm:px-7">
          <div className="flex min-h-[86px] items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Button type="text" icon={<MenuIcon size={21} />} onClick={() => setDrawerOpen(true)} aria-label="Open navigation" className="!grid !h-11 !w-11 !place-items-center !rounded-[14px] !text-brand-ink lg:!hidden" />
            <div className="min-w-0"><p className="premium-kicker m-0 hidden sm:block">Church Management Suite</p><h1 className="m-0 truncate text-2xl font-black tracking-[-0.03em] text-brand-ink sm:text-3xl">{title}</h1></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Input prefix={<Search size={16} className="text-slate-400" />} placeholder="Search records..." className="!hidden !h-11 !w-[260px] !rounded-[16px] !border-slate-200 !bg-white/80 !font-sans xl:!flex" />
            <div className="hidden rounded-[16px] border border-slate-200 bg-white/80 px-4 py-2 text-right shadow-sm md:block">
              <p className="m-0 text-[11px] font-black uppercase tracking-[0.14em] text-brand-gold">Today</p>
              <p className="m-0 text-sm font-bold text-brand-ink">{currentDay}</p>
            </div>
            <Badge dot color="#D4AF37"><Button type="text" icon={<Bell size={19} />} aria-label="Notifications" className="!grid !h-11 !w-11 !place-items-center !rounded-[14px] !text-brand-ink hover:!bg-slate-100" /></Badge>
            <Dropdown menu={{ items: [{ key: 'logout', icon: <LogOut size={16} />, label: 'Sign out', onClick: onLogout }] }} trigger={['click']}>
              <Button type="text" className="!flex !h-12 !items-center !rounded-[16px] !px-2 !font-sans hover:!bg-slate-100"><Avatar className="!bg-brand-navy !font-black !text-white">{initials}</Avatar><span className="ml-2 hidden max-w-[140px] truncate text-left text-sm font-bold text-brand-ink sm:inline">{user.firstName || user.email}</span><ChevronDown size={15} className="ml-2 text-brand-muted" /></Button>
            </Dropdown>
          </div>
          </div>
        </header>

        <main className="p-3 min-[460px]:p-4 sm:p-7">
          <section className="mx-auto max-w-[1480px]" aria-label={`${title} content`}>
            {renderWorkspace()}
          </section>
        </main>
      </motion.div>
      </div>
    </div>
  );
}

export default DashboardShell;
