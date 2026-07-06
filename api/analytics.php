<?php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'GET') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

$employees = $pdo->query("SELECT * FROM employees")->fetchAll();

$transactions = $pdo->query("
    SELECT pt.*, e.full_name AS employee_name
    FROM payroll_transactions pt
    LEFT JOIN employees e ON pt.employee_id = e.id
    ORDER BY pt.created_at DESC
")->fetchAll();

$transactions = array_map(function($row) {
    $row['employees'] = ['full_name' => $row['employee_name']];
    unset($row['employee_name']);
    if (is_string($row['metadata'])) $row['metadata'] = json_decode($row['metadata'], true) ?? [];
    return $row;
}, $transactions);

jsonResponse([
    'employees' => $employees,
    'transactions' => $transactions,
]);
