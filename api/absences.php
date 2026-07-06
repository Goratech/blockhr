<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/salary-utils.php';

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

function fetchEmployeePayData($pdo, $employeeId) {
    $stmt = $pdo->prepare("
        SELECT e.salary, pg.monthly_salary AS grade_monthly_salary
        FROM employees e
        LEFT JOIN pay_grades pg ON e.grade_id = pg.id
        WHERE e.id = ?
    ");
    $stmt->execute([$employeeId]);
    return $stmt->fetch();
}

function formatAbsenceRow($row) {
    $row['employees'] = [
        'full_name' => $row['employee_name'] ?? null,
        'employee_id' => $row['emp_code'] ?? null,
        'department' => $row['employee_department'] ?? null,
        'salary' => isset($row['employee_salary']) ? (float)$row['employee_salary'] : null,
    ];
    unset($row['employee_name'], $row['emp_code'], $row['employee_department'], $row['employee_salary']);
    $row['days_count'] = (float)$row['days_count'];
    $row['deduction_amount'] = (float)$row['deduction_amount'];
    $row['daily_rate'] = (float)$row['daily_rate'];
    return $row;
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $sql = "
            SELECT a.*, e.full_name AS employee_name, e.employee_id AS emp_code,
                   e.department AS employee_department, e.salary AS employee_salary
            FROM employee_absences a
            LEFT JOIN employees e ON a.employee_id = e.id
            WHERE 1=1
        ";
        $params = [];

        if (isset($_GET['employee_id'])) {
            $sql .= " AND a.employee_id = ?";
            $params[] = $_GET['employee_id'];
        }
        if (isset($_GET['status'])) {
            $sql .= " AND a.status = ?";
            $params[] = $_GET['status'];
        }
        if (isset($_GET['from_date'])) {
            $sql .= " AND a.absence_date >= ?";
            $params[] = $_GET['from_date'];
        }
        if (isset($_GET['to_date'])) {
            $sql .= " AND a.absence_date <= ?";
            $params[] = $_GET['to_date'];
        }

        $sql .= " ORDER BY a.absence_date DESC, a.created_at DESC";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        jsonResponse(array_map('formatAbsenceRow', $stmt->fetchAll()));

    case 'POST':
        $body = getRequestBody();
        if (empty($body['employee_id']) || empty($body['absence_date'])) {
            jsonResponse(['error' => 'employee_id and absence_date are required'], 400);
        }

        $emp = fetchEmployeePayData($pdo, $body['employee_id']);
        if (!$emp) jsonResponse(['error' => 'Employee not found'], 404);

        $daysCount = (float)($body['days_count'] ?? 1);
        $absenceType = $body['absence_type'] ?? 'unexcused';
        $calc = calculateAbsenceDeduction(
            (float)$emp['salary'],
            $emp['grade_monthly_salary'] ? (float)$emp['grade_monthly_salary'] : null,
            $daysCount,
            $absenceType
        );

        $id = generateUUID();
        $stmt = $pdo->prepare("
            INSERT INTO employee_absences
            (id, employee_id, absence_date, end_date, days_count, absence_type, reason,
             deduction_amount, daily_rate, status, marked_by, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $id,
            $body['employee_id'],
            $body['absence_date'],
            $body['end_date'] ?? null,
            $daysCount,
            $absenceType,
            $body['reason'] ?? null,
            $calc['deduction_amount'],
            $calc['daily_rate'],
            $body['status'] ?? 'pending',
            $body['marked_by'] ?? 'HR Department',
            $body['notes'] ?? null,
        ]);

        $row = $pdo->query("
            SELECT a.*, e.full_name AS employee_name, e.employee_id AS emp_code,
                   e.department AS employee_department, e.salary AS employee_salary
            FROM employee_absences a
            LEFT JOIN employees e ON a.employee_id = e.id
            WHERE a.id = " . $pdo->quote($id)
        )->fetch();
        jsonResponse(formatAbsenceRow($row), 201);

    case 'PUT':
        $body = getRequestBody();
        $id = $_GET['id'] ?? $body['id'] ?? null;
        if (!$id) jsonResponse(['error' => 'Missing absence id'], 400);

        $fields = [];
        $values = [];
        $allowed = ['status', 'notes', 'reason', 'absence_type', 'days_count'];
        foreach ($allowed as $field) {
            if (isset($body[$field])) {
                $fields[] = "$field = ?";
                $values[] = $body[$field];
            }
        }

        if (isset($body['absence_type']) || isset($body['days_count'])) {
            $cur = $pdo->prepare("
                SELECT a.*, e.salary, pg.monthly_salary AS grade_monthly_salary
                FROM employee_absences a
                JOIN employees e ON a.employee_id = e.id
                LEFT JOIN pay_grades pg ON e.grade_id = pg.id
                WHERE a.id = ?
            ");
            $cur->execute([$id]);
            $current = $cur->fetch();
            if ($current) {
                $days = (float)($body['days_count'] ?? $current['days_count']);
                $type = $body['absence_type'] ?? $current['absence_type'];
                $calc = calculateAbsenceDeduction(
                    (float)$current['salary'],
                    $current['grade_monthly_salary'] ? (float)$current['grade_monthly_salary'] : null,
                    $days,
                    $type
                );
                $fields[] = "deduction_amount = ?";
                $values[] = $calc['deduction_amount'];
                $fields[] = "daily_rate = ?";
                $values[] = $calc['daily_rate'];
            }
        }

        if (empty($fields)) jsonResponse(['error' => 'No fields to update'], 400);
        $values[] = $id;
        $pdo->prepare("UPDATE employee_absences SET " . implode(', ', $fields) . " WHERE id = ?")->execute($values);

        $row = $pdo->query("
            SELECT a.*, e.full_name AS employee_name, e.employee_id AS emp_code,
                   e.department AS employee_department, e.salary AS employee_salary
            FROM employee_absences a
            LEFT JOIN employees e ON a.employee_id = e.id
            WHERE a.id = " . $pdo->quote($id)
        )->fetch();
        jsonResponse(formatAbsenceRow($row));

    default:
        jsonResponse(['error' => 'Method not allowed'], 405);
}
