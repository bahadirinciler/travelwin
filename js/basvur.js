/* Turizmlink — Katıl / Başvur sayfası (basvur.html)
   4 kapı: Elçi ol · Influencer · İçerik üretici · Otelimi ekle.
   Kayıtlar Supabase "basvurular" tablosuna yalnızca EKLENİR (geri okunmaz; bkz. supabase/basvurular.sql).
   Elçi / influencer / içerik üreticinin kişisel linki, misafir paylaşım kartıyla aynı kuralla
   (TLStory.codeFor: ad soyad + e-posta) üretilir; böylece aynı kişi her yerde aynı koda sahip olur. */
(function () {
  const { ic, hydrate } = TLIcons;
  const P = typeof PRICING !== 'undefined' ? PRICING : { GUEST: 5, CREATOR: 5 };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $tabs = document.getElementById('jnTabs');
  const $body = document.getElementById('jnBody');
  const $toast = document.getElementById('toast');
  let toastT;
  const toast = (m) => { $toast.textContent = m; $toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => $toast.classList.remove('show'), 3200); };

  const KVKK = 'Bilgilerimin yalnızca Turizmlink katılımım hakkında benimle iletişim kurulması için kullanılmasını kabul ediyorum.';
  const KVKK_NOTE = 'Bilgilerin üçüncü kişilerle paylaşılmaz; aşağıdaki izni vermediğin sürece sana kampanya mesajı gönderilmez. Silinmesini istediğinde bize yazman yeterli.';

  const F = {
    name: { name: 'ad_soyad', label: 'Ad soyad', type: 'text', auto: 'name', req: true, ph: 'Adın ve soyadın' },
    email: { name: 'email', label: 'E-posta', type: 'email', auto: 'email', req: true, ph: 'ornek@eposta.com' },
    phoneOpt: { name: 'telefon', label: 'Telefon', type: 'tel', auto: 'tel', opt: true, ph: '05xx xxx xx xx' },
    phone: { name: 'telefon', label: 'Telefon / WhatsApp', type: 'tel', auto: 'tel', req: true, ph: '05xx xxx xx xx' },
  };

  const TYPES = [
    {
      id: 'elci', tab: 'Elçi Ol', icon: 'gift', kicker: 'Misafirler ve tatil severler için',
      title: `Sevdiğin otelleri öner, her konaklamadan %${P.CREATOR} kazan.`,
      points: [
        ['link', 'Kişisel davet linkin hemen oluşur', 'Formu doldurduğun anda linkin hazır; WhatsApp\'ta, hikâyende paylaş.'],
        ['gift', `Arkadaşın %${P.GUEST} indirimle kalır`, 'Linkinle gelen herkes tüm butik otellerde indirimli fiyat görür.'],
        ['wallet', `Konaklama tamamlanınca %${P.CREATOR} senin`, 'Oda tutarının %5\'i hesabına aktarılır (brüt; yasal kesintiler sonrası net).'],
      ],
      fields: [F.name, F.email, F.phoneOpt],
      cta: 'Linkimi Oluştur',
    },
    {
      id: 'influencer', tab: 'Influencer', icon: 'trending', kicker: 'Sosyal medya hesabı olanlar için',
      title: `Takipçilerine butik otel öner, onlar %${P.GUEST} indirim alsın, sen %${P.CREATOR} kazan.`,
      points: [
        ['users', 'Takipçilerine özel indirim', `Linkinle gelen takipçilerin tüm otellerde %${P.GUEST} indirimle kalır.`],
        ['wallet', 'Her konaklamadan nakit', `Satış başına oda tutarının %${P.CREATOR}'i; konaklama tamamlanınca hesabına.`],
        ['chart', 'Kazancını kodunla anlık gör', 'Kaç rezervasyon geldiğini ve biriken kazancını istediğin an sorgula.'],
      ],
      fields: [F.name, F.email,
        { name: 'sosyal', label: 'Sosyal medya hesabın', type: 'text', req: true, ph: '@kullaniciadi veya profil linki' },
        { name: 'takipci', label: 'Takipçi sayısı', type: 'select', req: true, options: ['5 binden az', '5 – 20 bin', '20 – 100 bin', '100 binden fazla'] },
        F.phoneOpt],
      cta: 'Linkimi Oluştur',
    },
    {
      id: 'icerik', tab: 'İçerik Üretici', icon: 'camera', kicker: 'Fotoğraf, video ve yazı üretenler için',
      title: 'Butik otellerin hikâyesini sen anlat.',
      points: [
        ['camera', 'Otellerle içerik işbirlikleri', 'Portföyünü bir kez bırak; tarzına uygun otel çıktığında seninle iletişime geçelim.'],
        ['link', 'Her içerikte kendi linkin', `Ürettiğin içerikten gelen her konaklamadan %${P.CREATOR} kazanırsın.`],
        ['award', 'Gerçek deneyim, gerçek içerik', 'Turizmlink yalnızca gerçek konaklama deneyimlerini öne çıkarır.'],
      ],
      fields: [F.name, F.email,
        { name: 'sosyal', label: 'Portföy veya sosyal medya linkin', type: 'text', req: true, ph: 'Instagram, YouTube, web sitesi…' },
        { name: 'notlar', label: 'Ne üretiyorsun?', type: 'textarea', opt: true, ph: 'Örn. dikey video ve fotoğraf; Ege ve Akdeniz rotaları' },
        F.phoneOpt],
      cta: 'Başvurumu Gönder',
    },
    {
      id: 'otel', tab: 'Otelimi Ekle', icon: 'building', kicker: 'Butik otel sahipleri ve yöneticileri için',
      title: 'Misafirleriniz otelinizin en etkili reklamı olsun.',
      points: [
        ['percent', 'Toplam %15, otelinize net %85', 'Acentelerde %15–25 olan maliyet burada %15; kalan %85 girişte doğrudan kasanıza.'],
        ['shield', 'Sizden tahsilat yok', 'Elçi ve platform payı misafirin %10 online ön ödemesinden karşılanır; sonradan komisyon faturası yok.'],
        ['sparkles', 'Misafiriniz otelinizi anlatır', 'Her misafir otelinizi kendi hikâyesinde paylaşır; reklam bütçesi ayırmadan adınız büyür.'],
      ],
      fields: [
        { name: 'otel_adi', label: 'Otelin adı', type: 'text', req: true, ph: 'Otelinizin adı' },
        { name: 'ilce', label: 'İlçe / bölge', type: 'text', req: true, ph: 'Örn. Datça, Bodrum, Kaş' },
        { name: 'oda_sayisi', label: 'Oda sayısı', type: 'number', req: true, ph: 'Örn. 12', min: 1, max: 2000 },
        { name: 'ad_soyad', label: 'Yetkili ad soyad', type: 'text', auto: 'name', req: true, ph: 'Adınız ve soyadınız' },
        F.phone, F.email,
        { name: 'web', label: 'Web sitesi veya Instagram', type: 'text', opt: true, ph: 'www… veya @otelhesabi' },
        { name: 'takip', label: 'Rezervasyonları nasıl takip ediyorsunuz?', type: 'select', opt: true, options: ['Defter / Excel', 'Basit bir otel programı (PMS)', 'Kanal yöneticisi', 'Diğer'] },
      ],
      cta: 'Başvurumu Gönder',
    },
  ];

  const byId = (id) => TYPES.find((t) => t.id === id) || TYPES[0];
  let current = byId((location.hash || '').slice(1)).id;

  /* ---------- Görünüm ---------- */
  function fieldHtml(f) {
    const id = `jf-${f.name}`;
    const lbl = `<label for="${id}">${esc(f.label)}${f.opt ? ' <span class="jn-opt">(isteğe bağlı)</span>' : ''}</label>`;
    const common = `id="${id}" name="${f.name}" ${f.req ? 'required' : ''}`;
    let input;
    if (f.type === 'select') {
      input = `<select class="select" ${common}><option value="">Seçin</option>${f.options.map((o) => `<option>${esc(o)}</option>`).join('')}</select>`;
    } else if (f.type === 'textarea') {
      input = `<textarea class="textarea" ${common} maxlength="1200" placeholder="${esc(f.ph || '')}"></textarea>`;
    } else {
      input = `<input class="input" type="${f.type}" ${common} ${f.auto ? `autocomplete="${f.auto}"` : ''} ${f.min ? `min="${f.min}" max="${f.max}" inputmode="numeric"` : ''} maxlength="160" placeholder="${esc(f.ph || '')}" />`;
    }
    const full = f.type === 'textarea' || f.name === 'sosyal' || f.name === 'web' || f.name === 'takip';
    return `<div class="field ${full ? 'full' : ''}">${lbl}${input}</div>`;
  }

  function render() {
    const t = byId(current);
    $tabs.innerHTML = TYPES.map((x) => `
      <button type="button" role="tab" class="jn-tab ${x.id === t.id ? 'active' : ''}" aria-selected="${x.id === t.id}" data-tab="${x.id}">
        ${ic(x.icon)}<span>${esc(x.tab)}</span>
      </button>`).join('');
    $body.innerHTML = `
      <section class="jn-intro" aria-labelledby="jnTitle">
        <span class="jn-kicker">${esc(t.kicker)}</span>
        <h1 id="jnTitle">${esc(t.title)}</h1>
        <ul class="jn-points">
          ${t.points.map(([icon, b, p]) => `<li><span class="jn-pi">${ic(icon)}</span><div><b>${esc(b)}</b><p>${esc(p)}</p></div></li>`).join('')}
        </ul>
      </section>
      <section class="jn-card" aria-label="${esc(t.tab)} formu">
        <form id="jnForm" class="form-grid" novalidate>
          ${t.fields.map(fieldHtml).join('')}
          <label class="jn-check full"><input type="checkbox" name="kvkk" required /> <span>${KVKK}<small>${KVKK_NOTE}</small></span></label>
          <label class="jn-check full"><input type="checkbox" name="ileti" /> <span>${esc(DB.ILETI_IZNI)} <small>İsteğe bağlı.</small></span></label>
          <button type="submit" class="mbtn mbtn-cta jn-submit full">${esc(t.cta)} ${ic('arrow')}</button>
        </form>
      </section>`;
    hydrate();
  }

  $tabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    current = b.dataset.tab;
    history.replaceState(null, '', `#${current}`);
    render();
  });
  window.addEventListener('hashchange', () => { current = byId(location.hash.slice(1)).id; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---------- Gönderim ---------- */
  const val = (f, n) => (f.elements[n] ? String(f.elements[n].value || '').trim() : '');

  $body.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.id !== 'jnForm') return;
    const t = byId(current);

    for (const fd of t.fields) {
      if (fd.req && !val(f, fd.name)) { toast(`Lütfen "${fd.label}" alanını doldurun.`); f.elements[fd.name].focus(); return; }
    }
    const email = val(f, 'email');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Lütfen geçerli bir e-posta adresi girin.'); f.elements.email.focus(); return; }
    if (f.elements.telefon && val(f, 'telefon') && val(f, 'telefon').replace(/\D/g, '').length < 10) { toast('Telefon numarasını kontrol edin.'); f.elements.telefon.focus(); return; }
    if (!f.elements.kvkk.checked) { toast('Devam etmek için bilgilendirme onayını işaretleyin.'); f.elements.kvkk.focus(); return; }

    const name = val(f, 'ad_soyad');
    const code = t.id === 'otel' || !window.TLStory ? null : TLStory.codeFor(name, email);
    const notlar = [val(f, 'notlar'), val(f, 'takip') ? `Rezervasyon takibi: ${val(f, 'takip')}` : ''].filter(Boolean).join(' · ');
    const row = {
      tip: t.id,
      ad_soyad: name,
      email,
      telefon: val(f, 'telefon') || null,
      sosyal: val(f, 'sosyal') || null,
      takipci: val(f, 'takipci') || null,
      kod: code,
      otel_adi: val(f, 'otel_adi') || null,
      ilce: val(f, 'ilce') || null,
      oda_sayisi: val(f, 'oda_sayisi') ? parseInt(val(f, 'oda_sayisi'), 10) || null : null,
      web: val(f, 'web') || null,
      notlar: notlar || null,
      kvkk_onay: true,
      ileti_izni: !!f.elements.ileti?.checked,
    };

    const btn = f.querySelector('button[type="submit"]');
    const html = btn.innerHTML;
    btn.disabled = true; btn.textContent = 'Gönderiliyor…';
    const { error } = await TLSupa.basvuruEkle(row);
    if (error) {
      console.error('Başvuru kaydı:', error);
      btn.disabled = false; btn.innerHTML = html; hydrate();
      toast('Başvurunuz şu an gönderilemedi. Lütfen biraz sonra tekrar deneyin.');
      return;
    }
    if (code) { try { localStorage.setItem('turizmlink:mycode', JSON.stringify({ code, at: Date.now() })); } catch (_) { /* yoksay */ } }
    done(t, name, code);
  });

  function done(t, name, code) {
    const first = esc(name.split(/\s+/)[0] || '');
    const card = document.querySelector('.jn-card');
    if (!code) {
      card.innerHTML = `
        <div class="jn-done">
          <span class="jn-done-ico">${ic('check')}</span>
          <h2>Teşekkürler ${first}, başvurunuz bize ulaştı.</h2>
          <p>Otelinizi tanımak için en kısa sürede sizinle iletişime geçeceğiz. Bu arada sistemin misafir tarafını örnek otelimizde inceleyebilirsiniz.</p>
          <a class="mbtn mbtn-line" href="hotel.html?h=b5">Örnek otel sayfasını gör ${ic('arrow')}</a>
        </div>`;
      hydrate();
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const link = `https://turizmlink.com/?ref=${code}`;
    try { localStorage.setItem('turizmlink:kart', JSON.stringify({ name, code, at: Date.now() })); } catch (_) { /* yoksay */ }
    const msg = `Turizmlink'teki butik otellerde benim davet linkimle %${P.GUEST} indirimli kalabilirsin: ${link}`;
    card.innerHTML = `
      <div class="jn-done">
        <span class="jn-done-ico">${ic('check')}</span>
        <h2>Hoş geldin ${first}, linkin hazır!</h2>
        <p>${t.id === 'icerik' ? 'Başvurunu aldık; tarzına uygun otel çıktığında seninle iletişime geçeceğiz. O zamana kadar bu linkle paylaştığın her içerikten kazanırsın.' : `Bu linkle gelen arkadaşların %${P.GUEST} indirimle kalır; konaklama tamamlanınca oda tutarının %${P.CREATOR}'i senin.`}</p>
        <div class="jn-link"><input class="input" value="${esc(link)}" readonly aria-label="Davet linkin" /><button type="button" class="mbtn mbtn-ink" data-act="copy">${ic('copy')} Kopyala</button></div>
        <div class="jn-actions">
          <a class="mbtn mbtn-cta" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${ic('send')} WhatsApp'ta Paylaş</a>
          <button type="button" class="mbtn mbtn-line" data-act="stats">${ic('chart')} Kazancımı Gör</button>
        </div>
        <a class="jn-kart" href="kart.html">${ic('sparkles')} Lokasyon kartlarını al: "Hayallerin yeri Datça" ${ic('arrow')}</a>
        <div class="jn-stats" id="jnStats" hidden></div>
        <p class="jn-small">Kodun: <b>${esc(code)}</b> · Bu sayfaya döndüğünde aynı ad ve e-postayla aynı linki alırsın.</p>
      </div>`;
    hydrate();
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });

    card.addEventListener('click', async (ev) => {
      const a = ev.target.closest('[data-act]');
      if (!a) return;
      if (a.dataset.act === 'copy') {
        try { await navigator.clipboard.writeText(link); toast('Davet linkin kopyalandı'); }
        catch (_) { card.querySelector('.jn-link input').select(); toast('Linki seçtim; kopyalamak için Ctrl/Cmd + C'); }
      }
      if (a.dataset.act === 'stats') {
        const box = document.getElementById('jnStats');
        box.hidden = false; box.textContent = 'Sorgulanıyor…';
        const { data, error } = await TLSupa.elciOzeti([code]);
        if (error) { box.textContent = 'Kazanç bilgisi şu an alınamadı.'; return; }
        const r = (data || [])[0] || { toplam: 0, onayli: 0, brut_kazanc: 0, bekleyen_kazanc: 0 };
        const tl = (n) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(Math.round(n || 0));
        box.innerHTML = `<div><small>Gelen rezervasyon</small><b>${r.toplam}</b></div><div><small>Onaylı</small><b>${r.onayli}</b></div><div><small>Kazanç (%${P.CREATOR} brüt)</small><b>${tl(r.brut_kazanc)}</b></div>`;
      }
    });
  }

  document.getElementById('year').textContent = new Date().getFullYear();
  render();
})();
