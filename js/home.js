/* Turizmlink — ana sayfa (butik otel koleksiyonu) */
(function () {
  const { ic, hydrate } = TLIcons;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tl = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
  const money = (n) => tl.format(Math.round(n || 0));

  /* ---------- Elçi kodu (URL ?ref= veya 30 gün hafıza) ---------- */
  const ref = DB.activeRef();
  const urlRef = new URLSearchParams(location.search).get('ref');
  if (ref && urlRef && window.TLSupa) TLSupa.tiklamaEkle(ref, 'ana-sayfa');
  const refApp = ref ? DB.byCode(ref) : null;
  const refName = refApp ? DB.creator(refApp.creatorId)?.name : '';
  const hotelUrl = (id) => `hotel.html?h=${encodeURIComponent(id)}${ref ? `&ref=${encodeURIComponent(ref)}` : ''}`;

  /* ---------- Koleksiyon ----------
     Yalnızca gerçek, rezervasyona açık oteller (fiyat DB'den). Uydurma otel / stok görsel gösterilmez;
     onların yerine otelcilere "Otelinizi ekleyin" kartı çıkar. */
  const casa = DB.business(DB.LIVE_IDS[0]);
  const casaFrom = casa ? Math.min(...casa.rooms.map((r) => DB.fromPrice(casa, r))) : 0;
  const HOTELS = [
    casa && { id: casa.id, live: true, name: casa.name, region: casa.region, tags: ['Taş Mimari', 'Selvili Bahçeler'], img: casa.cover, from: casaFrom },
  ].filter(Boolean);
  const REGIONS = ['Tümü', ...new Set(HOTELS.map((h) => h.region))];
  const urlBolge = new URLSearchParams(location.search).get('bolge');
  const norm = (s) => String(s || '').toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]));
  let region = REGIONS.find((r) => r !== 'Tümü' && norm(r) === norm(urlBolge)) || 'Tümü';

  function card(h) {
    const inner = `
      <div class="hcard-media">
        <img src="${esc(h.img)}" alt="${esc(h.name)}, ${esc(h.region)}" loading="lazy" />
        <span class="hcard-badge">%10 ön ödemeyle yerini ayır</span>
      </div>
      <div class="hcard-body">
        <div class="hcard-top">
          <h3>${esc(h.name)}</h3>
          <span class="hcard-loc">${ic('pin')} ${esc(h.region)}</span>
        </div>
        <p class="hcard-tags">${h.tags.map(esc).join(' <span aria-hidden="true">•</span> ')}</p>
        <p class="hcard-gift">${ic('gift')} <b>%${DB.PRICING.GUEST} paylaşım hediyesi</b> <span>Tarih seç, fiyatı gör ${ic('arrow')}</span></p>
      </div>`;
    return `<a class="hcard" href="${hotelUrl(h.id)}" data-region="${esc(h.region)}">${inner}</a>`;
  }

  const joinCard = `
    <a class="hcard hcard-join" href="basvur.html#otel">
      <span class="hj-ico">${ic('sparkles')}</span>
      <h3>Otelinizi buraya ekleyin</h3>
      <p>Koleksiyona elle seçilmiş yeni butik oteller katılıyor. Otelinizi misafirlerinizin tavsiyesiyle büyütmek için kısa başvuru formunu doldurun.</p>
      <span class="hj-link">Otelimi Ekle ${ic('arrow')}</span>
    </a>`;

  function render() {
    const $reg = document.getElementById('regions');
    $reg.hidden = REGIONS.length <= 2; // tek bölge varken filtre gereksiz
    $reg.innerHTML = REGIONS.map((r) =>
      `<button type="button" role="tab" class="region ${r === region ? 'active' : ''}" aria-selected="${r === region}" data-region="${esc(r)}">${esc(r)}</button>`).join('');
    const list = HOTELS.filter((h) => region === 'Tümü' || h.region === region);
    document.getElementById('hgrid').innerHTML = list.map(card).join('') + joinCard;
  }

  document.getElementById('regions').addEventListener('click', (e) => {
    const b = e.target.closest('[data-region]');
    if (!b) return;
    region = b.dataset.region;
    render();
  });

  /* ---------- Elçi daveti şeridi ---------- */
  const amb = document.getElementById('amb');
  // Davetle gelindiyse elçi şeridi; aksi halde "4 kapı" bölümü bu işi görür.
  if (ref) {
    amb.innerHTML = `<span class="amb-ico">${ic('gift')}</span><p><b>${esc(refName || 'Elçimizin')} davetiyle geldiniz:</b> Tüm butik otellerde size özel %5 ayrıcalıklı fiyat aktif.${refName ? '' : ` <code>${esc(ref.toLocaleUpperCase('tr-TR'))}</code>`}</p>`;
    amb.hidden = false;
  }

  /* ---------- Menü: hero üstünde şeffaf, kaydırınca krem ---------- */
  const nav = document.getElementById('mnav');
  const onScroll = () => nav.classList.toggle('mnav-solid', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  document.getElementById('year').textContent = new Date().getFullYear();
  render();
  hydrate();
})();
