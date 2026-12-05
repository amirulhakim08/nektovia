<?php
require __DIR__ . '/lib.php';
$out = [];
foreach (products() as $id => $p) {
    $out[$id] = ['name' => $p['short'], 'full' => $p['name'], 'price' => $p['price'], 'image' => $p['image'], 'url' => $p['url'], 'active' => $p['active'],
        'packages' => $p['packages'] ?? null, 'max_qty' => !empty($p['packages']) ? max(array_keys($p['packages'])) : MAX_QTY];
}
json_out(['ok' => true, 'products' => $out, 'shipping' => SHIPPING, 'free_shipping_min' => FREE_SHIPPING_MIN, 'free_shipping_regions' => FREE_SHIPPING_REGIONS, 'states' => STATES, 'east_states' => EAST_STATES]);
