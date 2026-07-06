<?php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $dir = ($_GET['order_dir'] ?? 'DESC') === 'ASC' ? 'ASC' : 'DESC';

        $rows = $pdo->query("SELECT * FROM audit_logs ORDER BY created_at $dir")->fetchAll();

        $result = array_map(function($row) {
            if (is_string($row['details'])) $row['details'] = json_decode($row['details'], true) ?? [];
            return $row;
        }, $rows);

        jsonResponse($result);

    case 'POST':
        $body = getRequestBody();
        $id = generateUUID();
        $stmt = $pdo->prepare("
            INSERT INTO audit_logs (id, log_hash, action, actor, target_type, target_id, details, ip_address, block_number)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $id,
            $body['log_hash'],
            $body['action'],
            $body['actor'],
            $body['target_type'] ?? null,
            $body['target_id'] ?? null,
            json_encode($body['details'] ?? []),
            $body['ip_address'] ?? null,
            $body['block_number'] ?? null,
        ]);
        $row = $pdo->query("SELECT * FROM audit_logs WHERE id = " . $pdo->quote($id))->fetch();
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
