const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
toggle?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  toggle?.setAttribute('aria-expanded', 'false');
}));

/* --- Enhancements: scroll reveal + gelembung laut di hero --- */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  var REVEAL_SEL = ['.hero-cover', '.paper-inner .section-kicker', '.paper-inner h2', '.paper-inner p', '.rating-stamp', '.corner-flourish', '.chapter-heading', '.chapter-image', '.chapter-text', '.interlude', '.wide-art', '.quote-break', '.quiet-art', '.quiet-copy', '.verdict-inner h2', '.verdict-inner > p', '.pros-cons > div', '.who-read', '.closing-quote', '.verdict-anchor', '.final-rating'];
  var els = [];
  REVEAL_SEL.forEach(function (s) {
    document.querySelectorAll(s).forEach(function (el) { if (els.indexOf(el) === -1) els.push(el); });
  });
  els.forEach(function (el) { el.classList.add('reveal'); });

  var byParent = {};
  els.forEach(function (el) {
    var p = el.parentElement;
    if (!(p in byParent)) byParent[p] = 0;
    el.style.transitionDelay = Math.min(byParent[p] * 110, 440) + 'ms';
    byParent[p] += 1;
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
  els.forEach(function (el) { io.observe(el); });

  var hero = document.querySelector('.hero');
  if (hero) {
    var BUBBLES = window.matchMedia && window.matchMedia('(max-width:800px)').matches ? 6 : 14;
    for (var i = 0; i < BUBBLES; i++) {
      var b = document.createElement('span');
      b.className = 'bubble';
      var size = (4 + Math.random() * 12).toFixed(1);
      b.style.width = b.style.height = size + 'px';
      b.style.left = (3 + Math.random() * 94).toFixed(1) + '%';
      b.style.animationDuration = (9 + Math.random() * 10).toFixed(1) + 's';
      b.style.animationDelay = (-Math.random() * 16).toFixed(1) + 's';
      hero.appendChild(b);
    }
  }
})();

/* ===== Musik latar: tombol nyalakan/matikan ===== */
(function () {
  var audio = document.getElementById('bgm');
  var btn = document.getElementById('musicToggle');
  if (!audio || !btn) return;
  audio.volume = 0.35; /* backsound: pelan tapi masih terdengar jelas */

  function setState(playing) {
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    btn.setAttribute('aria-label', playing ? 'Matikan musik latar' : 'Nyalakan musik latar');
    try { localStorage.setItem('bgm-on', playing ? '1' : '0'); } catch (e) {}
  }
  function play() {
    var p = audio.play();
    if (p && p.catch) { p.catch(function () { /* autoplay ditahan browser: biarkan user klik tombol */ }); }
    setState(true);
  }
  function stop() { audio.pause(); setState(false); }

  btn.addEventListener('click', function () {
    if (audio.paused) play(); else stop();
  });

  /* Jika sebelumnya dinyalakan, coba mulai lagi pada interaksi pertama (kebijakan autoplay) */
  var saved = null;
  try { saved = localStorage.getItem('bgm-on'); } catch (e) {}
  if (saved === '1') {
    var kick = function () {
      window.removeEventListener('pointerdown', kick);
      window.removeEventListener('keydown', kick);
      window.removeEventListener('scroll', kick);
      if (audio.paused) play();
    };
    window.addEventListener('pointerdown', kick, { once: false });
    window.addEventListener('keydown', kick, { once: false });
    window.addEventListener('scroll', kick, { passive: true, once: false });
  }
})();
