// Weicher Übergang zwischen Spieleauswahl und Spiel (für Spiele ohne eigene Ankunft, Blechpanzer hat eine eigene).
// Ohne Schwarz: Der Browser blendet die beiden Seiten ineinander (wo er das kann), und der Inhalt des Spiels zoomt dabei
// einmal sanft heran. Zurück zur Spieleauswahl blendet der Browser ebenso über; die Auswahl zoomt dann ihr Menü heran.
(function () {
  var de = document.documentElement, st = document.createElement('style');
  st.textContent = '@view-transition{navigation:auto}' +
    '::view-transition-old(root),::view-transition-new(root){animation-duration:.3s}' +
    'html.sa-arr body{animation:sain .6s cubic-bezier(.2,.7,.2,1) both}' +
    '@keyframes sain{from{transform:scale(.94)}}' +
    '@media (prefers-reduced-motion:reduce){html.sa-arr body{animation:none}}';
  document.head.appendChild(st);
  var jump = false;
  try { var j = +sessionStorage.getItem('sa_jump'); jump = !!(j && Date.now() - j < 20000); if (jump) sessionStorage.removeItem('sa_jump'); } catch (e) {}
  if (jump) {
    de.classList.add('sa-arr');
    // die Klasse wieder abnehmen: Solange der Inhalt verschoben wird, hängen fest stehende Teile an ihm statt am Fenster
    setTimeout(function () { de.classList.remove('sa-arr'); }, 900);
  }
  // Zurück zur Spieleauswahl: nichts ausblenden (das sähe wieder nach Schwarz aus) – nur merken, dass die Auswahl ihr Menü heranzoomen soll
  addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a.back-link');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    try { sessionStorage.setItem('sa_jump', String(Date.now())); } catch (err) {}
  });
  addEventListener('pageshow', function (e) { if (e.persisted) de.classList.remove('sa-arr'); });
})();
