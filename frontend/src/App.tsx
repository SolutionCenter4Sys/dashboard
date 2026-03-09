import { useState, useEffect } from 'react';
import { DataProvider, useData } from './contexts/DataContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { useAuth } from './contexts/AuthContext';
import { Sidebar, type Tab } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { AccessibilityWidget } from './components/ui/AccessibilityWidget';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Management from './pages/Management';
import Execution from './pages/Execution';
import Bugs from './pages/Bugs';
import Login from './pages/Login';
import Administration from './pages/Administration';
import ChangePassword from './pages/ChangePassword';
import { usePasswordChangeGuard } from './hooks/usePasswordChangeGuard';
import { WaveDecoration } from './components/WaveDecoration';
import { NotificationProvider } from './contexts/NotificationContext';

function AppContent() {
  const { t } = useTranslation();
  const { user, profile, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const { setViewMode } = useData();

  const needsPasswordChange = usePasswordChangeGuard(user, profile);

  const handlePasswordChanged = () => {
    // Forçar reload do perfil
    window.location.reload();
  };

  // Middleware: Role protection
  useEffect(() => {
    if (!profile) return;

    const adminTabs: Tab[] = ['admin-users'];
    const isUserQA = profile.role === 'User QA';

    if (isUserQA && adminTabs.includes(activeTab)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveTab('dashboard');
      alert(t('app.access_restricted_admin'));
    }
  }, [activeTab, profile, t]);

  useEffect(() => {
    const operationsTabs: Tab[] = ['planning', 'execution', 'bugs'];

    if (operationsTabs.includes(activeTab)) {
      setViewMode('operations');
    } else {
      setViewMode('dashboard');
    }
  }, [activeTab, setViewMode]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <Loader2 size={48} className="text-blue-500 animate-spin" />
        <p className="text-[var(--text-secondary)] animate-pulse">{t('app.starting_secure_portal')}</p>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  // Se é primeiro login, mostrar tela de troca de senha
  if (needsPasswordChange && user.email) {
    return <ChangePassword onPasswordChanged={handlePasswordChanged} userEmail={user.email} />;
  }

  return (
    <div className="flex text-text-primary min-h-screen transition-colors duration-300 font-sans selection:bg-blue-500/30">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="flex-1 h-screen overflow-hidden flex flex-col relative">
        <WaveDecoration />

        <div className="relative z-10">
          <TopBar />
        </div>

        <div className="relative z-10 flex-1 px-6 pb-6 pt-10 overflow-y-auto">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'projects' && <Projects />}
          {activeTab === 'planning' && <Management />}
          {activeTab === 'admin-users' && <Administration />}
          {activeTab === 'execution' && <Execution onOpenBugsTab={() => setActiveTab('bugs')} />}
          {activeTab === 'bugs' && <Bugs />}
        </div>
      </main>

      <AccessibilityWidget />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <DataProvider>
        <NotificationProvider>
          <AppContent />
        </NotificationProvider>
      </DataProvider>
    </ThemeProvider>
  );
}

export default App;
