import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen, LayoutDashboard, Users, ArrowRightLeft, Barcode, BarChart3, RefreshCw,
  Shield, Settings, MapPin, Check, X, Sparkles, Clock, Database, FileText, Zap, LogIn,
  MessageCircle, ChevronDown, Mail, Phone, Building2, Globe, Send, Loader2, Lock,
} from 'lucide-react';
import { getPublicSite, whatsappHref, PublicSite, fetchCaptcha, submitContact } from '../utils/libraryHelpers';
import { getLandingDict, LOCALES, type Locale, CARD_FEATURES, PLANS, PLAN_ORDER } from '../i18n/landing';

const MODULE_ICONS = [LayoutDashboard, BookOpen, MapPin, Users, ArrowRightLeft, Barcode, BarChart3, RefreshCw, Settings, Shield];
const TRUST_ICONS = [Zap, Database, Shield, BarChart3];

function Logo({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/polimersoftlogo.png" alt="Polimersoft" className="w-9 h-9 rounded-lg bg-white p-1 object-contain" />
      <span className="font-bold text-white text-[15px] leading-tight">{label}</span>
    </div>
  );
}

function useLocale() {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem('ps_lang') as Locale | null;
      if (saved && LOCALES.some((l) => l.code === saved)) return saved;
    } catch { /* ignore */ }
    return 'tr';
  });
  const dict = useMemo(() => getLandingDict(locale), [locale]);
  const dir = LOCALES.find((l) => l.code === locale)?.dir || 'ltr';
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    try { localStorage.setItem('ps_lang', locale); } catch { /* ignore */ }
  }, [locale, dir]);
  return { locale, setLocale, dict, dir };
}

function LanguageSwitcher({ locale, setLocale }: { locale: Locale; setLocale: (l: Locale) => void }) {
  const [open, setOpen] = useState(false);
  const current = LOCALES.find((l) => l.code === locale) || LOCALES[0];
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-sm font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10 transition"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Globe size={15} />
        <span className="uppercase">{current.code}</span>
        <ChevronDown size={13} className={open ? 'rotate-180 transition' : 'transition'} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-44 rounded-xl border border-white/10 bg-slate-900 p-1.5 shadow-2xl">
          {LOCALES.map((l) => (
            <button
              key={l.code}
              onClick={() => { setLocale(l.code); setOpen(false); }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${l.code === locale ? 'bg-blue-600/20 text-white' : 'text-slate-300 hover:bg-white/10'}`}
            >
              <span aria-hidden>{l.flag}</span>
              <span className="flex-1 text-start">{l.label}</span>
              <span className="text-[10px] uppercase text-slate-500">{l.code}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function BuyLink({
  tier, waNumber, label, className,
}: { tier: string; waNumber?: string; label: string; className: string }) {
  const digits = (waNumber || '').replace(/\D/g, '');
  const text = `Merhaba, Polimersoft Kütüphane Otomasyonu için ${tier} paketi hakkında bilgi almak ve lisans satın almak istiyorum.`;
  const href = digits.length >= 10 ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : 'mailto:info@polimersoft.com?subject=Lisans%20Talebi';
  return (
    <a href={href} target={digits.length >= 10 ? '_blank' : undefined} rel="noreferrer" className={className}>
      {label}
    </a>
  );
}

function ContactForm({ dict }: { dict: ReturnType<typeof getLandingDict> }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [captcha, setCaptcha] = useState<{ id: string; svg: string } | null>(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadCaptcha = async () => {
    const c = await fetchCaptcha();
    setCaptcha(c);
    setAnswer('');
  };
  useEffect(() => { loadCaptcha(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await submitContact({ ...form, captchaId: captcha?.id, captchaAnswer: answer });
    setBusy(false);
    if (res.ok) {
      setMsg({ type: 'ok', text: dict.contact.success });
      setForm({ name: '', email: '', phone: '', message: '' });
    } else {
      setMsg({ type: 'err', text: res.error || dict.contact.error });
    }
    await loadCaptcha();
  };

  const input = 'w-full px-3.5 py-2.5 min-h-[44px] bg-slate-950/60 border border-white/10 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500';

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <input className={input} required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder={dict.contact.name} />
        <input className={input} type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder={dict.contact.emailPh} />
      </div>
      <input className={input} value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder={dict.contact.phonePh} />
      <textarea className={input + ' resize-none'} rows={4} required value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} placeholder={dict.contact.message} />
      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">{dict.contact.captcha}</label>
        <div className="flex items-center gap-2">
          <div className="rounded-lg overflow-hidden border border-white/10 shrink-0" dangerouslySetInnerHTML={{ __html: captcha?.svg || '' }} />
          <button type="button" onClick={loadCaptcha} className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-slate-300 bg-white/5 border border-white/15 hover:bg-white/10">
            <RefreshCw size={13} /> {dict.contact.refresh}
          </button>
        </div>
        <input className={input + ' mt-2'} required autoComplete="off" maxLength={8} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder={dict.contact.captcha} />
      </div>
      {msg && (
        <p className={`rounded-lg px-3 py-2 text-xs ${msg.type === 'ok' ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-300 border border-rose-500/30'}`}>{msg.text}</p>
      )}
      <button type="submit" disabled={busy} className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-60 transition">
        {busy ? <><Loader2 size={16} className="animate-spin" /> {dict.contact.sending}</> : <><Send size={16} /> {dict.contact.send}</>}
      </button>
      <p className="text-[11px] text-slate-500">{dict.contact.formSub}</p>
    </form>
  );
}

export default function LandingPage() {
  const { locale, setLocale, dict } = useLocale();
  const [site, setSite] = useState<PublicSite | null>(null);
  const [calcBooks, setCalcBooks] = useState(300);
  const [calcMembers, setCalcMembers] = useState(80);
  useEffect(() => { getPublicSite().then(setSite); }, []);

  const wa = site?.whatsapp;
  const waLink = wa && wa.enabled ? whatsappHref(wa) : null;
  const content = site?.content;
  const monthly = Math.round((calcBooks * 0.4 + calcMembers * 0.6) / 60 * 10) / 10;
  const yearly = Math.round(monthly * 12);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 antialiased" style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}>
      {/* NAVBAR */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-slate-900/80 border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
          <Logo label="Polimersoft Kütüphane" />
          <nav className="hidden lg:flex items-center gap-6 text-sm text-slate-300">
            <a href="#modules" className="hover:text-white transition">{dict.nav.modules}</a>
            <a href="#nasil" className="hover:text-white transition">{dict.nav.how}</a>
            <a href="#paketler" className="hover:text-white transition">{dict.nav.packages}</a>
            <a href="#hakkimizda" className="hover:text-white transition">{dict.nav.about}</a>
            <a href="#iletisim" className="hover:text-white transition">{dict.nav.contact}</a>
            <a href="#sss" className="hover:text-white transition">{dict.nav.faq}</a>
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSwitcher locale={locale} setLocale={setLocale} />
            <a href="/giris" className="hidden sm:inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[40px] rounded-lg text-sm font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10 transition">
              <LogIn size={15} /> {dict.nav.login}
            </a>
            <a href="/kayit" className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[40px] rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/30 transition">
              {dict.nav.trial}
            </a>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(900px_420px_at_10%_0%,rgba(37,99,235,0.35),transparent_70%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(700px_360px_at_90%_20%,rgba(16,185,129,0.22),transparent_70%)]" />
        <div className="relative mx-auto max-w-7xl px-5 py-16 md:py-24 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold text-blue-300 bg-blue-500/10 border border-blue-500/30 mb-5">
              <Sparkles size={13} /> {dict.hero.badge}
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-white leading-[1.1] tracking-tight">
              {dict.hero.titlePre}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">{dict.hero.titleHi}</span>{' '}
              {dict.hero.titlePost}
            </h1>
            <p className="mt-5 text-slate-300 text-lg leading-relaxed max-w-xl">{dict.hero.subtitle}</p>
            <div className="mt-8 flex flex-col sm:flex-row flex-wrap gap-3">
              <a href="/kayit" className="px-6 py-3 min-h-[44px] text-center rounded-xl text-white font-semibold bg-blue-600 hover:bg-blue-500 shadow-xl shadow-blue-600/30 transition">
                {dict.hero.ctaTrial}
              </a>
              {waLink && (
                <a href={waLink} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition">
                  <MessageCircle size={17} /> {dict.hero.ctaWhats}
                </a>
              )}
              <a href="/giris" className="px-6 py-3 min-h-[44px] text-center rounded-xl font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10 transition">
                {dict.hero.ctaLogin}
              </a>
            </div>
            <p className="mt-4 text-xs text-slate-500">{dict.hero.note}</p>
          </div>

          <div className="relative">
            <div className="rounded-2xl border border-white/10 bg-slate-800/60 backdrop-blur-xl shadow-2xl overflow-hidden">
              <div className="flex items-center gap-1.5 px-4 py-3 border-b border-white/10 bg-slate-900/50">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-3 text-[11px] text-slate-400">Polimersoft Kütüphane · Live</span>
              </div>
              <div className="p-5 grid grid-cols-2 gap-3">
                {[
                  { l: dict.modules[0].t, v: '2.480', c: 'text-blue-400' },
                  { l: dict.modules[3].t, v: '1.126', c: 'text-emerald-400' },
                  { l: dict.modules[4].t, v: '318', c: 'text-amber-400' },
                  { l: dict.modules[6].t, v: '12', c: 'text-rose-400' },
                ].map((s) => (
                  <div key={s.l} className="rounded-xl bg-slate-900/60 border border-white/10 p-4">
                    <div className="text-[11px] text-slate-400">{s.l}</div>
                    <div className={`text-2xl font-extrabold ${s.c}`}>{s.v}</div>
                  </div>
                ))}
                <div className="col-span-2 rounded-xl bg-slate-900/60 border border-white/10 p-4 flex items-center gap-3">
                  <div className="w-16 h-16 rounded-lg bg-white flex items-center justify-center">
                    <Barcode size={42} className="text-slate-900" />
                  </div>
                  <div className="flex-1">
                    <div className="text-[11px] text-slate-400">{dict.modules[5].t}</div>
                    <div className="text-sm text-white font-semibold">9789750719387 · Sineklerin Tanrısı</div>
                    <div className="text-[11px] text-emerald-400">✓ {dict.modules[4].t}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST */}
      <section className="border-y border-white/10 bg-slate-950/40">
        <div className="mx-auto max-w-7xl px-5 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          {dict.trust.map((t, i) => {
            const Icon = TRUST_ICONS[i % TRUST_ICONS.length];
            return (
              <div key={t.t} className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0"><Icon size={20} /></div>
                <div>
                  <div className="text-sm font-bold text-white">{t.t}</div>
                  <div className="text-xs text-slate-400">{t.d}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* MODULES */}
      <section id="modules" className="mx-auto max-w-7xl px-5 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs font-bold tracking-widest text-blue-400 uppercase mb-3">{dict.nav.modules}</div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white">{dict.modulesTitle}</h2>
          <p className="text-slate-400 mt-3">{dict.modulesSub}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {dict.modules.map((m, i) => {
            const Icon = MODULE_ICONS[i % MODULE_ICONS.length];
            return (
              <div key={m.t} className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 hover:border-blue-500/40 hover:bg-white/[0.06] transition">
                <div className="w-11 h-11 rounded-xl bg-blue-500/12 border border-blue-500/25 flex items-center justify-center text-blue-400 mb-4 group-hover:scale-105 transition"><Icon size={20} /></div>
                <h3 className="text-white font-bold mb-1.5">{m.t}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{m.d}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW + CALC */}
      <section id="nasil" className="border-y border-white/10 bg-slate-950/40">
        <div className="mx-auto max-w-7xl px-5 py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="text-xs font-bold tracking-widest text-emerald-400 uppercase mb-3">{dict.nav.how}</div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white">{dict.howTitle}</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6 mb-14">
            {dict.steps.map((s, i) => (
              <div key={s.t} className="text-center">
                <div className="w-12 h-12 mx-auto rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center text-white font-extrabold text-lg mb-4">{i + 1}</div>
                <h3 className="text-white font-bold mb-1.5">{s.t}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300"><Clock size={16} className="text-blue-400" /> {dict.calc.title}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6 md:p-8">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="flex justify-between text-sm text-slate-300 mb-2"><span>{dict.calc.books}</span><strong className="text-white">{calcBooks}</strong></label>
                  <input type="range" min={30} max={5000} step={10} value={calcBooks} onChange={(e) => setCalcBooks(+e.target.value)} className="w-full accent-blue-500" />
                  <label className="flex justify-between text-sm text-slate-300 mb-2 mt-6"><span>{dict.calc.members}</span><strong className="text-white">{calcMembers}</strong></label>
                  <input type="range" min={10} max={2000} step={10} value={calcMembers} onChange={(e) => setCalcMembers(+e.target.value)} className="w-full accent-emerald-500" />
                </div>
                <div className="grid grid-cols-2 gap-3 content-center">
                  <div className="rounded-xl bg-slate-900/60 border border-white/10 p-4 text-center">
                    <div className="text-2xl font-extrabold text-white">{monthly}</div>
                    <div className="text-xs text-slate-400 mt-1">{dict.calc.monthly}</div>
                  </div>
                  <div className="rounded-xl bg-slate-900/60 border border-emerald-500/30 p-4 text-center">
                    <div className="text-2xl font-extrabold text-emerald-400">{yearly}</div>
                    <div className="text-xs text-slate-400 mt-1">{dict.calc.yearly}</div>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 mt-4">{dict.calc.note}</p>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="paketler" className="mx-auto max-w-7xl px-5 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs font-bold tracking-widest text-blue-400 uppercase mb-3">{dict.nav.packages}</div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white">{dict.packages.title}</h2>
          <p className="text-slate-400 mt-3">{dict.packages.sub}</p>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
          {PLAN_ORDER.map((key) => {
            const plan = PLANS[key];
            const featured = key === 'quarterly';
            const isTrial = key === 'trial';
            const tier = dict.packages.tiers[key];
            return (
              <div key={key} className={`relative flex flex-col rounded-2xl border p-5 transition ${featured ? 'border-blue-500/50 bg-blue-500/[0.08] shadow-xl shadow-blue-600/10' : isTrial ? 'border-emerald-500/30 bg-emerald-500/[0.05]' : 'border-white/10 bg-white/[0.03]'}`}>
                {featured && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-500 text-slate-900 whitespace-nowrap">{dict.packages.featured}</div>}
                {isTrial && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-500 text-slate-900 whitespace-nowrap">{dict.packages.trialTag}</div>}
                <h3 className="text-white font-extrabold text-lg">{tier}</h3>
                <div className="text-slate-400 text-[11px] mt-0.5 mb-3">{plan.days} {locale === 'tr' ? 'gün' : locale === 'de' ? 'Tage' : locale === 'ru' ? 'дн.' : locale === 'ar' ? 'يوم' : 'days'}</div>

                <div className="space-y-1.5 mb-4 text-xs">
                  <div className="flex items-center gap-2 text-slate-200"><BookOpen size={13} className="text-blue-400 shrink-0" /> {plan.maxBooks == null ? dict.packages.unlimited : plan.maxBooks.toLocaleString()} {dict.packages.limitsBooks}</div>
                  <div className="flex items-center gap-2 text-slate-200"><Users size={13} className="text-emerald-400 shrink-0" /> {plan.maxMembers == null ? dict.packages.unlimited : plan.maxMembers.toLocaleString()} {dict.packages.limitsMembers}</div>
                  <div className="flex items-center gap-2 text-slate-200"><Shield size={13} className="text-amber-400 shrink-0" /> {plan.maxStaff == null ? dict.packages.unlimited : plan.maxStaff.toLocaleString()} {dict.packages.limitsStaff}</div>
                </div>

                <ul className="space-y-1.5 text-[12px] mb-5 flex-1">
                  {CARD_FEATURES.map((f) => {
                    const has = plan.features.includes(f);
                    return (
                      <li key={f} className={`flex items-start gap-1.5 ${has ? 'text-slate-200' : 'text-slate-500 line-through'}`}>
                        {has ? <Check size={14} className="text-emerald-400 shrink-0 mt-0.5" /> : <X size={14} className="text-rose-400/70 shrink-0 mt-0.5" />}
                        <span>{dict.featureLabels[f]}</span>
                      </li>
                    );
                  })}
                </ul>

                {isTrial ? (
                  <a href="/kayit" className="block text-center py-2.5 rounded-xl font-semibold text-sm bg-emerald-500 hover:bg-emerald-400 text-slate-900 transition">
                    {dict.packages.trial}
                  </a>
                ) : (
                  <BuyLink
                    tier={tier}
                    waNumber={wa?.number}
                    label={dict.packages.buy}
                    className={`block text-center py-2.5 rounded-xl font-semibold text-sm transition ${featured ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-white/5 border border-white/15 text-slate-200 hover:bg-white/10'}`}
                  />
                )}
              </div>
            );
          })}
        </div>
        <div className="text-center mt-8 text-sm text-slate-400">{dict.packages.footnote}</div>
      </section>

      {/* FAQ */}
      <section id="sss" className="border-t border-white/10 bg-slate-950/40">
        <div className="mx-auto max-w-3xl px-5 py-20">
          <div className="text-center mb-10">
            <div className="text-xs font-bold tracking-widest text-emerald-400 uppercase mb-3">{dict.nav.faq}</div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white">{dict.faqTitle}</h2>
          </div>
          <div className="space-y-3">
            {dict.faqs.map((f) => (
              <details key={f.q} className="group rounded-xl border border-white/10 bg-white/[0.03] px-5">
                <summary className="flex items-center justify-between cursor-pointer list-none py-4 text-white font-semibold">
                  {f.q}
                  <ChevronDown size={18} className="text-blue-400 transition group-open:rotate-180" />
                </summary>
                <p className="text-sm text-slate-400 leading-relaxed pb-4">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="hakkimizda" className="relative mx-auto max-w-7xl px-5 py-20 md:py-24">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold text-blue-300 bg-blue-500/10 border border-blue-500/30 mb-5">
              <Sparkles size={13} /> {content?.aboutTitle || dict.about.badge}
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white leading-tight tracking-tight">
              {dict.about.titlePre} <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">{dict.about.titleHi}</span>
            </h2>
            <p className="text-slate-300 mt-5 leading-relaxed text-[15px] whitespace-pre-line">
              {content?.aboutText || 'Polimersoft Kütüphane, kurumların kitap, üye ve ödünç süreçlerini tek panelden yönettiği bulut tabanlı bir otomasyon sistemidir.'}
            </p>
            <ul className="mt-6 space-y-3">
              {dict.about.bullets.map((t) => (
                <li key={t} className="flex items-center gap-3 text-sm text-slate-200">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0"><Check size={13} /></span>
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-8 grid grid-cols-3 gap-3 max-w-md">
              {[
                { v: '10+', l: dict.about.statModules },
                { v: '%100', l: dict.about.statCloud },
                { v: '7/24', l: dict.about.statAccess },
              ].map((s) => (
                <div key={s.l} className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-center">
                  <div className="text-xl font-extrabold text-white">{s.v}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">{s.l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-3 bg-[radial-gradient(500px_300px_at_70%_20%,rgba(37,99,235,0.28),transparent_70%)] blur-2xl" aria-hidden="true" />
            <div className="relative rounded-3xl border border-white/10 bg-slate-800/50 backdrop-blur-xl p-6 shadow-2xl overflow-hidden">
              <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl" aria-hidden="true" />
              <div className="relative flex items-center gap-2 mb-5">
                <img src="/polimersoftlogo.png" alt="Polimersoft" className="w-9 h-9 rounded-lg bg-white p-1 object-contain" />
                <div>
                  <div className="text-white font-bold text-sm leading-tight">Polimersoft Kütüphane</div>
                  <div className="text-[11px] text-slate-400">{dict.about.statCloud}</div>
                </div>
              </div>
              <div className="relative grid grid-cols-2 gap-3">
                {[
                  { icon: Shield, t: dict.trust[2].t, d: dict.trust[2].d },
                  { icon: Zap, t: dict.trust[0].t, d: dict.trust[0].d },
                  { icon: Database, t: dict.trust[1].t, d: dict.trust[1].d },
                  { icon: BarChart3, t: dict.trust[3].t, d: dict.trust[3].d },
                ].map((f) => (
                  <div key={f.t} className="rounded-xl bg-slate-900/60 border border-white/10 p-3.5">
                    <span className="w-8 h-8 rounded-lg bg-blue-500/12 border border-blue-500/25 flex items-center justify-center text-blue-400 mb-2"><f.icon size={15} /></span>
                    <div className="text-white font-semibold text-xs">{f.t}</div>
                    <div className="text-[10px] text-slate-400">{f.d}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="iletisim" className="border-y border-white/10 bg-slate-950/40">
        <div className="mx-auto max-w-7xl px-5 py-20 md:py-24">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 mb-4">
              <MessageCircle size={13} /> {dict.contact.badge}
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white">{content?.contactTitle || dict.contact.title}</h2>
            <p className="text-slate-400 mt-3">{content?.contactText || dict.contact.sub}</p>
          </div>

          <div className="max-w-5xl mx-auto rounded-3xl border border-white/10 bg-white/[0.03] overflow-hidden grid lg:grid-cols-2">
            <div className="p-6 sm:p-8 space-y-3">
              <h3 className="text-white font-extrabold text-lg leading-snug mb-1">{dict.contact.formTitle}</h3>
              <ContactForm dict={dict} />
            </div>
            <div className="relative p-6 sm:p-8 flex flex-col justify-center bg-[radial-gradient(400px_260px_at_70%_0%,rgba(37,99,235,0.35),transparent_70%)] bg-slate-900/40 border-t lg:border-t-0 lg:border-l border-white/10 space-y-3">
              {[
                { icon: Mail, label: dict.contact.email, value: content?.contactEmail || 'info@polimersoft.com', href: `mailto:${content?.contactEmail || 'info@polimersoft.com'}` },
                content?.contactPhone ? { icon: Phone, label: dict.contact.phone, value: content.contactPhone, href: `tel:${content.contactPhone.replace(/[^\d+]/g, '')}` } : null,
                content?.contactAddress ? { icon: Building2, label: dict.contact.address, value: content.contactAddress } : null,
              ].filter(Boolean).map((item: any) => (
                <a key={item.label} href={item.href || '#'} className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-900/40 p-4 hover:border-blue-500/40 hover:bg-slate-900/70 transition">
                  <span className="w-11 h-11 rounded-xl bg-blue-500/12 border border-blue-500/25 flex items-center justify-center text-blue-400 shrink-0"><item.icon size={19} /></span>
                  <div className="min-w-0">
                    <div className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">{item.label}</div>
                    <div className="text-white font-semibold break-all whitespace-pre-line">{item.value}</div>
                  </div>
                </a>
              ))}
              {waLink && (
                <a href={waLink} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl font-semibold text-slate-900 bg-emerald-500 hover:bg-emerald-400 transition">
                  <MessageCircle size={17} /> {dict.contact.whatsapp}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-5 py-14 sm:py-16">
        <div className="rounded-3xl border border-blue-500/30 bg-[radial-gradient(600px_300px_at_50%_0%,rgba(37,99,235,0.35),transparent_70%)] bg-slate-900/60 px-5 sm:px-6 py-12 sm:py-14 text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white">{dict.hero.ctaTrial}</h2>
          <p className="text-slate-300 mt-3 mb-7 text-sm sm:text-base">{dict.hero.note}</p>
          <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-3">
            <a href="/kayit" className="px-7 py-3 min-h-[44px] rounded-xl text-white font-semibold bg-blue-600 hover:bg-blue-500 shadow-xl shadow-blue-600/30 transition">{dict.packages.trial}</a>
            {waLink && (
              <a href={waLink} target="_blank" rel="noreferrer" className="px-7 py-3 min-h-[44px] rounded-xl font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition">{dict.hero.ctaWhats}</a>
            )}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 bg-slate-950/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-5 py-12 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          <div className="col-span-2 lg:col-span-1">
            <Logo label="Polimersoft Kütüphane" />
            <p className="text-sm text-slate-400 mt-3 max-w-xs leading-relaxed">{dict.footer.desc}</p>
          </div>
          <div>
            <h4 className="text-white font-bold text-sm mb-3">{dict.footer.product}</h4>
            <a href="#modules" className="block text-sm text-slate-400 hover:text-white mb-2">{dict.nav.modules}</a>
            <a href="#paketler" className="block text-sm text-slate-400 hover:text-white mb-2">{dict.nav.packages}</a>
            <a href="#sss" className="block text-sm text-slate-400 hover:text-white mb-2">{dict.nav.faq}</a>
          </div>
          <div>
            <h4 className="text-white font-bold text-sm mb-3">{dict.footer.account}</h4>
            <a href="/giris" className="block text-sm text-slate-400 hover:text-white mb-2">{dict.footer.login}</a>
            <a href="/kayit" className="block text-sm text-slate-400 hover:text-white mb-2">{dict.footer.signup}</a>
            <a href="/kvkk" className="block text-sm text-slate-400 hover:text-white mb-2">{dict.footer.kvkk}</a>
          </div>
          <div className="col-span-2 lg:col-span-1">
            <h4 className="text-white font-bold text-sm mb-3">{dict.footer.contact}</h4>
            <a href="mailto:info@polimersoft.com" className="block text-sm text-slate-400 hover:text-white mb-2">info@polimersoft.com</a>
            <span className="block text-sm text-slate-500">Polimersoft</span>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} Polimersoft · {dict.footer.rights}
        </div>
      </footer>
    </div>
  );
}
