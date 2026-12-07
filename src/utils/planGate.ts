// İstemci tarafı lisans bağlamı ve özellik kapısı.
// App, giriş sonrası setPlanContext ile doldurur. Kilitli özellik denendiğinde
// global bir "yükselt" modalı tetiklenir.

export interface PlanContext {
  features: string[];
  planName: string;
  whatsapp: string;
}

let ctx: PlanContext = { features: [], planName: '', whatsapp: '' };

type UpgradeListener = (featureLabel: string) => void;
const listeners = new Set<UpgradeListener>();

export function setPlanContext(next: Partial<PlanContext>) {
  ctx = { ...ctx, ...next };
}

export function getPlanContext(): PlanContext {
  return ctx;
}

export function planHas(feature: string): boolean {
  return ctx.features.includes(feature);
}

export function currentPlanName(): string {
  return ctx.planName || 'mevcut';
}

export function onUpgradeRequest(listener: UpgradeListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emitUpgrade(featureLabel: string) {
  if (listeners.size === 0) {
    // Dinleyici yoksa kullanıcıyı yine bilgilendir
    window.alert(`Bu özellik ${currentPlanName()} paketinde yer almamaktadır. Kullanmak için paketinizi yükseltin.`);
    return;
  }
  for (const l of listeners) l(featureLabel);
}

export function upgradeWhatsappLink(): string | null {
  const digits = (ctx.whatsapp || '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  const text = `Merhaba, Polimersoft Kütüphane Otomasyonu için ${currentPlanName()} paketimden üst pakete geçmek ve lisans yükseltmek istiyorum.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Özellik açıksa çalıştırır; kapalıysa yükseltme modalını açar. */
export function guardFeature(feature: string, featureLabel: string, onAllowed: () => void) {
  if (planHas(feature)) {
    onAllowed();
    return;
  }
  emitUpgrade(featureLabel);
}
