import React from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button, Checkbox, Form, Input, Typography, message } from 'antd';
import { motion } from 'framer-motion';
import { Church, LockKeyhole, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import apiClient from '../lib/apiClient.js';

// LoginPage validates credentials, creates a persisted session, then hands it to App.
function LoginPage({ onLogin }) {
  // Ant Design messages need this holder rendered inside the component tree.
  const [messageApi, contextHolder] = message.useMessage();

  // React Query manages the request state used by the submit button.
  const { mutate, isPending } = useMutation({
    mutationFn: ({ email, password }) =>
      Promise.all([
        apiClient.post('/auth/login', { email, password }),
        // Keep the pending state visible long enough to give the sign-in action feedback.
        new Promise((resolve) => setTimeout(resolve, 2000))
      ]).then(([response]) => response.data.data),
    onSuccess: ({ token, user }) => {
      // Persist the session so a browser refresh keeps the user in the dashboard.
      localStorage.setItem('church_management_token', token);
      localStorage.setItem('church_management_user', JSON.stringify(user));
      messageApi.success(`Welcome back, ${user.email}`);
      onLogin({ token, user });
    },
    onError: (error) => {
      messageApi.error(error.response?.data?.error?.message || 'Unable to sign in. Please try again.');
    }
  });

  const handleLogin = (values) => {
    // Do not send form-only fields such as "remember" to the login endpoint.
    mutate({ email: values.email, password: values.password });
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#F8FAFC] font-sans text-brand-ink">
      {contextHolder}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(212,175,55,0.18),transparent_28rem),radial-gradient(circle_at_86%_20%,rgba(30,58,138,0.16),transparent_34rem),radial-gradient(circle_at_70%_88%,rgba(15,118,110,0.12),transparent_30rem)]" />

      <section className="relative z-10 grid min-h-screen items-center gap-10 px-5 py-8 lg:grid-cols-[1.04fr_0.96fr] lg:px-10 xl:px-16">
        <motion.aside
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45 }}
          className="hidden min-h-[calc(100vh-4rem)] overflow-hidden rounded-[32px] bg-gradient-to-br from-[#08111F] via-[#102A5C] to-[#0B1220] p-10 text-white shadow-[0_32px_90px_rgba(15,23,42,0.24)] lg:flex lg:flex-col lg:justify-between"
        >
          <div>
            <div className="mb-12 flex items-center gap-4">
              <div className="grid h-14 w-14 place-items-center rounded-[20px] border border-[#D4AF37]/35 bg-white/10 text-[#D4AF37] shadow-[0_16px_34px_rgba(212,175,55,0.16)]">
                <Church size={28} />
              </div>
              <div>
                <p className="m-0 text-lg font-black">Church Manager</p>
                <p className="m-0 text-sm font-semibold text-white/55">Enterprise Ministry Suite</p>
              </div>
            </div>

            <p className="m-0 mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-[#D4AF37]">
              <Sparkles size={14} /> Premium Operations
            </p>
            <Typography.Title level={1} className="executive-headline !m-0 !max-w-xl !text-[54px] !font-black !leading-[0.98] !tracking-[-0.04em] !text-white xl:!text-[64px]">
              Church administration with executive clarity.
            </Typography.Title>
            <Typography.Paragraph className="!mb-0 !mt-6 !max-w-xl !font-sans !text-base !leading-8 !text-white">
              Manage members, visitors, attendance, giving, events, reports, and communication from one polished command center.
            </Typography.Paragraph>
          </div>
        </motion.aside>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="mx-auto w-full max-w-[500px] rounded-[30px] border border-white/80 bg-white/90 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl sm:p-9"
          aria-label="Church management login"
        >
          <div className="mb-8 text-center">
            <p className="premium-kicker m-0">Secure Sign In</p>
            <Typography.Title level={1} className="!m-0 !mt-2 !font-sans !text-[34px] !font-black !tracking-[-0.03em] !text-brand-ink">
              Welcome back
            </Typography.Title>
            <Typography.Paragraph className="!mx-auto !mb-0 !mt-3 max-w-[360px] !font-sans !text-sm !leading-6 !text-brand-muted">
              Access your premium church management workspace.
            </Typography.Paragraph>
          </div>

          <Form
            className="[&_.ant-checkbox-wrapper]:!font-sans [&_.ant-checkbox-wrapper]:!font-semibold [&_.ant-checkbox-wrapper]:!text-brand-muted [&_.ant-form-item-explain-error]:!font-sans [&_.ant-form-item-label>label]:!font-sans [&_.ant-form-item-label>label]:!font-black [&_.ant-input-affix-wrapper]:!min-h-12 [&_.ant-input-affix-wrapper]:!rounded-[16px] [&_.ant-input-affix-wrapper]:!px-4 [&_.ant-input-prefix]:!mr-3 [&_.ant-input-prefix]:!text-brand-muted [&_.ant-input]:!font-sans"
            layout="vertical"
            initialValues={{ remember: true }}
            onFinish={handleLogin}
            requiredMark={false}
          >
            <Form.Item
              label="Email address"
              name="email"
              rules={[
                { required: true, message: 'Enter your email address' },
                { type: 'email', message: 'Enter a valid email address' }
              ]}
            >
              <Input
                prefix={<Mail size={18} />}
                placeholder="admin@church.local"
                size="large"
                autoComplete="email"
              />
            </Form.Item>

            <Form.Item
              label="Password"
              name="password"
              rules={[{ required: true, message: 'Enter your password' }]}
            >
              <Input.Password
                prefix={<LockKeyhole size={18} />}
                placeholder="Enter your password"
                size="large"
                autoComplete="current-password"
              />
            </Form.Item>

            <div className="mb-7 mt-1 flex items-center justify-between gap-3 max-[520px]:flex-col max-[520px]:items-start">
              <Form.Item name="remember" valuePropName="checked" noStyle>
                <Checkbox>Remember me</Checkbox>
              </Form.Item>
              <Button type="link" className="!h-auto !p-0 !font-sans !font-black !text-brand-navy hover:!text-brand-emerald">
                Forgot password?
              </Button>
            </div>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={isPending}
              disabled={isPending}
              aria-busy={isPending}
              className="!h-[52px] !rounded-[16px] !border-0 !bg-gradient-to-r !from-brand-navy !to-brand-emerald !font-sans !font-black !text-white !shadow-[0_18px_38px_rgba(30,58,138,0.24)] hover:!-translate-y-0.5"
            >
              {isPending ? 'Signing in...' : 'Sign in'}
            </Button>
          </Form>

          <div className="mt-8 rounded-[20px] border border-slate-200 bg-slate-50/80 p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-brand-gold/15 text-[#8A6A00]"><ShieldCheck size={18} /></div>
              <p className="m-0 text-sm font-bold leading-6 text-brand-muted">Protected access for church records, finance reports, and member information.</p>
            </div>
          </div>
        </motion.section>
      </section>
    </main>
  );
}

export default LoginPage;
