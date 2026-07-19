
import React, { useState } from 'react';
import { Settings, AlertCircle, Sparkles, Palette, Type } from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsPanelProps {
  panelTitle: string;
  panelSubtitle: string;
  onChangePanelTitle: (title: string, subtitle: string) => void;
  themeColor: string;
  onChangeTheme: (color: string) => void;
  settings: AppSettings;
  onChangeFineRate: (rate: number) => void;
}

const themes = [
  { id: 'slate', name: 'Antrasit (Varsayılan)', color: 'bg-slate-800' },
  { id: 'indigo', name: 'Gece Mavisi', color: 'bg-indigo-700' },
  { id: 'emerald', name: 'Zümrüt Yeşili', color: 'bg-emerald-700' },
  { id: 'rose', name: 'Gül Kurusu', color: 'bg-rose-700' },
  { id: 'amber', name: 'Kehribar', color: 'bg-amber-600' },
  { id: 'violet', name: 'Menekşe', color: 'bg-violet-700' },
];

export default function SettingsPanel({
  panelTitle,
  panelSubtitle,
  onChangePanelTitle,
  themeColor,
  onChangeTheme,
  settings,
  onChangeFineRate
}: SettingsPanelProps) {
  const [customTitle, setCustomTitle] = useState(panelTitle);
  const [customSubtitle, setCustomSubtitle] = useState(panelSubtitle);
  const [customFineRate, setCustomFineRate] = useState(settings.dailyFineRate);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Alert Banner */}
      {alertMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center justify-between animate-fade-in shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Sparkles size={16} className="text-emerald-500" />
            {alertMessage}
          </div>
          <button onClick={() => setAlertMessage(null)} className="text-emerald-400 hover:text-emerald-600">
            <Settings size={14} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Fine Rate Settings */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <span className="p-1.5 bg-amber-50 text-amber-700 border border-amber-100 rounded-lg">
              <AlertCircle size={20} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-800">Gecikme Ceza Ayarları</h2>
              <p className="text-[11px] text-slate-400">Günlük uygulanacak ceza miktarını belirleyin.</p>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Günlük Ceza Ücreti (₺)</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-2.5 text-slate-400 text-xs font-bold">₺</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={customFineRate}
                  onChange={(e) => setCustomFineRate(parseFloat(e.target.value) || 0)}
                  className="w-full pl-7 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 focus:border-amber-500 focus:bg-white rounded-xl outline-none transition-all text-slate-800 font-bold"
                />
              </div>
              <button
                onClick={() => {
                  onChangeFineRate(customFineRate);
                  setAlertMessage(`Günlük ceza ücreti ${customFineRate} ₺ olarak güncellendi.`);
                }}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                Kaydet
              </button>
            </div>
            <p className="text-[10px] text-slate-400 leading-normal">
              * Bu ayar tüm aktif ödünç işlemlerindeki gecikme cezalarını anında yeniden hesaplar.
            </p>
          </div>
        </div>

        {/* Appearance Settings */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <span className="p-1.5 bg-primary-50 text-primary-700 border border-primary-100 rounded-lg">
              <Palette size={20} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-800">Görünüm Ayarları</h2>
              <p className="text-[11px] text-slate-400">Sistem temasını ve başlıklarını özelleştirin.</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Panel Başlığı</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 focus:border-primary-500 focus:bg-white rounded-xl outline-none transition-all text-slate-800"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Panel Alt Başlığı</label>
              <input
                type="text"
                value={customSubtitle}
                onChange={(e) => setCustomSubtitle(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 focus:border-primary-500 focus:bg-white rounded-xl outline-none transition-all text-slate-800"
              />
            </div>
            <button
              onClick={() => {
                onChangePanelTitle(customTitle, customSubtitle);
                setAlertMessage('Panel başlıkları başarıyla güncellendi.');
              }}
              className="w-full py-2 bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
            >
              Başlıkları Kaydet
            </button>
          </div>
        </div>
      </div>

      {/* Theme Selector */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <span className="p-1.5 bg-primary-50 text-primary-700 border border-primary-100 rounded-lg">
            <Sparkles size={20} />
          </span>
          <h2 className="text-sm font-bold text-slate-800">Tema Seçimi</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {themes.map((t) => (
            <button
              key={t.id}
              onClick={() => onChangeTheme(t.id)}
              className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all cursor-pointer ${
                themeColor === t.id 
                  ? 'bg-primary-50 border-primary-200 shadow-sm ring-1 ring-primary-200' 
                  : 'bg-slate-50 border-slate-100 hover:bg-white hover:border-slate-200'
              }`}
            >
              <div className={`w-8 h-8 rounded-full ${t.color} shadow-inner`} />
              <span className={`text-[10px] font-bold text-center ${themeColor === t.id ? 'text-primary-700' : 'text-slate-500'}`}>
                {t.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
