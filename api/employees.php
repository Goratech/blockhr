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

function formatEmployee($row) {
    if ($row['grade_code'] ?? null) {
        $row['pay_grade'] = [
            'id' => $row['grade_id'],
            'code' => $row['grade_code'],
            'name' => $row['grade_name'],
            'level' => (int)$row['grade_level'],
            'min_salary' => (float)$row['grade_min_salary'],
            'max_salary' => (float)$row['grade_max_salary'],
            'monthly_salary' => (float)$row['grade_monthly_salary'],
        ];
    } else {
        $row['pay_grade'] = null;
    }
    unset(
        $row['grade_code'], $row['grade_name'], $row['grade_level'],
        $row['grade_min_salary'], $row['grade_max_salary'], $row['grade_monthly_salary']
    );
    $row['salary'] = (float)$row['salary'];
    $row['document_count'] = isset($row['document_count']) ? (int)$row['document_count'] : 0;
    return $row;
}

$employeeSelect = "
    SELECT e.*,
           pg.code AS grade_code, pg.name AS grade_name, pg.level AS grade_level,
           pg.min_salary AS grade_min_salary, pg.max_salary AS grade_max_salary,
           pg.monthly_salary AS grade_monthly_salary,
           (SELECT COUNT(*) FROM employee_documents d WHERE d.employee_id = e.id) AS document_count
    FROM employees e
    LEFT JOIN pay_grades pg ON e.grade_id = pg.id
";

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $orderBy = $_GET['order_by'] ?? 'full_name';
        $allowed = ['full_name', 'created_at', 'department', 'salary'];
        if (!in_array($orderBy, $allowed)) $orderBy = 'full_name';
        $dir = ($_GET['order_dir'] ?? 'ASC') === 'DESC' ? 'DESC' : 'ASC';

        if (isset($_GET['status'])) {
            $stmt = $pdo->prepare("$employeeSelect WHERE e.status = ? ORDER BY e.$orderBy $dir");
            $stmt->execute([$_GET['status']]);
        } else {
            $stmt = $pdo->query("$employeeSelect ORDER BY e.$orderBy $dir");
        }
        jsonResponse(array_map('formatEmployee', $stmt->fetchAll()));

    case 'POST':
        $body = getRequestBody();
        $gradeId = $body['grade_id'] ?? null;
        $salary = $body['salary'] ?? 0;
        $salaryError = validateSalaryForGrade($pdo, $gradeId, $salary);
        if ($salaryError) jsonResponse(['error' => $salaryError], 400);

        $id = $body['id'] ?? generateUUID();
        $stmt = $pdo->prepare("
            INSERT INTO employees (id, employee_id, full_name, email, department, position, grade_id, salary, wallet_address, blockchain_id, status, hire_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $id,
            $body['employee_id'],
            $body['full_name'],
            $body['email'],
            $body['department'],
            $body['position'],
            $body['grade_id'] ?? null,
            $body['salary'] ?? 0,
            $body['wallet_address'] ?? null,
            $body['blockchain_id'] ?? null,
            $body['status'] ?? 'active',
            $body['hire_date'] ?? date('Y-m-d'),
        ]);
        $row = $pdo->query("$employeeSelect WHERE e.id = " . $pdo->quote($id))->fetch();
        jsonResponse(formatEmployee($row), 201);

    case 'PUT':
        $body = getRequestBody();
        $id = $_GET['id'] ?? $body['id'] ?? null;
        if (!$id) jsonResponse(['error' => 'Missing employee id'], 400);

        if (array_key_exists('grade_id', $body) || array_key_exists('salary', $body)) {
            $current = $pdo->prepare('SELECT grade_id, salary FROM employees WHERE id = ?');
            $current->execute([$id]);
            $existing = $current->fetch();
            if (!$existing) jsonResponse(['error' => 'Employee not found'], 404);
            $gradeId = array_key_exists('grade_id', $body) ? $body['grade_id'] : $existing['grade_id'];
            $salary = array_key_exists('salary', $body) ? $body['salary'] : $existing['salary'];
            $salaryError = validateSalaryForGrade($pdo, $gradeId, $salary);
            if ($salaryError) jsonResponse(['error' => $salaryError], 400);
        }

        $fields = [];
        $values = [];
        $allowed = ['full_name', 'email', 'department', 'position', 'grade_id', 'salary', 'status', 'hire_date', 'wallet_address'];
        foreach ($allowed as $field) {
            if (array_key_exists($field, $body)) {
                $fields[] = "$field = ?";
                $values[] = $body[$field];
            }
        }
        if (empty($fields)) jsonResponse(['error' => 'No fields to update'], 400);
        $values[] = $id;

        $stmt = $pdo->prepare("UPDATE employees SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($values);
        $row = $pdo->query("$employeeSelect WHERE e.id = " . $pdo->quote($id))->fetch();
        jsonResponse(formatEmployee($row));

    default:
        jsonResponse(['error' => 'Method not allowed'], 405);
}
