import { useState, useEffect } from 'react';
import { DataProvider, useData } from './contexts/DataContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { useAuth } from './contexts/AuthContext';
import { Sidebar, type Tab } from './components/Sidebar';
import { SecondaryNav, type SecondaryTabItem } from './components/SecondaryNav';
import { ActiveProjectBadge } from './components/ActiveProjectBadge';
import { AccessibilityWidget } from './components/ui/AccessibilityWidget';
import { PartyMode, usePartyMode } from './components/ui/PartyMode';
import { Toaster, toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Management from './pages/Management';
import WorkloadCapacityView from './pages/WorkloadCapacityView';
import Execution from './pages/Execution';
import Bugs from './pages/Bugs';
import Login from './pages/Login';
import Administration from './pages/Administration';
import ChangePassword from './pages/ChangePassword';
import { usePasswordChangeGuard } from './hooks/usePasswordChangeGuard';
import { NotificationProvider } from './contexts/NotificationContext';

/** Desativado para a demo: entra direto no dashboard, sem autenticação. */
const LOGIN_ENABLED: boolean = false;

function AppContent() {
  const { t } = useTranslation();
  const { user, profile, loading: authLoading } = useAuth();
  const { active: partyActive, deactivate: deactivateParty } = usePartyMode();
  const DEFAULT_SECONDARY: Record<Tab, string> = {
    dashboard: 'overview',
    projects: 'portfolio',
    'qa-activities': 'planning',
    planning: 'planning',
    execution: 'execution',
    bugs: 'faults',
    impacts: 'faults',
    'admin-users': 'users',
  };

  const [activeTab, setActiveTab] = useState<Tab>(() => {
    try {
      const saved = localStorage.getItem('nav:activeTab') as Tab | null;
      // Valida que é uma tab conhecida
      const valid: Tab[] = ['dashboard','projects','qa-activities','planning','execution','bugs','impacts','admin-users'];
      return saved && valid.includes(saved) ? saved : 'dashboard';
    } catch { return 'dashboard'; }
  });

  const [secondaryTabByPrimary, setSecondaryTabByPrimary] = useState<Record<Tab, string>>(() => {
    try {
      const saved = localStorage.getItem('nav:secondaryTabs');
      return saved ? { ...DEFAULT_SECONDARY, ...JSON.parse(saved) } : DEFAULT_SECONDARY;
    } catch { return DEFAULT_SECONDARY; }
  });
  const secondaryItemsByPrimary: Record<Tab, SecondaryTabItem[]> = {
    dashboard: [
      { id: 'overview', label: 'Quadro Geral' },
      { id: 'by-front', label: 'Status por Frente' },
      { id: 'evolution', label: 'Evoluções' },
      { id: 'daily-status', label: 'Status do Dia' },
    ],
    projects: [{ id: 'portfolio', label: 'Portfólio' }],
    'qa-activities': [
      { id: 'planning', label: 'Planejamento' },
      { id: 'capacity', label: 'Capacidade' },
      { id: 'execution', label: 'Execução' },
      { id: 'faults', label: 'Controle de Falhas' },
    ],
    planning: [{ id: 'planning', label: 'Planejamento' }],
    execution: [{ id: 'overview', label: 'Execução' }],
    bugs: [{ id: 'overview', label: 'Bugs' }],
    impacts: [{ id: 'overview', label: 'Gestão de Impactos' }],
    'admin-users': [
      { id: 'users', label: 'Usuários' },
      { id: 'clients', label: 'Clientes' },
      { id: 'projects', label: 'Projetos' },
    ],
  };

  const activeSecondaryItems = secondaryItemsByPrimary[activeTab];
  const activeSecondaryTab = secondaryTabByPrimary[activeTab] ?? activeSecondaryItems[0]?.id ?? '';

  const handleSecondaryTabChange = (tabId: string) => {
    setSecondaryTabByPrimary((prev) => {
      const next = { ...prev, [activeTab]: tabId };
      try { localStorage.setItem('nav:secondaryTabs', JSON.stringify(next)); } catch { /* noop */ }
      return next;
    });
  };

  const handlePrimaryTabChange = (nextTab: Tab) => {
    if (nextTab === 'planning' || nextTab === 'execution' || nextTab === 'bugs' || nextTab === 'impacts') {
      const mappedSubTab = nextTab === 'planning' ? 'planning' : nextTab === 'execution' ? 'execution' : 'faults';
      setSecondaryTabByPrimary((prev) => {
        const next = { ...prev, 'qa-activities': mappedSubTab };
        try { localStorage.setItem('nav:secondaryTabs', JSON.stringify(next)); } catch { /* noop */ }
        return next;
      });
      setActiveTab('qa-activities');
      try { localStorage.setItem('nav:activeTab', 'qa-activities'); } catch { /* noop */ }
      return;
    }
    setActiveTab(nextTab);
    try { localStorage.setItem('nav:activeTab', nextTab); } catch { /* noop */ }
  };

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
      toast.error(t('app.access_restricted_admin'));
    }
  }, [activeTab, profile, t]);

  useEffect(() => {
    const operationsTabs: Tab[] = ['qa-activities', 'planning', 'execution', 'bugs'];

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

  if (LOGIN_ENABLED && !user) {
    return <Login />;
  }

  if (LOGIN_ENABLED && needsPasswordChange && user?.email) {
    return <ChangePassword onPasswordChanged={handlePasswordChanged} userEmail={user.email} />;
  }

  return (
    <div className="flex text-text-primary min-h-screen transition-colors duration-300 font-sans selection:bg-blue-500/30">
      <Sidebar activeTab={activeTab} onTabChange={handlePrimaryTabChange} />

      <main className="flex-1 h-screen overflow-hidden flex flex-col relative">
        <div className="relative z-10">
          <SecondaryNav
            items={activeSecondaryItems}
            activeId={activeSecondaryTab}
            onChange={handleSecondaryTabChange}
            rightSlot={activeTab === 'dashboard' || activeTab === 'qa-activities' ? <ActiveProjectBadge /> : undefined}
          />
        </div>

        <div className="relative z-10 flex-1 px-6 pb-6 pt-10 overflow-y-auto">
          {activeTab === 'dashboard' && <Dashboard subTab={activeSecondaryTab} />}
          {activeTab === 'projects' && <Projects />}
          {activeTab === 'qa-activities' && activeSecondaryTab === 'planning' && <Management subTab="overview" />}
          {activeTab === 'qa-activities' && activeSecondaryTab === 'capacity' && <WorkloadCapacityView />}
          {activeTab === 'qa-activities' && activeSecondaryTab === 'execution' && (
            <Execution
              onOpenBugsTab={() => {
                setSecondaryTabByPrimary((prev) => ({ ...prev, 'qa-activities': 'faults' }));
                setActiveTab('qa-activities');
              }}
            />
          )}
          {activeTab === 'qa-activities' && activeSecondaryTab === 'faults' && <Bugs mode="impacts" />}
          {activeTab === 'planning' && <Management subTab="overview" />}
          {activeTab === 'admin-users' && <Administration tab={activeSecondaryTab as 'users' | 'clients' | 'projects'} />}
          {activeTab === 'execution' && (
            <Execution
              onOpenBugsTab={() => {
                setSecondaryTabByPrimary((prev) => ({ ...prev, 'qa-activities': 'faults' }));
                setActiveTab('qa-activities');
              }}
            />
          )}
          {activeTab === 'bugs' && <Bugs mode="impacts" />}
          {activeTab === 'impacts' && <Bugs mode="impacts" />}
        </div>
      </main>

      <AccessibilityWidget />
      <PartyMode active={partyActive} onDeactivate={deactivateParty} />
      <Toaster position="top-right" richColors closeButton duration={4000} />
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
