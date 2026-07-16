/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Plus, Edit2, Trash2, Search, Users, Phone, Mail, FileText, Check, X, ShieldAlert, UserCheck, UserX 
} from 'lucide-react';
import { Member, Borrow } from '../types';
import { formatDate } from '../utils/libraryHelpers';

interface MemberManagerProps {
  members: Member[];
  borrows: Borrow[]; // For calculating borrowed count and preventing deletion
  onAddMember: (member: Member) => void;
  onEditMember: (member: Member) => void;
  onDeleteMember: (id: string) => void;
}

export default function MemberManager({ members, borrows, onAddMember, onEditMember, onDeleteMember }: MemberManagerProps) {
  // States
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [tcNo, setTcNo] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'Active' | 'Suspended'>('Active');

  // Custom alert and dialog states
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<Member | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleOpenAddModal = () => {
    setEditingMember(null);
    setName('');
    setSurname('');
    setTcNo('');
    setPhone('');
    setEmail('');
    setStatus('Active');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (member: Member) => {
    setEditingMember(member);
    setName(member.name);
    setSurname(member.surname);
    setTcNo(member.tcNo);
    setPhone(member.phone);
    setEmail(member.email);
    setStatus(member.status);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !surname || !tcNo || !phone || !email) {
      setFormError('Lütfen tüm zorunlu alanları doldurun.');
      return;
    }

    if (tcNo.length !== 11 || isNaN(Number(tcNo))) {
      setFormError('TC Kimlik Numarası tam olarak 11 haneli bir sayı olmalıdır.');
      return;
    }

    if (editingMember) {
      // Edit mode
      const updated: Member = {
        ...editingMember,
        name,
        surname,
        tcNo,
        phone,
        email,
        status
      };
      onEditMember(updated);
    } else {
      // Check duplicate TC No
      const exists = members.some(m => m.tcNo === tcNo);
      if (exists) {
        setFormError('Bu TC Kimlik Numarası ile kayıtlı başka bir üye zaten mevcut.');
        return;
      }

      // Add mode
      const newMember: Member = {
        id: 'M_' + Math.random().toString(36).substring(2, 9),
        name,
        surname,
        tcNo,
        phone,
        email,
        registrationDate: new Date().toISOString().split('T')[0],
        status
      };
      onAddMember(newMember);
    }
    setIsModalOpen(false);
  };

  // Filter members
  const filteredMembers = members.filter(m => {
    const term = searchTerm.toLowerCase();
    return (
      m.name.toLowerCase().includes(term) ||
      m.surname.toLowerCase().includes(term) ||
      m.tcNo.includes(term) ||
      m.email.toLowerCase().includes(term)
    );
  });

  return (
    <div id="member-manager-wrapper" className="space-y-6">
      {/* Search and Actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1 w-full max-w-md">
          <Search size={18} className="absolute left-3.5 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="İsim, Soyisim, TC veya E-posta ile Üye Ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-full text-sm outline-none focus:ring-2 focus:ring-primary-500 text-slate-800"
          />
        </div>

        <button
          onClick={handleOpenAddModal}
          className="w-full sm:w-auto px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer shadow-sm"
        >
          <Plus size={16} />
          Yeni Üye Kaydet
        </button>
      </div>

      {/* Member Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredMembers.map(member => {
          // Calculate active borrowings
          const memberBorrows = borrows.filter(b => b.memberId === member.id && b.returnDate === null);
          const activeLoanCount = memberBorrows.length;
          const hasOverdue = memberBorrows.some(b => b.status === 'Delayed');

          return (
            <div 
              key={member.id} 
              className="bg-white border border-slate-200 hover:border-primary-300 hover:shadow-md rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between gap-4 relative group"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl border font-bold text-sm ${
                    member.status === 'Suspended'
                      ? 'bg-rose-50 text-rose-700 border-rose-100'
                      : 'bg-primary-50 text-primary-700 border-primary-100'
                  }`}>
                    {member.name[0]}{member.surname[0]}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                      {member.name} {member.surname}
                    </h3>
                    <p className="text-[10px] text-primary-600 font-mono tracking-wider">TC: {member.tcNo}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-80 md:opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleOpenEditModal(member)}
                    className="p-1.5 bg-slate-50 border border-slate-200 hover:border-primary-500 hover:text-primary-600 rounded-lg text-slate-500 transition-all cursor-pointer"
                    title="Üye Bilgilerini Düzenle"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    onClick={() => {
                      if (activeLoanCount > 0) {
                        setAlertMessage('Bu üyenin üzerinde henüz teslim edilmemiş kitaplar bulunmaktadır. Üyelik kaydı silinemez!');
                      } else {
                        setMemberToDelete(member);
                      }
                    }}
                    className={`p-1.5 bg-slate-50 border border-slate-200 rounded-lg transition-all cursor-pointer ${
                      activeLoanCount > 0 
                        ? 'text-slate-300 cursor-not-allowed hover:bg-slate-50' 
                        : 'hover:border-rose-500 hover:text-rose-600'
                    }`}
                    title={activeLoanCount > 0 ? 'Ödünç kitapları varken silinemez' : 'Üyeyi Sil'}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {/* Status and Borrow stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl text-center border border-slate-100">
                  <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Üyelik Durumu</div>
                  <div className="mt-1 flex items-center justify-center gap-1">
                    {member.status === 'Active' ? (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full text-[10px] font-bold">
                        <UserCheck size={10} /> Aktif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-100 rounded-full text-[10px] font-bold">
                        <UserX size={10} /> Askıda
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl text-center border border-slate-100">
                  <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Ödünç Kitaplar</div>
                  <div className="mt-1 flex items-center justify-center gap-1.5">
                    <span className={`text-xs font-bold ${activeLoanCount > 0 ? (hasOverdue ? 'text-rose-600' : 'text-primary-600') : 'text-slate-500'}`}>
                      {activeLoanCount} Adet
                    </span>
                    {hasOverdue && (
                      <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping" title="Gecikmeli kitap var!" />
                    )}
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-1.5 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Phone size={13} className="text-slate-400" />
                  <span className="font-medium">{member.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600 truncate">
                  <Mail size={13} className="text-slate-400" />
                  <span className="font-medium truncate" title={member.email}>{member.email}</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-400">
                  <FileText size={12} />
                  <span>Kayıt Tarihi: {formatDate(member.registrationDate)}</span>
                </div>
              </div>
            </div>
          );
        })}

        {filteredMembers.length === 0 && (
          <div className="col-span-full py-16 flex flex-col items-center justify-center text-slate-400">
            <Users size={48} className="text-slate-300 mb-3" />
            <p className="text-sm font-semibold text-slate-600">Üye Bulunamadı</p>
            <p className="text-xs text-slate-400 mt-1">Arama terimlerinize uyan bir üye kaydı bulunmamaktadır.</p>
          </div>
        )}
      </div>

      {/* Enroll / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-primary-600" />

            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Users size={16} className="text-primary-600" />
                {editingMember ? 'Üye Profilini Güncelle' : 'Yeni Üye Kaydı'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1 hover:bg-slate-100 rounded"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex gap-2 text-xs text-rose-700 animate-fade-in">
                  <ShieldAlert size={16} className="shrink-0 text-rose-500" />
                  <span>{formError}</span>
                </div>
              )}
              {editingMember && (
                <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl flex gap-2 text-xs text-amber-700">
                  <ShieldAlert size={16} className="shrink-0 text-amber-500" />
                  <span>
                    Üye durumu "Askıda" yapıldığında, üyenin yeni kitap alması sistem tarafından otomatik olarak engellenir.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Adı *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Örn: Elif"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Soyadı *</label>
                  <input
                    type="text"
                    required
                    value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    placeholder="Örn: Yılmaz"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">T.C. Kimlik No *</label>
                <input
                  type="text"
                  required
                  maxLength={11}
                  value={tcNo}
                  onChange={(e) => setTcNo(e.target.value.replace(/\D/g, ''))}
                  placeholder="11 haneli T.C. No girin"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800 font-mono tracking-wider"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Telefon No *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Örn: 0532 123 4567"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">E-posta Adresi *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Örn: elif@example.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Üyelik Durumu</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'Active' | 'Suspended')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-700 cursor-pointer"
                >
                  <option value="Active">Aktif / Kullanabilir</option>
                  <option value="Suspended">Askıda / Kitap Alamaz</option>
                </select>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 mt-5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md active:scale-[0.98] flex items-center gap-1 cursor-pointer"
                >
                  <Check size={14} />
                  {editingMember ? 'Güncelle' : 'Kayıt Yap'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Alert Modal */}
      {alertMessage && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-55 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm shadow-2xl p-6 space-y-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-50 text-amber-600 border border-amber-100 rounded-xl">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Uyarı</h3>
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

      {/* Custom Confirm Delete Modal */}
      {memberToDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-55 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm shadow-2xl p-6 space-y-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-rose-500" />
            <div className="flex items-start gap-3">
              <div className="p-2 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Üye Kaydını Sil</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  <strong>{memberToDelete.name} {memberToDelete.surname}</strong> isimli üyenin kaydını kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setMemberToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                İptal
              </button>
              <button
                onClick={() => {
                  onDeleteMember(memberToDelete.id);
                  setMemberToDelete(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
