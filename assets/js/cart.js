/* NEKTOVIA — troli dikongsi antara semua halaman. Harga sebenar dikira di pelayan. */
(function () {
  'use strict';
  var KEY = 'nkt_cart';
  // Untuk paparan sahaja — caj sebenar dikira di pelayan
  var FREE_SHIP_MIN = 10000;
  var WA = '601152804888';

  /* Katalog statik — salinan api/products.php + api/lib.php.
     Digunakan hanya bila API PHP tiada (laman dihoskan di GitHub Pages).
     Jika harga berubah, kemas kini di KEDUA-DUA tempat. */
  var STATIC = {
    ok: true, static: true,
    free_shipping_min: 10000,
    free_shipping_regions: ['semenanjung'],
    shipping: {
      semenanjung: { label: 'Semenanjung Malaysia', fee: 800 },
      sabah_sarawak: { label: 'Sabah, Sarawak & Labuan', fee: 1800 }
    },
    east_states: ['Sabah', 'Sarawak', 'WP Labuan'],
    states: ['Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis',
      'Pulau Pinang', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu',
      'WP Kuala Lumpur', 'WP Labuan', 'WP Putrajaya'],
    products: {
      goldentrio: {
        name: 'NEKTOVIA The Golden Trio (80 g)', short: 'The Golden Trio', price: 4900,
        image: '/assets/img/golden-trio.webp', url: '/#pakej', active: true, max_qty: 3,
        packages: { 1: { name: 'SINGLE', price: 4900 }, 2: { name: 'COUPLE', price: 8900 }, 3: { name: 'FAMILY', price: 11900 } }
      },
      madulebahasli: {
        name: 'NEKTOVIA Madu Lebah Asli (500 g)', short: 'Madu Lebah Asli', price: 3900,
        image: '/assets/img/madu.webp', url: '/madulebahasli/', active: false, max_qty: 20
      }
    }
  };

  function read() {
    try { var c = JSON.parse(localStorage.getItem(KEY) || '{}'); return c && typeof c === 'object' ? c : {}; }
    catch (e) { return {}; }
  }
  function write(c) {
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    updateCount();
    document.dispatchEvent(new CustomEvent('cart:change'));
  }
  function count() {
    var c = read(), n = 0;
    for (var k in c) n += (+c[k] || 0);
    return n;
  }
  function add(id, qty) {
    var c = read();
    c[id] = Math.min(20, (+c[id] || 0) + qty);
    write(c);
  }
  function set(id, qty) {
    var c = read();
    if (qty <= 0) delete c[id]; else c[id] = Math.min(20, qty);
    write(c);
  }
  function clear() { write({}); }
  function rm(sen) { return 'RM' + (sen / 100).toFixed(2); }

  function updateCount() {
    var n = count();
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = n;
      el.hidden = n === 0;
    });
  }

  function toast(html) {
    var t = document.querySelector('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.innerHTML = html;
    t.classList.add('show');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('show'); }, 3500);
  }

  function tierHint(sub) {
    if (sub >= FREE_SHIP_MIN) return '🚚 Layak <b>penghantaran percuma</b> ke Semenanjung.';
    return 'Tambah ' + rm(FREE_SHIP_MIN - sub) + ' lagi untuk penghantaran percuma ke Semenanjung.';
  }

  // Butang pakej (SINGLE / COUPLE / FAMILY): tetapkan kuantiti tepat, terus ke checkout
  document.querySelectorAll('[data-pick]').forEach(function (b) {
    b.addEventListener('click', function () {
      set(b.dataset.product || 'goldentrio', +b.dataset.pick);
      location.href = '/checkout/';
    });
  });

  // Blok "tambah ke troli" pada landing page
  document.querySelectorAll('.add[data-product]').forEach(function (box) {
    var id = box.dataset.product;
    var price = +box.dataset.price;
    var input = box.querySelector('input[type=number]');
    var line = box.querySelector('[data-line-total]');
    var hint = box.querySelector('[data-tier-hint]');
    function clamp(v) { v = parseInt(v, 10); if (isNaN(v) || v < 1) v = 1; if (v > 20) v = 20; return v; }
    function refresh() {
      var q = clamp(input.value);
      if (line) line.textContent = rm(q * price);
      if (hint) {
        var inCart = (+read()[id] || 0);
        hint.innerHTML = tierHint((q + inCart) * price) + (inCart ? ' <span class="muted">(termasuk ' + inCart + ' dalam troli)</span>' : '');
      }
    }
    box.querySelectorAll('[data-step]').forEach(function (b) {
      b.addEventListener('click', function () { input.value = clamp(clamp(input.value) + +b.dataset.step); refresh(); });
    });
    input.addEventListener('input', refresh);
    input.addEventListener('blur', function () { input.value = clamp(input.value); refresh(); });
    document.addEventListener('cart:change', refresh);
    var buy = box.querySelector('[data-buy-now]');
    var addBtn = box.querySelector('[data-add-cart]');
    if (buy) buy.addEventListener('click', function () { add(id, clamp(input.value)); location.href = '/checkout/'; });
    if (addBtn) addBtn.addEventListener('click', function () {
      add(id, clamp(input.value));
      input.value = 1; refresh();
      toast('✓ Ditambah ke troli (' + count() + ' item). <a href="/checkout/">Checkout →</a>');
    });
    refresh();
    function soon() {
      box.classList.add('soon');
      [buy, addBtn].forEach(function (b) { if (b) { b.disabled = true; } });
      if (buy) buy.textContent = 'Akan dibuka tidak lama lagi';
      if (hint) hint.textContent = 'Produk ini belum dibuka untuk jualan. Hubungi kami melalui WhatsApp untuk daftar minat.';
    }
    fetch('/api/catalog.php').then(function (r) { return r.json(); }).then(function (d) {
      var prod = d && d.products && d.products[id];
      if (prod && !prod.active) soon();
    }).catch(function () {
      // Tiada pelayan PHP (contoh GitHub Pages): guna katalog statik
      var prod = STATIC.products[id];
      if (!prod || !prod.active) soon();
    });
  });

  window.NKTCart = { read: read, set: set, add: add, clear: clear, count: count, rm: rm, STATIC: STATIC, WA: WA };
  updateCount();
  window.addEventListener('storage', function (e) { if (e.key === KEY) updateCount(); });
})();
