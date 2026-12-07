import React from 'react';
import { AlertTriangle } from 'lucide-react';

const CONTACT_EMAIL = 'info@polimersoft.com';

export default function LicenseBanner({ daysLeft, institutionCode }: { daysLeft: number; institutionCode?: string }) {
  const subject = encodeURIComponent(`Lisans Yenileme - ${institutionCode || ''}`);
  const body = encodeURIComponent(`Kurum Kodu: ${institutionCode || ''}\nLisans yenileme talebinde bulunmak istiyorum.`);
  return (
    <div className="w-full bg-amber-400/90 text-amber-950 text-xs md:text-sm font-medium px-4 py-2.5 flex items-center justify-center gap-3 flex-wrap">
      <span className="flex items-center gap-2">
        <AlertTriangle size={16} className="shrink-0" />
        {daysLeft <= 0
          ? 'Lisans süreniz bugün doluyor.'
          : `Lisans sürenizin dolmasına ${daysLeft} gün kaldı.`}{' '}
        Kesintisiz kullanım için bizimle iletişime geçin.
      </span>
      <a
        href={`mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`}
        className="underline font-bold whitespace-nowrap"
      >
        {CONTACT_EMAIL}
      </a>
    </div>
  );
}
