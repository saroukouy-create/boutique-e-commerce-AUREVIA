<?php

declare(strict_types=1);

require __DIR__ . '/../public/api/common.php';

function expect(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

$products = catalog_products();
expect(count($products) > 0, 'Catalog export must include products.');
expect(count($products) === count(array_unique(array_keys($products))), 'Catalog product IDs must be unique.');
$productImages = array_column($products, 'image');
expect(
    count($productImages) === count(array_unique($productImages)),
    'Every product must have a unique image asset.'
);
foreach ($products as $product) {
    $image = $product['image'] ?? '';
    $imagePath = is_string($image) ? __DIR__ . '/../public' . $image : '';
    expect(
        is_string($image)
        && (str_starts_with($image, '/images/products/') || str_starts_with($image, '/images/sources/'))
        && is_file($imagePath),
        'Every product must reference a local product image.'
    );
}

$generatedHashes = [];
foreach ($products as $product) {
    $image = $product['image'] ?? '';
    if (!is_string($image) || !str_starts_with($image, '/images/products/')) {
        continue;
    }
    $generatedHashes[] = hash_file('sha256', __DIR__ . '/../public' . $image);
}
expect(
    count($generatedHashes) === count(array_unique($generatedHashes)),
    'Every generated fallback illustration must have unique content.'
);

$pdo = new PDO('sqlite::memory:', '', '', [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$pdo->exec('CREATE TABLE inventory (product_id TEXT PRIMARY KEY, stock_quantity INTEGER NOT NULL)');
$pdo->exec('CREATE TABLE order_items (order_id TEXT, product_id TEXT, quantity INTEGER)');
$pdo->exec("INSERT INTO inventory (product_id, stock_quantity) VALUES ('first', 4), ('second', 0)");
$pdo->exec(
    "INSERT INTO order_items (order_id, product_id, quantity) VALUES "
    . "('partial', 'first', 2), ('partial', 'second', 1), ('complete', 'first', 2)"
);

$pdo->beginTransaction();
expect(!reserve_order_stock($pdo, 'partial'), 'Reservations must fail when any line is out of stock.');
$pdo->commit();
expect((int) $pdo->query("SELECT stock_quantity FROM inventory WHERE product_id = 'first'")->fetchColumn() === 4,
    'Failed reservations must be rolled back without consuming stock.');

$pdo->beginTransaction();
expect(reserve_order_stock($pdo, 'complete'), 'A reservation should succeed when enough stock exists.');
$pdo->commit();
expect((int) $pdo->query("SELECT stock_quantity FROM inventory WHERE product_id = 'first'")->fetchColumn() === 2,
    'A successful reservation must reduce available stock.');
$pdo->beginTransaction();
release_order_stock($pdo, 'complete');
$pdo->commit();
expect((int) $pdo->query("SELECT stock_quantity FROM inventory WHERE product_id = 'first'")->fetchColumn() === 4,
    'A released reservation must restore available stock.');

$payload = '{"type":"checkout.session.completed"}';
$secret = 'whsec_test_secret';
$timestamp = time();
$signature = hash_hmac('sha256', $timestamp . '.' . $payload, $secret);
$header = 't=' . $timestamp . ',v1=' . $signature;
expect(verify_stripe_signature($payload, $header, $secret, $timestamp), 'Valid Stripe signatures must be accepted.');
expect(!verify_stripe_signature($payload . ' ', $header, $secret, $timestamp), 'Modified payloads must be rejected.');
expect(!verify_stripe_signature($payload, $header, $secret, $timestamp - 301), 'Expired Stripe signatures must be rejected.');

echo "PHP API unit checks passed.\n";
