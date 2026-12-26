<?php

declare(strict_types=1);

require __DIR__ . '/common.php';

require_method('GET');
$orderId = (string) ($_GET['order'] ?? '');
if (preg_match('/^cs_[A-Za-z0-9]+$/', (string) ($_GET['session_id'] ?? ''))) {
    $statement = database()->prepare('SELECT id, status FROM orders WHERE stripe_session_id = :session_id');
    $statement->execute(['session_id' => (string) $_GET['session_id']]);
    $order = $statement->fetch();
    if (!$order) {
        json_response(['error' => 'Commande introuvable.'], 404);
    }
    json_response(['orderId' => $order['id'], 'status' => $order['status']]);
}
if (!preg_match('/^[0-9a-f-]{36}$/i', $orderId)) {
    json_response(['error' => 'Référence de commande invalide.'], 400);
}

try {
    $statement = database()->prepare('SELECT status FROM orders WHERE id = :id');
    $statement->execute(['id' => $orderId]);
    $status = $statement->fetchColumn();
    if ($status === false) {
        json_response(['error' => 'Commande introuvable.'], 404);
    }
    json_response(['orderId' => $orderId, 'status' => $status]);
} catch (PDOException $exception) {
    error_log('Order status database error: ' . $exception->getMessage());
    json_response(['error' => 'Le suivi de commande est temporairement indisponible.'], 503);
}
