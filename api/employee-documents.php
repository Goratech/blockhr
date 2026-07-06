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

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $sql = "
            SELECT d.*, e.full_name AS employee_name, e.employee_id AS emp_code
            FROM employee_documents d
            LEFT JOIN employees e ON d.employee_id = e.id
            WHERE 1=1
        ";
        $params = [];
        if (isset($_GET['employee_id'])) {
            $sql .= " AND d.employee_id = ?";
            $params[] = $_GET['employee_id'];
        }
        $sql .= " ORDER BY d.created_at DESC";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();
        foreach ($rows as &$row) {
            $row['employees'] = [
                'full_name' => $row['employee_name'],
                'employee_id' => $row['emp_code'],
            ];
            unset($row['employee_name'], $row['emp_code']);
            $row['file_size'] = (int)$row['file_size'];
        }
        jsonResponse($rows);

    case 'POST':
        $body = getRequestBody();
        if (empty($body['employee_id']) || empty($body['title']) || empty($body['file_path'])) {
            jsonResponse(['error' => 'employee_id, title, and file_path are required'], 400);
        }
        $id = generateUUID();
        $stmt = $pdo->prepare("
            INSERT INTO employee_documents
            (id, employee_id, document_type, title, file_name, file_path, file_size, mime_type, file_hash, uploaded_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $id,
            $body['employee_id'],
            $body['document_type'] ?? 'other',
            $body['title'],
            $body['file_name'],
            $body['file_path'],
            $body['file_size'] ?? 0,
            $body['mime_type'] ?? null,
            $body['file_hash'] ?? null,
            $body['uploaded_by'] ?? 'HR Department',
        ]);
        $row = $pdo->query("SELECT * FROM employee_documents WHERE id = " . $pdo->quote($id))->fetch();
        jsonResponse($row, 201);

    case 'DELETE':
        $id = $_GET['id'] ?? null;
        if (!$id) jsonResponse(['error' => 'Missing document id'], 400);
        $row = $pdo->query("SELECT * FROM employee_documents WHERE id = " . $pdo->quote($id))->fetch();
        if (!$row) jsonResponse(['error' => 'Document not found'], 404);
        $filePath = __DIR__ . '/../' . ltrim($row['file_path'], '/');
        if (file_exists($filePath)) unlink($filePath);
        $pdo->prepare("DELETE FROM employee_documents WHERE id = ?")->execute([$id]);
        jsonResponse(['success' => true]);

    default:
        jsonResponse(['error' => 'Method not allowed'], 405);
}
