import React, { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Store,
  Receipt,
  Clock,
  CheckSquare,
  FileSpreadsheet,
  Wallet,
  BarChart3,
  RotateCcw,
  LogOut,
  X,
  Settings,
  ChevronDown,
  ChevronRight,
  FileText,
  PanelLeftClose,
  PanelLeft,
  BadgeDollarSign,
} from 'lucide-react';
import { User, UserRole } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';

export type ActivePage =
  | 'admin-dashboard'
  | 'distributor-dashboard'
  | 'cashier-dashboard'
  | 'accountant-dashboard'
  | 'executive-dashboard'
  | 'products-management'
  | 'purchase-receive'
  | 'purchase-adjustment'
  | 'pos-terminal'
  | 'invoices-delivery'
  | 'invoice-list'
  | 'delivery-order-list'
  | 'quick-expense'
  | 'attendance-kiosk'
  | 'verification-queue'
  | 'financial-reports'
  | 'report-gj'
  | 'report-gl'
  | 'report-pl'
  | 'report-bs'
  | 'report-cf'
  | 'report-sc'
  | 'payroll-management'
  | 'debts-settlement'
  | 'salary-settings';

export interface SubNavItemConfig {
  id: ActivePage;
  label: string;
}

export interface NavItemConfig {
  id: ActivePage;
  label: string;
  icon: React.ElementType;
  roles: UserRole[];
  section?: string;
  children?: SubNavItemConfig[];
}

export const isDistributorUser = (user?: User | null): boolean => {
  if (!user) return false;
  if (user.role === 'distribusi') return true;
  if (user.role !== 'admin') return false;
  return (
    user.id === 'usr-admin-2' ||
    /sodik|distribusi/i.test(user.name) ||
    /sodik/i.test(user.email)
  );
};

export const getNavItemsForRole = (role: UserRole, user?: User | null): NavItemConfig[] => {
  const financialReportsChildren: SubNavItemConfig[] = [
    { id: 'report-gj', label: 'Jurnal Umum' },
    { id: 'report-gl', label: 'Buku Besar' },
    { id: 'report-pl', label: 'Laba Rugi' },
    { id: 'report-bs', label: 'Neraca' },
    { id: 'report-cf', label: 'Arus Kas' },
    { id: 'report-sc', label: 'Kartu Stok' },
  ];

  const payrollChildren: SubNavItemConfig[] = [
    { id: 'payroll-management', label: 'Penggajian Karyawan' },
    { id: 'debts-settlement', label: 'Pelunasan Utang Pemasok' },
  ];

  const purchaseChildren: SubNavItemConfig[] = [
    { id: 'purchase-receive', label: 'Penerimaan Pembelian PO' },
    { id: 'purchase-adjustment', label: 'Penyesuaian Stok Rusak' },
  ];

  const invoiceChildren: SubNavItemConfig[] = [
    { id: 'invoice-list', label: 'Faktur Penjualan (Invoice)' },
    { id: 'delivery-order-list', label: 'Surat Jalan Pengiriman (DO)' },
  ];

  switch (role) {
    case 'distribusi':
      return [
        {
          id: 'distributor-dashboard',
          label: 'Dashboard Distribusi',
          icon: LayoutDashboard,
          roles: ['distribusi'],
        },
        {
          id: 'delivery-order-list',
          label: 'Surat Jalan Pengiriman (SJ)',
          icon: FileText,
          roles: ['distribusi'],
        },
        {
          id: 'attendance-kiosk',
          label: 'Presensi Kehadiran',
          icon: Clock,
          roles: ['distribusi'],
        },
      ];
    case 'admin':
    case 'cashier':
      if (isDistributorUser(user)) {
        return [
          {
            id: 'distributor-dashboard',
            label: 'Dashboard Distribusi',
            icon: LayoutDashboard,
            roles: ['admin', 'cashier'],
          },
          {
            id: 'delivery-order-list',
            label: 'Surat Jalan Pengiriman (SJ)',
            icon: FileText,
            roles: ['admin', 'cashier'],
          },
          {
            id: 'attendance-kiosk',
            label: 'Presensi Kehadiran',
            icon: Clock,
            roles: ['admin', 'cashier'],
          },
        ];
      }
      return [
        {
          id: 'admin-dashboard',
          label: 'Dashboard Gudang',
          icon: LayoutDashboard,
          roles: ['admin', 'cashier'],
        },
        {
          id: 'pos-terminal',
          label: 'Katalog Produk',
          icon: Store,
          roles: ['admin', 'cashier'],
        },
        {
          id: 'products-management',
          label: 'Master Data Barang',
          icon: ShoppingBag,
          roles: ['admin', 'cashier'],
        },
        {
          id: 'purchase-receive',
          label: 'Penerimaan & Stok',
          icon: RotateCcw,
          roles: ['admin', 'cashier'],
          children: purchaseChildren,
        },
        {
          id: 'delivery-order-list',
          label: 'Surat Jalan (SJ)',
          icon: FileText,
          roles: ['admin', 'cashier'],
        },
        {
          id: 'attendance-kiosk',
          label: 'Presensi Kehadiran',
          icon: Clock,
          roles: ['admin', 'cashier'],
        },
      ];

    case 'accountant':
      return [
        {
          id: 'accountant-dashboard',
          label: 'Dashboard Akuntan',
          icon: LayoutDashboard,
          roles: ['accountant'],
        },
        {
          id: 'products-management',
          label: 'Harga Jual & Barang',
          icon: Store,
          roles: ['accountant'],
        },
        {
          id: 'invoice-list',
          label: 'Faktur & Invoice',
          icon: FileText,
          roles: ['accountant'],
        },
        {
          id: 'quick-expense',
          label: 'Kas Keluar Cepat',
          icon: Receipt,
          roles: ['accountant'],
        },
        {
          id: 'verification-queue',
          label: 'Antrean Verifikasi & Foto',
          icon: CheckSquare,
          roles: ['accountant'],
        },
        {
          id: 'financial-reports',
          label: 'Laporan Keuangan & GL',
          icon: FileSpreadsheet,
          roles: ['accountant'],
          children: financialReportsChildren,
        },
        {
          id: 'payroll-management',
          label: 'Hutang & Penggajian',
          icon: Wallet,
          roles: ['accountant'],
          children: payrollChildren,
        },
        {
          id: 'attendance-kiosk',
          label: 'Presensi Kehadiran',
          icon: Clock,
          roles: ['accountant'],
        },
      ];

    case 'owner':
    default:
      return [
        {
          id: 'executive-dashboard',
          label: 'Executive Dashboard',
          icon: BarChart3,
          roles: ['owner'],
          section: 'Fitur Khusus Owner',
        },
        {
          id: 'salary-settings',
          label: 'Penetapan Gaji',
          icon: BadgeDollarSign,
          roles: ['owner'],
          section: 'Fitur Khusus Owner',
        },
        {
          id: 'invoices-delivery',
          label: 'Faktur & Surat Jalan',
          icon: FileText,
          roles: ['owner'],
          section: 'Fitur Akuntan & Keuangan',
          children: invoiceChildren,
        },
        {
          id: 'financial-reports',
          label: 'Laporan Keuangan & GL',
          icon: FileSpreadsheet,
          roles: ['owner'],
          section: 'Fitur Akuntan & Keuangan',
          children: financialReportsChildren,
        },
        {
          id: 'verification-queue',
          label: 'Antrean Verifikasi',
          icon: CheckSquare,
          roles: ['owner'],
          section: 'Fitur Akuntan & Keuangan',
        },
        {
          id: 'payroll-management',
          label: 'Hutang & Penggajian',
          icon: Wallet,
          roles: ['owner'],
          section: 'Fitur Akuntan & Keuangan',
          children: payrollChildren,
        },
        {
          id: 'quick-expense',
          label: 'Kas Keluar (Monitoring)',
          icon: Receipt,
          roles: ['owner'],
          section: 'Fitur Akuntan & Keuangan',
        },
        {
          id: 'products-management',
          label: 'Master Data Barang',
          icon: Store,
          roles: ['owner'],
          section: 'Fitur Umum & Operasional',
        },
        {
          id: 'pos-terminal',
          label: 'POS Kasir (Monitoring)',
          icon: Store,
          roles: ['owner'],
          section: 'Fitur Umum & Operasional',
        },
        {
          id: 'purchase-receive',
          label: 'Penerimaan Stok (Monitoring)',
          icon: ShoppingBag,
          roles: ['owner'],
          section: 'Fitur Umum & Operasional',
          children: purchaseChildren,
        },
        {
          id: 'attendance-kiosk',
          label: 'Presensi Kehadiran Karyawan',
          icon: Clock,
          roles: ['owner'],
          section: 'Fitur Umum & Operasional',
        },
      ];
  }
};

export interface AppSidebarProps {
  currentUser: User;
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  onRoleChange?: (user: User) => void;
  onLogout?: () => void;
  onOpenSettings?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  currentUser,
  activePage,
  onNavigate,
  onRoleChange,
  onLogout,
  onOpenSettings,
  collapsed = true,
  onToggleCollapse,
  mobileOpen = false,
  onMobileClose,
}) => {
  const visibleNavs = getNavItemsForRole(currentUser.role, currentUser);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [expandedNavs, setExpandedNavs] = useState<Record<string, boolean>>({
    'invoices-delivery': true,
    'financial-reports': true,
    'payroll-management': true,
    'purchase-receive': true,
  });

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedNavs((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleItemClick = (item: NavItemConfig) => {
    if (item.children && item.children.length > 0 && !collapsed) {
      // Toggle expansion if has children
      setExpandedNavs((prev) => ({
        ...prev,
        [item.id]: !prev[item.id],
      }));
    }
    onNavigate(item.id);
    if (onMobileClose) {
      onMobileClose();
    }
  };

  const handleSubItemClick = (childId: ActivePage, e: React.MouseEvent) => {
    e.stopPropagation();
    onNavigate(childId);
    if (onMobileClose) {
      onMobileClose();
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          onClick={onMobileClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 md:hidden transition-opacity duration-200"
          aria-hidden="true"
        />
      )}

      <aside
        className={`${
          collapsed ? 'w-20' : 'w-72'
        } h-full bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 flex flex-col justify-between shrink-0 transition-all duration-300 ease-in-out select-none rounded-[28px] border border-slate-200/80 dark:border-zinc-800 shadow-md z-50 fixed md:sticky top-0 p-3.5 overflow-hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Top Brand Header */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-zinc-800 shrink-0">
            <div className="flex items-center gap-3 overflow-hidden">
              <button
                type="button"
                onClick={onToggleCollapse}
                className="w-11 h-11 rounded-2xl overflow-hidden shadow-xs shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                title="Klik untuk Lebarkan / Ciutkan Sidebar (Ctrl + B)"
              >
                <img
                  src="/app-logo.svg"
                  alt="Logo SCS Banjarnegara"
                  className="w-full h-full object-cover"
                />
              </button>
              {!collapsed && (
                <div className="min-w-0 transition-opacity duration-200">
                  <div className="font-bold text-sm tracking-tight text-slate-900 dark:text-zinc-100 truncate">
                    SCS Banjarnegara
                  </div>
                  <div className="text-[10px] text-lime-700 dark:text-lime-400 font-semibold tracking-wide uppercase truncate">
                    Enterprise ERP
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Navigation Items */}
          <div className="w-full flex-1 overflow-y-auto min-h-0 space-y-1.5 py-1 pr-0.5 custom-scrollbar">
            {visibleNavs.map((item, idx) => {
              const Icon = item.icon;
              const hasChildren = item.children && item.children.length > 0;
              const isChildActive =
                hasChildren && item.children?.some((child) => child.id === activePage);
              const isActive = activePage === item.id || isChildActive;
              const isExpanded = Boolean(expandedNavs[item.id]);
              const showSectionHeader =
                Boolean(item.section) &&
                (idx === 0 || visibleNavs[idx - 1].section !== item.section);

              return (
                <div key={item.id} className="w-full">
                  {showSectionHeader &&
                    (!collapsed ? (
                      <div
                        className={`px-3 pb-1 flex items-center gap-2 ${
                          idx === 0 ? 'pt-0.5' : 'pt-3 mt-1.5 border-t border-slate-100 dark:border-zinc-800'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 truncate">
                          {item.section}
                        </span>
                      </div>
                    ) : (
                      idx > 0 && (
                        <div className="my-2 mx-2 border-t border-slate-200 dark:border-zinc-800" />
                      )
                    ))}
                  <button
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`w-full rounded-2xl flex items-center transition-all duration-150 cursor-pointer group ${
                      collapsed ? 'h-11 justify-center' : 'h-11 px-3 justify-between'
                    } ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                    title={collapsed ? item.label : undefined}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-lime-400' : 'text-slate-500 group-hover:text-slate-800'}`} />
                      {!collapsed && (
                        <span className={`text-xs font-semibold truncate ${isActive ? 'text-white' : 'text-slate-700'}`}>
                          {item.label}
                        </span>
                      )}
                    </div>

                    {!collapsed && hasChildren && (
                      <div
                        onClick={(e) => toggleExpand(item.id, e)}
                        className={`p-1 rounded-md hover:bg-black/10 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                      >
                        <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                      </div>
                    )}
                  </button>

                  {/* Sub Modul / Anak Modul (Hanya tampil saat sidebar melebar) */}
                  {!collapsed && hasChildren && isExpanded && (
                    <div className="mt-1 ml-5 pl-3 border-l-2 border-slate-200 space-y-1 py-1">
                      {item.children?.map((child) => {
                        const isSubActive = activePage === child.id;
                        return (
                          <button
                            key={child.id}
                            type="button"
                            onClick={(e) => handleSubItemClick(child.id, e)}
                            className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer flex items-center gap-2 ${
                              isSubActive
                                ? 'bg-lime-400 text-lime-950 font-bold shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${isSubActive ? 'bg-lime-950' : 'bg-slate-300'}`} />
                            <span className="truncate">{child.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Section: User Info, Shortcut Hint, Settings, Logout */}
        <div className="pt-3 border-t border-slate-100 shrink-0">
          {!collapsed ? (
            <div className="space-y-3">
              {/* Active User Card */}
              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-lime-700 font-bold uppercase tracking-wider">
                    {currentUser.role}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                    title="Pengaturan"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  {onLogout && (
                    <button
                      type="button"
                      onClick={onLogout}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Logout"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={onOpenSettings}
                className="w-10 h-10 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                title="Pengaturan"
              >
                <Settings className="w-5 h-5" />
              </button>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-10 h-10 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
