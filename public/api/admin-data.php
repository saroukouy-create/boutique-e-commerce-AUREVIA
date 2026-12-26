<?php

declare(strict_types=1);

require __DIR__ . '/common.php';

require_method('GET');
require_admin();

try {
    $pdo = database();
    ensure_inventory_catalog($pdo);
    $stocks = $pdo->query(
        'SELECT product_id, stock_quantity FROM inventory'
    )->fetchAll(PDO::FETCH_KEY_PAIR);
    $products = [];
    foreach (catalog_products() as $productId => $product) {
        $products[] = [
            'id' => $productId,
            'name' => $product['name'],
            'sku' => $product['sku'] ?? '',
            'price' => (float) $product['price'],
            'stockQuantity' => (int) ($stocks[$productId] ?? 0),
        ];
    }
    $orders = $pdo->query(
        'SELECT id, status, customer_email, customer_name, shipping_details, subtotal_cents, '
        . 'shipping_cents, total_cents, created_at FROM orders ORDER BY created_at DESC LIMIT 100'
    )->fetchAll();
    foreach ($orders as &$order) {
        $order['shipping_details'] = $order['shipping_details'] === null
            ? null
            : json_decode($order['shipping_details'], true);
        $order['items'] = [];
    }
    unset($order);
    $orderIndexes = [];
    foreach ($orders as $index => $order) {
        $orderIndexes[$order['id']] = $index;
    }
    $items = [];
    if ($orderIndexes !== []) {
        $placeholders = implode(',', array_fill(0, count($orderIndexes), '?'));
        $statement = $pdo->prepare(
            'SELECT order_id, product_name, sku, quantity, unit_price_cents FROM order_items '
            . 'WHERE order_id IN (' . $placeholders . ') ORDER BY id DESC'
        );
        $statement->execute(array_keys($orderIndexes));
        $items = $statement->fetchAll();
    }
    foreach ($items as $item) {
        if (isset($orderIndexes[$item['order_id']])) {
            $orders[$orderIndexes[$item['order_id']]]['items'][] = [
                'name' => $item['product_name'],
                'sku' => $item['sku'],
                'quantity' => (int) $item['quantity'],
                'unitPriceCents' => (int) $item['unit_price_cents'],
            ];
        }
    }
    json_response(['products' => $products, 'orders' => $orders]);
} catch (PDOException $exception) {
    error_log('Admin data database error: ' . $exception->getMessage());
    json_response(['error' => 'Les données de gestion sont indisponibles.'], 503);
}
