// Weicher Übergang zwischen Spieleauswahl und Spiel (für Spiele ohne eigene Ankunft, Blechpanzer hat eine eigene):
// Kommt man aus der Spieleauswahl, beginnt die Seite schwarz – dort endet die Fahrt durch die Lichter – und blendet auf,
// sobald sie fertig aufgebaut ist. Zurück zur Spieleauswahl blendet sie erst ab; die Auswahl blendet dann ihrerseits auf.
(function () {
  var de = document.documentElement, st = document.createElement('style');
  st.textContent = 'html.sa-arr::before{content:"";position:fixed;inset:0;background:#000;z-index:99999;pointer-events:none;opacity:1;transition:opacity .7s ease;will-change:opacity}html.sa-arr.sa-go::before{opacity:0}html.sa-out::before{content:"";position:fixed;inset:0;background:#000;z-index:99999;opacity:0;animation:saout .35s ease forwards}@keyframes saout{to{opacity:1}}';
  document.head.appendChild(st);
  var jump = false;
  try { var j = +sessionStorage.getItem('sa_jump'); jump = !!(j && Date.now() - j < 20000); if (jump) sessionStorage.removeItem('sa_jump'); } catch (e) {}
  if (jump) {
    de.classList.add('sa-arr');
    var done = false, go = function () {
      if (done) return; done = true;
      requestAnimationFrame(function () { requestAnimationFrame(function () { de.classList.add('sa-go'); setTimeout(function () { de.classList.remove('sa-arr', 'sa-go'); }, 900); }); });
    };
    addEventListener('load', function () { setTimeout(go, 80); }); setTimeout(go, 4000);
  }
  addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a.back-link');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); de.classList.add('sa-out');
    try { sessionStorage.setItem('sa_jump', String(Date.now())); } catch (err) {}
    setTimeout(function () { location.href = a.href; }, 380);
  });
  // Seite kommt aus dem Verlauf zurück (Zurück-Taste): nicht schwarz stehen bleiben
  addEventListener('pageshow', function (e) { if (e.persisted) de.classList.remove('sa-out', 'sa-arr', 'sa-go'); });
})();
