<?php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $dir = ($_GET['order_dir'] ?? 'DESC') === 'ASC' ? 'ASC' : 'DESC';
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : null;

        $sql = "
            SELECT pt.*, e.full_name AS employee_name, e.wallet_address AS employee_wallet, e.department AS employee_department
            FROM payroll_transactions pt
            LEFT JOIN employees e ON pt.employee_id = e.id
            ORDER BY pt.created_at $dir
        ";
        if ($limit) $sql .= " LIMIT $limit";

        $rows = $pdo->query($sql)->fetchAll();

        $result = array_map(function($row) {
            $row['employees'] = [
                'full_name' => $row['employee_name'],
                'wallet_address' => $row['employee_wallet'],
                'department' => $row['employee_department'],
            ];
            unset($row['employee_name'], $row['employee_wallet'], $row['employee_department']);
            if (is_string($row['metadata'])) $row['metadata'] = json_decode($row['metadata'], true) ?? [];
            return $row;
        }, $rows);

        jsonResponse($result);

    case 'POST':
        $body = getRequestBody();
        $id = generateUUID();
        $metadata = $body['metadata'] ?? [];
        if (!is_array($metadata)) $metadata = [];

        $stmt = $pdo->prepare("
            INSERT INTO payroll_transactions (id, transaction_hash, employee_id, amount, currency, payment_type, status, block_number, blockchain_timestamp, from_address, to_address, gas_fee, pay_period_start, pay_period_end, metadata)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $id,
            $body['transaction_hash'],
            $body['employee_id'],
            $body['amount'],
            $body['currency'] ?? 'NGN',
            $body['payment_type'] ?? 'salary',
            $body['status'] ?? 'pending',
            $body['block_number'] ?? null,
            $body['blockchain_timestamp'] ?? null,
            $body['from_address'] ?? null,
            $body['to_address'] ?? null,
            $body['gas_fee'] ?? 0,
            $body['pay_period_start'] ?? null,
            $body['pay_period_end'] ?? null,
            json_encode($metadata),
        ]);

        if (!empty($metadata['deductions']) && is_array($metadata['deductions'])) {
            $updateAbs = $pdo->prepare("
                UPDATE employee_absences SET status = 'applied', payroll_transaction_id = ? WHERE id = ?
            ");
            foreach ($metadata['deductions'] as $ded) {
                if (!empty($ded['id'])) {
                    $updateAbs->execute([$id, $ded['id']]);
                }
            }
        }

        $row = $pdo->query("SELECT * FROM payroll_transactions WHERE id = " . $pdo->quote($id))->fetch();
        if (is_string($row['metadata'])) $row['metadata'] = json_decode($row['metadata'], true) ?? [];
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
