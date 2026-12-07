/* Flowers That Tell Her Story — petals + reveal on scroll */
(function () {
  'use strict';

  document.documentElement.classList.add('js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- floating petals --- */
  var box = document.querySelector('.petals');
  if (box && !reduceMotion) {
    var coarse = window.matchMedia('(pointer: coarse)').matches;
    var count = coarse ? 6 : 12;
    var NS = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < count; i++) {
      var s = document.createElementNS(NS, 'svg');
      s.setAttribute('class', 'petal');
      s.setAttribute('viewBox', '0 0 24 24');
      s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<use href="#petal"></use>';
      s.style.width = (10 + Math.random() * 12).toFixed(0) + 'px';
      s.style.left = (Math.random() * 100).toFixed(1) + 'vw';
      s.style.animationDuration = (11 + Math.random() * 10).toFixed(1) + 's';
      s.style.animationDelay = (-Math.random() * 20).toFixed(1) + 's';
      s.style.opacity = (0.35 + Math.random() * 0.4).toFixed(2);
      box.appendChild(s);
    }
  }

  /* --- reveal on scroll --- */
  var items = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  items.forEach(function (el) { io.observe(el); });
})();
