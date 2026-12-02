import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider } from 'antd';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import 'antd/dist/reset.css';
import '@fontsource/inter/latin.css';
import '@fontsource/quicksand/latin.css';
import './styles.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false
    }
  }
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: '#1E3A8A',
            colorSuccess: '#16A34A',
            colorWarning: '#F59E0B',
            colorError: '#DC2626',
            colorText: '#111827',
            colorTextSecondary: '#6B7280',
            colorBgLayout: '#F8FAFC',
            colorBgContainer: '#FFFFFF',
            borderRadius: 16,
            borderRadiusLG: 20,
            fontFamily: 'Quicksand, sans-serif',
            controlHeight: 44,
            boxShadow: '0 18px 45px rgba(15, 23, 42, 0.08)'
          },
          components: {
            Button: {
              borderRadius: 14,
              controlHeight: 44,
              fontWeight: 700,
              primaryShadow: '0 14px 28px rgba(30, 58, 138, 0.22)'
            },
            Input: { borderRadius: 14, controlHeight: 44 },
            InputNumber: { borderRadius: 14, controlHeight: 44 },
            Select: { borderRadius: 14, controlHeight: 44 },
            DatePicker: { borderRadius: 14, controlHeight: 44 },
            Modal: { borderRadiusLG: 24 },
            Table: {
              borderRadius: 18,
              headerBg: '#F8FAFC',
              headerColor: '#111827',
              rowHoverBg: '#F8FAFC'
            },
            Pagination: { borderRadius: 12 }
          }
        }}
      >
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ConfigProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
