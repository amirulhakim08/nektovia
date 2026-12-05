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
  var catalog = null, freeMin = 10000, lastQuote = null, seq = 0, staticMode = false;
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

  // Kiraan setempat untuk mod statik (tiada PHP). Logik sama seperti quote() dalam api/lib.php.
  function localQuote(items, state) {
    var S = C.STATIC, sub = 0, list = [], n = 0;
    for (var id in items) {
      var p = catalog[id], q = +items[id] || 0;
      if (!p || q <= 0) continue;
      if (!p.active) return { ok: false, error: p.short + ' belum dibuka untuk jualan.' };
      if (q > p.max_qty) return { ok: false, error: 'Maksimum ' + p.max_qty + ' botol setiap pesanan.' };
      var lp = linePrice(p, q);
      sub += lp; n += q;
      list.push({ id: id, name: p.name, qty: q, pkg: p.packages && p.packages[q] ? p.packages[q].name : '', price: lp });
    }
    if (!n) return { ok: false, error: 'Troli kosong.' };
    var region = S.east_states.indexOf(state) >= 0 ? 'sabah_sarawak' : 'semenanjung';
    var free = sub >= S.free_shipping_min && S.free_shipping_regions.indexOf(region) >= 0;
    var ship = free ? 0 : S.shipping[region].fee;
    return { ok: true, items: list, subtotal: sub, region: region, region_label: S.shipping[region].label,
      shipping: ship, free_shipping: free, total: sub + ship };
  }

  function payLabel(total) {
    if (staticMode) return 'Hantar Pesanan via WhatsApp' + (total != null ? ' · ' + rm(total) : '');
    return total != null ? 'Bayar ' + rm(total) + ' dengan CHIP' : 'Bayar dengan CHIP';
  }

  function requote() {
    if (!C.count()) return;
    var my = ++seq;
    var req = staticMode ? Promise.resolve(localQuote(C.read(), stateEl.value))
      : post('/api/quote.php', { items: C.read(), state: stateEl.value });
    req.then(function (q) {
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
        shipHint.innerHTML = 'Tambah ' + rm(freeMin - q.subtotal) + ' lagi untuk <b>penghantaran percuma</b> ke Semenanjung. Pakej FAMILY (RM119) sudah layak.';
      } else {
        shipHint.hidden = true;
      }
      payBtn.textContent = payLabel(q.total);
    }).catch(function () {
      if (my === seq) { errEl.textContent = 'Tidak dapat menghubungi pelayan. Semak sambungan internet anda.'; }
    });
  }

  function failPay(msg) {
    errEl.textContent = msg;
    payBtn.disabled = false;
    payBtn.textContent = payLabel(lastQuote ? lastQuote.total : null);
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
    if (staticMode) { sendWhatsApp(body); return; }
    payBtn.disabled = true;
    payBtn.textContent = 'Menyediakan pembayaran…';
    post('/api/checkout.php', body).then(function (r) {
      if (r.ok && r.checkout_url) { location.href = r.checkout_url; return; }
      failPay(r.error || 'Ralat. Sila cuba lagi.');
    }).catch(function () {
      failPay('Tidak dapat menghubungi pelayan. Sila cuba lagi.');
    });
  });

  // Mod statik: pesanan dihantar ke WhatsApp dengan ringkasan penuh (CHIP belum aktif)
  function sendWhatsApp(b) {
    var q = localQuote(b.items, b.state);
    if (!q.ok) { failPay(q.error); return; }
    var L = ['Hai NEKTOVIA, saya ingin membuat pesanan:', ''];
    q.items.forEach(function (it) {
      L.push('• ' + it.name + (it.pkg ? ' (Pakej ' + it.pkg + ')' : '') + ' (' + it.qty + ' botol): ' + rm(it.price));
    });
    L.push('Penghantaran (' + q.region_label + '): ' + (q.free_shipping ? 'PERCUMA' : rm(q.shipping)));
    L.push('*Jumlah: ' + rm(q.total) + '*', '');
    L.push('Nama: ' + b.name, 'Telefon: ' + b.phone, 'Emel: ' + b.email,
      'Alamat: ' + b.address + ', ' + b.postcode + ' ' + b.city + ', ' + b.state);
    if (b.notes.trim()) L.push('Nota: ' + b.notes.trim());
    var url = 'https://wa.me/' + C.WA + '?text=' + encodeURIComponent(L.join('\n'));
    errEl.textContent = '';
    $('waDone').hidden = false;
    $('waLink').href = url;
    var w = window.open(url, '_blank');
    if (w) { try { w.opener = null; } catch (e) {} } else { location.href = url; }
  }

  function start(d) {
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
    if (staticMode) {
      payBtn.classList.add('btn-wa-solid');
      $('payNote').innerHTML = 'Pembayaran dalam talian (CHIP) akan dibuka tidak lama lagi. Buat masa ini, pesanan anda dihantar ke WhatsApp NEKTOVIA dan kami akan sahkan cara bayaran.';
    }
    payBtn.textContent = payLabel(null);
    requote();
  }

  fetch('/api/catalog.php').then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !d.ok) throw new Error();
    start(d);
  }).catch(function () {
    // Tiada pelayan PHP (contoh GitHub Pages) — guna katalog statik
    staticMode = true;
    start(C.STATIC);
  });
})();
