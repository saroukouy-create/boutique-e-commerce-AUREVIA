<?php

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit(1);
}

require __DIR__ . '/../public/api/common.php';

$config = app_config();
foreach (['db_dsn', 'db_user', 'db_password'] as $key) {
    if (!array_key_exists($key, $config) || ($key !== 'db_password' && $config[$key] === '')) {
        fwrite(STDERR, "Missing database setting: {$key}\n");
        exit(1);
    }
}

try {
    $pdo = new PDO($config['db_dsn'], $config['db_user'], $config['db_password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    $schemaPath = __DIR__ . '/../public/api/schema.sql';
    $schema = file_get_contents($schemaPath);
    if ($schema === false) {
        throw new RuntimeException('Could not read the MySQL schema file.');
    }

    foreach (explode(';', $schema) as $statement) {
        $statement = trim($statement);
        if ($statement !== '') {
            $pdo->exec($statement);
        }
    }

    ensure_inventory_catalog($pdo);
    printf("Database ready; %d product inventory rows exist (new stock starts at zero).\n", count(catalog_products()));
} catch (RuntimeException $exception) {
    fwrite(STDERR, "Database setup failed: {$exception->getMessage()}\n");
    exit(1);
}
