import React from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import LoginPage from './components/LoginPage.jsx';
import DashboardShell from './components/DashboardShell.jsx';

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [session, setSession] = React.useState(() => {
    const token = localStorage.getItem('church_management_token');
    const storedUser = localStorage.getItem('church_management_user');

    if (!token || !storedUser) return null;

    try {
      return { token, user: JSON.parse(storedUser) };
    } catch {
      localStorage.removeItem('church_management_token');
      localStorage.removeItem('church_management_user');
      return null;
    }
  });

  const handleLogout = () => {
    localStorage.removeItem('church_management_token');
    localStorage.removeItem('church_management_user');
    setSession(null);
    navigate('/', { replace: true });
  };

  const handleLogin = (nextSession) => {
    setSession(nextSession);
    navigate('/dashboard', { replace: true });
  };

  if (!session) {
    return <LoginPage onLogin={handleLogin} />;
  }

  if (location.pathname === '/') {
    return <Navigate to="/dashboard" replace />;
  }

  return <DashboardShell user={session.user} onLogout={handleLogout} />;
}

export default App;
