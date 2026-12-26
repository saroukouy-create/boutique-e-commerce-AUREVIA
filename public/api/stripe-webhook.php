<?php

declare(strict_types=1);

require __DIR__ . '/common.php';

require_method('POST');
$config = require_config(['db_dsn', 'db_user', 'db_password', 'stripe_webhook_secret']);
$payload = file_get_contents('php://input');
$signatureHeader = $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '';
if ($payload === false || strlen($payload) > 1048576 || $signatureHeader === '') {
    json_response(['error' => 'Événement Stripe invalide.'], 400);
}

if (!verify_stripe_signature(
    $payload,
    $signatureHeader,
    (string) $config['stripe_webhook_secret']
)) {
    json_response(['error' => 'Signature Stripe invalide.'], 400);
}

$event = json_decode($payload, true);
if (!is_array($event) || !isset($event['type'], $event['data']['object'])) {
    json_response(['error' => 'Événement Stripe mal formé.'], 400);
}

$eventType = (string) $event['type'];
$session = $event['data']['object'];
$nextStatus = match ($eventType) {
    'checkout.session.completed', 'checkout.session.async_payment_succeeded' =>
        (($session['payment_status'] ?? '') === 'paid' || $eventType === 'checkout.session.async_payment_succeeded')
            ? 'paid'
            : 'awaiting_payment',
    'checkout.session.async_payment_failed' => 'payment_failed',
    'checkout.session.expired' => 'expired',
    default => null,
};
if ($nextStatus === null) {
    json_response(['received' => true]);
}

$orderId = (string) ($session['metadata']['order_id'] ?? $session['client_reference_id'] ?? '');
if (!preg_match('/^[0-9a-f-]{36}$/i', $orderId) || empty($session['id'])) {
    json_response(['error' => 'La commande liée à cet événement est invalide.'], 400);
}

$pdo = database();
try {
    $pdo->beginTransaction();
    $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
    $statement = $pdo->prepare('SELECT status, stripe_session_id FROM orders WHERE id = :id' . $lock);
    $statement->execute(['id' => $orderId]);
    $order = $statement->fetch();
    if (!$order || !hash_equals((string) $order['stripe_session_id'], (string) $session['id'])) {
        $pdo->rollBack();
        json_response(['error' => 'La session Stripe ne correspond à aucune commande.'], 404);
    }

    $currentStatus = (string) $order['status'];
    if (
        $nextStatus === 'awaiting_payment'
        && !in_array($currentStatus, ['pending_payment', 'awaiting_payment'], true)
    ) {
        $pdo->commit();
        json_response(['received' => true]);
    }
    if (
        in_array($nextStatus, ['payment_failed', 'expired'], true)
        && !in_array($currentStatus, ['pending_payment', 'awaiting_payment'], true)
    ) {
        $pdo->commit();
        json_response(['received' => true]);
    }
    if (in_array($currentStatus, ['paid', 'paid_needs_review'], true)) {
        $pdo->commit();
        json_response(['received' => true]);
    }
    if ($nextStatus === 'paid') {
        if (in_array($currentStatus, ['expired', 'payment_failed', 'payment_setup_failed'], true)) {
            if (!reserve_order_stock($pdo, $orderId)) {
                $nextStatus = 'paid_needs_review';
            }
        }
    } elseif (in_array($currentStatus, ['pending_payment', 'awaiting_payment'], true)) {
        release_order_stock($pdo, $orderId);
    }

    $customer = $session['customer_details'] ?? [];
    $shipping = $session['collected_information']['shipping_details']
        ?? $session['shipping_details']
        ?? null;
    $update = $pdo->prepare(
        'UPDATE orders SET status = :status, customer_email = :email, customer_name = :name, '
        . 'shipping_details = :shipping, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
    );
    $update->execute([
        'status' => $nextStatus,
        'email' => $customer['email'] ?? null,
        'name' => $customer['name'] ?? null,
        'shipping' => $shipping === null
            ? null
            : json_encode($shipping, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        'id' => $orderId,
    ]);
    $pdo->commit();
} catch (PDOException $exception) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Stripe webhook database error: ' . $exception->getMessage());
    json_response(['error' => 'Échec de traitement de l’événement.'], 500);
}

json_response(['received' => true]);
