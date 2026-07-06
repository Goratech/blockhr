<?php

const WORKING_DAYS_PER_YEAR = 260;
const WORKING_DAYS_PER_MONTH = 22;

function getDeductionMultiplier($type) {
    $multipliers = [
        'unexcused' => 1.0,
        'sick_unverified' => 1.0,
        'late' => 0.5,
        'half_day' => 0.5,
        'excused' => 0,
        'sick_verified' => 0,
        'maternity' => 0,
        'paternity' => 0,
    ];
    return $multipliers[$type] ?? 1.0;
}

function getEmployeePayRates($annualSalary, $gradeMonthlySalary = null) {
    $baseMonthly = $gradeMonthlySalary
        ? (float)$gradeMonthlySalary
        : round((float)$annualSalary / 12, 2);
    $dailyRate = round($baseMonthly * 12 / WORKING_DAYS_PER_YEAR, 2);
    return [
        'base_monthly' => $baseMonthly,
        'daily_rate' => $dailyRate,
    ];
}

function calculateAbsenceDeduction($annualSalary, $gradeMonthlySalary, $daysCount, $absenceType) {
    $rates = getEmployeePayRates($annualSalary, $gradeMonthlySalary);
    $multiplier = getDeductionMultiplier($absenceType);
    $deduction = round($rates['daily_rate'] * (float)$daysCount * $multiplier, 2);
    return [
        'daily_rate' => $rates['daily_rate'],
        'deduction_amount' => $deduction,
        'base_monthly' => $rates['base_monthly'],
    ];
}

function validateSalaryForGrade($pdo, $gradeId, $salary) {
    if (!$gradeId) return null;
    $stmt = $pdo->prepare('SELECT code, min_salary, max_salary FROM pay_grades WHERE id = ?');
    $stmt->execute([$gradeId]);
    $grade = $stmt->fetch();
    if (!$grade) return 'Invalid pay grade';
    $salary = (float)$salary;
    if ($salary < (float)$grade['min_salary'] || $salary > (float)$grade['max_salary']) {
        return sprintf(
            'Salary must be within %s band (₦%s – ₦%s/year)',
            $grade['code'],
            number_format((float)$grade['min_salary'], 0),
            number_format((float)$grade['max_salary'], 0)
        );
    }
    return null;
}
