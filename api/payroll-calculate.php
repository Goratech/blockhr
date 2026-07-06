<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/salary-utils.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

$employeeId = $_GET['employee_id'] ?? null;
if (!$employeeId) jsonResponse(['error' => 'employee_id is required'], 400);

$periodStart = $_GET['pay_period_start'] ?? null;
$periodEnd = $_GET['pay_period_end'] ?? null;

$empStmt = $pdo->prepare("
    SELECT e.*, pg.code AS grade_code, pg.name AS grade_name, pg.level AS grade_level,
           pg.monthly_salary AS grade_monthly_salary
    FROM employees e
    LEFT JOIN pay_grades pg ON e.grade_id = pg.id
    WHERE e.id = ?
");
$empStmt->execute([$employeeId]);
$emp = $empStmt->fetch();
if (!$emp) jsonResponse(['error' => 'Employee not found'], 404);

$baseMonthly = getEmployeePayRates((float)$emp['salary'], $emp['grade_monthly_salary'] ? (float)$emp['grade_monthly_salary'] : null)['base_monthly'];

$absenceSql = "
    SELECT * FROM employee_absences
    WHERE employee_id = ? AND status = 'pending'
";
$absenceParams = [$employeeId];
if ($periodStart) {
    $absenceSql .= " AND absence_date >= ?";
    $absenceParams[] = $periodStart;
}
if ($periodEnd) {
    $absenceSql .= " AND absence_date <= ?";
    $absenceParams[] = $periodEnd;
}
$absenceSql .= " ORDER BY absence_date ASC";

$absStmt = $pdo->prepare($absenceSql);
$absStmt->execute($absenceParams);
$absences = $absStmt->fetchAll();

$totalDeduction = 0;
$deductionDetails = [];
foreach ($absences as $abs) {
    $amount = (float)$abs['deduction_amount'];
    $totalDeduction += $amount;
    $deductionDetails[] = [
        'id' => $abs['id'],
        'absence_date' => $abs['absence_date'],
        'end_date' => $abs['end_date'],
        'days_count' => (float)$abs['days_count'],
        'absence_type' => $abs['absence_type'],
        'reason' => $abs['reason'],
        'deduction_amount' => $amount,
    ];
}

$netAmount = max(0, round($baseMonthly - $totalDeduction, 2));

jsonResponse([
    'employee_id' => $employeeId,
    'employee_name' => $emp['full_name'],
    'grade_code' => $emp['grade_code'],
    'grade_name' => $emp['grade_name'],
    'grade_level' => $emp['grade_level'] ? (int)$emp['grade_level'] : null,
    'annual_salary' => (float)$emp['salary'],
    'base_monthly' => $baseMonthly,
    'total_deductions' => round($totalDeduction, 2),
    'net_amount' => $netAmount,
    'absence_count' => count($absences),
    'deductions' => $deductionDetails,
    'pay_period_start' => $periodStart,
    'pay_period_end' => $periodEnd,
]);
