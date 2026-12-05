/* Turizmlink — Aşama 0: otelin kendi direkt misafiri (paylas.html?h=OTEL)
   Misafir oteli kendi kanalıyla ayırtmıştır (Turizmlink'ten geçmez → Turizmlink ve elçi payı yok).
   Otel %5 paylaşım hediyesi verir; misafir burada kartını ve kişisel davet linkini alır, paylaşır.
   Kanıt: çıkışta misafir bu ekranı resepsiyona gösterir; otel paneli "Paylaşım Kontrolü" ekranında
   koduna gelen tıklamaları görür ve hediyeyi hesaptan düşer.
   Kayıt: basvurular (tip 'misafir'), yalnızca EKLENİR. Ticari ileti izni ayrı ve isteğe bağlıdır. */
(function () {
  const { ic, hydrate } = TLIcons;
  const P = DB.PRICING;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $body = document.getElementById('jnBody');
  const $toast = document.getElementById('toast');
  let toastT;
  const toast = (m) => { $toast.textContent = m; $toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => $toast.classList.remove('show'), 3200); };

  const params = new URLSearchParams(location.search);
  const biz = DB.business(params.get('h') || 'b5') || DB.business('b5');
  const STORE = `turizmlink:paylas:${biz.id}`;
  document.title = `${biz.name} · Paylaşım Hediyen — Turizmlink`;

  const KVKK = 'Bilgilerimin yalnızca Turizmlink davet linkim ve paylaşım hediyem hakkında benimle iletişim kurulması için kullanılmasını kabul ediyorum.';
  const KVKK_NOTE = 'Bilgilerin üçüncü kişilerle paylaşılmaz; aşağıdaki izni vermediğin sürece sana kampanya mesajı gönderilmez.';

  const media = biz.media || [];
  const photo = (id, i) => media.find((m) => m.id === id)?.src || media[i]?.src || biz.cover;
  const province = (biz.address || '').split('/').pop().trim();

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* yoksay */ }
      ta.remove(); return ok;
    }
  }

  /* ---------- 1) Karşılama + form ---------- */
  function formView() {
    $body.innerHTML = `
      <section class="jn-intro" aria-labelledby="pyTitle">
        <span class="jn-kicker">${esc(biz.name)} · Hoş geldiniz</span>
        <h1 id="pyTitle">Tatiliniz bizden küçük bir hediyeyle başlasın: %${P.GUEST} paylaşım hediyesi.</h1>
        <ul class="jn-points">
          <li><span class="jn-pi">${ic('sparkles')}</span><div><b>1. Kartın hazırlansın</b><p>Adını ve e-postanı yaz; ${esc(biz.name)} fotoğraflarıyla hazır hikâye kartın ve kişisel davet linkin oluşsun.</p></div></li>
          <li><span class="jn-pi">${ic('send')}</span><div><b>2. Hikâyende paylaş</b><p>Kartı Instagram ya da WhatsApp hikâyende paylaş; kartın altındaki link senin.</p></div></li>
          <li><span class="jn-pi">${ic('gift')}</span><div><b>3. Çıkışta resepsiyona göster</b><p>Paylaşımın görülünce %${P.GUEST} hediyen hesabından düşülür.</p></div></li>
          <li><span class="jn-pi">${ic('wallet')}</span><div><b>Bonus: paylaştıkça kazan</b><p>Linkinle gelen arkadaşların %${P.GUEST} indirim alır; sen de onların konaklamasından %${P.CREATOR} nakit kazanırsın.</p></div></li>
        </ul>
      </section>
      <section class="jn-card" aria-label="Paylaşım kartı formu">
        <form id="pyForm" class="form-grid" novalidate>
          <div class="field full"><label for="py-name">Ad soyad</label><input class="input" id="py-name" name="ad_soyad" autocomplete="name" maxlength="120" required placeholder="Adın ve soyadın" /></div>
          <div class="field full"><label for="py-email">E-posta</label><input class="input" id="py-email" name="email" type="email" autocomplete="email" maxlength="160" required placeholder="ornek@eposta.com" /></div>
          <div class="field full"><label for="py-tel">Telefon <span class="jn-opt">(isteğe bağlı)</span></label><input class="input" id="py-tel" name="telefon" type="tel" autocomplete="tel" maxlength="30" placeholder="05xx xxx xx xx" /></div>
          <label class="jn-check full"><input type="checkbox" name="kvkk" required /> <span>${KVKK}<small>${KVKK_NOTE}</small></span></label>
          <label class="jn-check full"><input type="checkbox" name="ileti" /> <span>${esc(DB.ILETI_IZNI)} <small>İsteğe bağlı.</small></span></label>
          <button type="submit" class="mbtn mbtn-cta jn-submit full">Kartımı Hazırla ${ic('arrow')}</button>
        </form>
      </section>`;
    hydrate();
  }

  $body.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.id !== 'pyForm') return;
    const name = f.elements.ad_soyad.value.trim();
    const email = f.elements.email.value.trim();
    const tel = f.elements.telefon.value.trim();
    if (name.length < 2) { toast('Lütfen adını ve soyadını yaz.'); f.elements.ad_soyad.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Lütfen geçerli bir e-posta adresi yaz.'); f.elements.email.focus(); return; }
    if (tel && tel.replace(/\D/g, '').length < 10) { toast('Telefon numarasını kontrol et.'); f.elements.telefon.focus(); return; }
    if (!f.elements.kvkk.checked) { toast('Devam etmek için bilgilendirme onayını işaretle.'); f.elements.kvkk.focus(); return; }

    const code = TLStory.codeFor(name, email);
    const btn = f.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = 'Hazırlanıyor…';
    const { error } = await TLSupa.basvuruEkle({
      tip: 'misafir', ad_soyad: name, email, telefon: tel || null, kod: code,
      otel_adi: biz.name, ilce: biz.region || null, kvkk_onay: true, ileti_izni: !!f.elements.ileti.checked,
    });
    if (error) console.error('Misafir kaydı:', error); // kart yine de hazırlanır; kod ad + e-postadan üretildiği için değişmez
    const me = { name, code, at: Date.now() };
    try {
      localStorage.setItem(STORE, JSON.stringify(me));
      localStorage.setItem('turizmlink:mycode', JSON.stringify({ code, at: me.at }));
    } catch (_) { /* yoksay */ }
    doneView(me);
  });

  /* ---------- 2) Kartlar + çıkış ekranı ---------- */
  let sh = null;
  function doneView(me) {
    const link = `https://turizmlink.com/?ref=${me.code}`;
    sh = {
      code: me.code, link, tpl: 'minimal', canvases: {}, blobs: {},
      text: `${TLStory.AD_TAG} Tatildeyim: ${biz.name} 🌿 Sen de benim davet linkimle rezervasyon yaparsan %${P.GUEST} indirim kazanıyorsun: ${link}`,
    };
    const first = esc(me.name.split(/\s+/)[0] || '');
    $body.innerHTML = `
      <section class="jn-intro" aria-labelledby="pyTitle">
        <span class="jn-kicker">${esc(biz.name)} · Paylaşım hediyen</span>
        <h1 id="pyTitle">Kartın hazır, ${first}! Paylaş, çıkışta %${P.GUEST} hediyen hesabından düşülsün.</h1>
        <div class="py-checkout" aria-label="Çıkışta resepsiyona gösterin">
          <small>Çıkışta resepsiyona göster</small>
          <b class="py-code">${esc(me.code)}</b>
          <span class="py-name">${esc(me.name)} · ${esc(biz.name)}</span>
          <div class="py-stat" id="pyStat">Linkine gelen ziyaretler yükleniyor…</div>
          <button type="button" class="mbtn mbtn-line py-refresh" data-py="stat">${ic('clock')} Yenile</button>
        </div>
        <p class="jn-small">Bu sayfaya aynı telefondan döndüğünde kartın ve kodun burada olur.</p>
      </section>
      <section class="jn-card">
        <section class="sc" aria-labelledby="scTitle">
          <span class="sc-kicker">${ic('gift')} Hikâye kartın</span>
          <h3 id="scTitle">Bir kart seç, hikâyende paylaş.</h3>
          <div class="sc-link">
            <input class="input" readonly value="${esc(link)}" aria-label="Kişisel davet linkin" />
            <button type="button" class="mbtn mbtn-ink" data-py="copy">${ic('copy')} Linki Kopyala</button>
          </div>
          <div class="sc-cards" role="radiogroup" aria-label="Hikâye kartı şablonu">
            ${TLStory.TEMPLATES.map((t) => `
              <button type="button" role="radio" aria-checked="${t.id === sh.tpl}" class="sc-card${t.id === sh.tpl ? ' on' : ''}" data-py="pick" data-tpl="${t.id}">
                <span class="sc-frame" data-frame="${t.id}"><span class="sc-wait">Hazırlanıyor…</span></span>
                <span class="sc-lbl">${t.label}</span>
              </button>`).join('')}
          </div>
          <div class="sc-actions">
            <button type="button" class="mbtn mbtn-cta" data-py="download">${ic('download')} Hikâye Görselini İndir</button>
            <button type="button" class="mbtn mbtn-line" data-py="share">${ic('send')} WhatsApp / Instagram'da Paylaş</button>
          </div>
          <div id="pyLevel">${TLStory.isCreator() ? TLStory.levelHtml(ic, P.CREATOR) : ''}</div>
          <div class="sc-step2">${ic('sparkles')}<p><b>Konaklaman sırasında:</b> kendi çektiğin bir fotoğraf ya da kısa videoyu da bu linkle paylaşırsan çok seviniriz. Linkinden gelen her arkadaşından %${P.CREATOR} nakit kazanırsın.</p></div>
          <button type="button" class="sc-skip" data-py="reset">Başka bir isimle kart hazırla</button>
        </section>
      </section>`;
    hydrate();
    mountCards();
    loadStat();
  }

  async function mountCards() {
    const d = {
      name: biz.name, region: biz.region || '', link: sh.link,
      location: [biz.region, province && province !== biz.region ? province : ''].filter(Boolean).join(', '),
      photos: { klasik: photo('villa-aksam', 0), rota: photo('drone', 1), minimal: photo('yesil-kapi', 2) },
    };
    const cur = sh;
    for (const t of TLStory.TEMPLATES) {
      try {
        const cv = cur.canvases[t.id] || await TLStory.render(t.id, d);
        if (sh !== cur) return;
        cur.canvases[t.id] = cv;
        const fr = $body.querySelector(`[data-frame="${t.id}"]`);
        if (fr) { fr.innerHTML = ''; fr.appendChild(cv); }
        cur.blobs[t.id] ||= TLStory.toBlob(cv);
      } catch (e) { console.error('Hikâye kartı:', e); }
    }
  }

  // İlk paylaşım → "sınıf atladın" kutusu
  function levelUpShow() {
    if (!TLStory.levelUp()) return;
    const box = document.getElementById('pyLevel');
    if (box) { box.innerHTML = TLStory.levelHtml(ic, P.CREATOR); hydrate(); box.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }

  async function loadStat() {
    const box = document.getElementById('pyStat');
    if (!box || !sh) return;
    const { data, error } = await TLSupa.paylasimOzeti([sh.code]);
    if (error) { box.textContent = 'Ziyaret bilgisi şu an alınamadı.'; return; }
    const r = (data || [])[0] || { tiklama: 0 };
    box.innerHTML = r.tiklama
      ? `${ic('check')} Linkine <b>${r.tiklama}</b> ziyaret geldi`
      : 'Henüz ziyaret yok. Paylaşımından sonra burada görünecek.';
    hydrate();
  }

  $body.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-py]');
    if (!b || !sh) return;
    const fileName = `${TLStory.slug(biz.name)}-${sh.tpl}.png`;
    switch (b.dataset.py) {
      case 'copy':
        toast((await copyText(sh.link)) ? 'Davet linkin kopyalandı' : 'Linki basılı tutup kopyalayabilirsin.');
        break;
      case 'pick':
        sh.tpl = b.dataset.tpl;
        $body.querySelectorAll('.sc-card').forEach((c) => { const on = c === b; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); });
        break;
      case 'download': {
        const blob = await sh.blobs[sh.tpl];
        if (!blob) { toast('Görsel hazırlanıyor, bir saniye sonra tekrar dene.'); return; }
        const url = URL.createObjectURL(blob);
        const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast('Görselin indirildi. Hikâyene eklerken linkini de koymayı unutma!');
        levelUpShow();
        break;
      }
      case 'share': {
        const blob = await sh.blobs[sh.tpl];
        const file = blob && typeof File === 'function' ? new File([blob], fileName, { type: 'image/png' }) : null;
        try {
          if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: sh.text });
          else if (navigator.share) await navigator.share({ text: sh.text });
          else throw new Error('paylaşım menüsü yok');
          levelUpShow();
        } catch (err) {
          if (err?.name === 'AbortError') return;
          const ok = await copyText(sh.text);
          toast(ok ? 'Paylaşım metni kopyalandı; WhatsApp veya Instagram\'a yapıştırabilirsin.' : 'Paylaşım şu an açılamadı.');
          if (ok) levelUpShow();
        }
        break;
      }
      case 'stat':
        loadStat();
        break;
      case 'reset':
        try { localStorage.removeItem(STORE); } catch (_) { /* yoksay */ }
        sh = null; formView(); window.scrollTo(0, 0);
        break;
    }
  });

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (_) { /* yoksay */ }
  if (saved?.code && saved?.name) doneView(saved); else formView();
  document.getElementById('year').textContent = new Date().getFullYear();
})();
