<?php
require_once __DIR__ . '/db.php';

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

function formatPayGrade($row) {
    $row['level'] = (int)$row['level'];
    $row['min_salary'] = (float)$row['min_salary'];
    $row['max_salary'] = (float)$row['max_salary'];
    $row['monthly_salary'] = (float)$row['monthly_salary'];
    $row['employee_count'] = isset($row['employee_count']) ? (int)$row['employee_count'] : 0;
    return $row;
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $stmt = $pdo->query("
            SELECT pg.*, COUNT(e.id) AS employee_count
            FROM pay_grades pg
            LEFT JOIN employees e ON e.grade_id = pg.id
            GROUP BY pg.id
            ORDER BY pg.level ASC
        ");
        jsonResponse(array_map('formatPayGrade', $stmt->fetchAll()));

    case 'POST':
        $body = getRequestBody();
        if (empty($body['code']) || empty($body['name'])) {
            jsonResponse(['error' => 'code and name are required'], 400);
        }
        $id = $body['id'] ?? generateUUID();
        $minSalary = (float)($body['min_salary'] ?? 0);
        $maxSalary = (float)($body['max_salary'] ?? 0);
        $monthlySalary = (float)($body['monthly_salary'] ?? round(($minSalary + $maxSalary) / 24, 2));
        if ($maxSalary > 0 && $minSalary > $maxSalary) {
            jsonResponse(['error' => 'min_salary cannot exceed max_salary'], 400);
        }
        $stmt = $pdo->prepare("
            INSERT INTO pay_grades (id, code, name, level, min_salary, max_salary, monthly_salary, description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $id,
            strtoupper(trim($body['code'])),
            $body['name'],
            (int)($body['level'] ?? 1),
            $minSalary,
            $maxSalary,
            $monthlySalary,
            $body['description'] ?? null,
        ]);
        $row = $pdo->query("
            SELECT pg.*, COUNT(e.id) AS employee_count
            FROM pay_grades pg
            LEFT JOIN employees e ON e.grade_id = pg.id
            WHERE pg.id = " . $pdo->quote($id) . "
            GROUP BY pg.id
        ")->fetch();
        jsonResponse(formatPayGrade($row), 201);

    case 'PUT':
        $body = getRequestBody();
        $id = $_GET['id'] ?? $body['id'] ?? null;
        if (!$id) jsonResponse(['error' => 'Missing grade id'], 400);

        $fields = [];
        $values = [];
        $allowed = ['code', 'name', 'level', 'min_salary', 'max_salary', 'monthly_salary', 'description'];
        foreach ($allowed as $field) {
            if (array_key_exists($field, $body)) {
                $fields[] = "$field = ?";
                $values[] = $field === 'code' ? strtoupper(trim($body[$field])) : $body[$field];
            }
        }
        if (empty($fields)) jsonResponse(['error' => 'No fields to update'], 400);
        $values[] = $id;
        $pdo->prepare('UPDATE pay_grades SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($values);

        $row = $pdo->query("
            SELECT pg.*, COUNT(e.id) AS employee_count
            FROM pay_grades pg
            LEFT JOIN employees e ON e.grade_id = pg.id
            WHERE pg.id = " . $pdo->quote($id) . "
            GROUP BY pg.id
        ")->fetch();
        jsonResponse(formatPayGrade($row));

    default:
        jsonResponse(['error' => 'Method not allowed'], 405);
}
