<?php

declare(strict_types=1);

function app_config(): array
{
    static $config;
    if (isset($config)) {
        return $config;
    }

    $localPath = dirname(__DIR__, 2) . '/config.local.php';
    $config = is_file($localPath) ? require $localPath : [];
    if (!is_array($config)) {
        throw new RuntimeException('The private API configuration must return an array.');
    }

    $environment = [
        'db_dsn' => 'DB_DSN',
        'db_user' => 'DB_USER',
        'db_password' => 'DB_PASSWORD',
        'stripe_secret_key' => 'STRIPE_SECRET_KEY',
        'stripe_webhook_secret' => 'STRIPE_WEBHOOK_SECRET',
        'store_url' => 'STORE_URL',
        'terms_url' => 'TERMS_URL',
        'privacy_url' => 'PRIVACY_URL',
        'shipping_fee_cents' => 'SHIPPING_FEE_CENTS',
        'shipping_label' => 'SHIPPING_LABEL',
        'admin_token' => 'ADMIN_TOKEN',
    ];
    foreach ($environment as $key => $variable) {
        $value = getenv($variable);
        if ($value !== false && $value !== '') {
            $config[$key] = $key === 'shipping_fee_cents' ? (int) $value : $value;
        }
    }
    $checkoutEnabled = getenv('CHECKOUT_ENABLED');
    if ($checkoutEnabled !== false && $checkoutEnabled !== '') {
        $config['checkout_enabled'] = filter_var($checkoutEnabled, FILTER_VALIDATE_BOOLEAN);
    }

    return $config;
}

function require_config(array $keys): array
{
    $config = app_config();
    foreach ($keys as $key) {
        if (
            !array_key_exists($key, $config)
            || ($key !== 'db_password' && ($config[$key] === '' || $config[$key] === null))
        ) {
            json_response(['error' => 'La boutique n’est pas encore configurée pour accepter les commandes.'], 503);
        }
    }

    return $config;
}

function database(): PDO
{
    static $pdo;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $config = require_config(['db_dsn', 'db_user', 'db_password']);
    $pdo = new PDO($config['db_dsn'], $config['db_user'], $config['db_password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pdo;
}

function json_response(array $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function require_method(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        header('Allow: ' . $method);
        json_response(['error' => 'Méthode non autorisée.'], 405);
    }
}

function require_allowed_origin(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') {
        return;
    }

    $config = app_config();
    $allowed = $config['allowed_origins'] ?? [$config['store_url'] ?? ''];
    if (!is_array($allowed) || !in_array(rtrim($origin, '/'), array_map(
        static fn ($value) => rtrim((string) $value, '/'),
        $allowed
    ), true)) {
        json_response(['error' => 'Origine de requête non autorisée.'], 403);
    }
}

function request_json(): array
{
    $contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
    if ($contentType !== 'application/json') {
        json_response(['error' => 'Le contenu doit être envoyé en JSON.'], 415);
    }

    $body = file_get_contents('php://input');
    if ($body === false || strlen($body) > 32768) {
        json_response(['error' => 'La requête est invalide ou trop volumineuse.'], 413);
    }

    $decoded = json_decode($body, true);
    if (!is_array($decoded)) {
        json_response(['error' => 'Le contenu JSON est invalide.'], 400);
    }

    return $decoded;
}

function catalog_products(): array
{
    static $products;
    if (isset($products)) {
        return $products;
    }

    $path = __DIR__ . '/catalog.json';
    if (!is_file($path)) {
        json_response(['error' => 'Le catalogue serveur est indisponible.'], 503);
    }
    $data = json_decode((string) file_get_contents($path), true);
    if (!is_array($data)) {
        json_response(['error' => 'Le catalogue serveur est invalide.'], 503);
    }

    $products = [];
    foreach ($data as $product) {
        if (
            !is_array($product)
            || !isset($product['id'], $product['name'], $product['price'])
            || !is_numeric($product['price'])
            || (float) $product['price'] <= 0
        ) {
            continue;
        }
        $products[$product['id']] = $product;
    }

    return $products;
}

function new_order_id(): string
{
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    $hex = bin2hex($bytes);

    return sprintf(
        '%s-%s-%s-%s-%s',
        substr($hex, 0, 8),
        substr($hex, 8, 4),
        substr($hex, 12, 4),
        substr($hex, 16, 4),
        substr($hex, 20)
    );
}

function stripe_request(
    string $method,
    string $path,
    array $parameters,
    string $secretKey,
    ?string $idempotencyKey = null
): array
{
    $headers = [
        'Authorization: Bearer ' . $secretKey,
        'Content-Type: application/x-www-form-urlencoded',
    ];
    if ($idempotencyKey !== null) {
        $headers[] = 'Idempotency-Key: ' . $idempotencyKey;
    }

    $handle = curl_init('https://api.stripe.com' . $path);
    curl_setopt_array($handle, [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_POSTFIELDS => http_build_query($parameters),
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 20,
    ]);

    $response = curl_exec($handle);
    $status = (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
    if ($response === false) {
        $error = curl_error($handle);
        curl_close($handle);
        throw new RuntimeException('Stripe network error: ' . $error);
    }
    curl_close($handle);

    $decoded = json_decode($response, true);
    if (!is_array($decoded)) {
        throw new RuntimeException('Stripe returned an invalid response.');
    }
    if ($status < 200 || $status >= 300) {
        $message = $decoded['error']['message'] ?? 'Stripe rejected the checkout request.';
        throw new RuntimeException('Stripe API error (' . $status . '): ' . $message);
    }

    return $decoded;
}

function order_items(PDO $pdo, string $orderId): array
{
    $statement = $pdo->prepare(
        'SELECT product_id, quantity FROM order_items WHERE order_id = :order_id'
    );
    $statement->execute(['order_id' => $orderId]);

    return $statement->fetchAll();
}

function release_order_stock(PDO $pdo, string $orderId): void
{
    $statement = $pdo->prepare(
        'UPDATE inventory SET stock_quantity = stock_quantity + :quantity WHERE product_id = :product_id'
    );
    foreach (order_items($pdo, $orderId) as $item) {
        $statement->execute([
            'quantity' => (int) $item['quantity'],
            'product_id' => $item['product_id'],
        ]);
    }
}

function reserve_order_stock(PDO $pdo, string $orderId): bool
{
    $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    $items = order_items($pdo, $orderId);
    foreach ($items as $item) {
        $lock = $driver === 'mysql' ? ' FOR UPDATE' : '';
        $statement = $pdo->prepare(
            'SELECT stock_quantity FROM inventory WHERE product_id = :product_id' . $lock
        );
        $statement->execute(['product_id' => $item['product_id']]);
        $stock = $statement->fetchColumn();
        if ($stock === false || (int) $stock < (int) $item['quantity']) {
            return false;
        }
    }

    foreach ($items as $item) {
        $update = $pdo->prepare(
            'UPDATE inventory SET stock_quantity = stock_quantity - :quantity '
            . 'WHERE product_id = :product_id AND stock_quantity >= :quantity'
        );
        $update->execute([
            'quantity' => (int) $item['quantity'],
            'product_id' => $item['product_id'],
        ]);
        if ($update->rowCount() !== 1) {
            return false;
        }
    }

    return true;
}

function require_admin(): void
{
    $config = require_config(['admin_token']);
    $adminToken = (string) $config['admin_token'];
    if (!admin_token_is_configured($config)) {
        json_response(['error' => 'Le jeton administrateur doit être configuré avec une valeur aléatoire forte.'], 503);
    }

    $authorization = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (!preg_match('/^Bearer\s+(.+)$/i', $authorization, $matches)) {
        json_response(['error' => 'Authentification requise.'], 401);
    }
    if (!hash_equals($adminToken, trim($matches[1]))) {
        json_response(['error' => 'Authentification refusée.'], 401);
    }
}

function admin_token_is_configured(array $config): bool
{
    $token = (string) ($config['admin_token'] ?? '');
    return strlen($token) >= 32 && stripos($token, 'replace') === false;
}

function is_allowed_store_url(mixed $value): bool
{
    if (!is_string($value) || filter_var($value, FILTER_VALIDATE_URL) === false) {
        return false;
    }

    $config = app_config();
    $scheme = strtolower((string) parse_url($value, PHP_URL_SCHEME));
    if ($scheme === 'https') {
        return true;
    }

    $host = strtolower((string) parse_url($value, PHP_URL_HOST));
    return $scheme === 'http'
        && ($config['allow_http_localhost'] ?? false) === true
        && in_array($host, ['localhost', '127.0.0.1'], true);
}

function verify_stripe_signature(
    string $payload,
    string $signatureHeader,
    string $secret,
    ?int $now = null
): bool {
    $parts = [];
    foreach (explode(',', $signatureHeader) as $part) {
        [$key, $value] = array_pad(explode('=', trim($part), 2), 2, '');
        $parts[$key][] = $value;
    }

    $timestamp = (int) ($parts['t'][0] ?? 0);
    $signatures = $parts['v1'] ?? [];
    if ($timestamp <= 0 || abs(($now ?? time()) - $timestamp) > 300 || $signatures === []) {
        return false;
    }

    $expected = hash_hmac('sha256', $timestamp . '.' . $payload, $secret);
    foreach ($signatures as $signature) {
        if (hash_equals($expected, $signature)) {
            return true;
        }
    }

    return false;
}

function ensure_inventory_catalog(PDO $pdo): void
{
    $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    $statement = $driver === 'mysql'
        ? $pdo->prepare(
            'INSERT INTO inventory (product_id, stock_quantity) VALUES (:product_id, 0) '
            . 'ON DUPLICATE KEY UPDATE product_id = VALUES(product_id)'
        )
        : $pdo->prepare(
            'INSERT OR IGNORE INTO inventory (product_id, stock_quantity) VALUES (:product_id, 0)'
        );

    foreach (array_keys(catalog_products()) as $productId) {
        $statement->execute(['product_id' => $productId]);
    }
}
