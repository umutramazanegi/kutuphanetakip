// Anasayfa (pazarlama) için 5 dilli sözlük: TR, EN, DE, RU, AR.
import { PLANS, PLAN_ORDER, ALL_FEATURES, type PlanKey, type FeatureKey } from '../shared/plans';

export type Locale = 'tr' | 'en' | 'de' | 'ru' | 'ar';

export const LOCALES: { code: Locale; label: string; flag: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'tr', label: 'Türkçe', flag: '🇹🇷', dir: 'ltr' },
  { code: 'en', label: 'English', flag: '🇬🇧', dir: 'ltr' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪', dir: 'ltr' },
  { code: 'ru', label: 'Русский', flag: '🇷🇺', dir: 'ltr' },
  { code: 'ar', label: 'العربية', flag: '🇸🇦', dir: 'rtl' },
];

export interface LandingDict {
  nav: { modules: string; how: string; packages: string; about: string; contact: string; faq: string; login: string; trial: string };
  hero: { badge: string; titlePre: string; titleHi: string; titlePost: string; subtitle: string; ctaTrial: string; ctaWhats: string; ctaLogin: string; note: string };
  trust: { t: string; d: string }[];
  modulesTitle: string; modulesSub: string;
  modules: { t: string; d: string }[];
  howTitle: string; howSub: string;
  steps: { t: string; d: string }[];
  calc: { title: string; books: string; members: string; monthly: string; yearly: string; note: string };
  packages: {
    title: string; sub: string; featured: string; trialTag: string;
    buy: string; trial: string; footnote: string;
    limitsBooks: string; limitsMembers: string; limitsStaff: string; unlimited: string;
    tiers: Record<PlanKey, string>;
  };
  faqTitle: string;
  faqs: { q: string; a: string }[];
  about: { badge: string; titlePre: string; titleHi: string; bullets: string[]; statModules: string; statCloud: string; statAccess: string };
  contact: {
    badge: string; title: string; sub: string; email: string; phone: string; address: string;
    formTitle: string; formSub: string; name: string; emailPh: string; phonePh: string; message: string;
    send: string; sending: string; success: string; error: string; captcha: string; refresh: string; whatsapp: string;
  };
  footer: { desc: string; product: string; account: string; contact: string; rights: string; kvkk: string; signup: string; login: string };
  featureLabels: Record<FeatureKey, string>;
}

const tr: LandingDict = {
  nav: { modules: 'Modüller', how: 'Nasıl Çalışır', packages: 'Paketler', about: 'Hakkımızda', contact: 'İletişim', faq: 'SSS', login: 'Sisteme Giriş', trial: 'Ücretsiz Dene' },
  hero: {
    badge: 'Modern kütüphane yönetimi · Çok kurumlu SaaS',
    titlePre: 'Kütüphanenizi', titleHi: 'tek platformdan', titlePost: 'yönetin',
    subtitle: 'Barkodlu ödünç-iade, üye yönetimi, raporlama ve güvenli yedekleme. Kurulum yok, dakikalar içinde hazır. 7 gün ücretsiz.',
    ctaTrial: '7 Gün Ücretsiz Başla', ctaWhats: "WhatsApp'tan yaz", ctaLogin: 'Sisteme Giriş',
    note: 'Kredi kartı yok · Kurulum yok · Dakikalar içinde hazır',
  },
  trust: [
    { t: 'Saniyeler İçinde', d: 'Barkodlu ödünç-iade' },
    { t: 'Düzenli Envanter', d: 'Kitap, üye ve raf yönetimi' },
    { t: 'Güvenli Veri', d: 'Kurum bazında izole' },
    { t: 'Ölçülebilir', d: 'Rapor ve analiz' },
  ],
  modulesTitle: 'İhtiyacınız olan her şey hazır',
  modulesSub: 'Kütüphane operasyonunuzun her aşamasını tek merkezden yönetin.',
  modules: [
    { t: 'Gösterge Paneli', d: 'Kitap, üye, ödünç ve gecikme özetleri tek ekranda.' },
    { t: 'Kitap Yönetimi', d: 'Stok, raf, ISBN ve kategoriyle tam envanter.' },
    { t: 'Raf Etiketleri (PDF)', d: 'Raf koordinatları için tek tıkla PDF etiket.' },
    { t: 'Üye Kayıt & Yönetim', d: 'Hızlı üye kaydı ve iletişim takibi.' },
    { t: 'Ödünç & İade', d: 'Teslim tarihi, gecikme ve iade yönetimi.' },
    { t: 'Barkod Okuyucu', d: 'Barkodla saniyeler içinde işlem.' },
    { t: 'Raporlama', d: 'Grafikler ve Excel dışa aktarma.' },
    { t: 'Yedekleme', d: 'Tek tıkla güvenli yedek ve geri yükleme.' },
    { t: 'Sistem Ayarları', d: 'Panel başlığı, tema ve ceza oranı.' },
    { t: 'Kullanıcı & Yetki', d: 'Role göre personel erişimi.' },
  ],
  howTitle: '3 adımda kurulum', howSub: '',
  steps: [
    { t: 'Kurumu kaydedin', d: '7 gün ücretsiz denemeyle kurumunuzu oluşturun.' },
    { t: 'Kitapları & üyeleri ekleyin', d: 'Barkodla veya elle envanteri dakikalar içinde girin.' },
    { t: 'Ödünç verin, rapor alın', d: 'Ödünç-iade ve raporlar tek tıkla hazır.' },
  ],
  calc: { title: 'Zaman tasarrufu hesaplayıcı', books: 'Kitap sayısı', members: 'Üye sayısı', monthly: 'Aylık kazanılan süre', yearly: 'Yıllık kazanılan süre', note: 'Tahmini değer; otomasyonun kazandırdığı süreye dayanır.' },
  packages: {
    title: 'Size uygun lisans paketi', sub: 'İhtiyacınıza göre başlayın, büyüdükçe yükseltin.', featured: 'EN POPÜLER', trialTag: 'ÜCRETSİZ',
    buy: 'Hemen Satın Al / Bilgi Al', trial: '7 Gün Ücretsiz Dene',
    footnote: 'Tüm paketlerde verileriniz güvende. Ödeme ve faturalandırma için bizimle iletişime geçin.',
    limitsBooks: 'Kitap', limitsMembers: 'Üye', limitsStaff: 'Personel', unlimited: 'Sınırsız',
    tiers: { trial: 'Deneme', monthly: 'Aylık', quarterly: '3 Aylık', semi_annual: '6 Aylık', annual: 'Yıllık' },
  },
  faqTitle: 'Sıkça sorulan sorular',
  faqs: [
    { q: 'Deneme süresi nasıl çalışır?', a: 'Yeni kayıtlarda 7 gün ücretsiz deneme tanımlanır. Denemede 30 kitap ve 15 üyeye kadar temel özellikleri kullanabilirsiniz.' },
    { q: 'Verilerimiz ayrı mı tutulur?', a: 'Evet. Her kurum yalnızca kendi verisini görür; tüm kayıtlar kurum bazında izoledir.' },
    { q: 'Paket yükseltince ne olur?', a: 'Limitler ve açık özellikler anında yeni pakete göre güncellenir. Kalan günleriniz korunur.' },
    { q: 'Lisans bitince verilerim silinir mi?', a: 'Hayır. Verileriniz korunur; yenileme sonrası kaldığınız yerden devam edersiniz.' },
    { q: 'Ödeme nasıl yapılır?', a: "WhatsApp veya e-posta ile bize ulaşın; size uygun paket ve fatura sürecini birlikte planlayalım." },
  ],
  about: {
    badge: 'Hakkımızda',
    titlePre: 'Kütüphanenizi geleceğe taşıyan', titleHi: 'tek platform',
    bullets: ['Kurum bazında izole veri', 'Barkodla hızlı ödünç ve iade', 'Güvenli yedekleme ve raporlama'],
    statModules: 'Kapsamlı modül', statCloud: 'Bulut tabanlı', statAccess: 'Kesintisiz erişim',
  },
  contact: {
    badge: 'İletişim', title: 'Bize ulaşın', sub: 'Bilgi almak, demo talep etmek veya sorularınızı iletmek için yazın.',
    email: 'E-posta', phone: 'Telefon', address: 'Adres',
    formTitle: 'Mesaj gönderin', formSub: 'Mesajınız doğrudan info@polimersoft.com adresine iletilir.',
    name: 'Ad Soyad', emailPh: 'E-posta adresiniz', phonePh: 'Telefon (opsiyonel)', message: 'Mesajınız',
    send: 'Mesajı Gönder', sending: 'Gönderiliyor…', success: 'Mesajınız iletildi. En kısa sürede dönüş yapacağız.', error: 'Mesaj gönderilemedi.',
    captcha: 'Güvenlik kodu', refresh: 'Yenile', whatsapp: "WhatsApp'tan yaz",
  },
  footer: { desc: 'Bulut tabanlı, çok kurumlu kütüphane otomasyonu.', product: 'Ürün', account: 'Hesap', contact: 'İletişim', rights: 'Tüm hakları saklıdır.', kvkk: 'KVKK & Çerez', signup: 'Ücretsiz Kayıt', login: 'Sisteme Giriş' },
  featureLabels: {
    catalog: 'Temel kitap kataloglama ve arama',
    borrow: 'Ödünç verme ve iade takibi',
    daily_summary: 'Günlük ödünç/iade özeti',
    isbn_lookup: 'ISBN ile hızlı kitap ekleme',
    pdf_labels: 'PDF barkod ve raf etiketi basımı',
    whatsapp_reminder: 'Tek tıkla WhatsApp gecikme hatırlatma',
    multi_staff: 'Çoklu personel yetkilendirme',
    excel_export: 'Excel/CSV dışa aktarma',
    reports: 'Detaylı istatistik ve raporlar',
  },
};

const en: LandingDict = {
  nav: { modules: 'Modules', how: 'How it works', packages: 'Packages', about: 'About', contact: 'Contact', faq: 'FAQ', login: 'Sign in', trial: 'Try free' },
  hero: {
    badge: 'Modern library management · Multi-tenant SaaS',
    titlePre: 'Run your library', titleHi: 'from one platform', titlePost: '',
    subtitle: 'Barcode lending, member management, reporting and secure backups. No setup, ready in minutes. Free for 7 days.',
    ctaTrial: 'Start 7-day free trial', ctaWhats: 'Message on WhatsApp', ctaLogin: 'Sign in',
    note: 'No credit card · No setup · Ready in minutes',
  },
  trust: [
    { t: 'In seconds', d: 'Barcode lending' },
    { t: 'Organized inventory', d: 'Books, members, shelves' },
    { t: 'Secure data', d: 'Tenant isolation' },
    { t: 'Measurable', d: 'Reports & insights' },
  ],
  modulesTitle: 'Everything you need is ready',
  modulesSub: 'Manage every step of your library from one place.',
  modules: [
    { t: 'Dashboard', d: 'Books, members, loans and overdue at a glance.' },
    { t: 'Book management', d: 'Full inventory with stock, shelf, ISBN and category.' },
    { t: 'Shelf labels (PDF)', d: 'One-click PDF labels for shelf positions.' },
    { t: 'Members', d: 'Fast member registration and contact tracking.' },
    { t: 'Lending & returns', d: 'Due dates, overdue and return handling.' },
    { t: 'Barcode scanner', d: 'Process loans in seconds with barcodes.' },
    { t: 'Reporting', d: 'Charts and Excel export.' },
    { t: 'Backup', d: 'One-click secure backup and restore.' },
    { t: 'Settings', d: 'Panel title, theme and fine rate.' },
    { t: 'Users & roles', d: 'Role-based staff access.' },
  ],
  howTitle: 'Set up in 3 steps', howSub: '',
  steps: [
    { t: 'Register your library', d: 'Create your library with a 7-day free trial.' },
    { t: 'Add books & members', d: 'Enter inventory in minutes by barcode or manually.' },
    { t: 'Lend and report', d: 'Lending, returns and reports ready in one click.' },
  ],
  calc: { title: 'Time-saving calculator', books: 'Books', members: 'Members', monthly: 'Hours saved monthly', yearly: 'Hours saved yearly', note: 'Estimate based on time saved by automation.' },
  packages: {
    title: 'A license plan that fits you', sub: 'Start with your needs, upgrade as you grow.', featured: 'MOST POPULAR', trialTag: 'FREE',
    buy: 'Buy now / Get info', trial: 'Start 7-day free trial',
    footnote: 'Your data stays safe on every plan. Contact us for payment and invoicing.',
    limitsBooks: 'Books', limitsMembers: 'Members', limitsStaff: 'Staff', unlimited: 'Unlimited',
    tiers: { trial: 'Trial', monthly: 'Monthly', quarterly: '3 Months', semi_annual: '6 Months', annual: 'Yearly' },
  },
  faqTitle: 'Frequently asked questions',
  faqs: [
    { q: 'How does the trial work?', a: 'New accounts get a 7-day free trial with up to 30 books and 15 members and the core features.' },
    { q: 'Is our data kept separate?', a: 'Yes. Each library only sees its own data; all records are isolated per tenant.' },
    { q: 'What happens on upgrade?', a: 'Limits and unlocked features update to the new plan immediately. Remaining days are kept.' },
    { q: 'Are my data deleted when the license ends?', a: 'No. Your data is preserved; after renewal you continue where you left off.' },
    { q: 'How do I pay?', a: 'Reach us via WhatsApp or email and we will plan the right plan and invoicing together.' },
  ],
  about: {
    badge: 'About us',
    titlePre: 'One platform that carries', titleHi: 'your library forward',
    bullets: ['Isolated data per library', 'Fast barcode lending and returns', 'Secure backup and reporting'],
    statModules: 'Comprehensive modules', statCloud: 'Cloud-based', statAccess: 'Always available',
  },
  contact: {
    badge: 'Contact', title: 'Get in touch', sub: 'Write to us for information, a demo or any questions.',
    email: 'Email', phone: 'Phone', address: 'Address',
    formTitle: 'Send a message', formSub: 'Your message goes directly to info@polimersoft.com.',
    name: 'Full name', emailPh: 'Your email', phonePh: 'Phone (optional)', message: 'Your message',
    send: 'Send message', sending: 'Sending…', success: 'Your message was sent. We will get back to you shortly.', error: 'Could not send your message.',
    captcha: 'Security code', refresh: 'Refresh', whatsapp: 'Message on WhatsApp',
  },
  footer: { desc: 'Cloud-based, multi-tenant library automation.', product: 'Product', account: 'Account', contact: 'Contact', rights: 'All rights reserved.', kvkk: 'Privacy & Cookies', signup: 'Free sign-up', login: 'Sign in' },
  featureLabels: {
    catalog: 'Core cataloging and search',
    borrow: 'Lending and returns',
    daily_summary: 'Daily lending summary',
    isbn_lookup: 'Quick add by ISBN',
    pdf_labels: 'PDF barcode and shelf labels',
    whatsapp_reminder: 'One-click WhatsApp reminders',
    multi_staff: 'Multiple staff accounts',
    excel_export: 'Excel/CSV export',
    reports: 'Detailed statistics and reports',
  },
};

const de: LandingDict = {
  nav: { modules: 'Module', how: 'So funktioniert’s', packages: 'Pakete', about: 'Über uns', contact: 'Kontakt', faq: 'FAQ', login: 'Anmelden', trial: 'Kostenlos testen' },
  hero: {
    badge: 'Moderne Bibliotheksverwaltung · Multi-Tenant SaaS',
    titlePre: 'Verwalten Sie Ihre Bibliothek', titleHi: 'auf einer Plattform', titlePost: '',
    subtitle: 'Barcode-Ausleihe, Mitgliederverwaltung, Berichte und sichere Backups. Keine Einrichtung, in Minuten bereit. 7 Tage kostenlos.',
    ctaTrial: '7 Tage kostenlos starten', ctaWhats: 'Über WhatsApp schreiben', ctaLogin: 'Anmelden',
    note: 'Keine Kreditkarte · Keine Einrichtung · In Minuten bereit',
  },
  trust: [
    { t: 'In Sekunden', d: 'Barcode-Ausleihe' },
    { t: 'Ordentlicher Bestand', d: 'Bücher, Mitglieder, Regale' },
    { t: 'Sichere Daten', d: 'Mandantentrennung' },
    { t: 'Messbar', d: 'Berichte & Analysen' },
  ],
  modulesTitle: 'Alles, was Sie brauchen',
  modulesSub: 'Verwalten Sie jeden Schritt Ihrer Bibliothek an einem Ort.',
  modules: [
    { t: 'Dashboard', d: 'Bücher, Mitglieder, Ausleihen und Fristen auf einen Blick.' },
    { t: 'Buchverwaltung', d: 'Voller Bestand mit Bestand, Regal, ISBN und Kategorie.' },
    { t: 'Regaletiketten (PDF)', d: 'PDF-Etiketten für Regalpositionen per Klick.' },
    { t: 'Mitglieder', d: 'Schnelle Anmeldung und Kontaktverwaltung.' },
    { t: 'Ausleihe & Rückgabe', d: 'Fristen, Säumnis und Rückgabe.' },
    { t: 'Barcode-Scanner', d: 'Ausleihen in Sekunden per Barcode.' },
    { t: 'Berichte', d: 'Diagramme und Excel-Export.' },
    { t: 'Backup', d: 'Sicheres Backup und Wiederherstellen per Klick.' },
    { t: 'Einstellungen', d: 'Titel, Design und Mahngebühr.' },
    { t: 'Benutzer & Rollen', d: 'Rollenbasierter Personalzugriff.' },
  ],
  howTitle: 'In 3 Schritten starten', howSub: '',
  steps: [
    { t: 'Bibliothek registrieren', d: 'Erstellen Sie Ihre Bibliothek mit 7 Tagen kostenloser Testphase.' },
    { t: 'Bücher & Mitglieder erfassen', d: 'Bestand in Minuten per Barcode oder manuell eingeben.' },
    { t: 'Ausleihen & berichten', d: 'Ausleihe, Rückgabe und Berichte per Klick bereit.' },
  ],
  calc: { title: 'Zeitersparnis-Rechner', books: 'Bücher', members: 'Mitglieder', monthly: 'Gespart pro Monat (Std.)', yearly: 'Gespart pro Jahr (Std.)', note: 'Schätzung auf Basis der durch Automatisierung gesparten Zeit.' },
  packages: {
    title: 'Ein passendes Lizenzpaket', sub: 'Starten Sie nach Bedarf und wachsen Sie mit.', featured: 'BELIEBTESTE', trialTag: 'GRATIS',
    buy: 'Jetzt kaufen / Infos', trial: '7 Tage kostenlos testen',
    footnote: 'Ihre Daten sind in jedem Paket sicher. Kontaktieren Sie uns für Zahlung und Rechnung.',
    limitsBooks: 'Bücher', limitsMembers: 'Mitglieder', limitsStaff: 'Personal', unlimited: 'Unbegrenzt',
    tiers: { trial: 'Test', monthly: 'Monatlich', quarterly: '3 Monate', semi_annual: '6 Monate', annual: 'Jährlich' },
  },
  faqTitle: 'Häufige Fragen',
  faqs: [
    { q: 'Wie funktioniert die Testphase?', a: 'Neue Konten erhalten 7 Tage kostenlos mit bis zu 30 Büchern, 15 Mitgliedern und den Kernfunktionen.' },
    { q: 'Sind unsere Daten getrennt?', a: 'Ja. Jede Bibliothek sieht nur ihre eigenen Daten; alle Einträge sind je Mandant getrennt.' },
    { q: 'Was passiert beim Upgrade?', a: 'Limits und Funktionen werden sofort auf das neue Paket umgestellt. Resttage bleiben erhalten.' },
    { q: 'Werden Daten nach Ablauf gelöscht?', a: 'Nein. Ihre Daten bleiben erhalten; nach Verlängerung machen Sie weiter wie zuvor.' },
    { q: 'Wie bezahle ich?', a: 'Schreiben Sie uns über WhatsApp oder E-Mail; wir planen Paket und Rechnung gemeinsam.' },
  ],
  about: {
    badge: 'Über uns',
    titlePre: 'Eine Plattform, die Ihre Bibliothek', titleHi: 'in die Zukunft bringt',
    bullets: ['Getrennte Daten je Bibliothek', 'Schnelle Ausleihe per Barcode', 'Sichere Backups und Berichte'],
    statModules: 'Umfangreiche Module', statCloud: 'Cloud-basiert', statAccess: 'Stets verfügbar',
  },
  contact: {
    badge: 'Kontakt', title: 'Kontakt aufnehmen', sub: 'Schreiben Sie uns für Infos, Demo oder Fragen.',
    email: 'E-Mail', phone: 'Telefon', address: 'Adresse',
    formTitle: 'Nachricht senden', formSub: 'Ihre Nachricht geht direkt an info@polimersoft.com.',
    name: 'Vor- und Nachname', emailPh: 'Ihre E-Mail', phonePh: 'Telefon (optional)', message: 'Ihre Nachricht',
    send: 'Nachricht senden', sending: 'Wird gesendet…', success: 'Ihre Nachricht wurde gesendet. Wir melden uns bald.', error: 'Nachricht konnte nicht gesendet werden.',
    captcha: 'Sicherheitscode', refresh: 'Erneuern', whatsapp: 'Über WhatsApp schreiben',
  },
  footer: { desc: 'Cloud-basierte Multi-Tenant-Bibliotheksautomatisierung.', product: 'Produkt', account: 'Konto', contact: 'Kontakt', rights: 'Alle Rechte vorbehalten.', kvkk: 'Datenschutz & Cookies', signup: 'Kostenlos registrieren', login: 'Anmelden' },
  featureLabels: {
    catalog: 'Kernkatalogisierung und Suche',
    borrow: 'Ausleihe und Rückgabe',
    daily_summary: 'Tägliche Ausleihübersicht',
    isbn_lookup: 'Schnelles Hinzufügen per ISBN',
    pdf_labels: 'PDF-Barcode und Regaletiketten',
    whatsapp_reminder: 'WhatsApp-Erinnerungen per Klick',
    multi_staff: 'Mehrere Personalkonten',
    excel_export: 'Excel/CSV-Export',
    reports: 'Detaillierte Statistiken und Berichte',
  },
};

const ru: LandingDict = {
  nav: { modules: 'Модули', how: 'Как работает', packages: 'Тарифы', about: 'О нас', contact: 'Контакты', faq: 'Вопросы', login: 'Вход', trial: 'Попробовать' },
  hero: {
    badge: 'Современное управление библиотекой · SaaS',
    titlePre: 'Управляйте библиотекой', titleHi: 'на одной платформе', titlePost: '',
    subtitle: 'Выдача по штрихкоду, учёт читателей, отчёты и резервные копии. Без установки, готово за минуты. 7 дней бесплатно.',
    ctaTrial: 'Начать 7 дней бесплатно', ctaWhats: 'Написать в WhatsApp', ctaLogin: 'Вход',
    note: 'Без карты · Без установки · Готово за минуты',
  },
  trust: [
    { t: 'За секунды', d: 'Выдача по штрихкоду' },
    { t: 'Порядок в фонде', d: 'Книги, читатели, полки' },
    { t: 'Безопасные данные', d: 'Изоляция по учреждению' },
    { t: 'Измеримо', d: 'Отчёты и аналитика' },
  ],
  modulesTitle: 'Всё необходимое готово',
  modulesSub: 'Управляйте каждым этапом работы библиотеки в одном месте.',
  modules: [
    { t: 'Панель', d: 'Книги, читатели, выдачи и просрочки на одном экране.' },
    { t: 'Учёт книг', d: 'Полный фонд: наличие, полка, ISBN, категория.' },
    { t: 'Этикетки полок (PDF)', d: 'PDF-этикетки для полок в один клик.' },
    { t: 'Читатели', d: 'Быстрая регистрация и контакты.' },
    { t: 'Выдача и возврат', d: 'Сроки, просрочки и возвраты.' },
    { t: 'Сканер штрихкодов', d: 'Операции за секунды по штрихкоду.' },
    { t: 'Отчёты', d: 'Графики и экспорт в Excel.' },
    { t: 'Резервное копирование', d: 'Безопасная копия и восстановление в один клик.' },
    { t: 'Настройки', d: 'Название, тема и штраф.' },
    { t: 'Пользователи и роли', d: 'Доступ персонала по ролям.' },
  ],
  howTitle: 'Запуск за 3 шага', howSub: '',
  steps: [
    { t: 'Зарегистрируйте учреждение', d: 'Создайте библиотеку с 7-дневным бесплатным периодом.' },
    { t: 'Добавьте книги и читателей', d: 'Внесите фонд за минуты по штрихкоду или вручную.' },
    { t: 'Выдавайте и смотрите отчёты', d: 'Выдача, возврат и отчёты готовы в один клик.' },
  ],
  calc: { title: 'Калькулятор экономии времени', books: 'Книг', members: 'Читателей', monthly: 'Часов в месяц', yearly: 'Часов в год', note: 'Оценка на основе времени, которое экономит автоматизация.' },
  packages: {
    title: 'Подходящий тариф', sub: 'Начните с нужного объёма и расширяйтесь.', featured: 'ПОПУЛЯРНЫЙ', trialTag: 'БЕСПЛАТНО',
    buy: 'Купить / Узнать', trial: '7 дней бесплатно',
    footnote: 'Данные в безопасности на любом тарифе. Свяжитесь для оплаты и счёта.',
    limitsBooks: 'Книг', limitsMembers: 'Читателей', limitsStaff: 'Сотрудников', unlimited: 'Без лимита',
    tiers: { trial: 'Пробный', monthly: 'Месяц', quarterly: '3 месяца', semi_annual: '6 месяцев', annual: 'Год' },
  },
  faqTitle: 'Частые вопросы',
  faqs: [
    { q: 'Как работает пробный период?', a: 'Новым аккаунтам — 7 дней бесплатно: до 30 книг, 15 читателей и базовые функции.' },
    { q: 'Данные разделены?', a: 'Да. Каждая библиотека видит только свои данные; записи изолированы по учреждению.' },
    { q: 'Что при повышении тарифа?', a: 'Лимиты и функции сразу переключаются на новый тариф. Остаток дней сохраняется.' },
    { q: 'Удаляются ли данные после окончания?', a: 'Нет. Данные сохраняются; после продления вы продолжите с того же места.' },
    { q: 'Как оплатить?', a: 'Напишите нам в WhatsApp или на e-mail, и мы согласуем тариф и счёт.' },
  ],
  about: {
    badge: 'О нас',
    titlePre: 'Платформа, которая ведёт библиотеку', titleHi: 'в будущее',
    bullets: ['Изолированные данные', 'Быстрая выдача по штрихкоду', 'Безопасные копии и отчёты'],
    statModules: 'Модулей', statCloud: 'Облако', statAccess: 'Всегда доступно',
  },
  contact: {
    badge: 'Контакты', title: 'Свяжитесь с нами', sub: 'Напишите для информации, демо или вопросов.',
    email: 'E-mail', phone: 'Телефон', address: 'Адрес',
    formTitle: 'Отправить сообщение', formSub: 'Сообщение уйдёт напрямую на info@polimersoft.com.',
    name: 'Имя и фамилия', emailPh: 'Ваш e-mail', phonePh: 'Телефон (необязательно)', message: 'Сообщение',
    send: 'Отправить', sending: 'Отправка…', success: 'Сообщение отправлено. Мы скоро свяжемся.', error: 'Не удалось отправить.',
    captcha: 'Код безопасности', refresh: 'Обновить', whatsapp: 'Написать в WhatsApp',
  },
  footer: { desc: 'Облачная автоматизация библиотеки.', product: 'Продукт', account: 'Аккаунт', contact: 'Контакты', rights: 'Все права защищены.', kvkk: 'Приватность и cookies', signup: 'Регистрация', login: 'Вход' },
  featureLabels: {
    catalog: 'Базовый каталог и поиск',
    borrow: 'Выдача и возврат',
    daily_summary: 'Ежедневная сводка выдач',
    isbn_lookup: 'Быстрое добавление по ISBN',
    pdf_labels: 'PDF-штрихкоды и этикетки полок',
    whatsapp_reminder: 'Напоминания в WhatsApp',
    multi_staff: 'Несколько сотрудников',
    excel_export: 'Экспорт в Excel/CSV',
    reports: 'Подробные отчёты',
  },
};

const ar: LandingDict = {
  nav: { modules: 'الوحدات', how: 'كيف يعمل', packages: 'الباقات', about: 'من نحن', contact: 'اتصال', faq: 'الأسئلة', login: 'دخول', trial: 'تجربة مجانية' },
  hero: {
    badge: 'إدارة مكتبات حديثة · SaaS متعدد المؤسسات',
    titlePre: 'أدِر مكتبتك', titleHi: 'من منصة واحدة', titlePost: '',
    subtitle: 'إعارة بالباركود، إدارة الأعضاء، تقارير ونسخ احتياطي آمن. بدون تثبيت، جاهز خلال دقائق. مجانًا 7 أيام.',
    ctaTrial: 'ابدأ 7 أيام مجانًا', ctaWhats: 'راسلنا على واتساب', ctaLogin: 'دخول',
    note: 'بدون بطاقة · بدون تثبيت · جاهز خلال دقائق',
  },
  trust: [
    { t: 'في ثوانٍ', d: 'إعارة بالباركود' },
    { t: 'مخزون منظّم', d: 'كتب وأعضاء ورفوف' },
    { t: 'بيانات آمنة', d: 'عزل لكل مؤسسة' },
    { t: 'قابل للقياس', d: 'تقارير وتحليلات' },
  ],
  modulesTitle: 'كل ما تحتاجه جاهز',
  modulesSub: 'أدِر كل خطوة في مكتبتك من مكان واحد.',
  modules: [
    { t: 'لوحة التحكم', d: 'الكتب والأعضاء والإعارات والتأخير في شاشة واحدة.' },
    { t: 'إدارة الكتب', d: 'مخزون كامل مع الرف وISBN والتصنيف.' },
    { t: 'ملصقات الرفوف (PDF)', d: 'ملصقات PDF بضغطة واحدة.' },
    { t: 'الأعضاء', d: 'تسجيل سريع ومتابعة الاتصال.' },
    { t: 'الإعارة والإرجاع', d: 'مواعيد وتأخير وإرجاع.' },
    { t: 'قارئ الباركود', d: 'عمليات في ثوانٍ بالباركود.' },
    { t: 'التقارير', d: 'رسوم بيانية وتصدير Excel.' },
    { t: 'النسخ الاحتياطي', d: 'نسخ واستعادة آمنة بضغطة.' },
    { t: 'الإعدادات', d: 'العنوان والمظهر والغرامة.' },
    { t: 'المستخدمون والأدوار', d: 'وصول الموظفين حسب الدور.' },
  ],
  howTitle: 'الإعداد في 3 خطوات', howSub: '',
  steps: [
    { t: 'سجّل مؤسستك', d: 'أنشئ مكتبتك مع تجربة مجانية 7 أيام.' },
    { t: 'أضف الكتب والأعضاء', d: 'أدخل المخزون خلال دقائق بالباركود أو يدويًا.' },
    { t: 'أعِر واحصل على تقارير', d: 'الإعارة والإرجاع والتقارير جاهزة بضغطة.' },
  ],
  calc: { title: 'حاسبة توفير الوقت', books: 'الكتب', members: 'الأعضاء', monthly: 'ساعات شهريًا', yearly: 'ساعات سنويًا', note: 'تقدير مبني على الوقت الذي توفره الأتمتة.' },
  packages: {
    title: 'باقة ترخيص تناسبك', sub: 'ابدأ حسب حاجتك وارتقِ مع نموّك.', featured: 'الأكثر شعبية', trialTag: 'مجاني',
    buy: 'اشترِ الآن / معلومات', trial: 'جرّب 7 أيام مجانًا',
    footnote: 'بياناتك آمنة في كل باقة. تواصل معنا للدفع والفوترة.',
    limitsBooks: 'كتب', limitsMembers: 'أعضاء', limitsStaff: 'موظفون', unlimited: 'بلا حدود',
    tiers: { trial: 'تجريبي', monthly: 'شهري', quarterly: '3 أشهر', semi_annual: '6 أشهر', annual: 'سنوي' },
  },
  faqTitle: 'أسئلة شائعة',
  faqs: [
    { q: 'كيف تعمل التجربة؟', a: 'الحسابات الجديدة تحصل على 7 أيام مجانًا مع حتى 30 كتابًا و15 عضوًا والميزات الأساسية.' },
    { q: 'هل بياناتنا منفصلة؟', a: 'نعم. كل مكتبة ترى بياناتها فقط؛ السجلات معزولة لكل مؤسسة.' },
    { q: 'ماذا يحدث عند الترقية؟', a: 'تتحدث الحدود والميزات فورًا إلى الباقة الجديدة وتُحفظ الأيام المتبقية.' },
    { q: 'هل تُحذف بياناتي بانتهاء الترخيص؟', a: 'لا. تُحفظ بياناتك وتكمل من حيث توقفت بعد التجديد.' },
    { q: 'كيف أدفع؟', a: 'تواصل معنا عبر واتساب أو البريد ونرتّب الباقة والفاتورة معًا.' },
  ],
  about: {
    badge: 'من نحن',
    titlePre: 'منصة تنقل مكتبتك', titleHi: 'إلى المستقبل',
    bullets: ['بيانات معزولة لكل مكتبة', 'إعارة وإرجاع سريع بالباركود', 'نسخ احتياطي وتقارير آمنة'],
    statModules: 'وحدات شاملة', statCloud: 'سحابي', statAccess: 'متاح دائمًا',
  },
  contact: {
    badge: 'اتصال', title: 'تواصل معنا', sub: 'اكتب لنا للاستفسار أو طلب عرض أو أي سؤال.',
    email: 'البريد', phone: 'الهاتف', address: 'العنوان',
    formTitle: 'أرسل رسالة', formSub: 'رسالتك تذهب مباشرة إلى info@polimersoft.com.',
    name: 'الاسم الكامل', emailPh: 'بريدك الإلكتروني', phonePh: 'الهاتف (اختياري)', message: 'رسالتك',
    send: 'إرسال', sending: 'جارٍ الإرسال…', success: 'تم إرسال رسالتك. سنعاود التواصل قريبًا.', error: 'تعذّر إرسال الرسالة.',
    captcha: 'رمز الأمان', refresh: 'تحديث', whatsapp: 'راسلنا على واتساب',
  },
  footer: { desc: 'أتمتة مكتبات سحابية متعددة المؤسسات.', product: 'المنتج', account: 'الحساب', contact: 'اتصال', rights: 'جميع الحقوق محفوظة.', kvkk: 'الخصوصية وملفات الارتباط', signup: 'تسجيل مجاني', login: 'دخول' },
  featureLabels: {
    catalog: 'الفهرسة الأساسية والبحث',
    borrow: 'الإعارة والإرجاع',
    daily_summary: 'ملخص الإعارة اليومي',
    isbn_lookup: 'إضافة سريعة عبر ISBN',
    pdf_labels: 'باركود وملصقات PDF',
    whatsapp_reminder: 'تذكيرات واتساب بضغطة',
    multi_staff: 'حسابات موظفين متعددة',
    excel_export: 'تصدير Excel/CSV',
    reports: 'إحصاءات وتقارير مفصلة',
  },
};

export const LANDING_DICTS: Record<Locale, LandingDict> = { tr, en, de, ru, ar };

export function getLandingDict(locale: Locale): LandingDict {
  return LANDING_DICTS[locale] || tr;
}

// Paket kartları için ortak özellik sırası
export const CARD_FEATURES = ALL_FEATURES;
export { PLANS, PLAN_ORDER, type PlanKey, type FeatureKey };
