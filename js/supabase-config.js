/* Turizmlink — Supabase bağlantısı (tek merkez).
   Bu "publishable" anahtar tarayıcıda herkese açık olacak şekilde tasarlanmıştır;
   veriyi koruyan şey anahtarın gizliliği değil, veritabanındaki RLS kurallarıdır
   (bkz. supabase/kurulum.sql):
   - Misafir: rezervasyonlar tablosuna yalnızca EKLEME yapabilir, okuyamaz.
   - Otel paneli: kayıtları yalnızca panel şifresiyle çalışan fonksiyonla okur/günceller.
   - Elçi: yalnızca kendi kodunun sayısını ve kazancını görür (kişisel veri yok).
   - Başvurular (basvur.html, paylas.html): ziyaretçi yalnızca EKLER; liste panel şifresiyle (supabase/basvurular.sql).
   - Link tıklamaları: ziyaretçi yalnızca EKLER; otel yalnızca sayıları görür (supabase/asama0.sql). */
(function () {
  const SUPABASE_URL = 'https://stjapjlqogxzjbngmgei.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_Liq7KE2LudwZskNgF81kwA_qwIZVXUs';

  const lib = window.supabase;
  const client = lib && lib.createClient ? lib.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }) : null;

  const NO_CLIENT = { message: 'Veritabanı kütüphanesi yüklenemedi. İnternet bağlantınızı kontrol edin.' };
  const wrap = async (fn) => {
    if (!client) return { data: null, error: NO_CLIENT };
    try { return await fn(); } catch (e) { return { data: null, error: { message: e?.message || 'Bağlantı hatası' } }; }
  };

  /** Misafir rezervasyonu: yalnızca ekleme (geri okuma yok → misafir verisi sızmaz). */
  const rezervasyonEkle = (row) => wrap(() => client.from('rezervasyonlar').insert(row));

  /** Otel paneli: tüm rezervasyonlar (panel şifresi veritabanında kontrol edilir). */
  const otelRezervasyonlari = (sifre) => wrap(() => client.rpc('otel_rezervasyonlari', { sifre }));

  /** Otel paneli: durum güncelle (bekliyor / onaylandi / reddedildi). */
  const rezervasyonDurum = (sifre, id, durum) => wrap(() => client.rpc('rezervasyon_durum', { sifre, rez_id: String(id), yeni_durum: durum }));

  /** Elçi: kod(lar) için yalnızca sayı ve kazanç özeti. */
  const elciOzeti = (kodlar) => wrap(() => client.rpc('elci_ozeti', { kodlar }));

  /** Başvuru (Elçi ol / İçerik üret / Otelimi ekle): yalnızca ekleme, geri okuma yok. */
  const basvuruEkle = (row) => wrap(() => client.from('basvurular').insert(row));

  /** Yönetim: başvuruları panel şifresiyle listele / durumunu güncelle. */
  const basvuruListesi = (sifre) => wrap(() => client.rpc('basvuru_listesi', { sifre }));
  const basvuruDurum = (sifre, id, durum) => wrap(() => client.rpc('basvuru_durum', { sifre, b_id: String(id), yeni_durum: durum }));

  /** Elçi linki tıklaması: yalnızca ekleme (supabase/asama0.sql). Aynı oturumda kod başına bir kez. */
  const tiklamaEkle = (kod, sayfa) => {
    try {
      const k = `turizmlink:tik:${String(kod).toLowerCase()}`;
      if (sessionStorage.getItem(k)) return Promise.resolve({ data: null, error: null });
      sessionStorage.setItem(k, '1');
    } catch (e) { /* yoksay */ }
    return wrap(() => client.from('link_tiklamalari').insert({ kod: String(kod).slice(0, 40), sayfa: sayfa || null }));
  };

  /** Paylaşım kontrolü: kod(lar) için tıklama ve rezervasyon sayısı (kişisel veri yok). */
  const paylasimOzeti = (kodlar) => wrap(() => client.rpc('paylasim_ozeti', { kodlar }));

  /** Otel fiyatları ve kapalı günler (supabase/fiyatlar.sql): herkes okur, yalnızca panel şifresiyle kaydedilir. */
  const fiyatGetir = (otelId) => wrap(() => client.from('otel_fiyatlari').select('fiyat, guncellendi').eq('otel_id', otelId).maybeSingle());
  const fiyatKaydet = (sifre, otelId, fiyat) => wrap(() => client.rpc('fiyat_kaydet', { sifre, o_id: otelId, yeni: fiyat }));

  /** Kayıtlı içerik üretici sayısı (supabase/uretici.sql): eşiğin altındaysa null döner. */
  const ureticiSayisi = () => wrap(() => client.rpc('uretici_sayisi'));

  window.TLSupa = { ready: !!client, rezervasyonEkle, otelRezervasyonlari, rezervasyonDurum, elciOzeti, basvuruEkle, basvuruListesi, basvuruDurum, tiklamaEkle, paylasimOzeti, fiyatGetir, fiyatKaydet, ureticiSayisi };
})();
