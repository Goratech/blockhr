<?php
require_once __DIR__ . '/db.php';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'gif', 'webp'];

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    $errors = [
        UPLOAD_ERR_INI_SIZE => 'File exceeds server limit',
        UPLOAD_ERR_FORM_SIZE => 'File exceeds form limit',
        UPLOAD_ERR_PARTIAL => 'File partially uploaded',
        UPLOAD_ERR_NO_FILE => 'No file uploaded',
    ];
    $code = $_FILES['file']['error'] ?? UPLOAD_ERR_NO_FILE;
    jsonResponse(['error' => $errors[$code] ?? 'Upload failed'], 400);
}

$file = $_FILES['file'];
$employeeId = $_POST['employee_id'] ?? 'general';

if ($file['size'] > MAX_FILE_SIZE) {
    jsonResponse(['error' => 'File exceeds 10 MB limit'], 400);
}

$originalName = basename($file['name']);
$ext = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
if (!in_array($ext, ALLOWED_EXTENSIONS)) {
    jsonResponse(['error' => 'File type not allowed. Use PDF, DOC, DOCX, or image files.'], 400);
}

$safeName = preg_replace('/[^a-zA-Z0-9._-]/', '_', pathinfo($originalName, PATHINFO_FILENAME));
$storedName = sprintf('%s_%s.%s', date('YmdHis'), substr(md5(uniqid('', true)), 0, 8), $ext);

$uploadDir = __DIR__ . '/../uploads/employees/' . preg_replace('/[^a-zA-Z0-9-]/', '', $employeeId);
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$destPath = $uploadDir . '/' . $storedName;
if (!move_uploaded_file($file['tmp_name'], $destPath)) {
    jsonResponse(['error' => 'Failed to save file'], 500);
}

$relativePath = 'uploads/employees/' . preg_replace('/[^a-zA-Z0-9-]/', '', $employeeId) . '/' . $storedName;
$fileHash = hash_file('sha256', $destPath);

jsonResponse([
    'file_name' => $originalName,
    'stored_name' => $storedName,
    'file_path' => $relativePath,
    'url' => '/HR/' . $relativePath,
    'file_size' => (int)$file['size'],
    'mime_type' => mime_content_type($destPath) ?: $file['type'],
    'file_hash' => $fileHash,
], 201);
