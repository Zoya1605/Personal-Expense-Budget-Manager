<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$dataDir = __DIR__ . '/data';
$dataFile = $dataDir . '/expenses.json';

if (!is_dir($dataDir)) {
    mkdir($dataDir, 0755, true);
}

if (!file_exists($dataFile)) {
    $initialData = [
        'budget' => 25000,
        'expenses' => []
    ];
    file_put_contents($dataFile, json_encode($initialData, JSON_PRETTY_PRINT));
}

function readStore(string $file): array {
    $raw = file_get_contents($file);
    $decoded = json_decode($raw ?: '', true);
    if (!is_array($decoded)) {
        return ['budget' => 25000, 'expenses' => []];
    }
    $decoded['budget'] = isset($decoded['budget']) ? (float)$decoded['budget'] : 25000.0;
    $decoded['expenses'] = isset($decoded['expenses']) && is_array($decoded['expenses']) ? $decoded['expenses'] : [];
    return $decoded;
}

function writeStore(string $file, array $store): bool {
    return file_put_contents($file, json_encode($store, JSON_PRETTY_PRINT), LOCK_EX) !== false;
}

function respond(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

function sanitizeText(?string $value, int $maxLen = 120): string {
    $clean = trim(strip_tags((string)$value));
    return mb_substr($clean, 0, $maxLen);
}

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';
$store = readStore($dataFile);

// GET: Fetch monthly budget and all expense records
if ($method === 'GET') {
    respond(200, [
        'status' => 'success',
        'budget' => $store['budget'],
        'expenses' => $store['expenses']
    ]);
}

$input = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($input)) {
    $input = $_POST;
}

// POST: Update budget OR create a new expense
if ($method === 'POST') {
    if ($action === 'budget') {
        $newBudget = isset($input['budget']) ? (float)$input['budget'] : 0;
        if ($newBudget < 100) {
            respond(422, ['status' => 'error', 'message' => 'Monthly budget must be at least ₹100.']);
        }
        $store['budget'] = round($newBudget, 2);
        writeStore($dataFile, $store);
        respond(200, ['status' => 'success', 'budget' => $store['budget']]);
    }

    $title = sanitizeText($input['title'] ?? '', 80);
    $amount = isset($input['amount']) ? (float)$input['amount'] : 0;
    $date = sanitizeText($input['date'] ?? '', 20);
    $category = sanitizeText($input['category'] ?? '', 40);
    $paymentMode = sanitizeText($input['paymentMode'] ?? 'UPI', 30);
    $notes = sanitizeText($input['notes'] ?? '', 120);

    if ($title === '' || $amount <= 0 || $date === '' || $category === '') {
        respond(422, ['status' => 'error', 'message' => 'Title, positive amount, date, and category are required.']);
    }

    $expense = [
        'id' => uniqid('exp_', true),
        'title' => $title,
        'amount' => round($amount, 2),
        'date' => $date,
        'category' => $category,
        'paymentMode' => $paymentMode ?: 'UPI',
        'notes' => $notes
    ];

    array_unshift($store['expenses'], $expense);
    writeStore($dataFile, $store);

    respond(201, ['status' => 'success', 'expense' => $expense]);
}

// PUT: Update an existing expense
if ($method === 'PUT') {
    $id = sanitizeText($input['id'] ?? ($_GET['id'] ?? ''), 60);
    if ($id === '') {
        respond(400, ['status' => 'error', 'message' => 'Expense ID is required for update.']);
    }

    $title = sanitizeText($input['title'] ?? '', 80);
    $amount = isset($input['amount']) ? (float)$input['amount'] : 0;
    $date = sanitizeText($input['date'] ?? '', 20);
    $category = sanitizeText($input['category'] ?? '', 40);
    $paymentMode = sanitizeText($input['paymentMode'] ?? 'UPI', 30);
    $notes = sanitizeText($input['notes'] ?? '', 120);

    if ($title === '' || $amount <= 0 || $date === '' || $category === '') {
        respond(422, ['status' => 'error', 'message' => 'All required fields must be valid.']);
    }

    $updated = false;
    foreach ($store['expenses'] as &$item) {
        if ($item['id'] === $id) {
            $item['title'] = $title;
            $item['amount'] = round($amount, 2);
            $item['date'] = $date;
            $item['category'] = $category;
            $item['paymentMode'] = $paymentMode ?: 'UPI';
            $item['notes'] = $notes;
            $updated = true;
            break;
        }
    }
    unset($item);

    if (!$updated) {
        respond(404, ['status' => 'error', 'message' => 'Expense record not found.']);
    }

    writeStore($dataFile, $store);
    respond(200, ['status' => 'success', 'message' => 'Expense updated successfully.']);
}

// DELETE: Remove an expense by ID
if ($method === 'DELETE') {
    $id = sanitizeText($_GET['id'] ?? ($input['id'] ?? ''), 60);
    if ($id === '') {
        respond(400, ['status' => 'error', 'message' => 'Expense ID is required.']);
    }

    $originalCount = count($store['expenses']);
    $store['expenses'] = array_values(array_filter(
        $store['expenses'],
        fn(array $item): bool => $item['id'] !== $id
    ));

    if (count($store['expenses']) === $originalCount) {
        respond(404, ['status' => 'error', 'message' => 'Expense record not found.']);
    }

    writeStore($dataFile, $store);
    respond(200, ['status' => 'success', 'message' => 'Expense deleted successfully.']);
}

respond(405, ['status' => 'error', 'message' => 'HTTP method not allowed.']);
