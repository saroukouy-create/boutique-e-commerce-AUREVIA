<?php

declare(strict_types=1);

require __DIR__ . '/common.php';

require_method('POST');
require_allowed_origin();
$input = request_json();
$config = require_config([
    'db_dsn',
    'db_user',
    'db_password',
    'stripe_secret_key',
    'store_url',
    'checkout_enabled',
    'terms_url',
    'privacy_url',
    'shipping_fee_cents',
    'shipping_label',
    'admin_token',
]);
if (
    $config['checkout_enabled'] !== true
    || !admin_token_is_configured($config)
    || !is_allowed_store_url($config['store_url'])
    || !is_allowed_store_url($config['terms_url'])
    || !is_allowed_store_url($config['privacy_url'])
) {
    json_response(['error' => 'Les informations légales et le paiement doivent être configurés avant l’ouverture des commandes.'], 503);
}

$email = trim((string) ($input['email'] ?? ''));
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
    json_response(['error' => 'Saisissez une adresse e-mail valide.'], 422);
}
if (($input['termsAccepted'] ?? false) !== true) {
    json_response(['error' => 'Veuillez accepter les conditions de vente et la politique de confidentialité.'], 422);
}

$requestedItems = $input['items'] ?? null;
if (!is_array($requestedItems) || count($requestedItems) < 1 || count($requestedItems) > 30) {
    json_response(['error' => 'Le panier est vide ou contient trop de références.'], 422);
}

$catalog = catalog_products();
$quantities = [];
foreach ($requestedItems as $item) {
    if (!is_array($item) || !isset($item['productId'], $item['quantity'])) {
        json_response(['error' => 'Une ligne du panier est invalide.'], 422);
    }
    $productId = (string) $item['productId'];
    $quantity = filter_var($item['quantity'], FILTER_VALIDATE_INT);
    if (!isset($catalog[$productId]) || $quantity === false || $quantity < 1 || $quantity > 10) {
        json_response(['error' => 'Une référence ou une quantité n’est pas valide.'], 422);
    }
    $quantities[$productId] = ($quantities[$productId] ?? 0) + $quantity;
    if ($quantities[$productId] > 10) {
        json_response(['error' => 'La quantité maximale par référence est de 10.'], 422);
    }
}

$pdo = database();
$orderId = new_order_id();
$subtotalCents = 0;
$lineItems = [];
$now = time();
$expiration = $now + 1800;
$shippingCents = (int) $config['shipping_fee_cents'];
if ($shippingCents < 0 || $shippingCents > 100000) {
    json_response(['error' => 'Les frais de livraison ne sont pas configurés correctement.'], 503);
}

try {
    $pdo->beginTransaction();
    $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    foreach ($quantities as $productId => $quantity) {
        $lock = $driver === 'mysql' ? ' FOR UPDATE' : '';
        $statement = $pdo->prepare(
            'SELECT stock_quantity FROM inventory WHERE product_id = :product_id' . $lock
        );
        $statement->execute(['product_id' => $productId]);
        $stock = $statement->fetchColumn();
        if ($stock === false || (int) $stock < $quantity) {
            throw new DomainException('Un ou plusieurs produits ne sont actuellement pas disponibles.');
        }

        $product = $catalog[$productId];
        $unitPriceCents = (int) round((float) $product['price'] * 100);
        $lineTotal = $unitPriceCents * $quantity;
        $subtotalCents += $lineTotal;
        $lineItems[] = [
            'price_data' => [
                'currency' => 'eur',
                'unit_amount' => $unitPriceCents,
                'tax_behavior' => 'inclusive',
                'product_data' => [
                    'name' => mb_substr((string) $product['name'], 0, 250),
                ],
            ],
            'quantity' => $quantity,
        ];

        $reserve = $pdo->prepare(
            'UPDATE inventory SET stock_quantity = stock_quantity - :quantity '
            . 'WHERE product_id = :product_id AND stock_quantity >= :quantity'
        );
        $reserve->execute([
            'quantity' => $quantity,
            'product_id' => $productId,
        ]);
        if ($reserve->rowCount() !== 1) {
            throw new DomainException('Un ou plusieurs produits ne sont actuellement pas disponibles.');
        }
    }

    $insertOrder = $pdo->prepare(
        'INSERT INTO orders '
        . '(id, status, customer_email, subtotal_cents, shipping_cents, total_cents, session_expires_at) '
        . 'VALUES (:id, :status, :email, :subtotal, :shipping, :total, :expires)'
    );
    $insertOrder->execute([
        'id' => $orderId,
        'status' => 'pending_payment',
        'email' => $email,
        'subtotal' => $subtotalCents,
        'shipping' => $shippingCents,
        'total' => $subtotalCents + $shippingCents,
        'expires' => date('Y-m-d H:i:s', $expiration),
    ]);

    $insertItem = $pdo->prepare(
        'INSERT INTO order_items (order_id, product_id, product_name, sku, quantity, unit_price_cents) '
        . 'VALUES (:order_id, :product_id, :product_name, :sku, :quantity, :unit_price)'
    );
    foreach ($quantities as $productId => $quantity) {
        $product = $catalog[$productId];
        $insertItem->execute([
            'order_id' => $orderId,
            'product_id' => $productId,
            'product_name' => (string) $product['name'],
            'sku' => (string) ($product['sku'] ?? ''),
            'quantity' => $quantity,
            'unit_price' => (int) round((float) $product['price'] * 100),
        ]);
    }
    $pdo->commit();
} catch (DomainException $exception) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    json_response(['error' => $exception->getMessage()], 409);
} catch (PDOException $exception) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Checkout database error: ' . $exception->getMessage());
    json_response(['error' => 'Impossible de préparer la commande pour le moment.'], 503);
}

$storeUrl = rtrim((string) $config['store_url'], '/');
$parameters = [
    'mode' => 'payment',
    'ui_mode' => 'hosted_page',
    'customer_email' => $email,
    'client_reference_id' => $orderId,
    'metadata' => ['order_id' => $orderId],
    'payment_intent_data' => ['metadata' => ['order_id' => $orderId]],
    'allowed_payment_method_types' => ['card', 'klarna'],
    'line_items' => $lineItems,
    'shipping_address_collection' => ['allowed_countries' => ['FR']],
    'phone_number_collection' => ['enabled' => 'true'],
    'shipping_options' => [[
        'shipping_rate_data' => [
            'type' => 'fixed_amount',
            'fixed_amount' => [
                'amount' => (int) $config['shipping_fee_cents'],
                'currency' => 'eur',
            ],
            'display_name' => mb_substr((string) $config['shipping_label'], 0, 100),
            'tax_behavior' => 'inclusive',
        ],
    ]],
    'expires_at' => $expiration,
    'success_url' => $storeUrl . '/?checkout=success&session_id={CHECKOUT_SESSION_ID}',
    'cancel_url' => $storeUrl . '/?checkout=cancel',
];

try {
    $session = stripe_request(
        'POST',
        '/v1/checkout/sessions',
        $parameters,
        (string) $config['stripe_secret_key'],
        $orderId
    );
    if (empty($session['id']) || empty($session['url'])) {
        throw new RuntimeException('Stripe did not return a hosted checkout URL.');
    }

    $update = $pdo->prepare(
        'UPDATE orders SET stripe_session_id = :session_id, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
    );
    $update->execute(['session_id' => $session['id'], 'id' => $orderId]);
    json_response(['orderId' => $orderId, 'checkoutUrl' => $session['url']]);
} catch (RuntimeException $exception) {
    $pdo->beginTransaction();
    release_order_stock($pdo, $orderId);
    $update = $pdo->prepare(
        'UPDATE orders SET status = :status, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
    );
    $update->execute(['status' => 'payment_setup_failed', 'id' => $orderId]);
    $pdo->commit();
    error_log($exception->getMessage());
    json_response(['error' => 'Le paiement n’a pas pu être préparé. Aucun débit n’a été effectué.'], 502);
} catch (PDOException $exception) {
    if (isset($session['id'])) {
        try {
            stripe_request(
                'POST',
                '/v1/checkout/sessions/' . rawurlencode((string) $session['id']) . '/expire',
                [],
                (string) $config['stripe_secret_key']
            );
        } catch (RuntimeException $expireException) {
            error_log('Could not expire unpersisted Stripe Checkout session: ' . $expireException->getMessage());
        }
    }
    error_log('Checkout session persistence error: ' . $exception->getMessage());
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    try {
        $pdo->beginTransaction();
        release_order_stock($pdo, $orderId);
        $failed = $pdo->prepare(
            'UPDATE orders SET status = :status, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
        );
        $failed->execute(['status' => 'payment_setup_failed', 'id' => $orderId]);
        $pdo->commit();
    } catch (PDOException $cleanupException) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        error_log('Could not release stock after session persistence failure: ' . $cleanupException->getMessage());
    }
    json_response(['error' => 'La commande n’a pas pu être enregistrée. Contactez le service client avant de recommencer.'], 503);
}
