<?php

return [
    'db_dsn' => 'mysql:host=localhost;dbname=aurevia;charset=utf8mb4',
    'db_user' => '',
    'db_password' => '',
    'stripe_secret_key' => 'sk_test_replace_me',
    'stripe_webhook_secret' => 'whsec_replace_me',
    'store_url' => 'https://your-domain.example',
    'allow_http_localhost' => false,
    'allowed_origins' => [
        'https://your-domain.example',
    ],
    'checkout_enabled' => false,
    'terms_url' => '',
    'privacy_url' => '',
    'shipping_fee_cents' => null,
    'shipping_label' => 'Livraison standard',
    'admin_token' => 'replace-with-a-long-random-secret',
];
