<?php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $dir = ($_GET['order_dir'] ?? 'DESC') === 'ASC' ? 'ASC' : 'DESC';
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : null;

        $sql = "
            SELECT hr.*, e.full_name AS employee_name, e.department AS employee_department
            FROM hr_records hr
            LEFT JOIN employees e ON hr.employee_id = e.id
            ORDER BY hr.created_at $dir
        ";
        if ($limit) $sql .= " LIMIT $limit";

        $rows = $pdo->query($sql)->fetchAll();

        $result = array_map(function($row) {
            $row['employees'] = [
                'full_name' => $row['employee_name'],
                'department' => $row['employee_department'],
            ];
            unset($row['employee_name'], $row['employee_department']);
            if (is_string($row['metadata'])) $row['metadata'] = json_decode($row['metadata'], true) ?? [];
            $row['is_verified'] = (bool)$row['is_verified'];
            return $row;
        }, $rows);

        jsonResponse($result);

    case 'POST':
        $body = getRequestBody();
        $id = generateUUID();
        $stmt = $pdo->prepare("
            INSERT INTO hr_records (id, record_hash, employee_id, record_type, title, description, document_url, issuer, is_verified, block_number, blockchain_timestamp, metadata)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $id,
            $body['record_hash'],
            $body['employee_id'],
            $body['record_type'],
            $body['title'],
            $body['description'] ?? null,
            $body['document_url'] ?? null,
            $body['issuer'],
            $body['is_verified'] ?? false,
            $body['block_number'] ?? null,
            $body['blockchain_timestamp'] ?? null,
            json_encode($body['metadata'] ?? []),
        ]);
        $row = $pdo->query("SELECT * FROM hr_records WHERE id = " . $pdo->quote($id))->fetch();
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
