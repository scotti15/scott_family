
<?php
require_once '../config/db.php';

header('Content-Type: application/json');

try {
    $data = $pdo_scott_family->query("
        SELECT CategoryID, CategoryName, is_food
        FROM categories
        ORDER BY CategoryName
    ")->fetchAll(PDO::FETCH_ASSOC);

    foreach ($data as &$r) {
        $r['actions'] = '
            <button class="btn btn-sm btn-warning edit-btn">Edit</button>
            <button class="btn btn-sm btn-danger delete-btn">Delete</button>
        ';
    }

    unset($r);

    echo json_encode(['data' => $data]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'data' => [],
        'error' => $e->getMessage()
    ]);
}
