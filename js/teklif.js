/* Turizmlink — Otelciye tek sayfalık teklif (teklif.html, ?otel=Otel+Adı ile kişiselleşir).
   Sosyal kanıt: yalnızca GERÇEK kayıtlı içerik üretici sayısı, eşik geçilince (uretici_sayisi RPC null dönerse gizli). */
(function () {
  TLIcons.hydrate();
  const otel = (new URLSearchParams(location.search).get('otel') || '').trim().slice(0, 80);
  if (otel) {
    document.getElementById('tkFor').textContent = `${otel} için teklif`;
    document.title = `${otel} · Teklif — Turizmlink`;
  }
  document.getElementById('tkPrint').addEventListener('click', () => window.print());
  document.getElementById('year').textContent = new Date().getFullYear();

  if (window.TLSupa?.ureticiSayisi) {
    TLSupa.ureticiSayisi().then(({ data, error }) => {
      const n = Number(data);
      if (error || !n) return;
      const box = document.getElementById('tkCount');
      box.innerHTML = `<strong>${new Intl.NumberFormat('tr-TR').format(n)}</strong><span>kayıtlı içerik üretici ve elçi, otelinizi paylaşmaya hazır</span>`;
      box.hidden = false;
    });
  }
})();
