
<?php
require_once '../config/db.php';

header('Content-Type: application/json');

$name = trim($_POST['CategoryName'] ?? '');
$is_food = isset($_POST['is_food']) ? (int)$_POST['is_food'] : 0;

if ($name === '') {
    echo json_encode([
        'status' => 'error',
        'message' => 'Category name required'
    ]);
    exit;
}

if (!in_array($is_food, [0, 1], true)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid food category value'
    ]);
    exit;
}

try {
    // Check for duplicate category name
    $check = $pdo_scott_family->prepare("
        SELECT CategoryID
        FROM categories
        WHERE CategoryName = ?
    ");
    $check->execute([$name]);

    if ($check->fetch()) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Category already exists'
        ]);
        exit;
    }

    // Insert category
    $stmt = $pdo_scott_family->prepare("
        INSERT INTO categories (CategoryName, is_food)
        VALUES (?, ?)
    ");

    $stmt->execute([$name, $is_food]);

    echo json_encode([
        'status' => 'success',
        'message' => 'Category added'
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => $e->getMessage()
    ]);
}
