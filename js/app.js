/* Turizmlink — panel uygulaması (hash router + görünümler)
   app.html (data-portal="creator") ve extranet.html (data-portal="business") bu dosyayı paylaşır. */
(function () {
  const { REGIONS, CATEGORIES, PRICING, CURRENT, pct } = DB;
  const $app = document.getElementById('app');
  const $modal = document.getElementById('modal');
  const $modalCard = document.getElementById('modalCard');
  const $toast = document.getElementById('toast');
  const PORTAL = document.body.dataset.portal === 'business' ? 'business' : 'creator';
  const HOME_ROUTE = PORTAL === 'business' ? '/b/dashboard' : '/c/dashboard';

  /* ---------- Yardımcılar ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tl = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
  const num = new Intl.NumberFormat('tr-TR');
  const money = (n) => tl.format(Math.round(n || 0));
  const compact = (n) => new Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  function ago(ts) {
    const m = Math.round((Date.now() - ts) / 60000);
    if (m < 1) return 'şimdi';
    if (m < 60) return `${m} dk önce`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} sa önce`;
    return `${Math.round(h / 24)} gün önce`;
  }

  // Rol, sayfanın kendisinden gelir (her portal tek role ait).
  const getRole = () => PORTAL;

  let toastTimer;
  function toast(msg) {
    $toast.textContent = msg;
    $toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $toast.classList.remove('show'), 2400);
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (_) { /* yoksay */ }
      ta.remove();
    }
    toast('Link kopyalandı');
  }

  function openModal(html) {
    $modalCard.innerHTML = html;
    $modal.hidden = false;
    document.body.style.overflow = 'hidden';
    $modalCard.querySelector('textarea, input, button:not(.modal-close)')?.focus({ preventScroll: true });
  }
  function closeModal() {
    $modal.hidden = true;
    document.body.style.overflow = '';
  }

  const { ic } = TLIcons;

  /* ---------- Küçük bileşenler ---------- */
  const cat = (o) => CATEGORIES[o.category] || { label: o.category, icon: 'pin' };

  function rewardChips() {
    return `<span class="chip chip-commission">${ic('percent')} %${PRICING.CREATOR} tavsiye komisyonu</span>`;
  }

  function statusChip(status) {
    const map = { pending: ['Beklemede', 'chip-pending', 'clock'], approved: ['Onaylandı', 'chip-approved', 'check'], rejected: ['Reddedildi', 'chip-rejected', 'x'] };
    const [label, cls, icn] = map[status];
    return `<span class="chip ${cls}">${ic(icn)} ${label}</span>`;
  }

  function stat({ label, value, sub = '', icon = '', highlight = false }) {
    return `<div class="card stat ${highlight ? 'highlight' : ''}">${icon ? `<span class="stat-ico">${ic(icon)}</span>` : ''}<div class="label">${label}</div><div class="value">${value}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
  }

  function linkBox(code) {
    const url = DB.affiliateUrl(code);
    return `<div class="link-box"><code title="${esc(url)}">${esc(url)}</code>
      <button class="btn btn-primary btn-sm" data-action="copy" data-url="${esc(url)}">${ic('copy')} Kopyala</button>
      <a class="btn btn-ghost btn-sm" href="${esc(url)}" target="_blank" rel="noopener">${ic('external')} Test et</a></div>`;
  }

  function empty(icon, title, text, cta = '') {
    return `<div class="empty"><div class="empty-ico">${ic(icon)}</div><h3>${title}</h3><p>${text}</p>${cta}</div>`;
  }

  function offerCard(o) {
    const b = DB.business(o.businessId);
    const c = cat(o);
    return `
      <article class="card offer-card" tabindex="0" data-action="open-offer" data-id="${o.id}">
        <div class="offer-cover cover-${o.category}">
          <div class="chips"><span class="chip chip-glass">${ic(c.icon)} ${c.label}</span><span class="chip chip-glass">${ic('pin')} ${esc(o.region)}</span></div>
          <span class="cover-ico" aria-hidden="true">${ic(c.icon)}</span>
        </div>
        <div class="offer-body">
          <div class="offer-title">${esc(o.title)}</div>
          <div class="offer-meta"><span>${ic('building')} ${esc(b?.name)}</span><span class="offer-price">${money(o.price)}</span></div>
          <div class="offer-reward">${rewardChips()}</div>
        </div>
      </article>`;
  }

  /* ---------- Navigasyon ---------- */
  // group: kenar menüde başlık; short: mobil alt menü etiketi; mobile:false → alt menüde gösterme
  const NAV = {
    creator: [
      { href: '#/c/dashboard', label: 'Panel', icon: 'grid' },
      { href: '#/c/offers', label: 'Oteller', icon: 'compass' },
      { href: '#/c/apps', label: 'Başvurular', icon: 'inbox' },
      { href: '#/c/media', label: 'Medya Kiti', icon: 'video' },
      { href: '#/c/earnings', label: 'Cüzdan', icon: 'wallet' },
    ],
    business: [
      { href: '#/b/dashboard', label: 'Dashboard', short: 'Panel', icon: 'grid', group: 'Otel yönetimi' },
      { href: '#/b/requests', label: 'Gelen Rezervasyon Talepleri', short: 'Talepler', icon: 'inbox', group: 'Otel yönetimi' },
      { href: '#/b/calendar', label: 'Takvim / Fiyat', short: 'Takvim', icon: 'calendar', group: 'Otel yönetimi' },
      { href: '#/b/share', label: 'Paylaşım Kontrolü', short: 'Paylaşım', icon: 'gift', group: 'Otel yönetimi' },
      { href: '#/b/payouts', label: 'Hakediş Raporu', short: 'Hakediş', icon: 'chart', group: 'Otel yönetimi' },
      { href: '#/b/apps', label: 'Elçi başvuruları', short: 'Elçiler', icon: 'users', group: 'Elçi programı' },
      { href: '#/b/offers', label: 'Tekliflerim', icon: 'tag', group: 'Elçi programı', mobile: false },
      { href: '#/b/basvurular', label: 'Başvurular', icon: 'userplus', group: 'Turizmlink yönetimi', mobile: false },
    ],
  };

  function renderNav(path) {
    const role = getRole();
    const items = NAV[role];
    const badges = role === 'business' ? {
      '#/b/apps': DB.applications({ businessId: CURRENT.business, status: 'pending' }).length,
      '#/b/requests': live.rows ? live.rows.filter((q) => q.status === 'pending').length : 0,
    } : {};
    const isActive = (href) => path === href.slice(1) || (href === '#/b/offers' && path === '/b/new');
    const side = document.getElementById('sidenav');
    if (side) {
      const groups = [...new Set(items.map((i) => i.group))];
      side.innerHTML = groups.map((g) => `
        <div class="side-group"><div class="side-title">${g}</div>
          ${items.filter((i) => i.group === g).map((i) => `<a href="${i.href}" class="${isActive(i.href) ? 'active' : ''}">${ic(i.icon)}<span>${i.label}</span>${badges[i.href] ? `<span class="nav-count">${badges[i.href]}</span>` : ''}</a>`).join('')}
        </div>`).join('');
    } else {
      document.getElementById('topnav').innerHTML = items
        .map((i) => `<a href="${i.href}" class="${isActive(i.href) ? 'active' : ''}">${ic(i.icon)} ${i.label}${badges[i.href] ? `<span class="nav-count">${badges[i.href]}</span>` : ''}</a>`)
        .join('');
    }
    document.getElementById('bottomnav').innerHTML = items.filter((i) => i.mobile !== false)
      .map((i) => `<a href="${i.href}" class="${isActive(i.href) ? 'active' : ''}">${ic(i.icon)}${i.short || i.label}${badges[i.href] ? `<span class="badge-dot">${badges[i.href]}</span>` : ''}</a>`)
      .join('');
  }

  /* ---------- Teklif filtreleri (ana sayfa + üretici sayfası ortak) ---------- */
  const offerFilter = { region: 'all', category: 'all', q: '' };

  function filteredOffers() {
    const q = offerFilter.q.trim().toLocaleLowerCase('tr-TR');
    return DB.offers({ activeOnly: true }).filter((o) =>
      (offerFilter.region === 'all' || o.region === offerFilter.region) &&
      (offerFilter.category === 'all' || o.category === offerFilter.category) &&
      (!q || `${o.title} ${o.description} ${DB.business(o.businessId)?.name}`.toLocaleLowerCase('tr-TR').includes(q))
    );
  }

  function offerGridHtml(limit) {
    let list = filteredOffers();
    if (limit) list = list.slice(0, limit);
    return list.length
      ? `<div class="grid grid-cards">${list.map(offerCard).join('')}</div>`
      : empty('search', 'Eşleşen teklif yok', 'Farklı bir bölge veya filtre deneyin.');
  }

  function refreshOfferGrid() {
    const grid = document.getElementById('offerGrid');
    if (grid) grid.innerHTML = offerGridHtml(+grid.dataset.limit || 0);
  }

  /* ================= GÖRÜNÜMLER ================= */

  /* ---------- Elçi: Panel (metrikler + link oluşturucu) ---------- */
  const lb = { appId: null };
  // Butik oteller (oda listesi olanlar) önce gelir; varsayılan seçim Casa Di Datça olur.
  function myApproved() {
    const isHotel = (a) => (DB.business(DB.offer(a.offerId)?.businessId)?.rooms?.length ? 1 : 0);
    return DB.applications({ creatorId: CURRENT.creator, status: 'approved' }).sort((x, y) => isHotel(y) - isHotel(x));
  }
  function hotelOf(a) { const o = DB.offer(a.offerId); return { o, b: o && DB.business(o.businessId) }; }

  function linkBuilderHtml() {
    const apps = myApproved();
    if (!apps.length) {
      return `<div class="card card-pad lb">${empty('link', 'Henüz linkin yok', 'Bir otele başvur; onaylandığında kendi ref kodunla link oluşturabilirsin.', '<a class="btn btn-primary" href="#/c/offers">Otelleri gör</a>')}</div>`;
    }
    if (!apps.some((a) => a.id === lb.appId)) lb.appId = apps[0].id;
    const cur = apps.find((a) => a.id === lb.appId);
    return `
      <section class="card card-pad lb" aria-labelledby="lb-title">
        <div class="lb-head">
          <span class="lb-ico">${ic('link')}</span>
          <div><h2 id="lb-title">Referans linkin</h2><p>Kodunu kendin belirle; linkinle gelen misafir %${PRICING.GUEST} indirimle kalır, sen her rezervasyondan %${PRICING.CREATOR} nakit kazanırsın.</p></div>
        </div>
        <div class="lb-form">
          <div class="field"><label for="lb-app">Otel</label>
            <select class="select" id="lb-app">${apps.map((a) => { const { b, o } = hotelOf(a); return `<option value="${a.id}" ${a.id === cur.id ? 'selected' : ''}>${esc(b?.name || o?.title)}</option>`; }).join('')}</select></div>
          <div class="field"><label for="lb-code">Ref kodun</label>
            <input class="input lb-code" id="lb-code" value="${esc(cur.code)}" maxlength="20" autocomplete="off" spellcheck="false" placeholder="ör. AYSE-DATCA" />
            <span class="hint">4–20 karakter: harf, rakam ve tire.</span></div>
        </div>
        <div class="lb-out">
          <code id="lb-url">${esc(DB.affiliateUrl(cur.code))}</code>
          <button class="btn btn-success" data-action="lb-copy">${ic('copy')} Linkimi Kopyala</button>
          <a class="btn btn-ghost" id="lb-test" href="${esc(DB.affiliateUrl(cur.code))}" target="_blank" rel="noopener">${ic('external')} Önizle</a>
        </div>
      </section>`;
  }

  function viewCreatorDashboard() {
    const me = DB.creator(CURRENT.creator);
    const apps = myApproved();
    const codes = [...new Set(apps.flatMap((a) => [a.code, ...(a.aliases || [])]).filter(Boolean).map((c) => c.toLocaleUpperCase('tr-TR')))];
    if (elci.key !== codes.join('|')) { elci.key = codes.join('|'); setTimeout(() => loadElci(codes)); }
    const lr = elci.rows;
    const lk = elci.lookup;
    const steps = [
      ['link', 'Linkini Al', 'Otelini seç, sana özel indirimli tavsiye linkini oluştur.'],
      ['send', 'Paylaş', `Sosyal medyada veya arkadaş ortamında paylaş; gelenler %${PRICING.GUEST} indirimle kalsın.`],
      ['wallet', 'Nakit Kazan', `Konaklama tamamlandığında oda tutarının %${PRICING.CREATOR}'i banka hesabına yatsın.`],
    ];
    return `
      <section class="pitch pitch-creator">
        <span class="eyebrow">${ic('sparkles')} Merhaba ${esc(me.name.split(' ')[0])} · ${esc(me.handle)}</span>
        <h1>Sevdiğin Butik Otelleri Öner. Arkadaşın İndirim Kazansın, Sen %${PRICING.CREATOR} Nakit Kazan.</h1>
        <ol class="steps3">${steps.map(([i, t, d], n) => `<li><span class="s3-num">${n + 1}</span><span class="s3-ico">${ic(i)}</span><div><b>${t}</b><p>${d}</p></div></li>`).join('')}</ol>
      </section>
      <div id="lbWrap">${linkBuilderHtml()}</div>
      <div class="grid grid-stats grid-2">
        ${stat({ label: 'Toplam yönlendirilen misafir', value: lr ? num.format(sumBy(lr, 'toplam')) : '…', sub: lr ? `${sumBy(lr, 'onayli')} onaylı · ${sumBy(lr, 'bekleyen')} otel onayında` : (elci.err || 'Canlı veriler yükleniyor'), icon: 'users' })}
        ${stat({ label: `Biriken kazanç (%${PRICING.CREATOR} brüt)`, value: lr ? money(sumBy(lr, 'brut_kazanc')) : '…', sub: lr && sumBy(lr, 'bekleyen_kazanc') ? `Onay bekleyen +${money(sumBy(lr, 'bekleyen_kazanc'))}` : 'Konaklama sonrası banka hesabına', icon: 'wallet', highlight: true })}
      </div>
      <form class="card card-pad elci-q" id="elciForm" novalidate>
        <label for="elci-code"><b>Kodunla kazancını sorgula</b><small>Ref kodunu yaz; o koddan gelen rezervasyon sayısını ve %${PRICING.CREATOR} brüt kazancını canlı gör.</small></label>
        <div class="lg-row"><input class="input" id="elci-code" placeholder="Örn. ${esc(codes[0] || 'AYSE-DATCA')}" value="${esc(lk?.kod || myCode())}" autocomplete="off" /><button class="btn btn-primary" type="submit">Sorgula</button></div>
        ${elci.lookupErr ? `<p class="lg-err">${esc(elci.lookupErr)}</p>` : ''}
        ${lk ? `<div class="elci-res"><span><code class="ref-code">${esc(lk.kod)}</code></span><span>Referans <b>${num.format(sumBy(lk.rows, 'toplam'))}</b></span><span>Onaylı <b>${num.format(sumBy(lk.rows, 'onayli'))}</b></span><span>Brüt kazanç <b>${money(sumBy(lk.rows, 'brut_kazanc'))}</b></span>${sumBy(lk.rows, 'bekleyen_kazanc') ? `<span>Onay bekleyen <b>+${money(sumBy(lk.rows, 'bekleyen_kazanc'))}</b></span>` : ''}</div>` : ''}
      </form>
      <p class="creator-note">${ic('info')}<span>Misafir online ön ödemesini yaptığında rezervasyon kesinleşir; konaklama tamamlandığında oda tutarının %${PRICING.CREATOR}'i (yasal kesintiler ve transfer masrafları sonrası net tutar) hesabınıza aktarılır.</span></p>`;
  }

  /* ---------- Elçi: Medya Kiti ---------- */
  const media = { bizId: null };
  function viewCreatorMedia() {
    const apps = myApproved();
    const hotels = [...new Map(apps.map((a) => { const { b } = hotelOf(a); return [b?.id, { b, a }]; }).filter(([k]) => k)).values()];
    if (!hotels.length) {
      return `<div class="page-head"><div><h1>Medya Kiti</h1><p>Çalıştığın otellerin dikey (Story/Reels) görselleri.</p></div></div>
        ${empty('video', 'Henüz medya kiti yok', 'Bir otelle iş birliğin onaylandığında otelin dikey görselleri burada açılır.', '<a class="btn btn-primary" href="#/c/offers">Otelleri gör</a>')}`;
    }
    if (!hotels.some((h) => h.b.id === media.bizId)) media.bizId = hotels[0].b.id;
    const { b, a } = hotels.find((h) => h.b.id === media.bizId);
    const opts = { hotel: b.name, region: b.region, code: a.code };
    return `
      <div class="page-head"><div><h1>Medya Kiti</h1><p>${esc(b.name)} için dikey formatta (1080×1920) Story ve Reels görselleri. İndir, linkinle paylaş.</p></div></div>
      ${hotels.length > 1 ? `<div class="pills">${hotels.map((h) => `<button class="pill ${h.b.id === b.id ? 'active' : ''}" data-action="media-hotel" data-id="${h.b.id}">${esc(h.b.name)}</button>`).join('')}</div>` : ''}
      ${b.media?.length ? `
      <div class="info-box">${ic('info')}<span>Otelin kendi fotoğrafları, dikey (9:16) kesilmiş ve rötuşlanmış. <b>Kodlu indir</b>: otel adı ve ref kodun (<b>${esc(a.code)}</b>) görselin üstüne yazılır. <b>Yalın</b>: yazısız fotoğraf.</span></div>
      <div class="media-grid">
        ${b.media.map((m) => `
          <figure class="media-card">
            <div class="media-thumb photo"><img src="${esc(m.thumb)}" alt="${esc(m.title)} — ${esc(b.name)}" loading="lazy" />
              <span class="media-badge">${ic('video')} ${esc(m.format)}</span>
              <span class="mo-hotel">${esc(b.name)}</span>
              <span class="mo-foot"><b>${esc(m.title)}</b><i>%${PRICING.GUEST} indirim · KOD: ${esc(a.code)}</i></span>
            </div>
            <figcaption><div><b>${esc(m.title)}</b><small>9:16 · 1080×1920</small></div>
              <button class="btn btn-success btn-sm" data-action="media-photo" data-id="${esc(m.id)}">${ic('download')} Kodlu indir</button>
              <a class="btn btn-ghost btn-sm" href="${esc(m.src)}" download="${esc(b.id)}-${esc(m.id)}.jpg">Yalın</a></figcaption>
          </figure>`).join('')}
      </div>
      <h2 class="section-title">Şablonlar</h2>` : `<div class="info-box">${ic('info')}<span>Görseller Turizmlink şablonlarıyla hazırlanır; kodlu kartta ref kodun (<b>${esc(a.code)}</b>) yazılıdır. Otel kendi fotoğraflarını yükledikçe bu alan güncellenir.</span></div>`}
      <div class="media-grid">
        ${TLMedia.SCENES.filter((sc) => !b.media?.length || sc.promo).map((sc) => `
          <figure class="media-card">
            <div class="media-thumb"><img src="${TLMedia.dataUrl(TLMedia.svg(sc, opts))}" alt="${esc(sc.title)} — ${esc(b.name)}" loading="lazy" /><span class="media-badge">${ic(sc.promo ? 'sparkles' : 'video')} ${sc.format}</span></div>
            <figcaption><div><b>${esc(sc.title)}</b><small>9:16 · 1080×1920</small></div>
              <button class="btn btn-ghost btn-sm" data-action="media-dl" data-scene="${sc.id}">${ic('download')} İndir</button></figcaption>
          </figure>`).join('')}
      </div>`;
  }

  /* ---------- Üretici: Teklifler ---------- */
  function viewCreatorOffers() {
    const me = DB.creator(CURRENT.creator);
    return `
      <div class="page-head">
        <div><h1>Oteller</h1><p>Butik otellerin açık elçi teklifleri. Başvur, onaylanınca kendi linkini oluştur.</p></div>
      </div>
      <div class="pills" role="group" aria-label="Bölge">
        ${['all', ...REGIONS].map((r) => `<button class="pill ${offerFilter.region === r ? 'active' : ''}" data-action="filter-region" data-region="${r}">${r === 'all' ? 'Tüm bölgeler' : ic('pin') + ' ' + r}</button>`).join('')}
      </div>
      <div class="filters">
        <input class="input" type="search" id="offerSearch" placeholder="Otel, tekne, tur ara…" value="${esc(offerFilter.q)}" aria-label="Ara" />
        <select class="select" id="catFilter" aria-label="Kategori">
          <option value="all">Tüm kategoriler</option>
          ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${offerFilter.category === k ? 'selected' : ''}>${v.label}</option>`).join('')}
        </select>
      </div>
      <div id="offerGrid">${offerGridHtml()}</div>`;
  }

  function offerDetail(id) {
    const o = DB.offer(id);
    if (!o) return;
    const b = DB.business(o.businessId);
    const c = cat(o);
    const role = getRole();
    const me = DB.creator(CURRENT.creator);
    const existing = DB.applicationFor(o.id, me.id);
    const eligible = me.followers >= (o.minFollowers || 0);

    let action = '';
    if (role === 'creator') {
      if (existing) {
        action = `<div class="card card-pad"><div class="flex"><strong>Başvurun</strong>${statusChip(existing.status)}</div>
          ${existing.status === 'approved' ? `<p class="muted" style="margin:10px 0">Kişisel affiliate linkin:</p>${linkBox(existing.code)}` : ''}
          ${existing.status === 'pending' ? `<p class="muted" style="margin:8px 0 0">İşletme başvurunu inceliyor. Onaylandığında linkin burada ve “Başvurularım” sayfasında görünecek.</p>` : ''}</div>`;
      } else {
        action = `
          <form id="applyForm" data-id="${o.id}" class="flex" style="flex-direction:column;align-items:stretch">
            <div class="field"><label for="applyMsg">İşletmeye notun</label>
              <textarea class="textarea" id="applyMsg" required maxlength="500" placeholder="Kitlenden, içerik fikrinden ve paylaşım planından bahset…"></textarea>
              <span class="hint">Profil: ${esc(me.handle)} · ${esc(me.platform)} · ${compact(me.followers)} takipçi</span>
            </div>
            <button class="btn btn-primary btn-block" type="submit" ${eligible ? '' : 'disabled'}>Başvuru gönder</button>
            ${eligible ? '' : `<span class="hint" style="color:var(--danger)">Bu teklif için en az ${num.format(o.minFollowers)} takipçi gerekiyor.</span>`}
          </form>`;
      }
    }

    const splitNote = `Linkinle gelen misafir %${PRICING.GUEST} indirimle kalır; her rezervasyonda liste fiyatının %${PRICING.CREATOR}'i (${money(pct(o.price, PRICING.CREATOR))}) senin. Satış olmazsa otel için maliyet yok.`;

    openModal(`
      <div class="detail-cover cover-${o.category}"><span class="cover-ico" aria-hidden="true">${ic(c.icon)}</span></div>
      <div class="modal-head">
        <div><div class="flex" style="margin-bottom:8px"><span class="chip">${ic(c.icon)} ${c.label}</span><span class="chip">${ic('pin')} ${esc(o.region)}</span></div>
          <h2 style="font-size:22px">${esc(o.title)}</h2><div class="muted" style="margin-top:4px">${esc(b?.name)}</div></div>
        <button class="modal-close" data-close aria-label="Kapat">${ic('x')}</button>
      </div>
      <div class="modal-body">
        <p style="margin:0;color:var(--ink-2)">${esc(o.description)}</p>
        <div class="kv">
          <div><span>Paket fiyatı</span><strong>${money(o.price)}</strong></div>
          <div><span>Rezervasyon başı kazancın</span><strong>%${PRICING.CREATOR} · ${money(pct(o.price, PRICING.CREATOR))}</strong></div>
          <div><span>Min. takipçi</span><strong>${num.format(o.minFollowers || 0)}</strong></div>
        </div>
        <div class="info-box">${ic('info')}<span>${splitNote}</span></div>
        <div><strong>Beklenen içerikler</strong><ul class="deliverables">${o.deliverables.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div>
        ${action}
      </div>`);
  }

  /* ---------- Üretici: Başvurularım ---------- */
  function viewCreatorApps() {
    const apps = DB.applications({ creatorId: CURRENT.creator });
    const rows = apps.map((a) => {
      const o = DB.offer(a.offerId);
      if (!o) return '';
      const c = cat(o);
      return `
        <div class="card row">
          <div class="row-icon cat-${o.category}">${ic(c.icon)}</div>
          <div><div class="row-title">${esc(o.title)}</div><div class="row-sub">${esc(DB.business(o.businessId)?.name)} · ${esc(o.region)} · ${ago(a.createdAt)}</div></div>
          <div class="row-actions">${statusChip(a.status)}</div>
          ${a.status === 'approved' ? `<div class="row-extra">${linkBox(a.code)}
            <div class="mini-stats"><span>Tıklama <b>${num.format(a.clicks)}</b></span><span>Satış <b>${a.sales}</b></span><span>Ciro <b>${money(a.revenue)}</b></span><span>Kazancın (%${PRICING.CREATOR}) <b>${money(DB.commissionOf(a))}</b></span></div></div>` : ''}
        </div>`;
    }).join('');
    return `
      <div class="page-head"><div><h1>Başvurularım</h1><p>Onaylanan otellerde kişisel linkini paylaş; linkinle gelen misafir %${PRICING.GUEST} indirimle kalır, sen %${PRICING.CREATOR} nakit kazanırsın.</p></div></div>
      ${apps.length ? `<div class="list">${rows}</div>` : empty('inbox', 'Henüz başvurun yok', 'Teklifleri keşfedip ilk başvurunu yap.', '<a class="btn btn-primary" href="#/c/offers">Teklifleri gör</a>')}`;
  }

  /* ---------- Üretici: Kazançlar ---------- */
  function viewCreatorEarnings() {
    const approved = DB.applications({ creatorId: CURRENT.creator, status: 'approved' });
    const t = approved.reduce((acc, a) => {
      acc.clicks += a.clicks; acc.sales += a.sales; acc.revenue += a.revenue; acc.comm += DB.commissionOf(a);
      return acc;
    }, { clicks: 0, sales: 0, revenue: 0, comm: 0 });
    const conv = t.clicks ? ((t.sales / t.clicks) * 100).toFixed(1) : '0';
    return `
      <div class="page-head"><div><h1>Cüzdan</h1><p>Tavsiye kazançlarının özeti: oda liste fiyatının %${PRICING.CREATOR}'i (brüt). Yasal kesintiler ve transfer masrafları sonrası net tutar hesabına aktarılır.</p></div></div>
      <div class="grid grid-stats">
        ${stat({ label: `Toplam komisyon (%${PRICING.CREATOR})`, value: money(t.comm), sub: 'Ödeme bekleyen', icon: 'wallet', highlight: true })}
        ${stat({ label: 'Tıklama', value: num.format(t.clicks), icon: 'pointer' })}
        ${stat({ label: 'Satış', value: num.format(t.sales), sub: `Dönüşüm %${conv}`, icon: 'check' })}
        ${stat({ label: 'Getirdiğin ciro', value: money(t.revenue), icon: 'trending' })}
      </div>
      <h2 class="section-title">İş birliği bazında</h2>
      ${approved.length ? `<div class="card table-wrap"><table>
        <thead><tr><th>Otel</th><th class="num">Tıklama</th><th class="num">Satış</th><th class="num">Ciro</th><th class="num">Komisyon (%${PRICING.CREATOR})</th></tr></thead>
        <tbody>${approved.map((a) => { const o = DB.offer(a.offerId); return `<tr><td>${esc(DB.business(o?.businessId)?.name || o?.title)}</td><td class="num">${num.format(a.clicks)}</td><td class="num">${a.sales}</td><td class="num">${money(a.revenue)}</td><td class="num"><b>${money(DB.commissionOf(a))}</b></td></tr>`; }).join('')}</tbody>
      </table></div>` : empty('wallet', 'Henüz onaylı iş birliği yok', 'Başvurun onaylandığında kazançların burada görünür.')}`;
  }


  /* ================= CANLI VERİ (Supabase) ================= */
  const ss = { get: (k) => { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } },
               set: (k, v) => { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch (e) {} } };
  const PANEL_KEY = 'turizmlink_panel';
  const live = { sifre: ss.get(PANEL_KEY), rows: null, loading: false, err: '', at: null };
  const DURUM = { bekliyor: 'pending', onaylandi: 'approved', reddedildi: 'rejected' };
  const DURUM_OF = { pending: 'bekliyor', approved: 'onaylandi', rejected: 'reddedildi' };
  const isoDay = (v) => String(v || '').slice(0, 10);
  const nightsOf = (a, b) => Math.max(0, Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 86400000));

  /** Supabase satırı → panelin kullandığı rezervasyon biçimi */
  function mapRow(r) {
    const list = +r.liste_fiyati || 0, total = +r.indirimli_tutar || 0, deposit = +r.on_odeme_tutari || 0, creator = +r.elci_payi || 0;
    const checkIn = isoDay(r.giris_tarihi), checkOut = isoDay(r.cikis_tarihi);
    return {
      live: true, id: String(r.id), status: DURUM[r.durum] || 'pending',
      guestName: r.misafir_ad_soyad || '—', phone: r.misafir_telefon || '', email: r.misafir_email || '', otel: r.otel_adi || '',
      checkIn, checkOut, nights: nightsOf(checkIn, checkOut), code: r.elci_kodu || null,
      list, discount: Math.max(0, list - total), paid: total, deposit, creator, platform: Math.max(0, deposit - creator),
      net: +r.otelde_odenecek_tutar || 0,
    };
  }

  const onLiveView = () => /^\/b\/(dashboard|requests)$/.test(location.hash.slice(1));
  async function loadLive(sifre = live.sifre) {
    if (!sifre || live.loading) return;
    live.loading = true;
    const { data, error } = await TLSupa.otelRezervasyonlari(sifre);
    live.loading = false;
    if (error) {
      const badPass = /şifre/i.test(error.message || '');
      live.err = badPass ? 'Panel şifresi hatalı.' : `Canlı veriler alınamadı (${error.message || 'bağlantı hatası'}).`;
      if (badPass) { live.sifre = ''; ss.set(PANEL_KEY, ''); live.rows = null; }
    } else {
      live.err = ''; live.sifre = sifre; ss.set(PANEL_KEY, sifre);
      live.rows = (data || []).map(mapRow); live.at = new Date();
    }
    if (PORTAL === 'business' && onLiveView()) rerender(); else if (PORTAL === 'business') renderNav(location.hash.slice(1));
  }
  // Panel açıkken 30 sn'de bir tazele (yalnızca canlı ekranlarda)
  if (PORTAL === 'business') DB.fiyatEsitle(CURRENT.business).then(() => { if (location.hash === '#/b/calendar') rerender(); });
  if (PORTAL === 'business') setInterval(() => { if (live.sifre && onLiveView() && !document.hidden) loadLive(); }, 30000);

  function liveGate(title = 'Canlı rezervasyonlar', desc = 'Gerçek misafir kayıtlarını görmek için otel paneli şifrenizi girin.', btn = 'Göster', plain = false) {
    return `<form class="${plain ? '' : 'card card-pad '}live-gate" id="liveForm" novalidate>
        <div class="lg-head">${ic('lock')}<div><b>${title}</b><small>${desc}</small></div></div>
        <div class="lg-row"><input class="input" id="live-pass" type="password" placeholder="Panel şifresi" autocomplete="current-password" /><button class="btn btn-primary" type="submit">${live.loading ? 'Yükleniyor…' : btn}</button></div>
        ${live.err ? `<p class="lg-err">${esc(live.err)}</p>` : ''}
      </form>`;
  }
  function liveBar() {
    const t = live.at ? live.at.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '';
    return `<div class="live-bar"><span class="live-dot"></span> Canlı veri${t ? ` · son güncelleme ${t}` : ''}${live.err ? ` · <span class="lg-err">${esc(live.err)}</span>` : ''}
      <button class="btn btn-ghost btn-sm" data-action="live-refresh">${ic('clock')} Yenile</button>
      <button class="btn btn-ghost btn-sm" data-action="live-lock">${ic('lock')} Kilitle</button></div>`;
  }

  /* ---- Elçi: canlı kazanç özeti ---- */
  const elci = { key: null, rows: null, err: '', lookup: null, lookupErr: '' };
  // Rezervasyon sonrası misafire üretilen kişisel elçi kodu (bu cihazda hatırlanır)
  const myCode = () => { try { return JSON.parse(localStorage.getItem('turizmlink:mycode') || 'null')?.code || ''; } catch (e) { return ''; } };
  const sumBy = (rows, k) => (rows || []).reduce((n, r) => n + (+r[k] || 0), 0);
  async function loadElci(codes) {
    elci.key = codes.join('|');
    if (!codes.length) { elci.rows = []; return; }
    const { data, error } = await TLSupa.elciOzeti(codes);
    elci.err = error ? 'Canlı kazanç bilgisi şu an alınamadı.' : '';
    elci.rows = error ? null : data || [];
    if (location.hash.slice(1) === '/c/dashboard') rerender();
  }

  /* ---------- Otel: Dashboard ---------- */
  function payoutRows(bizId) {
    return DB.applications({ businessId: bizId, status: 'approved' }).map((a) => ({ a, c: DB.creator(a.creatorId), ...DB.split(a) }));
  }
  function payoutTotals(rows) {
    return rows.reduce((t, x) => { ['list', 'guest', 'creator', 'platform', 'net'].forEach((k) => (t[k] += x[k])); t.sales += x.a.sales; return t; },
      { list: 0, guest: 0, creator: 0, platform: 0, net: 0, sales: 0 });
  }

  /** 10.000 ₺ örnek rezervasyon üzerinden net matematik kartı */
  function mathCard() {
    const L = 10000;
    const row = (p, t, d, cls = '') => `<li class="${cls}"><span class="mc-pct">%${p}</span><div><b>${t}</b><small>${d}</small></div><strong>− ${money(pct(L, p))}</strong></li>`;
    return `
      <section class="math-card" aria-labelledby="mc-title">
        <div class="mc-head"><h2 id="mc-title">Otelinizden Komisyon Kesintisi Yok, Tahsilat Riski Yok</h2><span>${money(L)} örnek rezervasyon</span></div>
        <div class="mc-ota">${ic('building')}<div><b>Geleneksel acente maliyeti</b><small>Müşteri datası acentede kalır</small></div><strong>%15 – %25</strong></div>
        <div class="mc-tl">
          <div class="mc-tl-head"><b>Turizmlink toplam maliyet</b><strong>%${PRICING.TOTAL} · herkese eşit %5</strong></div>
          <ul>
            ${row(PRICING.GUEST, 'Misafir paylaşım indirimi', 'Misafire indirim jesti olur; karşılığında otelinize organik sosyal medya içeriği (UGC) üretir.')}
            ${row(PRICING.CREATOR, 'Tavsiye komisyonu', 'Odayı sattıran elçiye / eski misafire gider. Elçisiz gelen rezervasyonda bu pay, misafiri reklamla getiren Turizmlink\'e kalır.')}
            ${row(PRICING.PLATFORM, 'Turizmlink altyapı ve ödeme hizmeti', 'Online ön ödeme, link takibi ve kanal altyapısı.')}
          </ul>
        </div>
        <div class="mc-net"><div><b>Otel kasanıza kalan net tutar</b><small>Acenteden bağımsız doğrudan misafir datası + organik tanıtım</small></div><strong>%${PRICING.NET} · ${money(pct(L, PRICING.NET))}</strong></div>
        <div class="mc-flow">
          <div><small>${ic('lock')} Rezervasyonda online ön ödeme</small><strong>${money(pct(L, PRICING.DEPOSIT))} · %${PRICING.DEPOSIT}</strong><small>Misafir kartla öder; elçi ve Turizmlink payı buradan karşılanır.</small></div>
          <div><small>${ic('building')} Check-in'de doğrudan otel kasanıza</small><strong>${money(pct(L, PRICING.NET))} · %${PRICING.NET}</strong><small>Nakit veya kendi POS'unuzla; faturayı otel keser.</small></div>
        </div>
        <div class="mc-promise"><span>${ic('check')} Sonradan komisyon faturası yok</span><span>${ic('check')} Sizden tahsilat yapılmaz</span><span>${ic('check')} Rezervasyon ön ödemeyle kesinleşir</span></div>
      </section>`;
  }

  /* ---- Aşama 0: Paylaşım Kontrolü (otelin kendi direkt misafiri) ---- */
  const pk = { lookup: null, err: '', list: null, listErr: '', loading: false };
  const fmtWhen = (v) => (v ? new Date(v).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
  async function loadPkList() {
    if (!live.sifre || pk.loading) return;
    pk.loading = true;
    const biz = DB.business(CURRENT.business);
    const { data, error } = await TLSupa.basvuruListesi(live.sifre);
    if (error) { pk.loading = false; pk.listErr = 'Misafir listesi şu an alınamadı.'; pk.list = []; rerender(); return; }
    const rows = (data || []).filter((r) => r.tip === 'misafir' && r.otel_adi === biz.name).slice(0, 100);
    const { data: ozet } = rows.length ? await TLSupa.paylasimOzeti(rows.map((r) => r.kod).filter(Boolean)) : { data: [] };
    const by = Object.fromEntries((ozet || []).map((o) => [o.kod, o]));
    pk.list = rows.map((r) => ({ ...r, oz: by[String(r.kod || '').toLowerCase()] || { tiklama: 0 } }));
    pk.listErr = ''; pk.loading = false;
    if (location.hash === '#/b/share') rerender();
  }
  /* ---- Turizmlink yönetimi: basvur.html / paylas.html başvuruları (Supabase 'basvurular') ----
     Panel şifresiyle (basvuru_listesi / basvuru_durum). Not: şu an tek panel şifresi (Bahadır) var; oteller kendi
     şifresini alınca bu ekran ayrı bir yönetim şifresine taşınmalı (oteller başkalarının başvurularını görmemeli). */
  const BV_TIP = { elci: 'Elçi', influencer: 'Influencer', icerik: 'İçerik üretici', otel: 'Otel', misafir: 'Otelin misafiri' };
  const BV_DURUM = { yeni: 'Yeni', gorusuldu: 'Görüşüldü', aktif: 'Aktif', red: 'Olmadı' };
  const BV_CHIP = { yeni: 'chip-pending', gorusuldu: 'chip-commission', aktif: 'chip-approved', red: 'chip-rejected' };
  const bv = { list: null, err: '', loading: false, tip: 'all', durum: 'all' };
  async function loadBv() {
    if (!live.sifre || bv.loading) return;
    bv.loading = true;
    const { data, error } = await TLSupa.basvuruListesi(live.sifre);
    bv.loading = false;
    bv.err = error ? 'Başvurular şu an alınamadı. Panel şifresini Dashboard\'da yeniden girmeyi deneyin.' : '';
    bv.list = error ? [] : (data || []);
    if (location.hash === '#/b/basvurular') rerender();
  }
  function bvDetail(r) {
    const bits = [];
    if (r.otel_adi) bits.push(`${ic('building')} ${esc(r.otel_adi)}${r.ilce ? ` · ${esc(r.ilce)}` : ''}${r.oda_sayisi ? ` · ${r.oda_sayisi} oda` : ''}`);
    else if (r.ilce) bits.push(`${ic('pin')} ${esc(r.ilce)}`);
    if (r.sosyal) bits.push(`${ic('link')} ${esc(r.sosyal)}${r.takipci ? ` · ${esc(r.takipci)} takipçi` : ''}`);
    if (r.web) bits.push(`${ic('external')} ${esc(r.web)}`);
    if (r.kod) bits.push(`${ic('tag')} <code>${esc(r.kod)}</code>`);
    if (r.notlar) bits.push(`<i>“${esc(r.notlar)}”</i>`);
    return bits.map((b) => `<span>${b}</span>`).join('');
  }
  function viewBusinessBasvurular() {
    if (live.sifre && !bv.list && !bv.loading) setTimeout(loadBv);
    const all = bv.list || [];
    const count = (k, v) => all.filter((r) => r[k] === v).length;
    const rows = all.filter((r) => (bv.tip === 'all' || r.tip === bv.tip) && (bv.durum === 'all' || r.durum === bv.durum));
    const pill = (key, val, label, n) => `<button class="pill ${bv[key] === val ? 'active' : ''}" data-action="bv-filter" data-key="${key}" data-val="${val}">${label}${n != null ? ` <b>${n}</b>` : ''}</button>`;
    return `
      <div class="page-head"><div><h1>Başvurular</h1><p>Elçi, influencer, içerik üretici ve otel başvuruları ile otellerin kendi misafirlerinin kayıtları. Görüştükçe durumu güncelleyin.</p></div>
        ${live.sifre ? `<button class="btn btn-ghost btn-sm" data-action="bv-refresh">${ic('clock')} Yenile</button>` : ''}</div>
      ${!live.sifre ? `${liveGate('Başvurular', 'Başvuruları görmek için panel şifrenizi girin.')}`
        : bv.err ? `<section class="card card-pad"><p class="lg-err">${esc(bv.err)}</p></section>`
        : !bv.list ? '<section class="card card-pad"><p class="muted">Yükleniyor…</p></section>'
        : `
      <div class="pills" role="group" aria-label="Tür">${pill('tip', 'all', 'Tümü', all.length)}${Object.entries(BV_TIP).map(([k, v]) => pill('tip', k, v, count('tip', k))).join('')}</div>
      <div class="pills" role="group" aria-label="Durum">${pill('durum', 'all', 'Her durum')}${Object.entries(BV_DURUM).map(([k, v]) => pill('durum', k, v, count('durum', k))).join('')}</div>
      ${!rows.length ? '<section class="card card-pad"><p class="muted">Bu filtrede başvuru yok.</p></section>' : `
      <div class="bv-list">${rows.map((r) => `
        <article class="card bv-card">
          <div class="bv-top">
            <div><b>${esc(r.ad_soyad)}</b><span class="chip ${BV_CHIP[r.durum] || ''}">${BV_DURUM[r.durum] || esc(r.durum)}</span></div>
            <small>${BV_TIP[r.tip] || esc(r.tip)} · ${fmtWhen(r.created_at)}</small>
          </div>
          <div class="bv-contact">
            <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>
            ${r.telefon ? `<a href="tel:${esc(r.telefon.replace(/[^0-9+]/g, ''))}">${ic('phone')} ${esc(r.telefon)}</a>` : ''}
            <span class="bv-optin ${r.ileti_izni ? 'on' : ''}">${r.ileti_izni ? `${ic('check')} Kampanya mesajı izni var` : 'Kampanya mesajı izni yok'}</span>
          </div>
          <div class="bv-detail">${bvDetail(r)}</div>
          <div class="bv-actions" role="group" aria-label="Durumu değiştir">
            ${Object.entries(BV_DURUM).map(([k, v]) => `<button class="btn btn-sm ${r.durum === k ? 'btn-primary' : 'btn-ghost'}" data-action="bv-durum" data-id="${esc(r.id)}" data-durum="${k}" ${r.durum === k ? 'disabled' : ''}>${v}</button>`).join('')}
          </div>
        </article>`).join('')}</div>`}`}`;
  }

  function viewBusinessShare() {
    const biz = DB.business(CURRENT.business);
    const guestUrl = `https://turizmlink.com/paylas.html?h=${encodeURIComponent(biz.id)}`;
    if (live.sifre && !pk.list && !pk.loading) setTimeout(loadPkList);
    const res = pk.lookup;
    return `
      <div class="page-head"><div><h1>Paylaşım Kontrolü</h1><p>Kendi kanalınızdan (telefon, web sitesi, kapıdan) gelen misafirinize %${PRICING.GUEST} paylaşım hediyesi verin; karşılığında oteliniz hikâyesinde paylaşılsın. Bu misafirlerden Turizmlink payı alınmaz. Paylaşımdan gelen arkadaşları Turizmlink üzerinden ayırtınca standart %${PRICING.TOTAL} model işler.</p></div></div>
      <div class="pk-grid">
        <section class="card card-pad">
          <h2 class="section-title">1. Misafirinize bu linki verin</h2>
          <p class="muted">Girişte WhatsApp'tan gönderin ya da resepsiyona QR olarak koyun. Misafir adını yazar, ${esc(biz.name)} kartını ve kişisel davet linkini alır.</p>
          <div class="pk-link"><input class="input" readonly value="${esc(guestUrl)}" aria-label="Misafir paylaşım linki" /><button class="btn btn-primary" data-action="copy" data-url="${esc(guestUrl)}">${ic('copy')} Kopyala</button></div>
        </section>
        <section class="card card-pad">
          <h2 class="section-title">2. Çıkışta kodu kontrol edin</h2>
          <p class="muted">Misafir ekranındaki kodu yazın. Linkine ziyaret geldiyse paylaşım yapılmıştır; %${PRICING.GUEST} hediyeyi hesaptan düşebilirsiniz. Hikâyeyi misafirin telefonunda da görebilirsiniz.</p>
          <form class="pk-link" id="pkForm" novalidate><input class="input" id="pk-code" placeholder="ör. ayseyilmaz-k4p" autocomplete="off" /><button class="btn btn-primary" type="submit">${ic('search')} Kontrol et</button></form>
          ${pk.err ? `<p class="lg-err">${esc(pk.err)}</p>` : ''}
          ${res ? `<div class="pk-res ${res.tiklama ? 'ok' : ''}">${res.tiklama
            ? `${ic('check')} <b>${esc(res.kod)}</b>: linke <b>${res.tiklama}</b> ziyaret geldi (son: ${fmtWhen(res.son_tiklama)})${res.rezervasyon ? ` · ${res.rezervasyon} rezervasyon` : ''}. Paylaşım görüldü, hediyeyi düşebilirsiniz.`
            : `<b>${esc(res.kod)}</b>: henüz ziyaret yok. Misafirden hikâyesini göstermesini rica edebilirsiniz.`}</div>` : ''}
        </section>
        <section class="card card-pad">
          <h2 class="section-title">Kartını alan misafirler</h2>
          ${!live.sifre ? liveGate('Kartını alan misafirler', 'Listeyi görmek için panel şifrenizi girin.', 'Göster', true)
            : pk.listErr ? `<p class="lg-err">${esc(pk.listErr)}</p>`
            : !pk.list ? '<p class="muted">Yükleniyor…</p>'
            : !pk.list.length ? '<p class="muted">Henüz kart alan misafir yok.</p>'
            : `<div class="table-wrap"><table class="table pk-table"><thead><tr><th>Misafir</th><th>Kod</th><th class="num">Ziyaret</th><th>Kayıt</th></tr></thead><tbody>
              ${pk.list.map((r) => `<tr><td><b>${esc(r.ad_soyad)}</b><small>${r.ileti_izni ? 'İleti izni var' : 'İleti izni yok'}</small></td><td><code>${esc(r.kod || '—')}</code></td><td class="num">${r.oz.tiklama ? `<b>${r.oz.tiklama}</b>` : '0'}</td><td>${fmtWhen(r.created_at)}</td></tr>`).join('')}
            </tbody></table></div>`}
          ${live.sifre ? `<button class="btn btn-ghost btn-sm" data-action="pk-refresh" style="margin-top:12px">${ic('clock')} Yenile</button>` : ''}
        </section>
      </div>`;
  }

  function viewBusinessDashboard() {
    const biz = DB.business(CURRENT.business);
    const rows = live.rows;
    if (live.sifre && !rows && !live.loading) setTimeout(loadLive);
    const reqs = rows ? rows.filter((q) => q.status === 'pending') : [];
    const done = rows ? rows.filter((q) => q.status === 'approved') : [];
    const net = done.reduce((n, x) => n + x.net, 0);
    const dash = (v) => (rows ? v : '—');
    return `
      <section class="pitch pitch-biz">
        <span class="eyebrow">${ic('building')} ${esc(biz.name)} · ${esc(biz.region)}</span>
        <h1>Acentelere Yüksek Komisyonlar Kaptırmayın. Kendi Misafirinizi Reklam Yüzünüz Yapın.</h1>
        <a class="btn btn-ghost btn-sm" href="hotel.html?h=${biz.id}" target="_blank" rel="noopener">${ic('external')} Rezervasyon sayfanız</a>
        <a class="btn btn-ghost btn-sm bv-shortcut" href="#/b/basvurular">${ic('userplus')} Başvurular</a>
      </section>
      ${mathCard()}
      <div class="grid grid-stats grid-3">
        ${stat({ label: 'Onay bekleyen', value: dash(reqs.length), sub: '2 saat içinde yanıtlayın', icon: 'clock' })}
        ${stat({ label: 'Onaylı rezervasyon', value: dash(done.length), sub: rows ? money(done.reduce((n, x) => n + x.deposit, 0)) + ' online ön ödeme alındı' : 'Canlı veri kilitli', icon: 'check' })}
        ${stat({ label: 'Girişte kasanıza girecek', value: dash(money(net)), sub: 'Onaylı rezervasyonlar · nakit / POS', icon: 'wallet', highlight: true })}
      </div>
      <div class="sec-row"><h2 class="section-title">Rezervasyon onayları ${reqs.length ? `(${reqs.length})` : ''}</h2><a class="link-arrow" href="#/b/requests">Tümü ${ic('arrow')}</a></div>
      ${rows ? liveBar() + (reqs.length ? requestTable(reqs.slice(0, 5)) : empty('inbox', 'Bekleyen rezervasyon yok', 'Misafir talepleri geldiğinde burada görünecek.')) : liveGate()}`;
  }

  function appRow(a) {
    const c = DB.creator(a.creatorId);
    const o = DB.offer(a.offerId);
    const s = DB.split(a);
    const initials = c.name.split(' ').map((w) => w[0]).filter((ch) => /\p{L}/u.test(ch)).slice(0, 2).join('');
    return `
      <div class="card row">
        <div class="row-icon avatar">${esc(initials)}</div>
        <div>
          <div class="row-title">${esc(c.name)} <span class="muted" style="font-weight:500">${esc(c.handle)}</span>${DB.isDemo(a) || DB.isDemo(c) ? DEMO_TAG : ''}</div>
          <div class="row-sub">${esc(c.platform)} · ${compact(c.followers)} takipçi · <b>${esc(o?.title)}</b> · ${ago(a.createdAt)}</div>
          ${a.message ? `<div style="margin-top:6px;font-size:14px;color:var(--ink-2)">“${esc(a.message)}”</div>` : ''}
        </div>
        <div class="row-actions">
          ${a.status === 'pending'
            ? `<button class="btn btn-danger btn-sm" data-action="decide" data-id="${a.id}" data-ok="0">${ic('x')} Reddet</button><button class="btn btn-success btn-sm" data-action="decide" data-id="${a.id}" data-ok="1">${ic('check')} Onayla & link ver</button>`
            : statusChip(a.status)}
        </div>
        ${a.status === 'approved' ? `<div class="row-extra">${linkBox(a.code)}<div class="mini-stats"><span>Tıklama <b>${num.format(a.clicks)}</b></span><span>Satış <b>${a.sales}</b></span><span>Ciro <b>${money(a.revenue)}</b></span><span>Elçi payı (%${PRICING.CREATOR}) <b>${money(s.creator)}</b></span></div></div>` : ''}
      </div>`;
  }

  /* ---------- Otel: Gelen Rezervasyon Talepleri ---------- */
  const fmtDay = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  function requestTable(list) {
    return `<div class="card table-wrap"><table class="req-table">
      <thead><tr><th>Misafir</th><th>Ref Kodu</th><th class="num">Konaklama Tutarı</th><th class="num">Online Ön Ödeme</th><th class="num">Girişte Otel Kasasına</th><th class="act">İşlem</th></tr></thead>
      <tbody>${list.map((q) => {
        const roomName = q.live ? q.otel : DB.business(q.businessId)?.rooms?.find((r) => r.id === q.roomId)?.name;
        const a = q.code ? DB.byCode(q.code) : null;
        const c = a ? DB.creator(a.creatorId) : null;
        const x = q.live ? q : DB.requestSplit(q);
        return `<tr>
          <td data-l="Misafir"><b>${esc(q.guestName)}</b><small class="cell-sub">${fmtDay(q.checkIn)} → ${fmtDay(q.checkOut)} · ${q.nights} gece · ${esc(roomName || '')}</small>${q.phone ? `<small class="cell-sub">${esc(q.phone)}${q.email ? ` · ${esc(q.email)}` : ''}</small>` : ''}</td>
          <td data-l="Ref Kodu">${q.code ? `<code class="ref-code">${esc(q.code)}</code><small class="cell-sub">${esc(c?.name || '')}</small>` : '<span class="muted">Doğrudan</span>'}</td>
          <td data-l="Konaklama Tutarı" class="num"><b>${money(x.paid)}</b>${x.discount ? `<small class="cell-sub"><s>${money(x.list)}</s> · %${PRICING.GUEST} paylaşım ind.</small>` : ''}</td>
          <td data-l="Online Ön Ödeme" class="num"><b>${money(x.deposit)}</b><small class="cell-sub">${x.creator ? `Elçi ${money(x.creator)} · ` : ''}Turizmlink ${money(x.platform)}</small></td>
          <td data-l="Girişte Otel Kasasına" class="num"><b class="pos">${money(x.net)}</b><small class="cell-sub">${x.list ? `%${Math.round((x.net / x.list) * 100)} · ` : ''}nakit / POS</small></td>
          <td class="act">${q.status === 'pending'
            ? `<div class="act-btns"><button class="btn btn-success btn-sm" data-action="decide-req" data-id="${q.id}" data-ok="1">${ic('check')} Onayla</button><button class="btn btn-reject btn-sm" data-action="decide-req" data-id="${q.id}" data-ok="0">${ic('x')} Reddet</button></div>`
            : statusChip(q.status)}</td>
        </tr>`;
      }).join('')}</tbody></table></div>`;
  }

  let reqFilter = 'pending';
  function viewBusinessRequests() {
    if (live.sifre && !live.rows && !live.loading) setTimeout(loadLive);
    const all = live.rows || [];
    const count = (st) => all.filter((q) => q.status === st).length;
    const list = reqFilter === 'all' ? all : all.filter((q) => q.status === reqFilter);
    const tabs = [['pending', 'Bekleyen'], ['approved', 'Onaylı'], ['rejected', 'Reddedilen'], ['all', 'Tümü']];
    return `
      <div class="page-head"><div><h1>Gelen Rezervasyon Talepleri</h1><p>Misafire 2 saat içinde onay sözü verildi. Onayladığınızda misafirin kartından yalnızca online ön ödeme çekilir; kalan tutarı misafir girişte doğrudan size öder.</p></div></div>
      ${live.rows ? liveBar() : liveGate()}
      ${live.rows ? `<div class="pills">${tabs.map(([k, l]) => `<button class="pill ${reqFilter === k ? 'active' : ''}" data-action="req-filter" data-f="${k}">${l} (${k === 'all' ? all.length : count(k)})</button>`).join('')}</div>
      ${list.length ? requestTable(list) : empty('inbox', 'Bu listede talep yok', 'Misafir talepleri geldiğinde burada görünecek.')}` : ''}`;
  }

  /* ---------- Otel: Takvim / Fiyat ---------- */
  const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // Takvim, bugünden sonraki ilk açık sezon ayından başlar (Kasım'da → Nisan).
  const calState = { month: (() => {
    const d = new Date();
    for (let i = 0; i < 400; i++, d.setDate(d.getDate() + 1)) if (DB.seasonOf(isoOf(d))) return new Date(d.getFullYear(), d.getMonth(), 1);
    return new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  })() };

  // Fiyat formu alanları: [anahtar, etiket, tür] — tür 'pct' ise % olarak gösterilir
  // Yüzde alanları en fazla 90 (indirim) / 100 (artış): yanlışlıkla TL yazılıp eksi fiyat çıkmasın.
  const PRICE_FIELDS = [
    ['base', 'Temmuz fiyatı (1. kategori, 2 kişi)', 'tl'], ['step', 'Her üst kategori % kaç pahalı?', 'pct', 100],
    ['jun', 'Haziran, Temmuz\'dan % kaç ucuz?', 'pct', 90], ['may', 'Mayıs, Haziran\'dan % kaç ucuz?', 'pct', 90], ['apr', 'Nisan, Mayıs\'tan % kaç ucuz?', 'pct', 90],
    ['aug', 'Ağustos, Temmuz\'dan % kaç pahalı?', 'pct', 100], ['extra', 'Ek kişi (7+ yaş), kişi başı gecelik', 'tl'],
    ['single', 'Tek kişi indirimi, gecelik', 'tl'], ['roundTo', 'Yukarı yuvarlama katı', 'tl'],
  ];
  /** Formdaki hücre sabit fiyatları: fx:kategori:sezon → { kategori: { sezon: fiyat } } (boş hücre = kural). */
  function readFixed(form) {
    const fx = {};
    [...form.elements].filter((el) => el.name?.startsWith('fx:') && el.value.trim() !== '').forEach((el) => {
      const [, c, k] = el.name.split(':'); (fx[c] = fx[c] || {})[k] = Math.round(+el.value);
    });
    return fx;
  }
  function readPricing(form) {
    const p = {};
    PRICE_FIELDS.forEach(([k, , t]) => { const v = +form.elements[k].value; p[k] = t === 'pct' ? v / 100 : v; });
    p.fixed = readFixed(form);
    return p;
  }
  /** Düzenleme: her kategori × sezon hücresine isteğe bağlı sabit fiyat (soluk yazı = kuralın hesapladığı fiyat). */
  function priceGridHtml(biz) {
    const P = biz.pricing, rule = DB.seasonTable({ ...P, fixed: {} }), fx = P.fixed || {};
    return [1, 2, 3, 4].map((c) => `<div class="fg-cat"><b>${c}. kategori</b>
      ${DB.SEASONS.map((x) => `<label class="fg-row ${fx[c]?.[x.key] ? 'is-fixed' : ''}"><span>${x.label}</span><span class="rule-in">₺<input class="input" type="number" inputmode="numeric" min="1" step="any" name="fx:${c}:${x.key}" placeholder="${rule[c][x.key]}" value="${fx[c]?.[x.key] || ''}" aria-label="${c}. kategori ${x.label} sabit fiyat" /></span></label>`).join('')}
    </div>`).join('');
  }
  function priceMatrixHtml(biz, pricing, cats = {}) {
    const t = DB.seasonTable({ ...biz.pricing, ...pricing });
    const catOf = (r) => +cats[r.id] || r.cat || 1;
    const fx = { ...biz.pricing, ...pricing }.fixed || {};
    const fixedOf = (c, k) => !!fx[c]?.[k];
    const roomsOf = (c) => (biz.rooms || []).filter((r) => catOf(r) === c).map((r) => r.name).join(', ') || 'Bu kategoride oda yok';
    return `<table class="matrix"><thead><tr><th>Kategori</th>${DB.SEASONS.map((x) => `<th class="num">${x.label}<small>${x.range}</small></th>`).join('')}</tr></thead>
      <tbody>${[1, 2, 3, 4].map((c) => `<tr><td><b>${c}. kategori</b><small>${esc(roomsOf(c))}</small></td>${DB.SEASONS.map((x) => `<td class="num ${x.key === 'jul' || x.key === 'aug' ? 'peak' : ''} ${fixedOf(c, x.key) ? 'is-fixed' : ''}" ${fixedOf(c, x.key) ? 'title="Sabit fiyat (elle girildi)"' : ''}>${money(t[c][x.key])}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <div class="matrix-m">${[1, 2, 3, 4].map((c) => `<div class="mm-cat"><b>${c}. kategori</b><small>${esc(roomsOf(c))}</small>
        <dl>${DB.SEASONS.map((x) => `<div class="${x.key === 'jul' || x.key === 'aug' ? 'peak' : ''} ${fixedOf(c, x.key) ? 'is-fixed' : ''}"><dt>${x.label}</dt><dd>${money(t[c][x.key])}</dd></div>`).join('')}</dl></div>`).join('')}</div>`;
  }
  /* ---- Fiyatlar veritabanında (otel_fiyatlari): kaydetmek için panel şifresi gerekir ---- */
  const FIYAT_HATIRLAT_GUN = 56; // 8 hafta: "fiyatlarınız hâlâ geçerli mi?"
  const fiyatGunOnce = (t) => (t ? Math.floor((Date.now() - new Date(t).getTime()) / 86400000) : null);
  /** Yerel değişikliği veritabanına yazar; hata olursa önceki paketi geri yükler. */
  async function fiyatKaydetDB(onceki, okMsg) {
    const id = CURRENT.business;
    const { data, error } = await TLSupa.fiyatKaydet(live.sifre, id, DB.fiyatPaketi(id));
    if (error) {
      if (onceki) DB.fiyatUygula(id, onceki);
      toast(/şifre|password|yetki/i.test(error.message || '') ? 'Panel şifresi geçersiz; Dashboard\'da yeniden girin.' : `Kaydedilemedi: ${error.message}`);
    } else {
      DB.fiyatUygula(id, DB.fiyatPaketi(id), data);
      toast(okMsg);
    }
    rerender();
  }
  function fiyatDurumHtml(biz) {
    if (!live.sifre) return `<div class="fy-gate">${liveGate('Fiyatları kaydetmek için', 'Fiyat ve takvim değişikliklerini kaydetmek için panel şifrenizi girin.', 'Aç')}</div>`;
    const g = biz.fiyatGuncel, n = fiyatGunOnce(g);
    if (!g) return `<div class="fy-bar warn">${ic('info')}<span><b>Fiyatlarınız henüz Turizmlink'e kaydedilmedi.</b> Misafir sayfası şu an varsayılan listeyi gösteriyor.</span><button class="btn btn-primary btn-sm" data-action="fiyat-onay">${ic('check')} Bu fiyatları kaydet</button></div>`;
    const ne = new Date(g).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const once = n === 0 ? 'bugün' : `${n} gün önce`;
    return n > FIYAT_HATIRLAT_GUN
      ? `<div class="fy-bar warn">${ic('clock')}<span><b>Fiyatlarınız en son ${once} güncellendi.</b> Hâlâ geçerli mi? Değiştiyse aşağıdan düzeltin, aynıysa onaylayın.</span><button class="btn btn-primary btn-sm" data-action="fiyat-onay">${ic('check')} Evet, fiyatlar geçerli</button></div>`
      : `<div class="fy-bar ok">${ic('check')}<span>Son güncelleme: <b>${ne}</b> (${once}). Misafir sayfası bu fiyatları gösteriyor.</span><button class="btn btn-ghost btn-sm" data-action="fiyat-onay">Fiyatlar hâlâ geçerli</button></div>`;
  }

  function viewBusinessCalendar() {
    const biz = DB.business(CURRENT.business);
    const closed = new Set(biz.closed || []);
    const booked = {};
    DB.requests({ businessId: biz.id, status: 'approved' }).forEach((q) => {
      for (let d = new Date(`${q.checkIn}T00:00:00`); isoOf(d) < q.checkOut; d.setDate(d.getDate() + 1)) booked[isoOf(d)] = (booked[isoOf(d)] || 0) + 1;
    });
    const pendingDays = new Set();
    DB.requests({ businessId: biz.id, status: 'pending' }).forEach((q) => {
      for (let d = new Date(`${q.checkIn}T00:00:00`); isoOf(d) < q.checkOut; d.setDate(d.getDate() + 1)) pendingDays.add(isoOf(d));
    });
    const m = calState.month;
    const lead = (new Date(m.getFullYear(), m.getMonth(), 1).getDay() + 6) % 7;
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const today = isoOf(new Date());
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span class="cal-pad"></span>';
    for (let d = 1; d <= days; d++) {
      const s = isoOf(new Date(m.getFullYear(), m.getMonth(), d));
      const past = s < today;
      const off = !!biz.pricing && !DB.seasonOf(s);
      const cls = [past ? 'is-past' : '', off && !past ? 'is-off' : '', closed.has(s) ? 'is-closed' : '', booked[s] ? 'is-booked' : '', pendingDays.has(s) ? 'is-pending' : '', s === today ? 'is-today' : ''].filter(Boolean).join(' ');
      cells += `<button type="button" class="xcal-day ${cls}" data-action="cal-toggle" data-day="${s}" ${past || off ? 'disabled' : ''} aria-pressed="${closed.has(s)}" aria-label="${s}${closed.has(s) ? ' kapalı' : ''}">
        <span>${d}</span>${booked[s] ? `<small>${booked[s]} rez.</small>` : closed.has(s) ? '<small>Kapalı</small>' : pendingDays.has(s) ? '<small>Talep</small>' : off && !past ? '<small>Sezon dışı</small>' : ''}</button>`;
    }
    const thisMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const P = biz.pricing;
    return `
      <div class="page-head"><div><h1>Takvim / Fiyat</h1><p>Misafirin gördüğü fiyat listeniz ve satışa kapalı günleriniz. Kaydettiğiniz değişiklikler rezervasyon sayfasına anında yansır.</p></div></div>
      ${fiyatDurumHtml(biz)}
      ${P ? `
      <section class="card card-pad fy-list">
        <h2 class="gh-h2">Fiyat listeniz</h2>
        <p class="muted fy-sub">2 kişi, gecelik, kahvaltı dahil. Satırlar oda kategorileri; altında o kategorideki odalar yazar.</p>
        <div class="table-wrap" id="priceMatrix">${priceMatrixHtml(biz, {})}</div>
        <p class="fy-note">${ic('info')} Ek kişi (7 yaş ve üzeri) gecelik +${money(P.extra)} · tek kişi −${money(P.single)} · 0–6 yaş ücretsiz. Paylaşım hediyesini seçen misafir bu fiyatlardan %${PRICING.GUEST} indirimli öder.</p>
        <details class="fy-edit">
          <summary class="btn btn-ghost btn-sm">${ic('tag')} Fiyatları veya oda kategorilerini değiştir</summary>
          <form class="price-rules" id="priceForm" novalidate>
            <h3 class="fy-h3">1. Temel fiyat ve sezon farkları</h3>
            <div class="rule-grid">
              ${PRICE_FIELDS.map(([k, label, t, max]) => `<label class="rule"><span>${label}</span><span class="rule-in">${t === 'pct' ? '%' : '₺'}<input class="input" type="number" name="${k}" min="0" ${max ? `max="${max}"` : ''} step="${t === 'pct' ? 1 : 50}" value="${t === 'pct' ? Math.round(P[k] * 100) : P[k]}" /></span></label>`).join('')}
            </div>
            <p class="fy-note">${ic('info')} 1–15 Eylül = Temmuz · 16 Eylül–30 Ekim = Mayıs. Fiyatlar yukarı ${money(P.roundTo)} katına yuvarlanır. Yukarıdaki tablo siz yazdıkça güncellenir.</p>
            <h3 class="fy-h3">2. Hangi oda hangi kategoride?</h3>
            <div class="fy-cats">
              ${(biz.rooms || []).map((r) => `<label class="fy-cat"><span><b>${esc(r.name)}</b><small>${r.guests} kişiye kadar</small></span>
                <select class="select" name="cat:${r.id}" aria-label="${esc(r.name)} kategorisi">${[1, 2, 3, 4].map((c) => `<option value="${c}" ${(r.cat || 1) === c ? 'selected' : ''}>${c}. kategori</option>`).join('')}</select></label>`).join('')}
            </div>
            <h3 class="fy-h3">3. İsterseniz tek bir hücreye sabit fiyat yazın</h3>
            <p class="fy-note">${ic('info')} Soluk rakam kuralın hesapladığı fiyattır. Bir hücreye rakam yazarsanız o kategori ve dönem için sizin fiyatınız geçer, diğerleri değişmez. Silerseniz kurala döner.</p>
            <div class="fg-grid" id="priceGrid">${priceGridHtml(biz)}</div>
            <button class="btn btn-primary" type="submit">${ic('check')} Kaydet</button>
          </form>
        </details>
      </section>` : ''}
      <section class="card card-pad fy-cal">
        <h2 class="gh-h2">Satışa kapalı günler</h2>
        <p class="muted fy-sub">Doluysanız ya da o gün misafir almayacaksanız güne dokunun; gün kapanır, misafir o tarihi seçemez. Tekrar dokunursanız açılır. Sezon: 1 Nisan – 30 Ekim.</p>
        <div class="cal-head">
          <button type="button" class="cal-nav" data-action="cal-nav" data-dir="-1" ${m > thisMonth ? '' : 'disabled'} aria-label="Önceki ay">${ic('arrow', 'flip')}</button>
          <strong>${m.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</strong>
          <button type="button" class="cal-nav" data-action="cal-nav" data-dir="1" aria-label="Sonraki ay">${ic('arrow')}</button>
        </div>
        <div class="xcal-grid">${['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((w) => `<span class="cal-wd">${w}</span>`).join('')}${cells}</div>
        <div class="cal-legend"><span><i class="lg-open"></i>Açık</span><span><i class="lg-closed"></i>Kapalı</span><span><i class="lg-booked"></i>Rezervasyon</span><span><i class="lg-pending"></i>Bekleyen talep</span>${P ? '<span><i class="lg-off"></i>Sezon dışı</span>' : ''}</div>
      </section>`;
  }

  /* ---------- Otel: Hakediş Raporu ---------- */
  function viewBusinessPayouts() {
    const biz = DB.business(CURRENT.business);
    const rows = payoutRows(biz.id).sort((x, y) => y.list - x.list);
    const t = payoutTotals(rows);
    return `
      <div class="page-head"><div><h1>Hakediş Raporu</h1><p>Elçi linkleriyle gelen onaylı rezervasyonlar. Tüm oranlar liste fiyatı üzerinden; toplam maliyet %${PRICING.TOTAL}. Elçi ve Turizmlink payı misafirin online ön ödemesinden karşılanır, sizden ayrıca tahsilat yapılmaz.</p></div></div>
      <div class="payout-sum">
        <div><span>Toplam liste cirosu</span><strong>${money(t.list)}</strong></div>
        <div><span>Paylaşım indirimi (%${PRICING.GUEST})</span><strong class="neg">− ${money(t.guest)}</strong></div>
        <div><span>Tavsiye komisyonu (%${PRICING.CREATOR})</span><strong class="neg">− ${money(t.creator)}</strong></div>
        <div><span>Turizmlink payı (%${PRICING.PLATFORM})</span><strong class="neg">− ${money(t.platform)}</strong></div>
        <div class="net"><span>Otele net (%${PRICING.NET})</span><strong>${money(t.net)}</strong></div>
      </div>
      ${rows.length ? `<div class="card table-wrap"><table class="payout-table">
        <thead><tr><th>Elçi</th><th>Ref Kodu</th><th class="num">Rez.</th><th class="num">Liste cirosu</th><th class="num">İndirim (%${PRICING.GUEST})</th><th class="num">Elçi (%${PRICING.CREATOR})</th><th class="num">Turizmlink (%${PRICING.PLATFORM})</th><th class="num">Otele net (%${PRICING.NET})</th></tr></thead>
        <tbody>${rows.map((x) => `<tr><td><b>${esc(x.c.name)}</b>${DB.isDemo(x.a) || DB.isDemo(x.c) ? DEMO_TAG : ''}<small class="cell-sub">${esc(x.c.handle)}</small></td><td><code class="ref-code">${esc(x.a.code)}</code></td><td class="num">${x.a.sales}</td><td class="num">${money(x.list)}</td><td class="num neg">− ${money(x.guest)}</td><td class="num neg">− ${money(x.creator)}</td><td class="num neg">− ${money(x.platform)}</td><td class="num"><b>${money(x.net)}</b></td></tr>`).join('')}</tbody>
        <tfoot><tr><td colspan="2">Toplam</td><td class="num">${t.sales}</td><td class="num">${money(t.list)}</td><td class="num neg">− ${money(t.guest)}</td><td class="num neg">− ${money(t.creator)}</td><td class="num neg">− ${money(t.platform)}</td><td class="num"><b>${money(t.net)}</b></td></tr></tfoot>
      </table></div>` : empty('chart', 'Henüz hakediş yok', 'Onaylanan ilk rezervasyondan sonra rapor burada oluşur.')}`;
  }

  /* ---------- İşletme: Başvurular ---------- */
  let appFilter = 'pending';
  function viewBusinessApps() {
    const all = DB.applications({ businessId: CURRENT.business });
    const count = (s) => all.filter((a) => a.status === s).length;
    const list = appFilter === 'all' ? all : all.filter((a) => a.status === appFilter);
    const tabs = [['pending', 'Bekleyen'], ['approved', 'Onaylı'], ['rejected', 'Reddedilen'], ['all', 'Tümü']];
    return `
      <div class="page-head"><div><h1>Başvurular</h1><p>Üreticileri inceleyin; onayladığınız anda kişisel affiliate link oluşturulur.</p></div></div>
      <div class="pills">${tabs.map(([k, l]) => `<button class="pill ${appFilter === k ? 'active' : ''}" data-action="app-filter" data-f="${k}">${l} (${k === 'all' ? all.length : count(k)})</button>`).join('')}</div>
      ${list.length ? `<div class="list">${list.map(appRow).join('')}</div>` : empty('inbox', 'Bu listede başvuru yok', 'Filtreyi değiştirerek diğer başvurulara bakabilirsiniz.')}`;
  }

  /* ---------- İşletme: Tekliflerim ---------- */
  function viewBusinessOffers() {
    const offers = DB.offers({ businessId: CURRENT.business });
    return `
      <div class="page-head"><div><h1>Tekliflerim</h1><p>Yayındaki iş birliği teklifleriniz.</p></div><a class="btn btn-primary" href="#/b/new">${ic('plus')} Yeni teklif</a></div>
      ${offers.length ? `<div class="list">${offers.map((o) => {
        const apps = DB.applications({ offerId: o.id });
        const c = cat(o);
        return `<div class="card row">
          <div class="row-icon cat-${o.category}">${ic(c.icon)}</div>
          <div><div class="row-title">${esc(o.title)} ${o.active ? '' : '<span class="chip">Pasif</span>'}</div>
            <div class="row-sub">${esc(o.region)} · ${money(o.price)} · ${apps.length} başvuru (${apps.filter((a) => a.status === 'pending').length} bekleyen)</div>
            <div class="flex" style="margin-top:8px">${rewardChips()}</div></div>
          <div class="row-actions">
            <button class="btn btn-ghost btn-sm" data-action="open-offer" data-id="${o.id}">${ic('eye')} Önizle</button>
            <button class="btn btn-ghost btn-sm" data-action="toggle-offer" data-id="${o.id}">${o.active ? 'Yayından kaldır' : 'Yayınla'}</button>
          </div></div>`;
      }).join('')}</div>` : empty('tag', 'Henüz teklif yok', 'İlk teklifinizi oluşturarak üreticilere ulaşın.', '<a class="btn btn-primary" href="#/b/new">Teklif oluştur</a>')}`;
  }

  /* ---------- İşletme: Yeni teklif ---------- */
  function viewBusinessNew() {
    const biz = DB.business(CURRENT.business);
    return `
      <div class="page-head"><div><h1>Yeni teklif</h1><p>Üreticilere ne sunduğunuzu ve karşılığında ne beklediğinizi belirtin.</p></div></div>
      <form id="offerForm" class="card card-pad">
        <div class="form-grid">
          <div class="field full"><label for="f-title">Teklif başlığı</label><input class="input" id="f-title" name="title" required maxlength="80" placeholder="ör. Deniz manzaralı suit — 3 gece" /></div>
          <div class="field"><label for="f-cat">Kategori</label><select class="select" id="f-cat" name="category">${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></div>
          <div class="field"><label for="f-region">Bölge</label><select class="select" id="f-region" name="region">${REGIONS.map((r) => `<option ${r === biz.region ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
          <div class="field full"><label for="f-desc">Açıklama</label><textarea class="textarea" id="f-desc" name="description" required maxlength="600" placeholder="Deneyimi ve aradığınız içerik tarzını anlatın…"></textarea></div>
          <div class="field"><label for="f-price">Paket satış fiyatı (₺)</label><input class="input" id="f-price" name="price" type="number" min="1" step="1" required placeholder="12000" /></div>
          <div class="field"><label for="f-min">Min. takipçi</label><input class="input" id="f-min" name="minFollowers" type="number" min="0" step="500" value="5000" /></div>

          <div class="field full"><div class="info-box" id="splitInfo"></div></div>

          <div class="field full"><label for="f-deliv">Beklenen içerikler</label><textarea class="textarea" id="f-deliv" name="deliverables" required placeholder="Her satıra bir madde&#10;1 Reels (min. 30 sn)&#10;3 Story (link sticker'lı)"></textarea><span class="hint">Her satır ayrı bir madde olarak gösterilir.</span></div>
        </div>
        <div class="flex" style="margin-top:20px;justify-content:flex-end">
          <a class="btn btn-ghost" href="#/b/offers">Vazgeç</a>
          <button class="btn btn-primary" type="submit">Teklifi yayınla</button>
        </div>
      </form>`;
  }

  function syncOfferForm(form) {
    const price = +form.price.value || 0;
    const info = form.querySelector('#splitInfo');
    if (!info) return;
    info.innerHTML = `${ic('percent')}<span>${price
      ? `Rezervasyon başına toplam feragat <b>%${PRICING.TOTAL}: ${money(pct(price, PRICING.TOTAL))}</b> → ${money(pct(price, PRICING.GUEST))} misafir indirimi, ${money(pct(price, PRICING.CREATOR))} elçi, ${money(pct(price, PRICING.PLATFORM))} Turizmlink. Misafir ${money(pct(price, PRICING.DEPOSIT))} ön ödemeyi online yapar, girişte otele net ${money(pct(price, PRICING.NET))} öder.`
      : `Toplam feragat <b>%${PRICING.TOTAL}</b>: %${PRICING.GUEST} misafir indirimi, %${PRICING.CREATOR} elçi, %${PRICING.PLATFORM} Turizmlink. Fiyat girince tutarlar hesaplanır.`}</span>`;
  }

  /* ================= ROUTER ================= */
  const ROUTES = {
    '/c/dashboard': viewCreatorDashboard,
    '/c/media': viewCreatorMedia,
    '/b/calendar': viewBusinessCalendar,
    '/b/share': viewBusinessShare,
    '/b/basvurular': viewBusinessBasvurular,
    '/b/payouts': viewBusinessPayouts,
    '/c/offers': viewCreatorOffers,
    '/c/apps': viewCreatorApps,
    '/c/earnings': viewCreatorEarnings,
    '/b/dashboard': viewBusinessDashboard,
    '/b/offers': viewBusinessOffers,
    '/b/requests': viewBusinessRequests,
    '/b/apps': viewBusinessApps,
    '/b/new': viewBusinessNew,
  };

  /* Örnek (demo) veri etiketi: ilk sürümden kalan kişiler ve rakamlar gerçek değildir. */
  const DEMO_TAG = ' <span class="chip chip-demo">Örnek</span>';
  const DEMO_NOTES = {
    '/b/apps': 'Bu ekrandaki başvurular örnektir; gerçek kişi değildir. Gerçek başvurular: Turizmlink yönetimi → <a href="#/b/basvurular">Başvurular</a>.',
    '/b/payouts': 'Bu rapordaki elçiler ve rakamlar örnektir. Gerçek rezervasyonlar: <a href="#/b/requests">Gelen Rezervasyon Talepleri</a>.',
    '/b/offers': 'Başvuru sayıları örnek kayıtları da içerir.',
  };
  function demoNote(path) {
    let t = DEMO_NOTES[path];
    if (path === '/b/apps' && !DB.applications({ businessId: CURRENT.business }).some(DB.isDemo)) t = '';
    if (path === '/b/payouts' && !payoutRows(CURRENT.business).some((x) => DB.isDemo(x.a))) t = '';
    if (path === '/b/offers' && !DB.applications({ businessId: CURRENT.business }).some(DB.isDemo)) t = '';
    if (PORTAL === 'creator' && DB.isDemo(DB.creator(CURRENT.creator))) {
      t = `Örnek elçi paneli: ${esc(DB.creator(CURRENT.creator).name)} örnek bir elçidir; tıklama, satış ve kazanç rakamları gerçek değildir. "Kodunla kazancını sorgula" kutusu gerçek veriyi gösterir.`;
    }
    return t ? `<div class="demo-note">${ic('info')}<span>${t}</span></div>` : '';
  }

  let lastPath = null;
  function render() {
    const path = location.hash.slice(1) || '/';

    // Eski #/r/KOD linkleri artık misafir sayfasına (hotel.html) gider.
    const ref = path.match(/^\/r\/(.+)$/);
    if (ref) { location.replace(`hotel.html?ref=${encodeURIComponent(decodeURIComponent(ref[1]))}`); return; }

    // Her portal yalnızca kendi rotalarını açar; diğerleri portal ana ekranına döner.
    const prefix = PORTAL === 'business' ? '/b/' : '/c/';
    if (!ROUTES[path] || !path.startsWith(prefix)) { location.replace(`#${HOME_ROUTE}`); return; }

    const changed = path !== lastPath;
    lastPath = path;
    $app.innerHTML = demoNote(path) + ROUTES[path]();
    renderNav(path);
    if (changed) { window.scrollTo(0, 0); $app.focus({ preventScroll: true }); }

    const form = document.getElementById('offerForm');
    if (form) syncOfferForm(form);
  }

  function rerender() { lastPath = location.hash.slice(1) || '/'; render(); }

  /* ================= OLAYLAR ================= */
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return closeModal();
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const { action, id } = el.dataset;

    switch (action) {
      case 'open-offer':
        offerDetail(id);
        break;
      case 'filter-region':
        offerFilter.region = el.dataset.region;
        document.querySelectorAll('[data-action="filter-region"]').forEach((p) => p.classList.toggle('active', p === el));
        refreshOfferGrid();
        break;
      case 'copy':
        copy(el.dataset.url);
        break;
      case 'bv-filter':
        bv[el.dataset.key] = el.dataset.val; rerender();
        break;
      case 'bv-refresh':
        bv.list = null; rerender();
        break;
      case 'bv-durum': {
        const r = bv.list?.find((x) => String(x.id) === el.dataset.id);
        if (!r) break;
        el.disabled = true;
        TLSupa.basvuruDurum(live.sifre, r.id, el.dataset.durum).then(({ error }) => {
          if (error) { el.disabled = false; toast(`Kaydedilemedi: ${error.message}`); return; }
          r.durum = el.dataset.durum; toast(`${r.ad_soyad}: ${BV_DURUM[r.durum]}`); rerender();
        });
        break;
      }
      case 'pk-refresh':
        pk.list = null; rerender();
        break;
      case 'decide': {
        const ok = el.dataset.ok === '1';
        const a = DB.decide(id, ok);
        toast(ok ? `Onaylandı · link: ${a.code}` : 'Başvuru reddedildi');
        rerender();
        break;
      }
      case 'decide-req': {
        const ok = el.dataset.ok === '1';
        const lq = live.rows?.find((r) => r.id === id);
        if (lq) {
          el.disabled = true;
          TLSupa.rezervasyonDurum(live.sifre, id, DURUM_OF[ok ? 'approved' : 'rejected']).then(({ error }) => {
            if (error) { el.disabled = false; toast(`İşlem kaydedilemedi: ${error.message}`); return; }
            toast(ok ? `Rezervasyon onaylandı${lq.code ? ` · ${lq.code}` : ''}` : 'Rezervasyon reddedildi');
            loadLive();
          });
          break;
        }
        const q = DB.decideRequest(id, ok);
        toast(ok ? (q.code ? `Onaylandı · satış ${q.code} koduna işlendi` : 'Ön talep onaylandı') : 'Ön talep reddedildi');
        rerender();
        break;
      }
      case 'live-refresh':
        loadLive();
        break;
      case 'live-lock':
        live.sifre = ''; live.rows = null; live.err = ''; ss.set(PANEL_KEY, '');
        rerender();
        break;
      case 'lb-copy': {
        const input = document.getElementById('lb-code');
        const res = DB.setCode(lb.appId, input.value);
        if (res.error) { toast(res.error); input.focus(); break; }
        input.value = res.code;
        updateLbPreview();
        copy(DB.affiliateUrl(res.code));
        break;
      }
      case 'media-hotel':
        media.bizId = id;
        rerender();
        break;
      case 'media-dl': {
        const a = myApproved().find((x) => hotelOf(x).b?.id === media.bizId);
        const b = DB.business(media.bizId);
        const sc = TLMedia.SCENES.find((x) => x.id === el.dataset.scene);
        if (!a || !b || !sc) break;
        el.disabled = true;
        TLMedia.download(sc, { hotel: b.name, region: b.region, code: a.code }, `turizmlink-${b.id}-${sc.id}`)
          .then((fmt) => { toast(`Görsel indirildi (${fmt.toUpperCase()})`); el.disabled = false; });
        break;
      }
      case 'media-photo': {
        const a = myApproved().find((x) => hotelOf(x).b?.id === media.bizId);
        const b = DB.business(media.bizId);
        const m = b?.media?.find((x) => x.id === id);
        if (!a || !m) break;
        el.disabled = true;
        TLMedia.downloadPhoto(m, { hotel: b.name, region: b.region, code: a.code }, `turizmlink-${b.id}-${m.id}`)
          .then(() => toast('Kodlu görsel indirildi'))
          .catch(() => toast('Görsel hazırlanamadı, Yalın sürümü deneyin'))
          .finally(() => { el.disabled = false; });
        break;
      }
      case 'cal-toggle': {
        if (!live.sifre) { toast('Kaydetmek için önce sayfanın üstünde panel şifrenizi girin'); break; }
        const onceki = DB.fiyatPaketi(CURRENT.business);
        const closed = DB.toggleClosed(CURRENT.business, el.dataset.day);
        rerender();
        fiyatKaydetDB(onceki, closed ? 'Gün satışa kapatıldı' : 'Gün satışa açıldı');
        break;
      }
      case 'fiyat-onay': {
        if (!live.sifre) { toast('Önce sayfanın üstünde panel şifrenizi girin'); break; }
        el.disabled = true;
        fiyatKaydetDB(null, 'Teşekkürler, fiyatlar güncel olarak işaretlendi');
        break;
      }
      case 'cal-nav':
        calState.month = new Date(calState.month.getFullYear(), calState.month.getMonth() + +el.dataset.dir, 1);
        rerender();
        break;
      case 'req-filter':
        reqFilter = el.dataset.f;
        rerender();
        break;
      case 'app-filter':
        appFilter = el.dataset.f;
        rerender();
        break;
      case 'toggle-offer': {
        const o = DB.toggleOffer(id);
        toast(o.active ? 'Teklif yayında' : 'Teklif yayından kaldırıldı');
        rerender();
        break;
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$modal.hidden) closeModal();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.offer-card')) {
      e.preventDefault();
      offerDetail(e.target.dataset.id);
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'lb-code') { updateLbPreview(); return; }
    const pf = t.form?.id === 'priceForm' ? t.form : null;
    if (pf) {
      const biz = DB.business(CURRENT.business);
      const cats = Object.fromEntries([...pf.elements].filter((el) => el.name?.startsWith('cat:')).map((el) => [el.name.slice(4), el.value]));
      const pr = readPricing(pf);
      document.getElementById('priceMatrix').innerHTML = priceMatrixHtml(biz, pr, cats);
      if (t.name?.startsWith('fx:')) t.closest('.fg-row')?.classList.toggle('is-fixed', t.value.trim() !== '');
      else { const rule = DB.seasonTable({ ...biz.pricing, ...pr, fixed: {} }); pf.querySelectorAll('[name^="fx:"]').forEach((el) => { const [, c, k] = el.name.split(':'); el.placeholder = rule[c][k]; }); }
      return;
    }
    if (t.id === 'offerSearch') {
      offerFilter.q = t.value;
      refreshOfferGrid();
      return;
    }
    const form = t.closest('#offerForm');
    if (form) syncOfferForm(form);
  });

  document.addEventListener('change', (e) => {
    if (e.target.id === 'lb-app') {
      lb.appId = e.target.value;
      document.getElementById('lbWrap').innerHTML = linkBuilderHtml();
      return;
    }
    if (e.target.id === 'catFilter') {
      offerFilter.category = e.target.value;
      refreshOfferGrid();
    }
  });

  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;

    if (f.id === 'liveForm') {
      const v = f.querySelector('#live-pass').value.trim();
      if (!v) { f.querySelector('#live-pass').focus(); return; }
      f.querySelector('button').textContent = 'Yükleniyor…';
      loadLive(v).then(() => { if (!onLiveView()) rerender(); });
      return;
    }
    if (f.id === 'pkForm') {
      const v = f.querySelector('#pk-code').value.trim().toLowerCase();
      if (v.length < 3) { f.querySelector('#pk-code').focus(); return; }
      f.querySelector('button').textContent = 'Kontrol ediliyor…';
      TLSupa.paylasimOzeti([v]).then(({ data, error }) => {
        pk.err = error ? 'Kontrol şu an yapılamadı, lütfen tekrar deneyin.' : '';
        pk.lookup = error ? null : ((data || [])[0] || { kod: v, tiklama: 0 });
        rerender();
      });
      return;
    }
    if (f.id === 'elciForm') {
      const v = f.querySelector('#elci-code').value.trim().toLocaleUpperCase('tr-TR');
      if (!v) { f.querySelector('#elci-code').focus(); return; }
      f.querySelector('button').textContent = 'Sorgulanıyor…';
      TLSupa.elciOzeti([v]).then(({ data, error }) => {
        elci.lookupErr = error ? 'Sorgu şu an yapılamadı, lütfen tekrar deneyin.' : '';
        elci.lookup = error ? null : { kod: v, rows: data || [] };
        rerender();
      });
      return;
    }

    if (f.id === 'priceForm') {
      const p = readPricing(f);
      const { fixed, ...kural } = p;
      if (!(p.base > 0) || !(p.roundTo > 0) || Object.values(kural).some((v) => !Number.isFinite(v) || v < 0)) { toast('Lütfen geçerli değerler girin'); return; }
      const asim = PRICE_FIELDS.find(([k, , t, max]) => t === 'pct' && max && p[k] * 100 > max);
      if (asim) { toast(`"${asim[1]}" alanına 0–${asim[3]} arası bir yüzde yazın (TL değil).`); f.elements[asim[0]].focus(); return; }
      if (Object.values(fixed).some((row) => Object.values(row).some((v) => !(v > 0) || v >= 10000000))) { toast('Sabit fiyat hücrelerine geçerli bir tutar yazın'); return; }
      if (!live.sifre) { toast('Kaydetmek için önce sayfanın üstünde panel şifrenizi girin'); return; }
      const onceki = DB.fiyatPaketi(CURRENT.business);
      DB.setPricing(CURRENT.business, p);
      [...f.elements].filter((el) => el.name?.startsWith('cat:')).forEach((el) => DB.setRoomCat(CURRENT.business, el.name.slice(4), el.value));
      f.querySelector('button[type="submit"]').textContent = 'Kaydediliyor…';
      fiyatKaydetDB(onceki, 'Fiyatlar ve kategoriler kaydedildi');
      return;
    }

    if (f.id === 'applyForm') {
      const msg = f.querySelector('#applyMsg').value.trim();
      if (!msg) return;
      DB.apply(f.dataset.id, CURRENT.creator, msg);
      closeModal();
      toast('Başvurun gönderildi');
      location.hash = '#/c/apps';
    }

    if (f.id === 'offerForm') {
      const d = Object.fromEntries(new FormData(f));
      const offer = DB.createOffer({
        businessId: CURRENT.business,
        title: d.title.trim(),
        category: d.category,
        region: d.region,
        description: d.description.trim(),
        price: Math.max(1, +d.price),
        minFollowers: Math.max(0, +d.minFollowers || 0),
        model: 'commission',
        stay: null,
        deliverables: d.deliverables.split('\n').map((s) => s.trim()).filter(Boolean),
      });
      toast(`“${offer.title}” yayında`);
      location.hash = '#/b/offers';
    }

  });

  // Link oluşturucu: yazarken önizleme (kayıt "Linkimi Kopyala" ile yapılır)
  function updateLbPreview() {
    const input = document.getElementById('lb-code');
    if (!input) return;
    const code = input.value.trim().toLocaleUpperCase('tr-TR').replace(/\s+/g, '-') || '…';
    const url = DB.affiliateUrl(code);
    document.getElementById('lb-url').textContent = url;
    document.getElementById('lb-test').href = url;
  }

  window.addEventListener('hashchange', () => { closeModal(); render(); });
  window.addEventListener('storage', (e) => { if (e.key && e.key.startsWith('turizmlink:v')) rerender(); }); // başka sekmede satış olunca güncelle

  // Konsoldan demo verisini sıfırlamak için: Turizmlink.reset()
  window.Turizmlink = { reset() { DB.reset(); rerender(); toast('Demo verisi sıfırlandı'); } };

  render();
})();
