<?php
define('API_JSON_HEADERS', false);
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo 'Method not allowed';
    exit;
}

$id = $_GET['id'] ?? null;
if (!$id) {
    http_response_code(400);
    echo 'Missing document id';
    exit;
}

$stmt = $pdo->prepare('SELECT * FROM employee_documents WHERE id = ?');
$stmt->execute([$id]);
$doc = $stmt->fetch();
if (!$doc) {
    http_response_code(404);
    echo 'Document not found';
    exit;
}

$uploadsRoot = realpath(__DIR__ . '/../uploads');
$filePath = realpath(__DIR__ . '/../' . ltrim($doc['file_path'], '/'));

if (!$uploadsRoot || !$filePath || !str_starts_with($filePath, $uploadsRoot) || !is_file($filePath)) {
    http_response_code(404);
    echo 'File not found on server';
    exit;
}

$mime = $doc['mime_type'] ?: (mime_content_type($filePath) ?: 'application/octet-stream');
$filename = preg_replace('/[^\w.\-() ]/', '_', $doc['file_name']);

header('Content-Type: ' . $mime);
header('Content-Disposition: attachment; filename="' . $filename . '"');
header('Content-Length: ' . filesize($filePath));
header('Cache-Control: private, no-cache');
header('X-Content-Type-Options: nosniff');

readfile($filePath);
exit;
