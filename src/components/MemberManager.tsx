/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Plus, Edit2, Trash2, Search, Users, Phone, Mail, FileText, Check, X, ShieldAlert, UserCheck, UserX,
  LayoutGrid, List, Download, Info, Camera
} from 'lucide-react';
import { Member, Borrow } from '../types';
import { formatDate } from '../utils/libraryHelpers';
import { exportExcelStyled } from '../utils/excelExport';
import { guardFeature, planHas } from '../utils/planGate';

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
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const handleExportExcel = () => {
    const headers = ['Ãœye ID', 'AdÄ±', 'SoyadÄ±', 'TC Kimlik No', 'Telefon', 'E-Posta', 'KayÄ±t Tarihi', 'Durum'];
    const rows = filteredMembers.map(m => [
      m.id,
      m.name,
      m.surname,
      m.tcNo,
      m.phone,
      m.email,
      m.registrationDate,
      m.status === 'Active' ? 'Aktif' : 'AskÄ±da'
    ]);
    exportExcelStyled('KÃ¼tÃ¼phane Ãœye Listesi', headers, rows, 'Kutuphane_Uye_Listesi.xls');
  };
  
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
  const [photo, setPhoto] = useState('');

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
    setPhoto('');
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
    setPhoto(member.photo || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !surname || !tcNo || !phone || !email) {
      setFormError('LÃ¼tfen tÃ¼m zorunlu alanlarÄ± doldurun.');
      return;
    }

    if (tcNo.length !== 11 || isNaN(Number(tcNo))) {
      setFormError('TC Kimlik NumarasÄ± tam olarak 11 haneli bir sayÄ± olmalÄ±dÄ±r.');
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
        status,
        photo
      };
      onEditMember(updated);
    } else {
      // Check duplicate TC No
      const exists = members.some(m => m.tcNo === tcNo);
      if (exists) {
        setFormError('Bu TC Kimlik NumarasÄ± ile kayÄ±tlÄ± baÅŸka bir Ã¼ye zaten mevcut.');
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
        status,
        photo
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
        <div className="flex items-center gap-4 flex-1 w-full max-w-2xl">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Ä°sim, Soyisim, TC veya E-posta ile Ãœye Ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-full text-sm outline-none focus:ring-2 focus:ring-primary-500 text-slate-800"
            />
          </div>

          <div className="hidden sm:flex bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-md text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'grid' ? 'bg-white text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <LayoutGrid size={13} />
              Izgara
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-md text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'list' ? 'bg-white text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <List size={13} />
              Liste
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <button
            onClick={() => guardFeature('excel_export', 'Excel/CSV dışa aktarma', handleExportExcel)}
            className="w-full sm:w-auto px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-primary-600 border border-slate-200 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer shadow-xs"
          >
            <Download size={15} />
            Excel İndir{!planHas('excel_export') && ' 🔒'}
          </button>
          <button
            onClick={handleOpenAddModal}
            className="w-full sm:w-auto px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer shadow-sm"
          >
            <Plus size={16} />
            Yeni Ãœye Kaydet
          </button>
        </div>
      </div>

      {/* Member Display Area */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMembers.map(member => {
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
                    {member.photo ? (
                      <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 border border-slate-200">
                        <img src={member.photo} alt="Profil" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                    ) : (
                      <div className={`p-2.5 rounded-xl border font-bold text-sm shrink-0 ${
                        member.status === 'Suspended'
                          ? 'bg-rose-50 text-rose-700 border-rose-100'
                          : 'bg-primary-50 text-primary-700 border-primary-100'
                      }`}>
                        {member.name[0]}{member.surname[0]}
                      </div>
                    )}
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
                      title="Ãœye Bilgilerini DÃ¼zenle"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      onClick={() => {
                        if (activeLoanCount > 0) {
                          setAlertMessage('Bu Ã¼yenin Ã¼zerinde henÃ¼z teslim edilmemiÅŸ kitaplar bulunmaktadÄ±r. Ãœyelik kaydÄ± silinemez!');
                        } else {
                          setMemberToDelete(member);
                        }
                      }}
                      className={`p-1.5 bg-slate-50 border border-slate-200 rounded-lg transition-all cursor-pointer ${
                        activeLoanCount > 0 
                          ? 'text-slate-300 cursor-not-allowed hover:bg-slate-50' 
                          : 'hover:border-rose-500 hover:text-rose-600'
                      }`}
                      title={activeLoanCount > 0 ? 'Ã–dÃ¼nÃ§ kitaplarÄ± varken silinemez' : 'Ãœyeyi Sil'}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Status and Borrow stats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl text-center border border-slate-100">
                    <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Ãœyelik Durumu</div>
                    <div className="mt-1 flex items-center justify-center gap-1">
                      {member.status === 'Active' ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full text-[10px] font-bold">
                          <UserCheck size={10} /> Aktif
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-100 rounded-full text-[10px] font-bold">
                          <UserX size={10} /> AskÄ±da
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl text-center border border-slate-100">
                    <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Ã–dÃ¼nÃ§ Kitaplar</div>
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
                    <span>KayÄ±t Tarihi: {formatDate(member.registrationDate)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Ãœye Bilgileri</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">TC No</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Ä°letiÅŸim</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Durum</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Ã–dÃ¼nÃ§</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Ä°ÅŸlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredMembers.map(member => {
                  const memberBorrows = borrows.filter(b => b.memberId === member.id && b.returnDate === null);
                  const activeLoanCount = memberBorrows.length;
                  const hasOverdue = memberBorrows.some(b => b.status === 'Delayed');

                  return (
                    <tr key={member.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {member.photo ? (
                            <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-slate-200">
                              <img src={member.photo} alt="Profil" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </div>
                          ) : (
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-[11px] border shrink-0 ${
                              member.status === 'Suspended'
                                ? 'bg-rose-50 text-rose-700 border-rose-100'
                                : 'bg-primary-50 text-primary-700 border-primary-100'
                            }`}>
                              {member.name[0]}{member.surname[0]}
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-bold text-slate-800">{member.name} {member.surname}</div>
                            <div className="text-[10px] text-slate-400">KayÄ±t: {formatDate(member.registrationDate)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-[11px] text-slate-600">{member.tcNo}</td>
                      <td className="px-6 py-4">
                        <div className="text-[11px] text-slate-700 font-medium">{member.phone}</div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[150px]">{member.email}</div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {member.status === 'Active' ? (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full text-[9px] font-bold">
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-100 rounded-full text-[9px] font-bold">
                            AskÄ±da
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <span className={`text-[11px] font-bold ${activeLoanCount > 0 ? (hasOverdue ? 'text-rose-600' : 'text-primary-600') : 'text-slate-400'}`}>
                            {activeLoanCount}
                          </span>
                          {hasOverdue && <span className="w-1 h-1 bg-rose-500 rounded-full" />}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEditModal(member)}
                            className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all cursor-pointer"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => {
                              if (activeLoanCount > 0) {
                                setAlertMessage('Bu Ã¼yenin Ã¼zerinde henÃ¼z teslim edilmemiÅŸ kitaplar bulunmaktadÄ±r. Ãœyelik kaydÄ± silinemez!');
                              } else {
                                setMemberToDelete(member);
                              }
                            }}
                            className={`p-1.5 rounded-lg transition-all ${
                              activeLoanCount > 0 
                                ? 'text-slate-200 cursor-not-allowed' 
                                : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer'
                            }`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {filteredMembers.length === 0 && (
        <div className="py-16 flex flex-col items-center justify-center text-slate-400 bg-white border border-slate-200 rounded-2xl">
          <Users size={48} className="text-slate-300 mb-3" />
          <p className="text-sm font-semibold text-slate-600">Ãœye BulunamadÄ±</p>
          <p className="text-xs text-slate-400 mt-1">Arama terimlerinize uyan bir Ã¼ye kaydÄ± bulunmamaktadÄ±r.</p>
        </div>
      )}


      {/* Enroll / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-primary-600" />

            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Users size={16} className="text-primary-600" />
                {editingMember ? 'Ãœye Profilini GÃ¼ncelle' : 'Yeni Ãœye KaydÄ±'}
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
              
              {!editingMember && (
                <div className="p-3 bg-sky-50 border border-sky-100 rounded-xl flex gap-2 text-[11px] text-sky-800 animate-fade-in leading-relaxed">
                  <Info size={16} className="shrink-0 text-sky-500 mt-0.5" />
                  <span>
                    <strong>Bilgilendirme:</strong> Yeni kaydolan Ã¼yelere sistem tarafÄ±ndan otomatik kitap atanmaz. Kitap Ã¶dÃ¼nÃ§ verme ve iade tanÄ±mlama iÅŸlemlerini daha sonra Ã¼stteki <strong>Ã–dÃ¼nÃ§ & Ä°ade</strong> menÃ¼sÃ¼nden kendiniz manuel olarak gerÃ§ekleÅŸtirebilirsiniz.
                  </span>
                </div>
              )}

              {editingMember && (
                <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl flex gap-2 text-xs text-amber-700">
                  <ShieldAlert size={16} className="shrink-0 text-amber-500" />
                  <span>
                    Ãœye durumu "AskÄ±da" yapÄ±ldÄ±ÄŸÄ±nda, Ã¼yenin yeni kitap almasÄ± sistem tarafÄ±ndan otomatik olarak engellenir.
                  </span>
                </div>
              )}

              {/* Member Profile Photo Upload */}
              <div className="flex flex-col items-center justify-center bg-slate-50 border border-slate-200/60 p-4 rounded-xl space-y-2">
                <div className="relative group w-20 h-20 rounded-full bg-slate-200 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden">
                  {photo ? (
                    <img src={photo} alt="Ãœye Profil FotoÄŸrafÄ±" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <Camera size={24} />
                      <span className="text-[9px] font-bold mt-1 uppercase">FOTOÄRAF</span>
                    </div>
                  )}
                  {/* Overlay upload */}
                  <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity cursor-pointer text-white">
                    <Camera size={16} />
                    <span className="text-[8px] font-semibold mt-1">YÃ¼kle/DeÄŸiÅŸtir</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setPhoto(reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
                {photo && (
                  <button
                    type="button"
                    onClick={() => setPhoto('')}
                    className="text-[10px] text-rose-500 font-bold hover:underline"
                  >
                    FotoÄŸrafÄ± KaldÄ±r
                  </button>
                )}
                <p className="text-[9px] text-slate-400 text-center">FotoÄŸraf yÃ¼klemek veya deÄŸiÅŸtirmek iÃ§in daireye tÄ±klayÄ±n.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">AdÄ± *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ã–rn: Elif"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">SoyadÄ± *</label>
                  <input
                    type="text"
                    required
                    value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    placeholder="Ã–rn: YÄ±lmaz"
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
                  placeholder="Ã–rn: 0532 123 4567"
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
                  placeholder="Ã–rn: elif@example.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Ãœyelik Durumu</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'Active' | 'Suspended')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-700 cursor-pointer"
                >
                  <option value="Active">Aktif / Kullanabilir</option>
                  <option value="Suspended">AskÄ±da / Kitap Alamaz</option>
                </select>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 mt-5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Ä°ptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md active:scale-[0.98] flex items-center gap-1 cursor-pointer"
                >
                  <Check size={14} />
                  {editingMember ? 'GÃ¼ncelle' : 'KayÄ±t Yap'}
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
                <h3 className="text-sm font-bold text-slate-800">UyarÄ±</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{alertMessage}</p>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setAlertMessage(null)}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                AnladÄ±m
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
                <h3 className="text-sm font-bold text-slate-800">Ãœye KaydÄ±nÄ± Sil</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  <strong>{memberToDelete.name} {memberToDelete.surname}</strong> isimli Ã¼yenin kaydÄ±nÄ± kalÄ±cÄ± olarak silmek istediÄŸinize emin misiniz? Bu iÅŸlem geri alÄ±namaz.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setMemberToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                Ä°ptal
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
