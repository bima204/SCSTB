import { useState, useEffect } from 'react';
import { User, UserRole } from './types/accounting';
import { mockDatabaseService } from './services/mockDatabaseService';
import { ThemeProvider } from './context/ThemeContext';
import { SidebarLayout, ActivePage } from './components/layout/SidebarLayout';
import { isDistributorUser } from './components/layout/AppSidebar';
import { LoginPage } from './pages/auth/LoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { DistributorDashboardPage } from './pages/distributor/DistributorDashboardPage';
import { CashierDashboardPage } from './pages/cashier/CashierDashboardPage';
import { AccountantDashboardPage } from './pages/accountant/AccountantDashboardPage';
import { ExecutiveDashboardPage } from './pages/owner/ExecutiveDashboardPage';
import { SalarySettingsPage } from './pages/owner/SalarySettingsPage';
import { PurchaseReceivePage } from './pages/admin/PurchaseReceivePage';
import { ProductsManagementPage } from './pages/admin/ProductsManagementPage';
import { PosTerminalPage } from './pages/cashier/PosTerminalPage';
import { QuickExpensePage } from './pages/cashier/QuickExpensePage';
import { AttendanceKioskPage } from './pages/cashier/AttendanceKioskPage';
import { VerificationQueuePage } from './pages/accountant/VerificationQueuePage';
import { FinancialReportsPage } from './pages/accountant/FinancialReportsPage';
import { PayrollManagementPage } from './pages/accountant/PayrollManagementPage';
import { InvoicesAndDeliveryPage } from './pages/documents/InvoicesAndDeliveryPage';

const AUTH_STORAGE_KEY = 'SIMAK_IS_AUTHENTICATED';

export function App() {
  const [currentUser, setCurrentUser] = useState<User>(() => mockDatabaseService.getCurrentUser());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return sessionStorage.getItem(AUTH_STORAGE_KEY) === 'true';
  });
  const [isSynced, setIsSynced] = useState<boolean>(false);

  // Sinkronkan data saat aplikasi dimuat dari database server MySQL
  useEffect(() => {
    mockDatabaseService.syncWithDatabase().then((connected) => {
      if (connected) {
        setCurrentUser(mockDatabaseService.getCurrentUser());
        console.log('Sinkronisasi SIMAK ERP dengan MySQL Database berhasil.');
      }
      setIsSynced(true);
    });
  }, []);

  const getDefaultPageForRole = (role: UserRole, user?: User): ActivePage => {
    if (role === 'distribusi' || isDistributorUser(user)) return 'distributor-dashboard';
    if (role === 'admin' || role === 'cashier') return 'admin-dashboard';
    if (role === 'accountant') return 'accountant-dashboard';
    return 'executive-dashboard';
  };

  const [activePage, setActivePage] = useState<ActivePage>(() => getDefaultPageForRole(currentUser.role, currentUser));

  const handleLoginSuccess = (user: User) => {
    mockDatabaseService.setCurrentUser(user);
    setCurrentUser(user);
    setIsAuthenticated(true);
    sessionStorage.setItem(AUTH_STORAGE_KEY, 'true');
    setActivePage(getDefaultPageForRole(user.role, user));
    mockDatabaseService.syncWithDatabase().catch(() => {});
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  const handleRoleChange = (newUser: User) => {
    mockDatabaseService.setCurrentUser(newUser);
    setCurrentUser(newUser);
    setActivePage(getDefaultPageForRole(newUser.role, newUser));
    mockDatabaseService.syncWithDatabase().catch(() => {});
  };

  const renderActivePage = () => {
    switch (activePage) {
      // Role Dashboards (Always at the top of the sidebar)
      case 'admin-dashboard':
        return <AdminDashboardPage currentUser={currentUser} onNavigate={setActivePage} />;
      case 'distributor-dashboard':
        return <DistributorDashboardPage currentUser={currentUser} onNavigate={setActivePage} />;
      case 'cashier-dashboard':
        return <CashierDashboardPage currentUser={currentUser} onNavigate={setActivePage} />;
      case 'accountant-dashboard':
        return <AccountantDashboardPage currentUser={currentUser} onNavigate={setActivePage} />;
      case 'executive-dashboard':
        return <ExecutiveDashboardPage />;

      // Operational Pages
      case 'products-management':
        return <ProductsManagementPage currentUser={currentUser} />;
      case 'purchase-receive':
        return (
          <PurchaseReceivePage
            currentUser={currentUser}
            initialTab="purchase"
            onNavigateTab={(tab) =>
              setActivePage(tab === 'purchase' ? 'purchase-receive' : 'purchase-adjustment')
            }
          />
        );
      case 'purchase-adjustment':
        return (
          <PurchaseReceivePage
            currentUser={currentUser}
            initialTab="adjustment"
            onNavigateTab={(tab) =>
              setActivePage(tab === 'purchase' ? 'purchase-receive' : 'purchase-adjustment')
            }
          />
        );
      case 'pos-terminal':
        return <PosTerminalPage currentUser={currentUser} />;
      case 'invoices-delivery':
      case 'invoice-list':
        return <InvoicesAndDeliveryPage currentUser={currentUser} initialTab="invoices" />;
      case 'delivery-order-list':
        return <InvoicesAndDeliveryPage currentUser={currentUser} initialTab="deliveries" />;
      case 'quick-expense':
        return <QuickExpensePage currentUser={currentUser} />;
      case 'attendance-kiosk':
        return <AttendanceKioskPage currentUser={currentUser} />;
      case 'verification-queue':
        return <VerificationQueuePage currentUser={currentUser} />;
      case 'financial-reports':
      case 'report-gj':
      case 'report-gl':
      case 'report-pl':
      case 'report-bs':
      case 'report-cf':
      case 'report-sc': {
        const initialRep =
          activePage === 'report-gj'
            ? 'GJ'
            : activePage === 'report-gl'
              ? 'GL'
              : activePage === 'report-bs'
                ? 'BS'
                : activePage === 'report-cf'
                  ? 'CF'
                  : activePage === 'report-sc'
                    ? 'SC'
                    : 'PL';
        return (
          <FinancialReportsPage
            initialReport={initialRep}
            onNavigate={(rep) =>
              setActivePage(
                rep === 'GJ'
                  ? 'report-gj'
                  : rep === 'GL'
                    ? 'report-gl'
                    : rep === 'PL'
                      ? 'report-pl'
                      : rep === 'BS'
                        ? 'report-bs'
                        : rep === 'CF'
                          ? 'report-cf'
                          : 'report-sc'
              )
            }
          />
        );
      }
      case 'payroll-management':
        return (
          <PayrollManagementPage
            currentUser={currentUser}
            initialTab="payroll"
            onNavigateTab={(tab) =>
              setActivePage(tab === 'payroll' ? 'payroll-management' : 'debts-settlement')
            }
          />
        );
      case 'debts-settlement':
        return (
          <PayrollManagementPage
            currentUser={currentUser}
            initialTab="debts"
            onNavigateTab={(tab) =>
              setActivePage(tab === 'payroll' ? 'payroll-management' : 'debts-settlement')
            }
          />
        );
      case 'salary-settings':
        return currentUser.role === 'owner' ? <SalarySettingsPage /> : <ExecutiveDashboardPage />;
      default:
        return <ExecutiveDashboardPage />;
    }
  };

  return (
    <ThemeProvider>
      {!isSynced ? (
        <div className="min-h-screen bg-[#F0F2F5] flex items-center justify-center text-xs font-semibold text-slate-500">
          Menghubungkan ke database MySQL...
        </div>
      ) : !isAuthenticated ? (
        <LoginPage onLoginSuccess={handleLoginSuccess} />
      ) : (
        <SidebarLayout
          currentUser={currentUser}
          onRoleChange={handleRoleChange}
          onLogout={handleLogout}
          activePage={activePage}
          onNavigate={setActivePage}
        >
          {renderActivePage()}
        </SidebarLayout>
      )}
    </ThemeProvider>
  );
}

export default App;
