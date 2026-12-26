<?php

declare(strict_types=1);

require __DIR__ . '/common.php';

require_method('GET');
$config = app_config();
$available = ($config['checkout_enabled'] ?? false) === true
    && is_allowed_store_url($config['store_url'] ?? null)
    && is_allowed_store_url($config['terms_url'] ?? null)
    && is_allowed_store_url($config['privacy_url'] ?? null)
    && !empty($config['db_dsn'])
    && !empty($config['db_user'])
    && array_key_exists('db_password', $config)
    && !empty($config['stripe_secret_key'])
    && !empty($config['stripe_webhook_secret'])
    && admin_token_is_configured($config)
    && preg_match('/^sk_(test|live)_/', (string) $config['stripe_secret_key']) === 1
    && str_starts_with((string) $config['stripe_webhook_secret'], 'whsec_')
    && is_numeric($config['shipping_fee_cents'] ?? null)
    && (int) $config['shipping_fee_cents'] >= 0
    && (int) $config['shipping_fee_cents'] <= 100000
    && !empty($config['shipping_label']);

json_response([
    'checkoutAvailable' => $available,
    'termsUrl' => $available ? $config['terms_url'] : null,
    'privacyUrl' => $available ? $config['privacy_url'] : null,
]);
