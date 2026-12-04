
<?php
require_once '../config/db.php';

header('Content-Type: application/json');

$action = $_REQUEST['action'] ?? '';


// --------------------------------------------------
// HELPER: EMPTY VALUES BECOME NULL
// --------------------------------------------------
function nullableValue($value) {

    if ($value === null || trim((string)$value) === '') {
        return null;
    }

    return $value;
}


// --------------------------------------------------
// HELPER: VALIDATE CATEGORY
// --------------------------------------------------
function categoryExists($pdo, $categoryId) {

    $stmt = $pdo->prepare("
        SELECT CategoryID
        FROM categories
        WHERE CategoryID = ?
    ");

    $stmt->execute([$categoryId]);

    return (bool)$stmt->fetchColumn();
}


// --------------------------------------------------
// HELPER: VALIDATE LOCATION
// --------------------------------------------------
function locationExists($pdo, $locationId) {

    $stmt = $pdo->prepare("
        SELECT location_id
        FROM locations
        WHERE location_id = ?
    ");

    $stmt->execute([$locationId]);

    return (bool)$stmt->fetchColumn();
}


// --------------------------------------------------
// HELPER: VALIDATE ITEM INFORMATION
// --------------------------------------------------
function validateItem($pdo, $itemName, $categoryId, $locationId, &$message) {

    if ($itemName === '') {
        $message = 'Please enter an item name.';
        return false;
    }

    if ($categoryId < 1 || !categoryExists($pdo, $categoryId)) {
        $message = 'Please select a valid category.';
        return false;
    }

    if ($locationId < 1 || !locationExists($pdo, $locationId)) {
        $message = 'Please select a valid default location.';
        return false;
    }

    return true;
}


// --------------------------------------------------
// HELPER: VALIDATE REORDER POINT
// --------------------------------------------------
function validateReorderPoint($value, &$message) {

    if ($value === null || trim((string)$value) === '') {
        return true;
    }

    if (!is_numeric($value) || (float)$value < 0) {
        $message = 'Reorder point must be a number greater than or equal to zero, or left blank.';
        return false;
    }

    return true;
}


try {

    // --------------------------------------------------
    // LIST ITEMS
    // --------------------------------------------------
    if ($action === 'list') {

        $stmt = $pdo_scott_family->query("
            SELECT
                i.ItemID,
                i.ItemName,
                i.CategoryID,
                c.CategoryName,
                c.is_food,
                CASE
                    WHEN c.is_food = 1 THEN 'Yes'
                    ELSE 'No'
                END AS Food,
                i.ReorderPoint,
                i.DefaultLocationID,
                l.name AS LocationName
            FROM items i
            LEFT JOIN categories c
                ON i.CategoryID = c.CategoryID
            LEFT JOIN locations l
                ON i.DefaultLocationID = l.location_id
            ORDER BY i.ItemName
        ");

        $items = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($items as &$row) {

            $row['actions'] = '
                <button class="btn btn-sm btn-warning edit-btn">Edit</button>
                <button class="btn btn-sm btn-danger delete-btn">Delete</button>
            ';
        }

        unset($row);

        echo json_encode([
            'data' => $items
        ]);

        exit;
    }


    // --------------------------------------------------
    // ADD ITEM
    // --------------------------------------------------
    if ($action === 'add') {

        $itemName = trim($_POST['ItemName'] ?? '');
        $categoryId = (int)($_POST['CategoryID'] ?? 0);
        $locationId = (int)($_POST['DefaultLocationID'] ?? 0);
        $reorderPoint = nullableValue($_POST['ReorderPoint'] ?? null);

        $message = '';

        if (!validateItem(
            $pdo_scott_family,
            $itemName,
            $categoryId,
            $locationId,
            $message
        )) {
            echo json_encode([
                'success' => false,
                'message' => $message
            ]);
            exit;
        }

        if (!validateReorderPoint($reorderPoint, $message)) {
            echo json_encode([
                'success' => false,
                'message' => $message
            ]);
            exit;
        }

        // Check for duplicate item name
        $check = $pdo_scott_family->prepare("
            SELECT ItemID
            FROM items
            WHERE ItemName = ?
        ");

        $check->execute([$itemName]);

        if ($check->fetch()) {
            echo json_encode([
                'success' => false,
                'message' => 'An item with that name already exists.'
            ]);
            exit;
        }

        $stmt = $pdo_scott_family->prepare("
            INSERT INTO items (
                ItemName,
                CategoryID,
                ReorderPoint,
                DefaultLocationID
            )
            VALUES (?, ?, ?, ?)
        ");

        $ok = $stmt->execute([
            $itemName,
            $categoryId,
            $reorderPoint,
            $locationId
        ]);

        echo json_encode([
            'success' => $ok,
            'message' => $ok ? 'Item added successfully.' : 'Unable to add item.'
        ]);

        exit;
    }


    // --------------------------------------------------
    // EDIT ITEM
    // --------------------------------------------------
    if ($action === 'edit') {

        $itemId = (int)($_POST['ItemID'] ?? 0);
        $itemName = trim($_POST['ItemName'] ?? '');
        $categoryId = (int)($_POST['CategoryID'] ?? 0);
        $locationId = (int)($_POST['DefaultLocationID'] ?? 0);
        $reorderPoint = nullableValue($_POST['ReorderPoint'] ?? null);

        if ($itemId < 1) {
            echo json_encode([
                'success' => false,
                'message' => 'Invalid item ID.'
            ]);
            exit;
        }

        $message = '';

        if (!validateItem(
            $pdo_scott_family,
            $itemName,
            $categoryId,
            $locationId,
            $message
        )) {
            echo json_encode([
                'success' => false,
                'message' => $message
            ]);
            exit;
        }

        if (!validateReorderPoint($reorderPoint, $message)) {
            echo json_encode([
                'success' => false,
                'message' => $message
            ]);
            exit;
        }

        // Check for another item with the same name
        $check = $pdo_scott_family->prepare("
            SELECT ItemID
            FROM items
            WHERE ItemName = ?
              AND ItemID <> ?
        ");

        $check->execute([$itemName, $itemId]);

        if ($check->fetch()) {
            echo json_encode([
                'success' => false,
                'message' => 'Another item already uses that name.'
            ]);
            exit;
        }

        $stmt = $pdo_scott_family->prepare("
            UPDATE items
            SET
                ItemName = ?,
                CategoryID = ?,
                ReorderPoint = ?,
                DefaultLocationID = ?
            WHERE ItemID = ?
        ");

        $ok = $stmt->execute([
            $itemName,
            $categoryId,
            $reorderPoint,
            $locationId,
            $itemId
        ]);

        echo json_encode([
            'success' => $ok,
            'message' => $ok ? 'Item updated successfully.' : 'Unable to update item.'
        ]);

        exit;
    }


    // --------------------------------------------------
    // DELETE ITEM
    // --------------------------------------------------
    if ($action === 'delete') {

        $itemId = (int)($_POST['ItemID'] ?? 0);

        if ($itemId < 1) {
            echo json_encode([
                'success' => false,
                'message' => 'Invalid item ID.'
            ]);
            exit;
        }

        // Do not delete an item that has inventory records
        $check = $pdo_scott_family->prepare("
            SELECT COUNT(*)
            FROM inventory
            WHERE item_id = ?
        ");

        $check->execute([$itemId]);

        $inventoryCount = (int)$check->fetchColumn();

        if ($inventoryCount > 0) {
            echo json_encode([
                'success' => false,
                'message' => 'This item cannot be deleted because it has '
                    . $inventoryCount
                    . ' inventory record(s).'
            ]);
            exit;
        }

        $stmt = $pdo_scott_family->prepare("
            DELETE FROM items
            WHERE ItemID = ?
        ");

        $stmt->execute([$itemId]);

        if ($stmt->rowCount() === 0) {
            echo json_encode([
                'success' => false,
                'message' => 'Item not found.'
            ]);
            exit;
        }

        echo json_encode([
            'success' => true,
            'message' => 'Item deleted successfully.'
        ]);

        exit;
    }


    // --------------------------------------------------
    // INVALID ACTION
    // --------------------------------------------------
    echo json_encode([
        'success' => false,
        'message' => 'Invalid action.'
    ]);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
