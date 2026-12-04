import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Home,
  FileText,
  Store,
  Wallet,
  Settings,
  Clock,
  Layers,
  Sun,
  Moon,
  Truck,
} from 'lucide-react';
import { User, UserRole } from '../../types/accounting';
import { useTheme } from '../../context/ThemeContext';
import { AppSidebar, ActivePage, isDistributorUser } from './AppSidebar';
import { SettingsModal } from '../settings/SettingsModal';

export { type ActivePage } from './AppSidebar';

interface SidebarLayoutProps {
  currentUser: User;
  onRoleChange: (user: User) => void;
  onLogout?: () => void;
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  children: React.ReactNode;
}

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  currentUser,
  onRoleChange,
  onLogout,
  activePage,
  onNavigate,
  children,
}) => {
  const { theme, toggleTheme } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Keyboard shortcut: Ctrl + B to toggle sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSidebarCollapsed((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  // Determine home dashboard page according to role
  const getHomeDashboard = (role: UserRole): ActivePage => {
    if (role === 'distribusi' || isDistributorUser(currentUser)) return 'distributor-dashboard';
    if (role === 'admin' || role === 'cashier') return 'admin-dashboard';
    if (role === 'accountant') return 'accountant-dashboard';
    return 'executive-dashboard';
  };

  const homePage = getHomeDashboard(currentUser.role);

  // Mobile Bottom Navigation Bar Items (matching reference: curved pill bar with raised center button)
  const isHomeActive =
    activePage === 'executive-dashboard' ||
    activePage === 'admin-dashboard' ||
    activePage === 'cashier-dashboard' ||
    activePage === 'accountant-dashboard' ||
    activePage === 'salary-settings';

  const isDocActive =
    activePage === 'invoices-delivery' ||
    activePage === 'invoice-list' ||
    activePage === 'delivery-order-list';

  const isFinanceActive =
    activePage === 'financial-reports' ||
    activePage === 'report-gj' ||
    activePage === 'report-gl' ||
    activePage === 'report-pl' ||
    activePage === 'report-bs' ||
    activePage === 'report-cf' ||
    activePage === 'report-sc' ||
    activePage === 'payroll-management' ||
    activePage === 'debts-settlement';

  const isOperationalActive =
    activePage === 'pos-terminal' ||
    activePage === 'products-management' ||
    activePage === 'purchase-receive' ||
    activePage === 'purchase-adjustment' ||
    activePage === 'quick-expense';

  return (
    <div className="flex h-screen overflow-hidden bg-[#F0F2F5] dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-sans p-0 sm:p-4 gap-0 sm:gap-4 select-none transition-colors duration-200">
      {/* 1. Desktop / Tablet Sidebar (Hidden completely on mobile screens) */}
      <div className="hidden md:block h-full">
        <AppSidebar
          currentUser={currentUser}
          activePage={activePage}
          onNavigate={onNavigate}
          onRoleChange={onRoleChange}
          onLogout={onLogout}
          onOpenSettings={() => setSettingsOpen(true)}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      </div>

      {/* 2. Main White Container */}
      <div className="flex-1 flex flex-col min-w-0 h-full bg-[#FAFCFD] dark:bg-zinc-900 rounded-none sm:rounded-[32px] border-0 sm:border border-slate-200/80 dark:border-zinc-800 shadow-none sm:shadow-sm overflow-hidden relative transition-colors duration-200">
        {/* Top Navbar */}
        <header className="h-16 px-4 sm:px-8 flex items-center justify-between shrink-0 border-b border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 sm:bg-transparent z-10">
          {/* Breadcrumb / Left area */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {currentUser.role}
            </span>
            <span className="text-slate-300 dark:text-zinc-700">&bull;</span>
            <span className="text-xs font-bold text-slate-700 dark:text-zinc-200">
              {currentUser.name}
            </span>
          </div>

          {/* Right Status, Theme Toggle & Profile Avatar */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-300 font-medium px-3 py-1.5 rounded-full bg-white dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{todayFormatted}</span>
            </div>

            {/* Light / Dark Mode Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-white dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-700 text-xs font-semibold shadow-2xs cursor-pointer transition-colors"
              title={theme === 'dark' ? 'Aktifkan Mode Terang (Light)' : 'Aktifkan Mode Gelap (Dark)'}
              aria-label="Toggle Light/Dark Mode"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            {/* Profile Avatar Pill: Pada desktop klik untuk toggle sidebar, pada mobile buka modal pengaturan */}
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 768) {
                  setSettingsOpen(true);
                } else {
                  setSidebarCollapsed(!sidebarCollapsed);
                }
              }}
              className="w-9 h-9 rounded-full bg-lime-400 hover:bg-lime-500 text-lime-950 font-black flex items-center justify-center text-xs shadow-xs cursor-pointer transition-transform active:scale-95"
              title={`${currentUser.name} (${currentUser.role})`}
            >
              {currentUser.name.charAt(0)}
            </button>
          </div>
        </header>

        {/* Page Content Viewport (Extra bottom padding on mobile for floating bar) */}
        <main
          key={activePage}
          className="flex-1 overflow-y-auto p-4 pb-28 sm:p-7 sm:pb-7 transition-colors duration-200 page-enter"
        >
          {children}
        </main>

        {/* ===================================================================
            3. MOBILE FLOATING BOTTOM NAVIGATION BAR (Persis seperti referensi)
            Hanya tampil di layar ponsel (md:hidden)
           =================================================================== */}
        <div className="md:hidden fixed bottom-3 left-4 right-4 z-40">
          {isDistributorUser(currentUser) ? (
            <nav className="bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-2xl rounded-full px-3 py-1.5 grid grid-cols-4 items-center">
              {/* 1. Dashboard */}
              <button
                type="button"
                onClick={() => onNavigate(homePage)}
                className="flex flex-col items-center justify-center py-1 px-1 cursor-pointer transition-all"
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                    activePage === 'distributor-dashboard' ? 'bg-lime-400 text-lime-950 font-bold shadow-xs' : 'text-slate-400'
                  }`}
                >
                  <Home className="w-4 h-4" />
                </div>
                <span
                  className={`text-[10px] mt-0.5 ${
                    activePage === 'distributor-dashboard' ? 'text-slate-900 font-extrabold' : 'text-slate-400 font-medium'
                  }`}
                >
                  Dashboard
                </span>
              </button>

              {/* 2. Pengiriman (Status Sampai & Report Returan) */}
              <button
                type="button"
                onClick={() => onNavigate('delivery-order-list')}
                className="flex flex-col items-center justify-center py-1 px-1 cursor-pointer transition-all"
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                    isDocActive ? 'bg-lime-400 text-lime-950 font-bold shadow-xs' : 'text-slate-400'
                  }`}
                >
                  <Truck className="w-4 h-4" />
                </div>
                <span
                  className={`text-[10px] mt-0.5 ${
                    isDocActive ? 'text-slate-900 font-extrabold' : 'text-slate-400 font-medium'
                  }`}
                >
                  Pengiriman
                </span>
              </button>

              {/* 3. Absen */}
              <button
                type="button"
                onClick={() => onNavigate('attendance-kiosk')}
                className="flex flex-col items-center justify-center py-1 px-1 cursor-pointer transition-all"
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                    activePage === 'attendance-kiosk' ? 'bg-lime-400 text-lime-950 font-bold shadow-xs' : 'text-slate-400'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                </div>
                <span
                  className={`text-[10px] mt-0.5 ${
                    activePage === 'attendance-kiosk' ? 'text-slate-900 font-extrabold' : 'text-slate-400 font-medium'
                  }`}
                >
                  Absen
                </span>
              </button>

              {/* 4. Pengaturan */}
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex flex-col items-center justify-center py-1 px-1 cursor-pointer transition-all"
              >
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800">
                  <Settings className="w-4 h-4" />
                </div>
                <span className="text-[10px] mt-0.5 text-slate-400 font-medium">
                  Pengaturan
                </span>
              </button>
            </nav>
          ) : (
            <nav className="bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-2xl rounded-full px-3 py-1.5 flex items-center justify-around relative">
            {/* Tab 1: Beranda / Dashboard */}
            <button
              type="button"
              onClick={() => onNavigate(homePage)}
              className="flex flex-col items-center justify-center py-1 px-2 cursor-pointer transition-all"
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                  isHomeActive ? 'bg-lime-400 text-lime-950 font-bold shadow-xs' : 'text-slate-400'
                }`}
              >
                <Home className="w-4 h-4" />
              </div>
              <span
                className={`text-[10px] mt-0.5 ${
                  isHomeActive ? 'text-slate-900 font-extrabold' : 'text-slate-400 font-medium'
                }`}
              >
                Beranda
              </span>
            </button>

            {/* Tab 2: Dokumen (Surat Jalan untuk Admin/Distribusi, Faktur untuk Akuntan) */}
            <button
              type="button"
              onClick={() => {
                if (currentUser.role === 'admin' || currentUser.role === 'cashier' || currentUser.role === 'distribusi') {
                  onNavigate('delivery-order-list');
                } else if (currentUser.role === 'accountant') {
                  onNavigate('invoice-list');
                } else {
                  onNavigate('invoices-delivery');
                }
              }}
              className="flex flex-col items-center justify-center py-1 px-2 cursor-pointer transition-all"
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                  isDocActive ? 'bg-lime-400 text-lime-950 font-bold shadow-xs' : 'text-slate-400'
                }`}
              >
                <FileText className="w-4 h-4" />
              </div>
              <span
                className={`text-[10px] mt-0.5 ${
                  isDocActive ? 'text-slate-900 font-extrabold' : 'text-slate-400 font-medium'
                }`}
              >
                {currentUser.role === 'admin' || currentUser.role === 'cashier' || currentUser.role === 'distribusi'
                  ? 'Surat Jalan'
                  : currentUser.role === 'accountant'
                    ? 'Faktur'
                    : 'Faktur & SJ'}
              </span>
            </button>

            {/* Tab 3: Raised Center Button (Aksi Utama sesuai Role) */}
            <button
              type="button"
              onClick={() => {
                if (isDistributorUser(currentUser)) {
                  onNavigate('delivery-order-list');
                } else if (currentUser.role === 'admin' || currentUser.role === 'cashier') {
                  onNavigate('purchase-receive');
                } else if (currentUser.role === 'accountant') {
                  onNavigate('verification-queue');
                } else {
                  onNavigate('financial-reports');
                }
              }}
              className="relative -top-3 w-12 h-12 rounded-full bg-slate-900 text-lime-400 border-4 border-[#F0F2F5] shadow-lg flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              title="Aksi Cepat"
            >
              <Store className="w-5 h-5 text-lime-400" />
            </button>

            {/* Tab 4: Stok / Kas Keluar / Keuangan */}
            <button
              type="button"
              onClick={() => {
                if (isDistributorUser(currentUser)) {
                  onNavigate('attendance-kiosk');
                } else if (currentUser.role === 'admin' || currentUser.role === 'cashier') {
                  onNavigate('products-management');
                } else if (currentUser.role === 'accountant') {
                  onNavigate('quick-expense');
                } else {
                  onNavigate('financial-reports');
                }
              }}
              className="flex flex-col items-center justify-center py-1 px-2 cursor-pointer transition-all"
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                  isFinanceActive || isOperationalActive
                    ? 'bg-lime-400 text-lime-950 font-bold shadow-xs'
                    : 'text-slate-400'
                }`}
              >
                <Wallet className="w-4 h-4" />
              </div>
              <span
                className={`text-[10px] mt-0.5 ${
                  isFinanceActive || isOperationalActive
                    ? 'text-slate-900 font-extrabold'
                    : 'text-slate-400 font-medium'
                }`}
              >
                Keuangan
              </span>
            </button>

            {/* Tab 5: Profil / Pengaturan */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="flex flex-col items-center justify-center py-1 px-2 cursor-pointer transition-all"
            >
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800">
                <Settings className="w-4 h-4" />
              </div>
              <span className="text-[10px] mt-0.5 text-slate-400 font-medium">
                Akun
              </span>
            </button>
          </nav>
          )}
        </div>
      </div>

      {/* Security & Settings Modal */}
      <SettingsModal
        currentUser={currentUser}
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onUserUpdated={onRoleChange}
      />
    </div>
  );
};
