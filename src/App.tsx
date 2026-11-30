import { useState, useEffect } from 'react';
import { User, UserRole } from './types/accounting';
import { mockDatabaseService } from './services/mockDatabaseService';
import { ThemeProvider } from './context/ThemeContext';
import { SidebarLayout, ActivePage } from './components/layout/SidebarLayout';
import { isDistributorUser } from './components/layout/AppSidebar';
import { LoginPage } from './pages/auth/LoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { CashierDashboardPage } from './pages/cashier/CashierDashboardPage';
import { AccountantDashboardPage } from './pages/accountant/AccountantDashboardPage';
import { ExecutiveDashboardPage } from './pages/owner/ExecutiveDashboardPage';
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
    return localStorage.getItem(AUTH_STORAGE_KEY) === 'true';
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
    if (isDistributorUser(user)) return 'delivery-order-list';
    if (role === 'admin' || role === 'cashier') return 'admin-dashboard';
    if (role === 'accountant') return 'accountant-dashboard';
    return 'executive-dashboard';
  };

  const [activePage, setActivePage] = useState<ActivePage>(() => getDefaultPageForRole(currentUser.role, currentUser));

  const handleLoginSuccess = (user: User) => {
    mockDatabaseService.setCurrentUser(user);
    setCurrentUser(user);
    setIsAuthenticated(true);
    localStorage.setItem(AUTH_STORAGE_KEY, 'true');
    setActivePage(getDefaultPageForRole(user.role, user));
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  const handleRoleChange = (newUser: User) => {
    mockDatabaseService.setCurrentUser(newUser);
    setCurrentUser(newUser);
    setActivePage(getDefaultPageForRole(newUser.role, newUser));
  };

  const renderActivePage = () => {
    switch (activePage) {
      // Role Dashboards (Always at the top of the sidebar)
      case 'admin-dashboard':
        return <AdminDashboardPage currentUser={currentUser} onNavigate={setActivePage} />;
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
      case 'report-pl':
        return (
          <FinancialReportsPage
            initialReport="PL"
            onNavigate={(rep) =>
              setActivePage(
                rep === 'PL'
                  ? 'report-pl'
                  : rep === 'GL'
                  ? 'report-gl'
                  : rep === 'CF'
                  ? 'report-cf'
                  : 'report-sc'
              )
            }
          />
        );
      case 'report-gl':
        return (
          <FinancialReportsPage
            initialReport="GL"
            onNavigate={(rep) =>
              setActivePage(
                rep === 'PL'
                  ? 'report-pl'
                  : rep === 'GL'
                  ? 'report-gl'
                  : rep === 'CF'
                  ? 'report-cf'
                  : 'report-sc'
              )
            }
          />
        );
      case 'report-cf':
        return (
          <FinancialReportsPage
            initialReport="CF"
            onNavigate={(rep) =>
              setActivePage(
                rep === 'PL'
                  ? 'report-pl'
                  : rep === 'GL'
                  ? 'report-gl'
                  : rep === 'CF'
                  ? 'report-cf'
                  : 'report-sc'
              )
            }
          />
        );
      case 'report-sc':
        return (
          <FinancialReportsPage
            initialReport="SC"
            onNavigate={(rep) =>
              setActivePage(
                rep === 'PL'
                  ? 'report-pl'
                  : rep === 'GL'
                  ? 'report-gl'
                  : rep === 'CF'
                  ? 'report-cf'
                  : 'report-sc'
              )
            }
          />
        );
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
