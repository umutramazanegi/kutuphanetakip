import React from 'react';

const CONTACT_EMAIL = 'info@polimersoft.com';

export default function KvkkPage() {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-800" style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-3">
          <a href="/" className="flex items-center gap-2.5">
            <img src="/polimersoftlogo.png" alt="Polimersoft" className="h-8 w-8 rounded-lg bg-white p-1 object-contain" />
            <span className="font-bold text-slate-900">Polimersoft Kütüphane</span>
          </a>
          <a href="/kayit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500">Ücretsiz Dene</a>
        </div>
      </header>

      <main className="mx-auto max-w-4xl bg-white px-6 py-10 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">KVKK Aydınlatma Metni ve Çerez Politikası</h1>
        <p className="mt-1 text-sm text-slate-500">Son güncelleme: {new Date().getFullYear()}</p>

        <div className="mt-6 space-y-6 text-sm leading-relaxed text-slate-700">
          <p>
            Polimersoft Kütüphane Otomasyonu, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında kişisel verileri işler. Her kurumun verisi diğer kurumlardan izole biçimde saklanır.
          </p>

          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-2">1. İşlenen kişisel veriler</h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>Kimlik: ad, soyad, T.C. kimlik numarası</li>
              <li>İletişim: e-posta, telefon</li>
              <li>İşlem verileri: ödünç-iade hareketleri, üyelik durumu, gecikme cezaları</li>
              <li>Güvenlik verileri: oturum bilgisi, IP adresi, erişim kayıtları</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-2">2. İşleme amaçları</h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>Kütüphane ödünç-iade süreçlerinin yürütülmesi</li>
              <li>Üye kayıt ve stok takibi</li>
              <li>Raporlama ve yasal yükümlülüklerin yerine getirilmesi</li>
              <li>Sistem güvenliği ve hizmet sürekliliğinin sağlanması</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-2">3. Veri güvenliği</h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>Kurum verileri birbirinden izole edilir; her kurum yalnızca kendi verisini görür.</li>
              <li>Kullanıcı parolaları geri döndürülemez biçimde (bcrypt) saklanır.</li>
              <li>İki adımlı doğrulama (2FA) desteği sunulur.</li>
              <li>Bağlantılar HTTPS/TLS ile şifrelenir; giriş denemeleri IP bazında sınırlandırılır.</li>
              <li>Kurum verileri düzenli yedeklenebilir.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-2">4. Çerezler</h2>
            <p>Site yalnızca zorunlu çerezler kullanır:</p>
            <ul className="list-disc space-y-1 pl-5 mt-2">
              <li><strong>lib_token</strong>: güvenli oturum belirteci (zorunlu)</li>
              <li><strong>lib_cookie_consent_v1</strong>: çerez bilgilendirmesi onayının tarayıcıda saklanması (zorunlu)</li>
            </ul>
            <p className="mt-2">Reklam veya izleme amaçlı üçüncü taraf çerezleri kullanılmaz.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-2">5. İlgili kişi hakları</h2>
            <p>KVKK m.11 uyarınca; verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini, silinmesini ve işlemeye itiraz etme haklarına sahipsiniz. Talepleriniz için bizimle iletişime geçin.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-2">6. İletişim</h2>
            <p>Sorularınız için: <a href={`mailto:${CONTACT_EMAIL}`} className="text-blue-600 underline">{CONTACT_EMAIL}</a></p>
          </section>
        </div>

        <div className="mt-10">
          <a href="/" className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">Anasayfaya dön</a>
        </div>
      </main>
    </div>
  );
}
