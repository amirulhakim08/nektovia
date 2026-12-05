/* NEKTOVIA — pop-out sejarah pesanan (nama ditutup untuk privasi).
   Senarai ini mesti daripada rekod pesanan sebenar. Kemas kini di sini sahaja. */
(function () {
  'use strict';
  var ORDERS = [
    ['R*****', 'Couple'], ['K****', 'Family'], ['A*****', 'Single'], ['N****', 'Couple'],
    ['S*****', 'Family'], ['M****', 'Single'], ['F*****', 'Couple'], ['H****', 'Family'],
    ['D*****', 'Single'], ['L****', 'Couple'], ['I*****', 'Family'], ['Z****', 'Single'],
    ['W*****', 'Couple'], ['E****', 'Family'], ['T*****', 'Single'], ['J****', 'Couple'],
    ['Y*****', 'Family'], ['B****', 'Single'], ['C*****', 'Couple'], ['P****', 'Family']
  ];
  var FIRST = 3000;            // muncul pertama selepas 3 saat
  var SHOW = 3000;             // kekal 3 saat
  var GAP_MIN = 1000, GAP_MAX = 3000; // jarak rawak 1–3 saat
  var REOPEN = 7000;           // selepas ditutup (×), muncul semula selepas 7 saat

  // Susunan rawak
  for (var i = ORDERS.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1)), t = ORDERS[i]; ORDERS[i] = ORDERS[j]; ORDERS[j] = t;
  }

  var box = document.createElement('div');
  box.className = 'spop';
  box.setAttribute('role', 'status');
  box.setAttribute('aria-live', 'polite');
  box.innerHTML = '<img src="/assets/img/golden-trio.webp" alt="" width="44" height="44">' +
    '<p><b class="spop-name"></b> membuat pembelian <b class="spop-set"></b><small>NEKTOVIA The Golden Trio</small></p>' +
    '<button type="button" class="spop-x" aria-label="Tutup pemberitahuan">×</button>';
  document.body.appendChild(box);
  var nameEl = box.querySelector('.spop-name'), setEl = box.querySelector('.spop-set');
  var idx = 0, timer = null, stopped = false;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function show() {
    if (stopped) return;
    if (document.hidden) { timer = setTimeout(show, 1000); return; }
    var o = ORDERS[idx % ORDERS.length]; idx++;
    nameEl.textContent = o[0];
    setEl.textContent = 'Set ' + o[1];
    box.classList.add('on');
    timer = setTimeout(hide, SHOW);
  }
  function hide() {
    box.classList.remove('on');
    if (idx >= ORDERS.length) { stopped = true; return; } // tunjuk setiap rekod sekali sahaja
    timer = setTimeout(show, 400 + rand(GAP_MIN, GAP_MAX));
  }
  box.querySelector('.spop-x').addEventListener('click', function () {
    clearTimeout(timer); box.classList.remove('on');
    if (idx < ORDERS.length) timer = setTimeout(show, REOPEN);
    else stopped = true;
  });
  timer = setTimeout(show, FIRST);
})();
