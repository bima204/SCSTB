import React, { useState, useEffect } from 'react';
import {
  KeyRound,
  X,
  Eye,
  EyeOff,
  Users,
  UserPlus,
  Trash2,
  Edit,
  ArrowRightLeft,
  ShieldCheck,
  PenTool,
  Upload,
} from 'lucide-react';
import { User, UserRole } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RupiahInput } from '../common/RupiahInput';
import { PopupAlertModal } from '../common/PopupAlertModal';

interface SettingsModalProps {
  currentUser: User;
  isOpen: boolean;
  onClose: () => void;
  onUserUpdated?: (updatedUser: User) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  currentUser,
  isOpen,
  onClose,
  onUserUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'pin' | 'signature' | 'switch' | 'admin-users'>(
    currentUser.role === 'owner' ? 'switch' : 'pin'
  );

  const [allUsers, setAllUsers] = useState<User[]>(() => mockDatabaseService.getUsers());
  const [signaturePreview, setSignaturePreview] = useState<string>(currentUser.signature_url || '');

  useEffect(() => {
    if (isOpen) {
      setAllUsers(mockDatabaseService.getUsers());
      setSignaturePreview(currentUser.signature_url || '');
      if (currentUser.role !== 'owner' && activeTab !== 'pin' && activeTab !== 'signature') {
        setActiveTab('pin');
      }
    }
  }, [isOpen, currentUser.role, currentUser.signature_url, activeTab]);

  // PIN Form State
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // Admin Add/Edit User Form State
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('admin');
  const [formPin, setFormPin] = useState('123456');
  const [formWage, setFormWage] = useState<number>(100000);

  // Owner Inline Edit State
  const [renamingUserId, setRenamingUserId] = useState<string | null>(null);
  const [renamedName, setRenamedName] = useState<string>('');
  const [renamedEmail, setRenamedEmail] = useState<string>('');
  const [renamedPin, setRenamedPin] = useState<string>('');

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 420;
        const maxH = 160;
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          setSignaturePreview(canvas.toDataURL('image/png'));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSignature = () => {
    const updated = mockDatabaseService.updateUser(currentUser.id, {
      signature_url: signaturePreview || undefined,
    });
    if (updated) {
      setAllUsers(mockDatabaseService.getUsers());
      onUserUpdated?.(updated);
      setFeedback({
        type: 'success',
        message: signaturePreview
          ? `Tanda tangan ${currentUser.name} berhasil disimpan ke MySQL dan otomatis dipakai di dokumen cetak.`
          : `Tanda tangan ${currentUser.name} berhasil dihapus.`,
      });
    }
  };

  if (!isOpen) return null;

  // 1. PIN Submit
  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!currentPin) {
      setFeedback({ type: 'error', message: 'Masukkan PIN lama Anda.' });
      return;
    }

    if (newPin.trim().length < 4 || newPin.trim().length > 32) {
      setFeedback({ type: 'error', message: 'PIN baru harus terdiri dari 4–32 karakter.' });
      return;
    }

    if (newPin !== confirmPin) {
      setFeedback({ type: 'error', message: 'Konfirmasi PIN baru tidak cocok.' });
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const res = mockDatabaseService.updateUserPin(currentUser.id, currentPin, newPin);
      setLoading(false);
      if (res.success) {
        setFeedback({ type: 'success', message: res.message });
        const updated = { ...currentUser, pin_code: newPin };
        if (onUserUpdated) onUserUpdated(updated);
        setCurrentPin('');
        setNewPin('');
        setConfirmPin('');
      } else {
        setFeedback({ type: 'error', message: res.message });
      }
    }, 400);
  };

  // 2. Owner Switch Account
  const handleSwitchAccount = (targetUser: User) => {
    mockDatabaseService.setCurrentUser(targetUser);
    if (onUserUpdated) {
      onUserUpdated(targetUser);
    }
    setFeedback({
      type: 'success',
      message: `Berhasil beralih akun ke: ${targetUser.name} (${targetUser.role.toUpperCase()})`,
    });
    setTimeout(() => {
      onClose();
    }, 800);
  };

  // 2b. Owner Update Name, Email & PIN/Password Any User
  const handleOwnerSaveName = (userId: string) => {
    if (!renamedName.trim() || !renamedEmail.trim() || !renamedPin.trim()) {
      setFeedback({ type: 'error', message: 'Nama, Email, dan PIN/Password tidak boleh kosong.' });
      return;
    }
    const updated = mockDatabaseService.updateUser(userId, {
      name: renamedName.trim(),
      email: renamedEmail.trim(),
      pin_code: renamedPin.trim(),
    });
    if (updated) {
      setAllUsers(mockDatabaseService.getUsers());
      if (currentUser.id === userId && onUserUpdated) {
        onUserUpdated(updated);
      }
      setFeedback({
        type: 'success',
        message: `Akun "${updated.name}" (${updated.email}) berhasil diperbarui.`,
      });
      setRenamingUserId(null);
      setRenamedName('');
      setRenamedEmail('');
      setRenamedPin('');
    }
  };

  // 3. Admin Add or Update User
  const handleSaveUserByAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!formName.trim() || !formEmail.trim() || !formPin.trim()) {
      setFeedback({ type: 'error', message: 'Nama, Email, dan PIN wajib diisi.' });
      return;
    }

    if (editingUserId) {
      const updatedUser = mockDatabaseService.updateUser(editingUserId, {
        name: formName,
        email: formEmail,
        role: formRole,
        pin_code: formPin,
        daily_wage: Number(formWage) || 0,
      });
      if (updatedUser && editingUserId === currentUser.id) {
        onUserUpdated?.(updatedUser);
      }
      setFeedback({ type: 'success', message: `Data ${formName} berhasil diperbarui.` });
    } else {
      mockDatabaseService.addUser({
        name: formName,
        email: formEmail,
        role: formRole,
        pin_code: formPin,
        daily_wage: Number(formWage) || 0,
        late_penalty_hourly: 20000,
        is_active: true,
      });
      setFeedback({ type: 'success', message: `Pengguna baru ${formName} berhasil ditambahkan!` });
    }

    setAllUsers(mockDatabaseService.getUsers());
    setIsAddingUser(false);
    setEditingUserId(null);
    setFormName('');
    setFormEmail('');
    setFormPin('123456');
  };

  const handleStartEditUser = (u: User) => {
    setEditingUserId(u.id);
    setFormName(u.name);
    setFormEmail(u.email);
    setFormRole(u.role);
    setFormPin(u.pin_code);
    setFormWage(u.daily_wage || 100000);
    setIsAddingUser(true);
  };

  const handleDeleteUserByAdmin = (u: User) => {
    if (!window.confirm(`Yakin ingin menghapus akun ${u.name}?`)) return;
    const res = mockDatabaseService.deleteUser(u.id);
    if (res.success) {
      setAllUsers(mockDatabaseService.getUsers());
      setFeedback({ type: 'success', message: res.message });
    } else {
      setFeedback({ type: 'error', message: res.message });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div
        className={`relative w-full ${
          activeTab === 'admin-users' ? 'max-w-2xl' : 'max-w-lg'
        } bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden text-slate-800 dark:text-zinc-100 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col transition-all`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-lime-400 text-lime-950 font-bold flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                Pengaturan Akun
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                <strong className="text-slate-700 dark:text-zinc-200">{currentUser.name}</strong> &bull; {currentUser.role.toUpperCase()}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-5 pt-2.5 border-b border-slate-100 dark:border-zinc-800 flex gap-3 overflow-x-auto shrink-0 text-xs font-semibold">
          {currentUser.role === 'owner' && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('switch');
                setFeedback(null);
              }}
              className={`pb-2.5 px-2 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'switch'
                  ? 'border-lime-500 text-slate-900 dark:text-zinc-100 font-bold'
                  : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-zinc-300'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-lime-600 dark:text-lime-400" />
              <span>Ganti Akun</span>
            </button>
          )}

          {currentUser.role === 'owner' && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('admin-users');
                setFeedback(null);
              }}
              className={`pb-2.5 px-2 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'admin-users'
                  ? 'border-lime-500 text-slate-900 dark:text-zinc-100 font-bold'
                  : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-zinc-300'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-lime-600 dark:text-lime-400" />
              <span>Kelola Akun</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setActiveTab('pin');
              setFeedback(null);
            }}
            className={`pb-2.5 px-2 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'pin'
                ? 'border-lime-500 text-slate-900 dark:text-zinc-100 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-zinc-300'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
            <span>Ganti PIN</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('signature');
              setFeedback(null);
            }}
            className={`pb-2.5 px-2 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'signature'
                ? 'border-lime-500 text-slate-900 dark:text-zinc-100 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-zinc-300'
            }`}
          >
            <PenTool className="w-3.5 h-3.5 text-lime-600 dark:text-lime-400" />
            <span>Tanda Tangan</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          <PopupAlertModal alert={feedback} onClose={() => setFeedback(null)} />

          {/* TAB 1: GANTI AKUN */}
          {activeTab === 'switch' && currentUser.role === 'owner' && (
            <div className="space-y-2">
              {allUsers.map((u) => {
                const isCurrent = u.id === currentUser.id;
                const isEditingThis = renamingUserId === u.id;

                return (
                  <div
                    key={u.id}
                    className={`p-3 rounded-2xl border transition-all ${
                      isCurrent
                        ? 'bg-slate-100 dark:bg-zinc-800 border-slate-300 dark:border-zinc-700'
                        : 'bg-slate-50 dark:bg-zinc-800/50 hover:bg-white dark:hover:bg-zinc-800 border-slate-200 dark:border-zinc-700/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        {isEditingThis ? (
                          <div className="space-y-2 mt-1">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                              <input
                                type="text"
                                value={renamedName}
                                onChange={(e) => setRenamedName(e.target.value)}
                                placeholder="Nama..."
                                className="px-2.5 py-1.5 text-xs rounded-xl bg-white dark:bg-zinc-900 border border-lime-500 font-bold text-slate-900 dark:text-zinc-100 focus:outline-none"
                                autoFocus
                              />
                              <input
                                type="email"
                                value={renamedEmail}
                                onChange={(e) => setRenamedEmail(e.target.value)}
                                placeholder="Email..."
                                className="px-2.5 py-1.5 text-xs rounded-xl bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 font-mono text-slate-900 dark:text-zinc-100 focus:outline-none"
                              />
                              <input
                                type="text"
                                value={renamedPin}
                                onChange={(e) => setRenamedPin(e.target.value.trim())}
                                placeholder="PIN..."
                                className="px-2.5 py-1.5 text-xs rounded-xl bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 font-mono font-bold text-slate-900 dark:text-zinc-100 focus:outline-none"
                              />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOwnerSaveName(u.id)}
                                className="px-3 py-1 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 text-xs font-bold cursor-pointer"
                              >
                                Simpan
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenamingUserId(null)}
                                className="px-2.5 py-1 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-slate-900 dark:text-zinc-100 truncate">
                                {u.name}
                              </span>
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300">
                                {u.role}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingUserId(u.id);
                                  setRenamedName(u.name);
                                  setRenamedEmail(u.email);
                                  setRenamedPin(u.pin_code);
                                }}
                                className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-200/60 dark:hover:bg-zinc-700 cursor-pointer"
                                title="Edit Akun"
                              >
                                <Edit className="w-3 h-3 text-lime-700 dark:text-lime-400" />
                              </button>
                            </div>

                            <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono mt-0.5 flex flex-wrap items-center gap-x-2">
                              <span className="truncate">{u.email}</span>
                              <span>&bull;</span>
                              <span className="font-bold text-slate-700 dark:text-zinc-200">
                                PIN: {u.pin_code}
                              </span>
                            </div>
                          </>
                        )}
                      </div>

                      {!isEditingThis && (
                        <div className="shrink-0">
                          {isCurrent ? (
                            <span className="px-2.5 py-1 rounded-xl bg-lime-400 text-lime-950 text-[10px] font-bold">
                              Aktif
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSwitchAccount(u)}
                              className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-lime-400 hover:opacity-90 text-white dark:text-lime-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5 text-lime-400 dark:text-lime-950" />
                              <span>Masuk</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: KELOLA AKUN */}
          {activeTab === 'admin-users' && currentUser.role === 'owner' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
                  Daftar Akun ({allUsers.length})
                </h4>
                {!isAddingUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingUser(true);
                      setEditingUserId(null);
                      setFormName('');
                      setFormEmail('');
                      setFormRole('admin');
                      setFormPin('123456');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Tambah Akun</span>
                  </button>
                )}
              </div>

              {isAddingUser && (
                <form
                  onSubmit={handleSaveUserByAdmin}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 space-y-3 text-xs"
                >
                  <div className="font-bold text-slate-900 dark:text-zinc-100 flex items-center justify-between border-b border-slate-200 dark:border-zinc-700 pb-2">
                    <span>{editingUserId ? 'Ubah Akun' : 'Tambah Akun Baru'}</span>
                    <button
                      type="button"
                      onClick={() => setIsAddingUser(false)}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-slate-600 dark:text-zinc-300 font-semibold mb-1">
                        Nama
                      </label>
                      <input
                        type="text"
                        required
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="Nama lengkap..."
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-zinc-100 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 dark:text-zinc-300 font-semibold mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="nama@simak.local"
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-zinc-100 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-slate-600 dark:text-zinc-300 font-semibold mb-1">
                        Role
                      </label>
                      <select
                        value={formRole}
                        onChange={(e) => setFormRole(e.target.value as UserRole)}
                        className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-zinc-100 font-semibold focus:outline-none"
                      >
                        <option value="admin">Admin Gudang</option>
                        <option value="distribusi">Distribusi</option>
                        <option value="accountant">Akuntan</option>
                        <option value="owner">Owner</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600 dark:text-zinc-300 font-semibold mb-1">
                        PIN / Sandi
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        required
                        value={formPin}
                        onChange={(e) => setFormPin(e.target.value.trim())}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 font-mono text-center font-bold text-slate-900 dark:text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 dark:text-zinc-300 font-semibold mb-1">
                        Upah / Hari (Rp)
                      </label>
                      <RupiahInput
                        value={formWage}
                        onChange={setFormWage}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-zinc-100 font-mono text-right"
                      />
                    </div>
                  </div>

                  <div className="pt-1 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingUser(false)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-lime-400 hover:opacity-90 text-white dark:text-lime-950 font-bold cursor-pointer"
                    >
                      Simpan
                    </button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-zinc-800/70 border-b border-slate-200 dark:border-zinc-800 text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                      <th className="py-2.5 px-3">Akun</th>
                      <th className="py-2.5 px-2.5">Role</th>
                      <th className="py-2.5 px-2.5">PIN</th>
                      <th className="py-2.5 px-2.5 text-right">Upah / Hari</th>
                      <th className="py-2.5 px-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {allUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-400 dark:text-zinc-500 text-xs">
                          Belum ada data pengguna.
                        </td>
                      </tr>
                    ) : (
                      allUsers.map((u) => (
                        <tr
                          key={u.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                        >
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900 dark:text-zinc-100 leading-tight">
                              {u.name}
                            </div>
                            <div className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                              {u.email}
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-lime-100 dark:bg-lime-950/60 text-lime-900 dark:text-lime-300 border border-lime-300 dark:border-lime-800">
                              {u.role}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 font-mono font-bold text-slate-800 dark:text-zinc-200 text-[11px] whitespace-nowrap">
                            {u.pin_code}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono text-slate-700 dark:text-zinc-300 text-[11px] whitespace-nowrap tabular-nums">
                            Rp {(u.daily_wage || 0).toLocaleString('id-ID')}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleStartEditUser(u)}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 cursor-pointer"
                                title="Edit"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              {u.role !== 'owner' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUserByAdmin(u)}
                                  className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 cursor-pointer"
                                  title="Hapus"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: GANTI PIN */}
          {activeTab === 'pin' && (
            <form onSubmit={handlePinSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  PIN Lama
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPin ? 'text' : 'password'}
                    maxLength={32}
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value.trim())}
                    placeholder="PIN Lama"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 font-mono tracking-widest text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPin(!showCurrentPin)}
                    className="absolute right-3 top-2 text-slate-400 cursor-pointer"
                  >
                    {showCurrentPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  PIN Baru (4–32 karakter)
                </label>
                <div className="relative">
                  <input
                    type={showNewPin ? 'text' : 'password'}
                    maxLength={32}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.trim())}
                    placeholder="PIN Baru"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 font-mono tracking-widest text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPin(!showNewPin)}
                    className="absolute right-3 top-2 text-slate-400 cursor-pointer"
                  >
                    {showNewPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Ulangi PIN Baru
                </label>
                <input
                  type="password"
                  maxLength={32}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.trim())}
                  placeholder="Ulangi PIN Baru"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 font-mono tracking-widest text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-lime-400 hover:opacity-90 text-white dark:text-lime-950 font-bold cursor-pointer"
                >
                  {loading ? 'Menyimpan...' : 'Simpan PIN'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 4: UPLOAD TANDA TANGAN DIGITAL */}
          {activeTab === 'signature' && (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 space-y-3">
                <div>
                  <div className="font-bold text-slate-900 dark:text-zinc-100">
                    Tanda Tangan Digital ({currentUser.name})
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Otomatis muncul bersama nama Anda di Invoice, Surat Jalan, dan Rekap Gaji PDF.
                  </div>
                </div>

                <div className="h-32 rounded-xl border-2 border-dashed border-slate-300 dark:border-zinc-700 bg-white flex items-center justify-center p-3 overflow-hidden">
                  {signaturePreview ? (
                    <img
                      src={signaturePreview}
                      alt="Pratinjau Tanda Tangan"
                      className="max-h-24 max-w-full object-contain"
                    />
                  ) : (
                    <span className="text-slate-400 text-[11px]">
                      Belum ada tanda tangan yang diunggah
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-zinc-700 hover:opacity-90 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Pilih Gambar TTD (PNG/JPG)</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleSignatureUpload}
                      className="hidden"
                    />
                  </label>

                  {signaturePreview && (
                    <button
                      type="button"
                      onClick={() => setSignaturePreview('')}
                      className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-semibold cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={handleSaveSignature}
                  className="px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold cursor-pointer"
                >
                  Simpan TTD
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
