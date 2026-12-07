// Tek kaynak: lisans paketleri ve özellik matrisi.
// Hem sunucu (server.ts) hem istemci (landing/panel) bu dosyayı kullanır.

export type PlanKey = 'trial' | 'monthly' | 'quarterly' | 'semi_annual' | 'annual';

export type FeatureKey =
  | 'catalog' // Temel kitap kataloglama & arama
  | 'borrow' // Ödünç verme & iade
  | 'daily_summary' // Günlük ödünç/iade özeti (gösterge paneli)
  | 'isbn_lookup' // ISBN ile hızlı kitap ekleme (otomatik veri)
  | 'pdf_labels' // PDF barkod & raf etiketi basımı
  | 'whatsapp_reminder' // Tek tıkla WhatsApp gecikme hatırlatma
  | 'multi_staff' // Çoklu personel/görevli yetkilendirme
  | 'excel_export' // Excel/CSV dışa aktarma
  | 'reports'; // Detaylı istatistik & raporlar

export interface PlanDef {
  key: PlanKey;
  name: string;
  days: number;
  maxBooks: number | null;
  maxMembers: number | null;
  maxStaff: number | null;
  features: FeatureKey[];
  tier: string;
}

export const ALL_FEATURES: FeatureKey[] = [
  'catalog',
  'borrow',
  'daily_summary',
  'isbn_lookup',
  'pdf_labels',
  'whatsapp_reminder',
  'multi_staff',
  'excel_export',
  'reports',
];

export const PLANS: Record<PlanKey, PlanDef> = {
  trial: {
    key: 'trial',
    name: 'Deneme',
    days: 7,
    maxBooks: 30,
    maxMembers: 15,
    maxStaff: 1,
    features: ['catalog', 'borrow'],
    tier: 'Ücretsiz Deneme',
  },
  monthly: {
    key: 'monthly',
    name: 'Aylık',
    days: 30,
    maxBooks: 300,
    maxMembers: 75,
    maxStaff: 1,
    features: ['catalog', 'borrow', 'daily_summary', 'isbn_lookup'],
    tier: 'Başlangıç',
  },
  quarterly: {
    key: 'quarterly',
    name: '3 Aylık',
    days: 90,
    maxBooks: 1000,
    maxMembers: 250,
    maxStaff: 3,
    features: ['catalog', 'borrow', 'daily_summary', 'isbn_lookup', 'pdf_labels', 'whatsapp_reminder', 'multi_staff'],
    tier: 'Okul & Kurs',
  },
  semi_annual: {
    key: 'semi_annual',
    name: '6 Aylık',
    days: 180,
    maxBooks: 3000,
    maxMembers: 750,
    maxStaff: 5,
    features: [
      'catalog',
      'borrow',
      'daily_summary',
      'isbn_lookup',
      'pdf_labels',
      'whatsapp_reminder',
      'multi_staff',
      'excel_export',
      'reports',
    ],
    tier: 'Kurum & Dernek',
  },
  annual: {
    key: 'annual',
    name: 'Yıllık',
    days: 365,
    maxBooks: null,
    maxMembers: null,
    maxStaff: null,
    features: [...ALL_FEATURES],
    tier: 'Kurumsal / Sınırsız',
  },
};

export const PLAN_ORDER: PlanKey[] = ['trial', 'monthly', 'quarterly', 'semi_annual', 'annual'];

export function isPlanKey(value: unknown): value is PlanKey {
  return typeof value === 'string' && (PLAN_ORDER as string[]).includes(value);
}

export function getPlan(key: PlanKey | string | null | undefined): PlanDef {
  return (isPlanKey(key) ? PLANS[key] : PLANS.trial) as PlanDef;
}

export function planHasFeature(plan: PlanKey | string | null | undefined, feature: FeatureKey): boolean {
  return getPlan(plan).features.includes(feature);
}

// Özellik etiketleri (panel kilidi ve tanıtım için)
export const FEATURE_LABELS: Record<FeatureKey, string> = {
  catalog: 'Temel kitap kataloglama ve arama',
  borrow: 'Ödünç verme ve iade takibi',
  daily_summary: 'Günlük ödünç/iade özeti',
  isbn_lookup: 'ISBN ile hızlı kitap ekleme',
  pdf_labels: 'PDF barkod ve raf etiketi basımı',
  whatsapp_reminder: 'Tek tıkla WhatsApp gecikme hatırlatma',
  multi_staff: 'Çoklu personel yetkilendirme',
  excel_export: 'Excel/CSV dışa aktarma',
  reports: 'Detaylı istatistik ve raporlar',
};

export function formatLimit(value: number | null, unit: string): string {
  return value == null ? `Sınırsız ${unit}` : `${value.toLocaleString('tr-TR')} ${unit}`;
}
