
<?php
require_once '../config/db.php';

header('Content-Type: application/json');

$id = (int)($_POST['CategoryID'] ?? 0);
$name = trim($_POST['CategoryName'] ?? '');
$is_food = isset($_POST['is_food']) ? (int)$_POST['is_food'] : 0;

if ($id < 1 || $name === '') {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid category information'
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
    // Check whether another category already uses this name
    $check = $pdo_scott_family->prepare("
        SELECT CategoryID
        FROM categories
        WHERE CategoryName = ?
          AND CategoryID != ?
    ");
    $check->execute([$name, $id]);

    if ($check->fetch()) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Another category already uses that name'
        ]);
        exit;
    }

    // Update category
    $stmt = $pdo_scott_family->prepare("
        UPDATE categories
        SET CategoryName = ?, is_food = ?
        WHERE CategoryID = ?
    ");

    $stmt->execute([$name, $is_food, $id]);

    echo json_encode([
        'status' => 'success',
        'message' => 'Category updated'
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => $e->getMessage()
    ]);
}
