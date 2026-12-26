<?php

declare(strict_types=1);

require __DIR__ . '/common.php';

require_method('POST');
require_allowed_origin();
require_admin();
$input = request_json();
$productId = (string) ($input['productId'] ?? '');
$quantity = filter_var($input['stockQuantity'] ?? null, FILTER_VALIDATE_INT);
if (!isset(catalog_products()[$productId]) || $quantity === false || $quantity < 0 || $quantity > 100000) {
    json_response(['error' => 'Produit ou quantité de stock invalide.'], 422);
}

try {
    $pdo = database();
    $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    $sql = $driver === 'mysql'
        ? 'INSERT INTO inventory (product_id, stock_quantity) VALUES (:product_id, :quantity) '
            . 'ON DUPLICATE KEY UPDATE stock_quantity = VALUES(stock_quantity)'
        : 'INSERT INTO inventory (product_id, stock_quantity) VALUES (:product_id, :quantity) '
            . 'ON CONFLICT(product_id) DO UPDATE SET stock_quantity = excluded.stock_quantity';
    $statement = $pdo->prepare($sql);
    $statement->execute(['product_id' => $productId, 'quantity' => $quantity]);
    json_response(['productId' => $productId, 'stockQuantity' => $quantity]);
} catch (PDOException $exception) {
    error_log('Inventory update database error: ' . $exception->getMessage());
    json_response(['error' => 'Le stock n’a pas pu être mis à jour.'], 503);
}
