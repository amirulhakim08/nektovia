/* NEKTOVIA — halaman checkout */
(function () {
  'use strict';
  var C = window.NKTCart, rm = C.rm;
  var form = document.getElementById('co');
  var empty = document.getElementById('empty');
  var itemsEl = document.getElementById('items');
  var errEl = document.getElementById('err');
  var stateEl = document.getElementById('state');
  var payBtn = document.getElementById('pay');
  var shipHint = document.getElementById('shipHint');
  var catalog = null, freeMin = 10000, lastQuote = null, seq = 0;
  var FIELDS = ['name', 'phone', 'email', 'address', 'postcode', 'city', 'state'];
  var SAVE_KEY = 'nkt_checkout_info';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Ralat pelayan.' }; }); });
  }

  function restoreInfo() {
    try {
      var d = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      FIELDS.forEach(function (k) { if (d[k] && form[k]) form[k].value = d[k]; });
    } catch (e) {}
  }
  function saveInfo() {
    try {
      var d = {};
      FIELDS.forEach(function (k) { d[k] = form[k].value; });
      localStorage.setItem(SAVE_KEY, JSON.stringify(d));
    } catch (e) {}
  }

  function linePrice(p, qty) {
    if (p.packages && p.packages[qty]) return p.packages[qty].price;
    return p.price * qty;
  }

  // Buang item yang tiada dalam katalog & hadkan kuantiti kepada maksimum produk
  function normalise() {
    var cart = C.read(), changed = false;
    Object.keys(cart).forEach(function (id) {
      var p = catalog[id], q = +cart[id] || 0;
      if (!p || q <= 0) { delete cart[id]; changed = true; return; }
      if (q > p.max_qty) { cart[id] = p.max_qty; changed = true; }
    });
    if (changed) Object.keys(catalog).forEach(function (id) { C.set(id, cart[id] || 0); });
  }

  function renderItems() {
    var cart = C.read(), html = '';
    Object.keys(cart).forEach(function (id) {
      var p = catalog[id], q = +cart[id];
      if (!p) return;
      var pk = p.packages && p.packages[q] ? 'Pakej ' + p.packages[q].name + ' · ' : '';
      html += '<li><img src="' + esc(p.image) + '" alt="" width="56" height="56">' +
        '<div class="ci-main"><b>' + esc(p.name) + '</b><span>' + pk + q + ' botol' + (p.active ? '' : ' · <em>belum dibuka</em>') + '</span>' +
        '<div class="qty qty-sm"><button type="button" data-id="' + id + '" data-d="-1" aria-label="Kurang"' + (q <= 1 ? ' disabled' : '') + '>−</button><span>' + q + '</span>' +
        '<button type="button" data-id="' + id + '" data-d="1" aria-label="Tambah"' + (q >= p.max_qty ? ' disabled' : '') + '>+</button></div></div>' +
        '<div class="ci-end"><b>' + rm(linePrice(p, q)) + '</b><button type="button" class="ci-rm" data-id="' + id + '" data-rm>Buang</button></div></li>';
    });
    itemsEl.innerHTML = html;
    var has = C.count() > 0;
    form.hidden = !has;
    empty.hidden = has;
  }

  itemsEl.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || b.disabled) return;
    var id = b.dataset.id, cart = C.read(), p = catalog[id];
    if (b.hasAttribute('data-rm')) C.set(id, 0);
    else C.set(id, Math.max(1, Math.min(p ? p.max_qty : 20, (+cart[id] || 0) + +b.dataset.d)));
    renderItems();
    requote();
  });

  function requote() {
    if (!C.count()) return;
    var my = ++seq;
    post('/api/quote.php', { items: C.read(), state: stateEl.value }).then(function (q) {
      if (my !== seq) return;
      if (!q.ok) { errEl.textContent = q.error || 'Ralat.'; payBtn.disabled = true; return; }
      errEl.textContent = '';
      payBtn.disabled = false;
      lastQuote = q;
      $('subtotal').textContent = rm(q.subtotal);
      $('shipping').textContent = q.free_shipping ? 'PERCUMA' : rm(q.shipping);
      $('region').textContent = stateEl.value ? '(' + q.region_label + ')' : '(pilih negeri)';
      $('total').textContent = rm(q.total);
      if (q.free_shipping) {
        shipHint.hidden = false;
        shipHint.innerHTML = '🚚 Tahniah! Anda layak <b>penghantaran percuma</b>.';
      } else if (q.region === 'semenanjung' && q.subtotal < freeMin) {
        shipHint.hidden = false;
        shipHint.innerHTML = 'Tambah ' + rm(freeMin - q.subtotal) + ' lagi untuk <b>penghantaran percuma</b> ke Semenanjung. Pakej FAMILY (RM109) sudah layak.';
      } else {
        shipHint.hidden = true;
      }
      payBtn.textContent = 'Bayar ' + rm(q.total) + ' dengan CHIP';
    }).catch(function () {
      if (my === seq) { errEl.textContent = 'Tidak dapat menghubungi pelayan. Semak sambungan internet anda.'; }
    });
  }

  function failPay(msg) {
    errEl.textContent = msg;
    payBtn.disabled = false;
    payBtn.textContent = lastQuote ? 'Bayar ' + rm(lastQuote.total) + ' dengan CHIP' : 'Bayar dengan CHIP';
  }

  stateEl.addEventListener('change', requote);
  form.addEventListener('input', saveInfo);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errEl.textContent = '';
    var bad = null;
    FIELDS.forEach(function (k) {
      var el = form[k], v = el.value.trim();
      var invalid = !v || (k === 'email' && !/^\S+@\S+\.\S+$/.test(v)) || (k === 'postcode' && !/^\d{5}$/.test(v));
      el.classList.toggle('bad', invalid);
      if (invalid && !bad) bad = el;
    });
    if (bad) { errEl.textContent = 'Sila lengkapkan maklumat yang ditanda.'; bad.focus(); return; }
    var body = { items: C.read(), notes: form.notes.value };
    FIELDS.forEach(function (k) { body[k] = form[k].value.trim(); });
    payBtn.disabled = true;
    payBtn.textContent = 'Menyediakan pembayaran…';
    post('/api/checkout.php', body).then(function (r) {
      if (r.ok && r.checkout_url) { location.href = r.checkout_url; return; }
      failPay(r.error || 'Ralat. Sila cuba lagi.');
    }).catch(function () {
      failPay('Tidak dapat menghubungi pelayan. Sila cuba lagi.');
    });
  });

  fetch('/api/catalog.php').then(function (r) { return r.json(); }).then(function (d) {
    if (!d.ok) throw new Error();
    catalog = d.products;
    freeMin = d.free_shipping_min || freeMin;
    d.states.forEach(function (s) {
      var o = document.createElement('option');
      o.value = o.textContent = s;
      stateEl.appendChild(o);
    });
    restoreInfo();
    normalise();
    renderItems();
    requote();
  }).catch(function () {
    empty.hidden = false;
    empty.innerHTML = '<p>Sistem checkout tidak dapat dimuatkan. Sila cuba sebentar lagi atau hubungi kami melalui WhatsApp.</p>';
  });
})();
