/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  UserPlus, Edit3, Trash2, ShieldAlert, Key, Clock, Calendar, 
  Search, ShieldCheck, UserCheck, Sparkles, Filter, RefreshCw, Plus, Settings, AlertCircle
} from 'lucide-react';
import { User, AppSettings } from '../types';
import { getDaysDifference, calculateLicenseEndDate, formatDate } from '../utils/libraryHelpers';

interface AdminPanelProps {
  users: User[];
  onAddUser: (newUser: User) => void;
  onEditUser: (updatedUser: User) => void;
  onDeleteUser: (id: string) => void;
  currentUserId: string;
  panelTitle: string;
  panelSubtitle: string;
  onChangePanelTitle: (title: string, subtitle: string, photo?: string) => void;
  themeColor: string;
  onChangeTheme: (color: string) => void;
  settings: AppSettings;
  onChangeFineRate: (rate: number) => void;
  tenantId: string;
}

const themes = [
  { id: 'primary', name: 'Indigo (Varsayılan)', color: '#6366f1' },
  { id: 'emerald', name: 'Emerald (Zümrüt)', color: '#10b981' },
  { id: 'rose', name: 'Rose (Gül)', color: '#f43f5e' },
  { id: 'violet', name: 'Violet (Menekşe)', color: '#8b5cf6' },
  { id: 'amber', name: 'Amber (Kehribar)', color: '#f59e0b' },
];

export default function AdminPanel({ 
  users, 
  onAddUser, 
  onEditUser, 
  onDeleteUser, 
  currentUserId,
  panelTitle,
  panelSubtitle,
  onChangePanelTitle,
  themeColor,
  onChangeTheme,
  settings,
  onChangeFineRate,
  tenantId
}: AdminPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('All');
  
  // Custom title / subtitle states
  const [customTitle, setCustomTitle] = useState(panelTitle);
  const [customSubtitle, setCustomSubtitle] = useState(panelSubtitle);
  const [customFineRate, setCustomFineRate] = useState(settings.dailyFineRate);
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'Admin' | 'Görevli' | 'Müşteri'>('Görevli');
  const [licenseDuration, setLicenseDuration] = useState<'1 Aylık' | '3 Aylık' | '6 Aylık' | '12 Aylık' | 'Sınırsız'>('1 Aylık');
  const [userPanelTitle, setUserPanelTitle] = useState('');
  const [userPanelSubtitle, setUserPanelSubtitle] = useState('');
  const [userTenantId, setUserTenantId] = useState('');

  // Custom alert and dialog states
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const SYSTEM_TODAY = new Date().toISOString().split('T')[0]; // Current date reference

  const handleOpenAddModal = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setPassword('');
    setRole('Görevli');
    setLicenseDuration('1 Aylık');
    setUserPanelTitle('');
    setUserPanelSubtitle('');
    setUserTenantId('T_' + Math.random().toString(36).substring(2, 9));
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (user: User) => {
    setEditingUser(user);
    setName(user.name);
    setEmail(user.email);
    setPassword(user.password || '');
    setRole(user.role);
    setLicenseDuration(user.licenseDuration);
    setUserPanelTitle(user.panelTitle || '');
    setUserPanelSubtitle(user.panelSubtitle || '');
    setUserTenantId(user.tenantId || ('T_' + user.id));
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedName || !trimmedEmail || !trimmedPassword) {
      setFormError('Lütfen tüm zorunlu alanları (Ad, E-posta, Şifre) doldurun.');
      return;
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setFormError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }

    // Duplicate email check
    const isDuplicate = users.some(u => u.email.toLowerCase() === trimmedEmail.toLowerCase() && (!editingUser || editingUser.id !== u.id));
    if (isDuplicate) {
      setFormError('Bu e-posta adresi ile zaten kayıtlı bir kullanıcı bulunmaktadır.');
      return;
    }

    if (editingUser) {
      // License calculation for editing/extending
      let newStartDate = editingUser.licenseStartDate;
      let newEndDate = editingUser.licenseEndDate;

      if (editingUser.role !== 'Admin') {
        const isExpired = getDaysDifference(SYSTEM_TODAY, editingUser.licenseEndDate) < 0;
        const baseDate = isExpired ? SYSTEM_TODAY : editingUser.licenseEndDate;
        newEndDate = calculateLicenseEndDate(baseDate, licenseDuration);
        // If it was expired, we reset the start date to today as it's a "new" period
        if (isExpired) newStartDate = SYSTEM_TODAY;
      }

      const effectiveDuration = role === 'Admin' ? 'Sınırsız' : licenseDuration;
      const updated: User = {
        ...editingUser,
        name: trimmedName,
        email: trimmedEmail,
        password: trimmedPassword,
        role: role.trim() as any,
        licenseDuration: effectiveDuration,
        licenseStartDate: newStartDate,
        licenseEndDate: role === 'Admin' ? '2036-07-16' : newEndDate,
        panelTitle: userPanelTitle.trim() || undefined,
        panelSubtitle: userPanelSubtitle.trim() || undefined,
        tenantId: userTenantId.trim() || editingUser.tenantId || ('T_' + editingUser.id)
      };
      onEditUser(updated);
    } else {
      // Adding new
      const startDate = SYSTEM_TODAY;
      const effectiveDuration = role === 'Admin' ? 'Sınırsız' : licenseDuration;
      const endDate = calculateLicenseEndDate(startDate, effectiveDuration);
      const newUserId = 'U_' + Math.random().toString(36).substring(2, 9);
      const assignedTenantId = userTenantId.trim() || ('T_' + Math.random().toString(36).substring(2, 9));
      
      const newUser: User = {
        id: newUserId,
        name: trimmedName,
        email: trimmedEmail,
        password: trimmedPassword,
        role: role.trim() as any,
        licenseDuration: effectiveDuration,
        licenseStartDate: startDate,
        licenseEndDate: endDate,
        panelTitle: userPanelTitle.trim() || undefined,
        panelSubtitle: userPanelSubtitle.trim() || undefined,
        tenantId: assignedTenantId
      };
      onAddUser(newUser);
    }

    setIsModalOpen(false);
  };

  const handleQuickExtend = (user: User, duration: '1 Aylık' | '3 Aylık' | '6 Aylık' | '12 Aylık') => {
    const today = new Date().toISOString().split('T')[0];
    
    // If already expired, start from today. If still active, extend from previous end date.
    const isExpired = getDaysDifference(SYSTEM_TODAY, user.licenseEndDate) <= 0;
    const baseStartDate = isExpired ? today : user.licenseEndDate;
    const newEndDate = calculateLicenseEndDate(baseStartDate, duration);

    const updated: User = {
      ...user,
      licenseDuration: duration,
      licenseStartDate: isExpired ? today : user.licenseStartDate,
      licenseEndDate: newEndDate
    };

    onEditUser(updated);
    setAlertMessage(`"${user.name}" kullanıcısının lisansı başarıyla ${duration} süreyle uzatıldı. Yeni Bitiş Tarihi: ${formatDate(newEndDate)}`);
  };

  // Filtered list
  const filteredUsers = users.filter(u => {
    const matchesSearch = 
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = 
      selectedRoleFilter === 'All' || 
      (selectedRoleFilter === 'Admin' && u.role.trim() === 'Admin') ||
      (selectedRoleFilter === 'Görevli' && u.role.trim() === 'Görevli') ||
      (selectedRoleFilter === 'Müşteri' && u.role.trim() === 'Müşteri');

    return matchesSearch && matchesRole;
  });

  return (
    <div id="admin-panel-root" className="space-y-6">
      
      {/* Upper Brand Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-6 rounded-2xl shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-primary-50 text-primary-700 border border-primary-100 rounded-lg">
              <ShieldCheck size={20} />
            </span>
            <h1 className="text-lg font-bold text-slate-800">Yönetici Yetkilendirme ve Kullanıcı Lisans Paneli</h1>
          </div>
          <p className="text-xs text-slate-400">
            Sistem kullanıcılarını yönetin, özel lisans süreleri atayın ve lisans dolum sürelerini dinamik takip edin.
          </p>
        </div>
        
        <button
          onClick={handleOpenAddModal}
          className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 shrink-0"
        >
          <UserPlus size={15} />
          Yeni Kullanıcı Oluştur
        </button>
      </div>

      {/* Control Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="İsim veya e-posta ile ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:border-primary-500 focus:outline-none rounded-xl text-xs text-slate-700 placeholder-slate-400 transition-all"
          />
          <Search size={14} className="absolute left-3 top-3 text-slate-400" />
        </div>

        {/* Filters */}
        <div className="flex gap-2 w-full md:w-auto items-center justify-end">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
            <Filter size={12} className="text-slate-400" />
            <span className="text-slate-400">Rol:</span>
            <select
              value={selectedRoleFilter}
              onChange={(e) => setSelectedRoleFilter(e.target.value)}
              className="bg-transparent border-none text-slate-700 focus:outline-none font-bold text-xs cursor-pointer"
            >
              <option value="All">Tüm Roller</option>
              <option value="Admin">Admin</option>
              <option value="Görevli">Kütüphane Görevlisi</option>
              <option value="Müşteri">Müşteri</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users & Licensing Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs text-slate-600">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="px-6 py-4">Kullanıcı Bilgileri</th>
                <th className="px-6 py-4">Rol Tipi</th>
                <th className="px-6 py-4">Lisans Süresi</th>
                <th className="px-6 py-4">Lisans Tarihleri</th>
                <th className="px-6 py-4">Kalan Gün / Durum</th>
                <th className="px-6 py-4 text-right">Eylemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    <ShieldAlert size={36} className="mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-600">Aranan kullanıcı bulunamadı.</p>
                    <p className="text-[11px] text-slate-400 mt-1">Lütfen arama terimlerini veya filtreyi değiştirin.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => {
                  const daysRemaining = getDaysDifference(SYSTEM_TODAY, user.licenseEndDate);
                  const isExpired = user.role !== 'Admin' && daysRemaining <= 0;
                  const isCloseToExpiring = user.role !== 'Admin' && daysRemaining > 0 && daysRemaining <= 10;
                  const isOwnAccount = user.id === currentUserId;

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Name and Email */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${
                            user.role.trim() === 'Admin' ? 'bg-primary-100 text-primary-700' :
                            user.role.trim() === 'Görevli' ? 'bg-emerald-100 text-emerald-700' :
                            'bg-amber-100 text-amber-700'
                          }`}>
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 flex items-center gap-1">
                              {user.name}
                              {isOwnAccount && (
                                <span className="bg-slate-100 text-slate-600 text-[8px] font-bold px-1 py-0.5 rounded">Siz</span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">{user.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] border ${
                          user.role.trim() === 'Admin' ? 'bg-primary-50 border-primary-100 text-primary-700' :
                          user.role.trim() === 'Görevli' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' :
                          'bg-amber-50 border-amber-100 text-amber-700'
                        }`}>
                          {user.role.trim() === 'Admin' ? 'Sistem Yöneticisi' : 
                           user.role.trim() === 'Görevli' ? 'Kütüphane Görevlisi' : 'Müşteri'}
                        </span>
                        <div className="text-[10px] font-mono text-slate-400 mt-1 flex items-center gap-1">
                          <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded font-semibold text-[9px]">
                            Alan: {user.tenantId || 'T1'}
                          </span>
                        </div>
                      </td>

                      {/* License Duration */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                          <Clock size={13} className="text-slate-400" />
                          <span>{user.licenseDuration}</span>
                        </div>
                      </td>

                      {/* Dates */}
                      <td className="px-6 py-4 text-[11px]">
                        <div className="space-y-0.5 font-mono text-slate-500">
                          <div className="flex items-center gap-1">
                            <span className="text-[9px] text-slate-400 uppercase font-bold w-12">Başlangıç:</span>
                            <span>{user.licenseStartDate}</span>
                          </div>
                          <div className="flex items-center gap-1 font-bold text-slate-700">
                            <span className="text-[9px] text-slate-400 uppercase font-bold w-12">Bitiş:</span>
                            <span>{user.role.trim() === 'Admin' ? 'Sınırsız' : user.licenseEndDate}</span>
                          </div>
                        </div>
                      </td>

                      {/* Dynamic Remaining Days & Status */}
                      <td className="px-6 py-4">
                        {user.role.trim() === 'Admin' ? (
                          <div className="flex items-center gap-1 text-primary-600 font-bold">
                            <Sparkles size={14} />
                            <span>Ömür Boyu Lisans</span>
                          </div>
                        ) : isExpired ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1 text-rose-600 font-bold">
                              <ShieldAlert size={14} />
                              <span>Süresi Doldu (Engelli)</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {Math.abs(daysRemaining)} gün önce bitti
                            </div>
                          </div>
                        ) : isCloseToExpiring ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1 text-amber-600 font-bold">
                              <Clock size={14} className="animate-pulse" />
                              <span>Son {daysRemaining} Gün!</span>
                            </div>
                            <div className="w-24 bg-amber-100 h-1 rounded-full overflow-hidden">
                              <div className="bg-amber-500 h-1" style={{ width: `${(daysRemaining / 10) * 100}%` }} />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1 text-emerald-600 font-bold">
                              <UserCheck size={14} />
                              <span>Aktif ({daysRemaining} Gün Kaldı)</span>
                            </div>
                            <div className="w-24 bg-slate-100 h-1 rounded-full overflow-hidden">
                              <div className="bg-emerald-500 h-1" style={{ width: '100%' }} />
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Fast Extension Dropdown for non-admin */}
                          {user.role.trim() !== 'Admin' && (
                            <div className="relative group/extend">
                              <button
                                className="px-2 py-1.5 bg-primary-50 hover:bg-primary-100 border border-primary-100 text-primary-700 font-bold rounded-lg text-[10px] flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <RefreshCw size={12} />
                                Süreyi Uzat
                              </button>
                              
                              {/* Dropdown Menu */}
                              <div className="hidden group-hover/extend:block absolute right-0 bottom-full mb-1 bg-slate-900 text-white rounded-xl shadow-xl border border-slate-800 p-2 text-left z-20 w-36 space-y-1 animate-fade-in">
                                <span className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider px-2 py-1">Uzatma Seçenekleri</span>
                                {(['1 Aylık', '3 Aylık', '6 Aylık', '12 Aylık'] as const).map((dur) => (
                                  <button
                                    key={dur}
                                    onClick={() => handleQuickExtend(user, dur)}
                                    className="w-full text-left px-2 py-1 hover:bg-primary-600 rounded-lg text-[10px] font-semibold flex items-center justify-between transition-colors cursor-pointer"
                                  >
                                    <span>{dur}</span>
                                    <Plus size={10} />
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <button
                            onClick={() => handleOpenEditModal(user)}
                            className="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-500 hover:text-primary-600 hover:bg-primary-50 hover:border-primary-100 transition-all cursor-pointer"
                            title="Bilgileri Düzenle"
                          >
                            <Edit3 size={13} />
                          </button>

                          {/* Delete */}
                          <button
                            disabled={isOwnAccount}
                            onClick={() => {
                              if (isOwnAccount) {
                                setAlertMessage('Kendi yönetici hesabınızı silemezsiniz!');
                              } else {
                                setUserToDelete(user);
                              }
                            }}
                            className={`p-1.5 bg-slate-50 border border-slate-200 rounded-lg transition-all ${
                              isOwnAccount 
                                ? 'opacity-30 cursor-not-allowed text-slate-300' 
                                : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-100 cursor-pointer'
                            }`}
                            title={isOwnAccount ? 'Kendinizi Silemezsiniz' : 'Kullanıcıyı Sil'}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Save Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden relative text-slate-800">
            <div className="absolute top-0 left-0 right-0 h-1 bg-primary-500" />
            
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <UserPlus size={15} className="text-primary-500" />
                {editingUser ? 'Kullanıcı Bilgilerini Düzenle' : 'Yeni Kullanıcı Kaydı'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold transition-colors cursor-pointer"
              >
                Kapat
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex gap-2 text-xs text-rose-700 animate-fade-in">
                  <ShieldAlert size={16} className="shrink-0 text-rose-500" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Name */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Kullanıcı Adı Soyadı *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Canan Görevli"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:border-primary-500 focus:outline-none rounded-xl text-xs text-slate-700 placeholder-slate-400 transition-all"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  E-posta Adresi (Giriş için) *
                </label>
                <input
                  type="email"
                  required
                  placeholder="ornek@kutuphane.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:border-primary-500 focus:outline-none rounded-xl text-xs text-slate-700 placeholder-slate-400 transition-all"
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Şifre *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Şifre belirleyin"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:border-primary-500 focus:outline-none rounded-xl text-xs text-slate-700 placeholder-slate-400 transition-all font-mono"
                />
              </div>

              {(!editingUser || editingUser.id !== currentUserId) && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Kullanıcı Rolü *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRole('Admin');
                        setLicenseDuration('Sınırsız');
                      }}
                      className={`py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                        role === 'Admin' 
                          ? 'bg-purple-50 text-purple-700 border-purple-300 shadow-xs' 
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      Yönetici (Admin)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('Görevli')}
                      className={`py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                        role === 'Görevli' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-xs' 
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      Görevli
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('Müşteri')}
                      className={`py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                        role === 'Müşteri' 
                          ? 'bg-amber-50 text-amber-700 border-amber-300 shadow-xs' 
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      Müşteri
                    </button>
                  </div>
                </div>
              )}

              {/* License Duration Select (Non-Admin only) */}
              {(!editingUser || editingUser.role !== 'Admin') && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Tanımlanacak Lisans Süresi *
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['1 Aylık', '3 Aylık', '6 Aylık', '12 Aylık'] as const).map(dur => (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => setLicenseDuration(dur)}
                        className={`py-2 px-1 text-center text-[10px] font-bold rounded-lg border transition-all cursor-pointer ${
                          licenseDuration === dur 
                            ? 'bg-primary-600 text-white border-primary-600 shadow-xs' 
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {dur}
                      </button>
                    ))}
                  </div>

                  {/* License Extension Preview */}
                  <div className="mt-3 p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-500 font-medium">Hesaplanan Bitiş Tarihi:</span>
                      <span className="font-bold text-slate-700">
                        {(() => {
                          let baseDate = SYSTEM_TODAY;
                          if (editingUser && editingUser.role !== 'Admin') {
                            const isExpired = getDaysDifference(SYSTEM_TODAY, editingUser.licenseEndDate) < 0;
                            baseDate = isExpired ? SYSTEM_TODAY : editingUser.licenseEndDate;
                          }
                          const newEndDate = calculateLicenseEndDate(baseDate, licenseDuration);
                          return formatDate(newEndDate);
                        })()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-500 font-medium">Toplam Aktif Gün Hakkı:</span>
                      <span className="px-2 py-0.5 bg-primary-100 text-primary-700 rounded-full font-bold">
                        {(() => {
                          const daysMap = { '1 Aylık': 30, '3 Aylık': 90, '6 Aylık': 180, '12 Aylık': 365 };
                          return daysMap[licenseDuration] || 0;
                        })()} GÜN
                      </span>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 mt-1.5 leading-normal">
                    * Kullanıcı lisans bitiş tarihi {editingUser && getDaysDifference(SYSTEM_TODAY, editingUser.licenseEndDate) >= 0 ? 'mevcut bitiş tarihinden' : 'bugünden'} itibaren seçilen aya göre otomatik olarak hesaplanacaktır.
                  </p>
                </div>
              )}

              {editingUser?.role?.trim() === 'Admin' && (
                <div className="p-3 bg-primary-50 border border-primary-100 rounded-xl text-xs text-primary-700">
                  Sistem Yöneticisi hesabı sınırsız ömür boyu lisansa sahiptir. Lisans süresi kısıtlanamaz.
                </div>
              )}

              {/* Özel Görünüm Ayarları */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-primary-600">
                  Özel Görünüm Ayarları (Markalama)
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">
                      Panel Başlığı
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: LIBRA-PRO"
                      value={userPanelTitle}
                      onChange={(e) => setUserPanelTitle(e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 focus:border-primary-500 focus:outline-none rounded-xl text-xs text-slate-700 placeholder-slate-400 transition-all font-sans"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">
                      Alt Başlık
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: Otomasyon Paneli"
                      value={userPanelSubtitle}
                      onChange={(e) => setUserPanelSubtitle(e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 focus:border-primary-500 focus:outline-none rounded-xl text-xs text-slate-700 placeholder-slate-400 transition-all font-sans"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 leading-normal">
                  * Bu kullanıcının sol üst köşesinde görünecek özel panel başlığı ve alt başlığıdır. Boş bırakılırsa sistem varsayılan değerleri kullanılacaktır.
                </p>
              </div>

              {/* Kütüphane / Çalışma Alanı (İzole Multi-Tenant) */}
              <div className="pt-4 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    Kütüphane / Çalışma Alanı (Tenant ID)
                  </span>
                  <button
                    type="button"
                    onClick={() => setUserTenantId('T_' + Math.random().toString(36).substring(2, 9))}
                    className="text-[10px] text-primary-600 hover:text-primary-700 font-bold cursor-pointer"
                  >
                    Yeni Bağımsız Kod Üret
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Örn: T_kutuphane1"
                  value={userTenantId}
                  onChange={(e) => setUserTenantId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 focus:border-primary-500 focus:outline-none rounded-xl text-xs font-mono text-slate-700 placeholder-slate-400 transition-all"
                />
                <p className="text-[10px] text-slate-500 leading-normal">
                  * <strong>Veri İzolasyonu:</strong> Her kullanıcıya otomatik olarak farklı bir çalışma alanı kodu atanır. Böylece eklenen kitaplar ve üyeler sadece o kullanıcıya özel kalır, diğer kullanıcılar göremez.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer active:scale-95"
                >
                  {editingUser ? 'Değişiklikleri Kaydet' : 'Kullanıcıyı Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm shadow-2xl p-6 space-y-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-rose-500" />
            <div className="flex items-start gap-3">
              <div className="p-2 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Kullanıcıyı Sil</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  <strong>{userToDelete.name}</strong> ({userToDelete.email}) isimli kullanıcının kaydını ve sistem yetkilerini silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setUserToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                İptal
              </button>
              <button
                onClick={() => {
                  onDeleteUser(userToDelete.id);
                  setUserToDelete(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Alert Modal */}
      {alertMessage && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-55 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm shadow-2xl p-6 space-y-4 relative overflow-hidden text-slate-800">
            <div className="absolute top-0 left-0 right-0 h-1 bg-primary-500" />
            <div className="flex items-start gap-3">
              <div className="p-2 bg-primary-50 text-primary-600 border border-primary-100 rounded-xl">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Başarılı İşlem</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{alertMessage}</p>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setAlertMessage(null)}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Anladım
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
