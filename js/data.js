/* Turizmlink — demo veri katmanı (localStorage). Backend gelene kadar mock "API". */
(function () {
  // v9: Tavsiye & paylaşım modeli. v10: Üçlü %5 + %10 ön ödeme (veri yapısı aynı, seed korunur).
  const KEY = 'turizmlink:v10';

  /* ---- Gelir modeli: Masada 4 taraf, herkese %5 ----
     Tüm oranlar odanın LİSTE fiyatı üzerinden (10.000 ₺ örneği):
     %5 Paylaşım indirimi → misafire (−500; misafirin toplamı 9.500)
     %5 Tavsiye komisyonu → linkle satışı getiren elçiye (brüt 500; link yoksa bu maliyet yok)
     %5 Platform payı     → Turizmlink (500)
     Tahsilat: elçi + platform payı (%10 = 1.000) rezervasyonda online ön ödeme olarak alınır;
     kalan 8.500 (%85) misafir tarafından check-in'de doğrudan otele ödenir. */
  const PRICING = { GUEST: 5, CREATOR: 5, PLATFORM: 5, TOTAL: 15, NET: 85, DEPOSIT: 10 };

  const REGIONS = ['Datça', 'Bodrum', 'Fethiye', 'Kaş', 'Antalya', 'Kapadokya', 'Marmaris', 'Alaçatı', 'Göcek'];
  const CATEGORIES = {
    otel: { label: 'Otel', icon: 'building' },
    tekne: { label: 'Tekne', icon: 'boat' },
    tur: { label: 'Tur', icon: 'compass' },
    restoran: { label: 'Restoran', icon: 'utensils' },
    aktivite: { label: 'Aktivite', icon: 'waves' },
  };
  const MODELS = {
    commission: { label: 'Tavsiye', filter: 'Tavsiye komisyonu', icon: 'percent', desc: `Linkle gelen her rezervasyondan liste fiyatının %${PRICING.CREATOR}'i elçiye.` },
  };

  const CURRENT = { business: 'b5', creator: 'c1' };

  function seed() {
    const now = Date.now();
    const day = 86400000;
    const SY = seasonYear(new Date(now)); // örnek tarihler için gelecek açık sezonun yılı
    return {
      businesses: [
        {
          id: 'b5', name: 'Casa Di Datça', region: 'Datça',
          // Bilgiler: casadidatca.com + otel sahibi (deniz mesafesi)
          tagline: 'Eski Datça\'nın karşısında, 10 dönümlük vadide taş mimarili butik otel.',
          about: 'Sadece 12 özel oda: her biri farklı dekore edilmiş, yüksek tavanlı ve aydınlık. Oda & kahvaltı konseptinde kahvaltı her sabah özenle hazırlanır; otelin Mamma Mia restoran & pizzeriası yeni sezonda açılıyor. Selvili bahçeler, taş yollar, geniş verandalar ve havuz başında sakin bir tatil.',
          features: ['Kahvaltı dahil', 'Açık havuz', 'Denize 3 km · 7–8 dk', 'Eski Datça\'ya birkaç dakika', 'Mamma Mia restoran & pizzeria (yeni sezon)', 'Evcil hayvan kabul edilir'],
          info: [
            ['Sezon', 'Nisan – Ekim sonu'], ['Konsept', 'Oda & kahvaltı'], ['Restoran', 'Mamma Mia · yeni sezonda açılıyor'],
            ['Deniz', '3 km · araçla 7–8 dakika'], ['Koylar', 'Birçok koy ve plaj araçla 10–15 dakika'],
            ['Çocuk', '7 yaş ve üzeri yetişkin sayılır'], ['Evcil hayvan', 'Kabul edilir'],
          ],
          address: 'Datça Mah. Küme 1 Evleri No: 6, Datça / Muğla',
          phone: '0544 633 34 35',
          // Fotoğraflar: assets/casadidatca (kaynak: GORSELLER/CASADIDATCA, tools/casadidatca-gorseller.sh ile rötuşlu)
          cover: 'assets/casadidatca/hero.jpg',
          gallery: [
            ['havuz-aksam', 'Akşam havuz başı'], ['tas-villa', 'Taş villa'], ['restoran-teras', 'Mamma Mia terası'],
            ['kahvalti', 'Kahvaltı'], ['drone-gunbatimi', 'Gün batımında otel'], ['salon-manzara', 'Manzaralı salon'],
            ['somine-kutuphane', 'Şömineli kütüphane'], ['tas-kemer', 'Taş kemerler'], ['bahce-yolu', 'Bahçe yolu'], ['havuz-gece', 'Gece havuz'], ['capri-veranda', 'Capri bahçe evi verandası'],
          ].map(([f, t]) => ({ src: 'assets/casadidatca/gallery/' + f + '.jpg', thumb: 'assets/casadidatca/thumbs/' + f + '.jpg', title: t })),
          media: [
            ['villa-aksam', 'Taş villa, akşam', 'Story'], ['havuz', 'Havuz başı', 'Reels kapağı'], ['restoran', 'Mamma Mia terası', 'Story'],
            ['kahvalti', 'Kahvaltı sofrası', 'Reels kapağı'], ['yesil-kapi', 'Yeşil kapı', 'Story'], ['tas-kemer', 'Taş kemerler', 'Story'],
            ['drone', 'Gün batımında Datça', 'Reels kapağı'], ['oda', 'Cinque Terre odası', 'Story'], ['capri-bahce', 'Capri bahçe evi', 'Story'],
          ].map(([f, t, fmt]) => ({ id: f, src: 'assets/casadidatca/story/' + f + '.jpg', thumb: 'assets/casadidatca/story/thumbs/' + f + '.jpg', title: t, format: fmt })),
          // Sezonluk fiyat kuralları (otel sahibi, 2026-11): Temmuz 1. kategori 2 kişi 9.000 ₺, her kategori +%10;
          // Haziran = Temmuz −%20, Mayıs = Haziran −%10, Nisan = Mayıs −%10, Ağustos = Temmuz +%10,
          // 1–15 Eylül = Temmuz, 16 Eylül–30 Ekim = Mayıs; 2 kişi dışındaki her 7+ yaş kişi +2.000 ₺, tek kişi −1.000 ₺; yukarı 100 ₺'ye yuvarla.
          pricing: { base: 9000, step: 0.10, jun: 0.20, may: 0.10, apr: 0.10, aug: 0.10, extra: 2000, single: 1000, roundTo: 100, cats: 4 },
          rooms: [
            { id: 'lerici', name: 'Lerici', desc: 'Çift kişilik · terasa açılır', guests: 2, cat: 1, img: 'assets/casadidatca/rooms/lerici.jpg' },
            { id: 'orvieto', name: 'Orvieto', desc: 'Çift kişilik', guests: 2, cat: 1, img: 'assets/casadidatca/rooms/orvieto.jpg' },
            { id: 'arezzo', name: 'Arezzo', desc: 'Çift + tek kişilik yatak', guests: 3, cat: 1, img: 'assets/casadidatca/rooms/arezzo.jpg' },
            { id: 'lucca', name: 'Lucca', desc: 'Tek kişilik yataklar + oturma köşesi', guests: 3, cat: 2, img: 'assets/casadidatca/rooms/lucca.jpg' },
            { id: 'portofino', name: 'Portofino', desc: 'Çift kişilik · manzaralı pencere kenarı', guests: 2, cat: 2, img: 'assets/casadidatca/rooms/portofino.jpg' },
            { id: 'cinque-terre', name: 'Cinque Terre', desc: 'Çift kişilik · manzaralı pencere kenarı', guests: 2, cat: 3, img: 'assets/casadidatca/rooms/cinque-terre.jpg' },
            { id: 'garda', name: 'Garda', desc: 'Geniş oda · bahçeye açılan kapı', guests: 3, cat: 3, img: 'assets/casadidatca/rooms/garda.jpg' },
            { id: 'iseo', name: 'Iseo-Como-Maggiore', desc: 'Geniş oda · bahçeye açılan kapı', guests: 3, cat: 3, img: 'assets/casadidatca/rooms/iseo.jpg' },
            { id: 'capri', name: 'Capri', desc: 'Bahçe evi · veranda ve mutfak', guests: 4, cat: 4, img: 'assets/casadidatca/rooms/capri.jpg' },
            { id: 'elba', name: 'Elba', desc: 'Aile dairesi · mutfak ve oturma alanı', guests: 5, cat: 4, img: 'assets/casadidatca/rooms/elba.jpg' },
          ],
          // Otelin kapattığı günler (extranet'te yönetilecek) — örnek: gelecek sezondan birkaç gün
          closed: ['06-05', '06-06', '07-18', '07-19', '08-14', '08-15'].map((md) => `${SY}-${md}`),
        },
      ],
      creators: [
        { id: 'c1', name: 'Ayşe Gezgin', handle: '@aysegezgin', platform: 'Instagram', followers: 48000 },
        { id: 'c2', name: 'Mert Rota', handle: '@mertrota', platform: 'YouTube', followers: 120000 },
        { id: 'c3', name: 'Deniz & Can', handle: '@ikimizyoldayiz', platform: 'TikTok', followers: 86000 },
      ],
      offers: [
        {
          id: 'o8', businessId: 'b5', title: 'Casa Di Datça — Elçi tavsiye programı', category: 'otel', region: 'Datça',
          description: 'Taş mimarili, havuzlu butik otelimizi sevdiklerine önerecek elçiler arıyoruz. Linkinle gelen misafir %5 indirimle kalır, sen her rezervasyondan %5 nakit kazanırsın.',
          price: 9000, unit: 'gece', model: 'commission', stay: null,
          deliverables: ['1 dikey video (Reels/TikTok, min. 30 sn)', '3 Story (link sticker\'lı)', 'Google yorum'],
          minFollowers: 5000, active: true, createdAt: now - 1 * 3600000,
        },
      ],
      applications: [
        {
          id: 'a6', offerId: 'o8', creatorId: 'c1', status: 'approved', code: 'AYSE-DATCA',
          message: 'Ege rotası serimde Datça bölümünü Casa Di Datça\'da çekmek isterim.', clicks: 318, sales: 4, revenue: 85500,
          createdAt: now - 6 * day, decidedAt: now - 6 * day + 3600000,
        },
        {
          id: 'a7', offerId: 'o8', creatorId: 'c2', status: 'pending', code: null,
          message: 'Datça–Knidos vlog\'umda otelinizde konaklamak isterim. Ortalama izlenme 60B.', clicks: 0, sales: 0, revenue: 0,
          createdAt: now - 3 * 3600000,
        },
        {
          id: 'a8', offerId: 'o8', creatorId: 'c3', status: 'approved', code: 'DENIZCAN-DATCA',
          message: 'Çift olarak sakin koy tatili içerikleri üretiyoruz.', clicks: 190, sales: 2, revenue: 42750,
          createdAt: now - 9 * day, decidedAt: now - 8 * day,
        },
      ],
      // Misafir ön talepleri (hotel.html → extranet onayı → satış elçiye işlenir)
      requests: [
        {
          id: 'q1', businessId: 'b5', offerId: 'o8', code: 'AYSE-DATCA', roomId: 'cinque-terre', guestName: 'Elif K.', phone: '05xx xxx 12 34', guests: 2,
          checkIn: `${SY}-07-10`, checkOut: `${SY}-07-13`, nights: 3,
          list: 32700, discount: 1635, total: 31065, status: 'pending', createdAt: now - 2 * 3600000,
        },
      ],
    };
  }

  /* ---------- Sezon & fiyat motoru (hotel.html, extranet ve Excel aynı kuralları kullanır) ---------- */
  const SEASONS = [
    { key: 'apr', label: 'Nisan', range: '1–30 Nisan' }, { key: 'may', label: 'Mayıs', range: '1–31 Mayıs' },
    { key: 'jun', label: 'Haziran', range: '1–30 Haziran' }, { key: 'jul', label: 'Temmuz', range: '1–31 Temmuz' },
    { key: 'aug', label: 'Ağustos', range: '1–31 Ağustos' }, { key: 'sep1', label: 'Eylül (1. yarı)', range: '1–15 Eylül' },
    { key: 'sep2', label: 'Eylül–Ekim', range: '16 Eylül – 30 Ekim' },
  ];
  /** ISO gün → sezon anahtarı; sezon dışıysa null (otel 1 Nisan – 30 Ekim açık). */
  function seasonOf(iso) {
    const m = +iso.slice(5, 7), d = +iso.slice(8, 10);
    return ({ 4: 'apr', 5: 'may', 6: 'jun', 7: 'jul', 8: 'aug' })[m]
      || (m === 9 ? (d <= 15 ? 'sep1' : 'sep2') : m === 10 && d <= 30 ? 'sep2' : null);
  }
  /** Bugünden sonraki ilk açık sezonun yılı. */
  function seasonYear(date) {
    const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    return m > 10 || (m === 10 && d > 30) ? y + 1 : y;
  }
  /** Kategori × sezon → 2 kişilik gecelik fiyat tablosu ({1: {apr, may, ...}, 2: ...}). */
  function seasonTable(p) {
    const up = (x) => Math.ceil(Math.round(x * 100) / 100 / p.roundTo) * p.roundTo;
    const out = {};
    for (let c = 1; c <= (p.cats || 4); c++) {
      const jul = p.base * Math.pow(1 + p.step, c - 1);
      const jun = jul * (1 - p.jun), may = jun * (1 - p.may), apr = may * (1 - p.apr), aug = jul * (1 + p.aug);
      out[c] = { apr: up(apr), may: up(may), jun: up(jun), jul: up(jul), aug: up(aug), sep1: up(jul), sep2: up(may) };
      // Otelin hücreye elle yazdığı sabit fiyat kuralın önüne geçer (p.fixed = { kategori: { sezon: fiyat } }).
      Object.entries((p.fixed && p.fixed[c]) || {}).forEach(([k, v]) => { if (k in out[c] && v > 0) out[c][k] = Math.round(v); });
      Object.keys(out[c]).forEach((k) => { out[c][k] = Math.max(0, out[c][k]); });
    }
    return out;
  }
  /** Bir gecenin fiyatı (persons = 7 yaş ve üzeri kişi sayısı); sezon dışıysa null. */
  function nightPriceOf(biz, room, iso, persons = 2) {
    if (!biz?.pricing) return room.price; // sezon kuralı olmayan işletme: sabit fiyat
    const key = seasonOf(iso);
    if (!key) return null;
    const base = seasonTable(biz.pricing)[room.cat || 1][key];
    if (persons <= 1) return base - biz.pricing.single;
    return base + Math.max(0, persons - 2) * biz.pricing.extra;
  }

  function isoDay(ts) { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* bozuk veri ya da erişim yok */ }
    const s = seed();
    save(s);
    return s;
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* yoksay */ }
  }

  let state = load();
  const uid = (p) => p + Math.random().toString(36).slice(2, 8);
  const pct = (amount, rate) => Math.round((amount * rate) / 100);

  function makeCode(creator, offer) {
    const name = creator.name.split(' ')[0].toLocaleUpperCase('tr-TR')
      .replace(/Ç/g, 'C').replace(/Ğ/g, 'G').replace(/İ/g, 'I').replace(/Ö/g, 'O').replace(/Ş/g, 'S').replace(/Ü/g, 'U')
      .replace(/[^A-Z]/g, '');
    return `${name}-${offer.id.toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  }

  const DB = {
    REGIONS, CATEGORIES, MODELS, PRICING, CURRENT, pct,

    reset() { state = seed(); save(state); },

    business(id) { return state.businesses.find((b) => b.id === id); },
    /** İlk sürümden kalan örnek (demo) kayıtlar: gerçek kişi değildir, panelde "Örnek" etiketiyle gösterilir. */
    isDemo(x) { return !!x && ['c1', 'c2', 'c3', 'a6', 'a7', 'a8', 'q1'].includes(x.id); },
    creator(id) { return state.creators.find((c) => c.id === id); },
    offer(id) { return state.offers.find((o) => o.id === id); },
    offers(filter = {}) {
      return state.offers
        .filter((o) => (filter.businessId ? o.businessId === filter.businessId : true))
        .filter((o) => (filter.activeOnly ? o.active : true))
        .sort((a, b) => b.createdAt - a.createdAt);
    },
    createOffer(data) {
      const o = { id: uid('o'), active: true, createdAt: Date.now(), ...data };
      state.offers.push(o); save(state); return o;
    },
    toggleOffer(id) {
      const o = DB.offer(id); if (o) { o.active = !o.active; save(state); } return o;
    },

    applications(filter = {}) {
      return state.applications
        .filter((a) => (filter.creatorId ? a.creatorId === filter.creatorId : true))
        .filter((a) => (filter.offerId ? a.offerId === filter.offerId : true))
        .filter((a) => (filter.businessId ? DB.offer(a.offerId)?.businessId === filter.businessId : true))
        .filter((a) => (filter.status ? a.status === filter.status : true))
        .sort((a, b) => b.createdAt - a.createdAt);
    },
    applicationFor(offerId, creatorId) {
      return state.applications.find((a) => a.offerId === offerId && a.creatorId === creatorId);
    },
    apply(offerId, creatorId, message) {
      if (DB.applicationFor(offerId, creatorId)) return null;
      const a = { id: uid('a'), offerId, creatorId, status: 'pending', code: null, message, clicks: 0, sales: 0, revenue: 0, createdAt: Date.now() };
      state.applications.push(a); save(state); return a;
    },
    decide(appId, approve) {
      const a = state.applications.find((x) => x.id === appId);
      if (!a || a.status !== 'pending') return a;
      a.status = approve ? 'approved' : 'rejected';
      a.decidedAt = Date.now();
      if (approve) a.code = makeCode(DB.creator(a.creatorId), DB.offer(a.offerId));
      save(state); return a;
    },
    // Eski kodlar (aliases) da geçerli kalır: elçi kodunu değiştirse bile paylaşılmış linkler kırılmaz.
    byCode(code) { return state.applications.find((a) => a.status === 'approved' && (a.code === code || (a.aliases || []).includes(code))); },
    trackClick(code) {
      const a = DB.byCode(code); if (a) { a.clicks++; save(state); } return a;
    },
    trackSale(code, amount) {
      const a = DB.byCode(code); if (a) { a.sales++; a.revenue += amount; save(state); } return a;
    },

    /* ---- Ön talepler ---- */
    requests(filter = {}) {
      return (state.requests || [])
        .filter((q) => (filter.businessId ? q.businessId === filter.businessId : true))
        .filter((q) => (filter.status ? q.status === filter.status : true))
        .sort((a, b) => b.createdAt - a.createdAt);
    },
    createRequest(data) {
      state.requests = state.requests || [];
      const q = { id: uid('q'), status: 'pending', createdAt: Date.now(), ...data };
      state.requests.push(q); save(state); return q;
    },
    /** Otel ön talebi onaylarsa satış, varsa elçinin koduna işlenir. */
    decideRequest(id, approve) {
      const q = (state.requests || []).find((x) => x.id === id);
      if (!q || q.status !== 'pending') return q;
      q.status = approve ? 'approved' : 'rejected';
      q.decidedAt = Date.now();
      save(state);
      if (approve && q.code) DB.trackSale(q.code, q.list); // ciro = liste fiyatı (brüt)
      return q;
    },
    /** Elçinin kodlarıyla gelen, otel onayı bekleyen ön talepler. */
    pendingRequestsFor(creatorId) {
      const codes = new Set(DB.applications({ creatorId, status: 'approved' }).flatMap((x) => [x.code, ...(x.aliases || [])]));
      return DB.requests({ status: 'pending' }).filter((q) => q.code && codes.has(q.code));
    },

    /** Elçi kendi ref kodunu belirler. Hata varsa { error } döner. */
    setCode(appId, raw) {
      const a = state.applications.find((x) => x.id === appId && x.status === 'approved');
      if (!a) return { error: 'Onaylı iş birliği bulunamadı.' };
      const code = String(raw || '').trim().toLocaleUpperCase('tr-TR')
        .replace(/Ç/g, 'C').replace(/Ğ/g, 'G').replace(/İ/g, 'I').replace(/Ö/g, 'O').replace(/Ş/g, 'S').replace(/Ü/g, 'U')
        .replace(/\s+/g, '-');
      if (!/^[A-Z0-9-]{4,20}$/.test(code)) return { error: 'Kod 4–20 karakter olmalı; harf, rakam ve tire kullanılabilir.' };
      if (code === a.code) return { code };
      if (state.applications.some((x) => x !== a && (x.code === code || (x.aliases || []).includes(code)))) return { error: 'Bu kod başka bir elçide kullanılıyor.' };
      a.aliases = [...new Set([...(a.aliases || []), a.code])].filter((c) => c !== code);
      a.code = code; save(state);
      return { code };
    },

    /* ---- Otel: takvim & fiyat ---- */
    toggleClosed(businessId, day) {
      const b = DB.business(businessId); if (!b) return false;
      b.closed = b.closed || [];
      const i = b.closed.indexOf(day);
      if (i >= 0) b.closed.splice(i, 1); else b.closed.push(day);
      save(state); return i < 0;
    },
    /* ---- Sezonluk fiyat ---- */
    SEASONS, seasonOf, seasonTable,
    nightPrice: nightPriceOf,
    /** Konaklama teklifi: gece gece fiyat (sezon geçişleri dahil). Sezon dışı gece varsa { error }. */
    stayQuote(biz, room, checkIn, checkOut, persons = 2) {
      const nights = [];
      for (let d = new Date(`${checkIn}T00:00:00`); isoDay(d) < checkOut; d.setDate(d.getDate() + 1)) {
        const iso = isoDay(d);
        const price = nightPriceOf(biz, room, iso, persons);
        if (price == null) return { error: 'season', date: iso };
        nights.push({ date: iso, season: biz.pricing ? seasonOf(iso) : null, price });
      }
      return { nights, list: nights.reduce((n, x) => n + x.price, 0) };
    },
    /** Odanın en düşük 2 kişilik gecelik fiyatı ("…'den başlayan"). */
    fromPrice(biz, room) {
      if (!biz?.pricing) return room.price;
      return Math.min(...Object.values(seasonTable(biz.pricing)[room.cat || 1]));
    },
    setPricing(businessId, p) {
      const b = DB.business(businessId); if (!b) return null;
      b.pricing = { ...b.pricing, ...p }; save(state); return b.pricing;
    },
    /** Veritabanına giden fiyat paketi: sezon kuralları + oda kategorileri + kapalı günler. */
    fiyatPaketi(businessId) {
      const b = DB.business(businessId); if (!b) return null;
      return { pricing: b.pricing || null, cats: Object.fromEntries((b.rooms || []).map((r) => [r.id, r.cat || 1])), closed: [...(b.closed || [])].sort() };
    },
    /** Veritabanından gelen fiyat paketini uygular (doğrulayarak). Değişiklik olduysa true döner. */
    fiyatUygula(businessId, f, guncellendi) {
      const b = DB.business(businessId); if (!b || !f || typeof f !== 'object') return false;
      const before = JSON.stringify([DB.fiyatPaketi(businessId), b.fiyatGuncel || null]);
      const p = f.pricing;
      const okNum = (v) => Number.isFinite(v) && v >= 0;
      const okFixed = (fx) => fx == null || (typeof fx === 'object' && Object.values(fx).every((row) => row && typeof row === 'object' && Object.values(row).every((v) => Number.isFinite(v) && v > 0 && v < 10000000)));
      if (p && typeof p === 'object' && p.base > 0 && p.roundTo > 0 && Object.entries(p).every(([k, v]) => (k === 'fixed' ? okFixed(v) : okNum(v)))) b.pricing = { ...b.pricing, ...p, fixed: p.fixed || {} };
      if (f.cats && typeof f.cats === 'object') (b.rooms || []).forEach((r) => { const c = +f.cats[r.id]; if (c >= 1 && c <= 4) r.cat = Math.round(c); });
      if (Array.isArray(f.closed)) b.closed = f.closed.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d));
      if (guncellendi) b.fiyatGuncel = guncellendi;
      save(state);
      return JSON.stringify([DB.fiyatPaketi(businessId), b.fiyatGuncel || null]) !== before;
    },
    /** Güncel fiyatı Supabase'den çekip uygular; bağlantı yoksa yerel/varsayılan fiyat kalır. */
    async fiyatEsitle(businessId) {
      if (!window.TLSupa?.ready) return false;
      const { data, error } = await TLSupa.fiyatGetir(businessId);
      if (error || !data) return false;
      return DB.fiyatUygula(businessId, data.fiyat, data.guncellendi);
    },
    setRoomCat(businessId, roomId, cat) {
      const r = DB.business(businessId)?.rooms?.find((x) => x.id === roomId);
      if (!r) return null;
      r.cat = Math.min(4, Math.max(1, +cat || 1)); save(state); return r;
    },

    /** Misafir fiyatı: liste − %5 paylaşım indirimi (paylaşım jesti seçiliyse).
        Ön ödeme her zaman %10 (elçi payı + platform payı); kalanı otelde ödenir.
        Elçisiz gelen misafirde elçi payı da Turizmlink'e kalır (misafir Turizmlink reklamıyla gelmiştir). */
    guestPrice(list, share) {
      const discount = share ? pct(list, PRICING.GUEST) : 0;
      const total = list - discount;
      const deposit = pct(list, PRICING.PLATFORM) + pct(list, PRICING.CREATOR);
      return { list, discount, total, deposit, atHotel: total - deposit };
    },

    /* ---- Gelir hesapları (tek kaynak) — hepsi liste fiyatı üzerinden ---- */
    /** Bir elçinin getirdiği ciro (liste fiyatı) için dağılım: %5 misafir, %5 elçi, %5 platform, %85 otel. */
    split(app) {
      const list = app.revenue || 0;
      const guest = pct(list, PRICING.GUEST), creator = pct(list, PRICING.CREATOR), platform = pct(list, PRICING.PLATFORM);
      return { list, guest, creator, platform, net: list - guest - creator - platform };
    },
    commissionOf(app) { return DB.split(app).creator; },
    /** Tek rezervasyonun dağılımı: ön ödeme her zaman %10. Ref koduyla gelen satışta %5 elçiye,
        elçisiz satışta o %5 de Turizmlink'e (reklam/pazarlama payı). */
    requestSplit(q) {
      const creator = q.code ? pct(q.list, PRICING.CREATOR) : 0;
      const platform = pct(q.list, PRICING.PLATFORM) + (q.code ? 0 : pct(q.list, PRICING.CREATOR));
      const deposit = creator + platform; // online ön ödeme (Turizmlink tahsil eder)
      return { list: q.list, discount: q.discount || 0, paid: q.total, creator, platform, deposit, net: q.total - deposit };
    },

    /** Ticari ileti izni metni (ayrı, isteğe bağlı, işaretsiz gelir; KVKK onayından bağımsız). */
    // Yayında olan gerçek oteller (ana sayfa koleksiyonu ve lokasyon kartları bunu kullanır)
    LIVE_IDS: ['b5'],
    ILETI_IZNI: 'Turizmlink\'ten yeni lokasyon, kampanya ve tatil hatırlatmalarını (e-posta, SMS, WhatsApp) almak istiyorum. İstediğim an tek mesajla vazgeçebilirim.',

    /** Aktif elçi kodu: URL'deki ?ref= (görülünce 30 gün hatırlanır) yoksa hafızadaki kod.
        Biçimi geçersiz kodlar yok sayılır. Ana sayfa ve otel sayfası aynı kodu kullanır. */
    activeRef() {
      const KEY = 'turizmlink:ref', TTL = 30 * 86400000;
      const ok = (c) => /^[A-Za-z0-9ÇĞİÖŞÜçğıöşü-]{3,20}$/.test(c || '');
      const fromUrl = (new URLSearchParams(location.search).get('ref') || '').trim();
      try {
        if (ok(fromUrl)) { localStorage.setItem(KEY, JSON.stringify({ code: fromUrl, at: Date.now() })); return fromUrl; }
        const s = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (s && ok(s.code) && Date.now() - s.at < TTL) return s.code;
      } catch (e) { if (ok(fromUrl)) return fromUrl; }
      return '';
    },

    /** Elçi linki: misafiri otelin rezervasyon sayfasına (hotel.html) kodla götürür. */
    affiliateUrl(code) {
      return new URL(`hotel.html?ref=${encodeURIComponent(code)}`, location.href).href;
    },
  };

  window.DB = DB;
})();
