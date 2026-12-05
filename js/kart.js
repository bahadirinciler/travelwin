/* Turizmlink — İçerik üretici lokasyon kartları (kart.html)
   Kart otele değil LOKASYONA bağlıdır ve ilham dilindedir ("Hayallerin yeri Datça"); "burada kaldım" gibi
   deneyim iddiası taşımaz. Link: turizmlink.com/?ref=KOD&bolge=BÖLGE → ana sayfa o bölgenin otelleriyle açılır.
   Kayıt: basvurular (tip 'icerik'), yalnızca EKLENİR. Ticari ileti izni ayrı ve isteğe bağlıdır.
   Misafir otel kartını paylaşıp "sınıf atladıysa" kodu zaten vardır; form sorulmaz. */
(function () {
  const { ic, hydrate } = TLIcons;
  const P = DB.PRICING;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $body = document.getElementById('jnBody');
  const $toast = document.getElementById('toast');
  let toastT;
  const toast = (m) => { $toast.textContent = m; $toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => $toast.classList.remove('show'), 3400); };

  const STORE = 'turizmlink:kart';
  const KVKK = 'Bilgilerimin yalnızca Turizmlink davet linkim ve kazancım hakkında benimle iletişim kurulması için kullanılmasını kabul ediyorum.';
  const KVKK_NOTE = 'Bilgilerin üçüncü kişilerle paylaşılmaz; aşağıdaki izni vermediğin sürece sana kampanya mesajı gönderilmez.';

  // Yalnızca gerçek, rezervasyona açık oteller (ana sayfadaki koleksiyonla aynı).
  const HOTELS = DB.LIVE_IDS.map((id) => DB.business(id)).filter(Boolean);
  const REGIONS = [...new Set(HOTELS.map((b) => b.region).filter(Boolean))];
  const params = new URLSearchParams(location.search);
  let region = REGIONS.find((r) => TLStory.slug(r) === TLStory.slug(params.get('bolge'))) || REGIONS[0];

  const photosOf = (r) => {
    const list = HOTELS.filter((b) => b.region === r).flatMap((b) => [...(b.media || []).map((m) => m.src), b.cover]).filter(Boolean);
    const uniq = [...new Set(list)];
    return [0, 1, 2].map((i) => uniq[i] || uniq[0]);
  };
  const hotelsOf = (r) => HOTELS.filter((b) => b.region === r).map((b) => b.name).join(' · ');

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* yoksay */ }
      ta.remove(); return ok;
    }
  }
  function savedMe() {
    try {
      const k = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (k?.code) return k;
      const m = JSON.parse(localStorage.getItem('turizmlink:mycode') || 'null');
      if (m?.code) return { code: m.code, name: '' };
    } catch (_) { /* yoksay */ }
    return null;
  }

  /* ---------- 1) Form ---------- */
  function formView() {
    $body.innerHTML = `
      <section class="jn-intro" aria-labelledby="kTitle">
        <span class="jn-kicker">İçerik üreticiler için</span>
        <h1 id="kTitle">Oturduğun yerden kartı al, üstüne konuş, paylaş, kazan.</h1>
        <ul class="jn-points">
          <li><span class="jn-pi">${ic('sparkles')}</span><div><b>1. Lokasyon kartın hazırlansın</b><p>"Hayallerin yeri ${esc(region || 'Datça')}" gibi, otellerin kendi fotoğraflarıyla hazır hikâye kartları. Altında senin kişisel davet linkin.</p></div></li>
          <li><span class="jn-pi">${ic('video')}</span><div><b>2. İstersen üstüne konuş</b><p>Kartı ya da kendi videonu paylaş; bölgeyi neden sevdiğini kendi sesinle anlat.</p></div></li>
          <li><span class="jn-pi">${ic('wallet')}</span><div><b>3. Paylaştıkça kazan</b><p>Linkinle gelen arkadaşların %${P.GUEST} indirim alır; sen de onların konaklamasından %${P.CREATOR} nakit kazanırsın.</p></div></li>
        </ul>
      </section>
      <section class="jn-card" aria-label="Kart formu">
        <form id="kForm" class="form-grid" novalidate>
          <div class="field full"><label for="k-name">Ad soyad</label><input class="input" id="k-name" name="ad_soyad" autocomplete="name" maxlength="120" required placeholder="Adın ve soyadın" /></div>
          <div class="field full"><label for="k-email">E-posta</label><input class="input" id="k-email" name="email" type="email" autocomplete="email" maxlength="160" required placeholder="ornek@eposta.com" /></div>
          <div class="field full"><label for="k-ig">Instagram / TikTok <span class="jn-opt">(isteğe bağlı)</span></label><input class="input" id="k-ig" name="sosyal" maxlength="80" placeholder="@kullaniciadin" /></div>
          <label class="jn-check full"><input type="checkbox" name="kvkk" required /> <span>${KVKK}<small>${KVKK_NOTE}</small></span></label>
          <label class="jn-check full"><input type="checkbox" name="ileti" /> <span>${esc(DB.ILETI_IZNI)} <small>İsteğe bağlı.</small></span></label>
          <button type="submit" class="mbtn mbtn-cta jn-submit full">Kartlarımı Hazırla ${ic('arrow')}</button>
        </form>
      </section>`;
    hydrate();
  }

  $body.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.id !== 'kForm') return;
    const name = f.elements.ad_soyad.value.trim();
    const email = f.elements.email.value.trim();
    const sosyal = f.elements.sosyal.value.trim();
    if (name.length < 2) { toast('Lütfen adını ve soyadını yaz.'); f.elements.ad_soyad.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Lütfen geçerli bir e-posta adresi yaz.'); f.elements.email.focus(); return; }
    if (!f.elements.kvkk.checked) { toast('Devam etmek için bilgilendirme onayını işaretle.'); f.elements.kvkk.focus(); return; }

    const code = TLStory.codeFor(name, email);
    const btn = f.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = 'Hazırlanıyor…';
    const { error } = await TLSupa.basvuruEkle({
      tip: 'icerik', ad_soyad: name, email, kod: code, sosyal: sosyal || null,
      ilce: region || null, kvkk_onay: true, ileti_izni: !!f.elements.ileti.checked,
    });
    if (error) console.error('İçerik üretici kaydı:', error); // kart yine de hazırlanır; kod ad + e-postadan üretilir
    const me = { name, code, at: Date.now() };
    try {
      localStorage.setItem(STORE, JSON.stringify(me));
      localStorage.setItem('turizmlink:mycode', JSON.stringify({ code, at: me.at }));
    } catch (_) { /* yoksay */ }
    cardsView(me);
  });

  /* ---------- 2) Kartlar ---------- */
  let sh = null;
  function cardsView(me) {
    const link = `https://turizmlink.com/?ref=${me.code}&bolge=${TLStory.slug(region)}`;
    sh = {
      me, code: me.code, link, region, pick: 0, canvases: [], blobs: [],
      text: `${TLStory.AD_TAG} Hayallerin yeri ${region} 🌿 Butik otellerde benim davet linkimle rezervasyon yaparsan %${P.GUEST} indirim kazanıyorsun: ${link}`,
    };
    const first = esc((me.name || '').split(/\s+/)[0] || '');
    const lvl = TLStory.isCreator();
    $body.innerHTML = `
      <section class="jn-intro" aria-labelledby="kTitle">
        <span class="jn-kicker">${lvl ? `${ic('sparkles')} İçerik üretici` : 'Lokasyon kartların'}</span>
        <h1 id="kTitle">${first ? `Kartların hazır, ${first}!` : 'Kartların hazır!'} Bir kart seç, paylaş, kazan.</h1>
        <p class="jn-small">Bu kartlar bir ilham kartı: gitmediğin bir yer için "burada kaldım" demek yerine bölgeyi neden sevdiğini anlatman yeterli. Kartın köşesindeki ${esc(TLStory.AD_TAG)} etiketi, paylaşımın bir iş birliği olduğunu gösterir.</p>
        ${REGIONS.length > 1 ? `<div class="k-regions" role="tablist" aria-label="Lokasyon">${REGIONS.map((r) => `<button type="button" role="tab" class="region ${r === region ? 'active' : ''}" aria-selected="${r === region}" data-k="region" data-region="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : ''}
        <div class="py-checkout k-code"><small>Davet kodun</small><b class="py-code">${esc(me.code)}</b></div>
      </section>
      <section class="jn-card">
        <section class="sc" aria-labelledby="scTitle">
          <span class="sc-kicker">${ic('pin')} ${esc(region)}</span>
          <h3 id="scTitle">Hayallerin yeri ${esc(region)}</h3>
          <div class="sc-link">
            <input class="input" readonly value="${esc(link)}" aria-label="Kişisel davet linkin" />
            <button type="button" class="mbtn mbtn-ink" data-k="copy">${ic('copy')} Linki Kopyala</button>
          </div>
          <div class="sc-cards" role="radiogroup" aria-label="Kart">
            ${[0, 1, 2].map((i) => `
              <button type="button" role="radio" aria-checked="${i === 0}" class="sc-card${i === 0 ? ' on' : ''}" data-k="pick" data-i="${i}">
                <span class="sc-frame" data-frame="${i}"><span class="sc-wait">Hazırlanıyor…</span></span>
                <span class="sc-lbl">Kart ${i + 1}</span>
              </button>`).join('')}
          </div>
          <div class="sc-actions">
            <button type="button" class="mbtn mbtn-cta" data-k="download">${ic('download')} Hikâye Görselini İndir</button>
            <button type="button" class="mbtn mbtn-line" data-k="share">${ic('send')} WhatsApp / Instagram'da Paylaş</button>
          </div>
          <div class="sc-step2">${ic('video')}<p><b>Üstüne konuş:</b> Görseli indirip Reels ya da TikTok videona ekle, bölgeyi kendi sesinle anlat. Açıklamaya linkini koymayı unutma; linkinden gelen her rezervasyondan %${P.CREATOR} nakit kazanırsın.</p></div>
          ${me.name ? `<button type="button" class="sc-skip" data-k="reset">Başka bir isimle kart hazırla</button>` : ''}
        </section>
      </section>`;
    hydrate();
    mountCards();
  }

  async function mountCards() {
    const cur = sh;
    const photos = photosOf(cur.region);
    for (let i = 0; i < 3; i++) {
      try {
        const cv = cur.canvases[i] || await TLStory.renderIlham({ region: cur.region, hotels: hotelsOf(cur.region), link: cur.link, pct: P.GUEST, photo: photos[i] });
        if (sh !== cur) return;
        cur.canvases[i] = cv;
        const fr = $body.querySelector(`[data-frame="${i}"]`);
        if (fr) { fr.innerHTML = ''; fr.appendChild(cv); }
        cur.blobs[i] ||= TLStory.toBlob(cv);
      } catch (e) { console.error('Lokasyon kartı:', e); }
    }
  }

  function shared(msg) {
    toast(TLStory.levelUp() ? '🎉 Sınıf atladın: artık içerik üreticisisin!' : msg);
  }

  $body.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-k]');
    if (!b || !sh) return;
    const fileName = `hayallerin-yeri-${TLStory.slug(sh.region)}-${sh.pick + 1}.png`;
    switch (b.dataset.k) {
      case 'copy':
        toast((await copyText(sh.link)) ? 'Davet linkin kopyalandı' : 'Linki basılı tutup kopyalayabilirsin.');
        break;
      case 'region':
        region = b.dataset.region; cardsView(sh.me);
        break;
      case 'pick':
        sh.pick = +b.dataset.i;
        $body.querySelectorAll('.sc-card').forEach((c) => { const on = c === b; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); });
        break;
      case 'download': {
        const blob = await sh.blobs[sh.pick];
        if (!blob) { toast('Görsel hazırlanıyor, bir saniye sonra tekrar dene.'); return; }
        const url = URL.createObjectURL(blob);
        const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        shared('Görselin indirildi. Paylaşırken linkini de koymayı unutma!');
        break;
      }
      case 'share': {
        const blob = await sh.blobs[sh.pick];
        const file = blob && typeof File === 'function' ? new File([blob], fileName, { type: 'image/png' }) : null;
        try {
          if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: sh.text });
          else if (navigator.share) await navigator.share({ text: sh.text });
          else throw new Error('paylaşım menüsü yok');
          shared('Paylaşıldı, teşekkürler!');
        } catch (err) {
          if (err?.name === 'AbortError') return;
          if (await copyText(sh.text)) shared('Paylaşım metni kopyalandı; WhatsApp veya Instagram\'a yapıştırabilirsin.');
          else toast('Paylaşım şu an açılamadı.');
        }
        break;
      }
      case 'reset':
        try { localStorage.removeItem(STORE); } catch (_) { /* yoksay */ }
        sh = null; formView(); window.scrollTo(0, 0);
        break;
    }
  });

  if (!REGIONS.length) {
    $body.innerHTML = '<section class="jn-intro"><h1>Kartlar çok yakında.</h1><p class="jn-small">İlk otellerimiz yayına girince lokasyon kartların burada olacak.</p></section>';
  } else {
    const me = savedMe();
    if (me) cardsView(me); else formView();
  }
  document.getElementById('year').textContent = new Date().getFullYear();
})();
