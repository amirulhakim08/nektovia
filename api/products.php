<?php
/*
 * Katalog produk. Harga dalam SEN (4900 = RM49.00).
 * 'active' => false : produk dipaparkan tetapi belum boleh dibeli.
 * 'packages'        : harga ikut kuantiti; kuantiti maksimum = pakej terbesar.
 */
return [
    'goldentrio' => [
        'name'   => 'NEKTOVIA The Golden Trio (80 g)',
        'short'  => 'The Golden Trio',
        'price'  => 4900,
        'image'  => '/assets/img/golden-trio.webp',
        'url'    => '/#pakej',
        'active' => true,
        // Harga pakej (sen). Kuantiti dihadkan kepada pakej yang ada.
        'packages' => [
            1 => ['name' => 'SINGLE', 'price' => 4900],
            2 => ['name' => 'COUPLE', 'price' => 8900],
            3 => ['name' => 'FAMILY', 'price' => 11900],
        ],
    ],
    'madulebahasli' => [
        'name'   => 'NEKTOVIA Madu Lebah Asli (500 g)',
        'short'  => 'Madu Lebah Asli',
        'price'  => 3900,
        'image'  => '/assets/img/madu.webp',
        'url'    => '/madulebahasli/',
        'active' => false, // tukar kepada true bila produk sedia dijual
    ],
];
