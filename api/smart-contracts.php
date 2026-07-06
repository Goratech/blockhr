<?php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $dir = ($_GET['order_dir'] ?? 'DESC') === 'ASC' ? 'ASC' : 'DESC';

        $rows = $pdo->query("SELECT * FROM smart_contracts ORDER BY deployed_at $dir")->fetchAll();

        $result = array_map(function($row) {
            if (is_string($row['parameters'])) $row['parameters'] = json_decode($row['parameters'], true) ?? [];
            if (is_string($row['abi'])) $row['abi'] = json_decode($row['abi'], true) ?? [];
            return $row;
        }, $rows);

        jsonResponse($result);

    case 'POST':
        $body = getRequestBody();
        $id = generateUUID();
        $stmt = $pdo->prepare("
            INSERT INTO smart_contracts (id, contract_address, contract_name, contract_type, abi, status, deployed_at, expires_at, parameters)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $id,
            $body['contract_address'],
            $body['contract_name'],
            $body['contract_type'],
            json_encode($body['abi'] ?? []),
            $body['status'] ?? 'active',
            $body['deployed_at'] ?? null,
            $body['expires_at'] ?? null,
            json_encode($body['parameters'] ?? []),
        ]);
        $row = $pdo->query("SELECT * FROM smart_contracts WHERE id = " . $pdo->quote($id))->fetch();
        jsonResponse($row, 201);

    default:
        jsonResponse(['error' => 'Method not allowed'], 405);
}

function generateUUID() {
    return sprintf(
        '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
        mt_rand(0, 0xffff), mt_rand(0, 0xffff),
        mt_rand(0, 0xffff),
        mt_rand(0, 0x0fff) | 0x4000,
        mt_rand(0, 0x3fff) | 0x8000,
        mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
    );
}
