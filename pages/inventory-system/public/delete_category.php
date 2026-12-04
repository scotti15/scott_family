
<?php
require_once '../config/db.php';

header('Content-Type: application/json');

$id = (int)($_POST['CategoryID'] ?? 0);

if ($id < 1) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid category ID'
    ]);
    exit;
}

try {
    $stmt = $pdo_scott_family->prepare("
        DELETE FROM categories
        WHERE CategoryID = ?
    ");

    $stmt->execute([$id]);

    if ($stmt->rowCount() === 0) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Category not found'
        ]);
        exit;
    }

    echo json_encode([
        'status' => 'success',
        'message' => 'Category deleted'
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => $e->getMessage()
    ]);
}
