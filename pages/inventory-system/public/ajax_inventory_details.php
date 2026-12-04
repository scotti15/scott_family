
<?php
require_once '../config/db.php';

header('Content-Type: application/json');

$action = $_REQUEST['action'] ?? '';

/**
 * Convert an empty form value to NULL.
 * Preserve numeric zero as a valid value.
 */
function nullableValue($value) {
    if ($value === null || trim((string)$value) === '') {
        return null;
    }

    return $value;
}

/**
 * Confirm that the selected catalogue item exists.
 */
function itemExists($pdo, $itemId) {
    $stmt = $pdo->prepare("
        SELECT ItemID
        FROM items
        WHERE ItemID = ?
    ");

    $stmt->execute([$itemId]);

    return (bool)$stmt->fetchColumn();
}

try {

    // --------------------------------------------------
    // LIST INVENTORY DETAILS
    // --------------------------------------------------
    if ($action === 'list') {

        $stmt = $pdo_scott_family->query("
            SELECT
                inv.id,
                inv.item_id,
                it.ItemName AS item_name,
                inv.description,
                cat.CategoryName AS category_name,
                inv.cost,
                inv.currentvalue,
                inv.brand,
                inv.serialnumber,
                inv.purchasedate
            FROM inventory inv
            INNER JOIN items it
                ON inv.item_id = it.ItemID
            LEFT JOIN categories cat
                ON it.CategoryID = cat.CategoryID
            ORDER BY inv.id DESC
        ");

        $items = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($items as &$row) {
            $row['actions'] = '
                <button class="btn btn-sm btn-warning edit-btn">Edit</button>
                <button class="btn btn-sm btn-danger delete-btn">Delete</button>
            ';
        }

        unset($row);

        echo json_encode(['data' => $items]);
        exit;
    }


    // --------------------------------------------------
    // ADD INVENTORY DETAILS
    // --------------------------------------------------
    if ($action === 'add') {

        $itemId = (int)($_POST['item_id'] ?? 0);

        if ($itemId < 1 || !itemExists($pdo_scott_family, $itemId)) {
            echo json_encode([
                'success' => false,
                'message' => 'Please select a valid catalogue item.'
            ]);
            exit;
        }

        $sql = "
            INSERT INTO inventory (
                item_id,
                description,
                cost,
                currentvalue,
                brand,
                serialnumber,
                purchasedate
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ";

        $stmt = $pdo_scott_family->prepare($sql);

        $ok = $stmt->execute([
            $itemId,
            nullableValue($_POST['description'] ?? null),
            nullableValue($_POST['cost'] ?? null),
            nullableValue($_POST['currentvalue'] ?? null),
            nullableValue($_POST['brand'] ?? null),
            nullableValue($_POST['serialnumber'] ?? null),
            nullableValue($_POST['purchasedate'] ?? null)
        ]);

        echo json_encode([
            'success' => $ok,
            'message' => $ok ? 'Inventory details added.' : 'Insert failed.'
        ]);
        exit;
    }


    // --------------------------------------------------
    // EDIT INVENTORY DETAILS
    // --------------------------------------------------
    if ($action === 'edit') {

        $id = (int)($_POST['id'] ?? 0);
        $itemId = (int)($_POST['item_id'] ?? 0);

        if ($id < 1) {
            echo json_encode([
                'success' => false,
                'message' => 'Invalid inventory record ID.'
            ]);
            exit;
        }

        if ($itemId < 1 || !itemExists($pdo_scott_family, $itemId)) {
            echo json_encode([
                'success' => false,
                'message' => 'Please select a valid catalogue item.'
            ]);
            exit;
        }

        $sql = "
            UPDATE inventory
            SET
                item_id = ?,
                description = ?,
                cost = ?,
                currentvalue = ?,
                brand = ?,
                serialnumber = ?,
                purchasedate = ?
            WHERE id = ?
        ";

        $stmt = $pdo_scott_family->prepare($sql);

        $ok = $stmt->execute([
            $itemId,
            nullableValue($_POST['description'] ?? null),
            nullableValue($_POST['cost'] ?? null),
            nullableValue($_POST['currentvalue'] ?? null),
            nullableValue($_POST['brand'] ?? null),
            nullableValue($_POST['serialnumber'] ?? null),
            nullableValue($_POST['purchasedate'] ?? null),
            $id
        ]);

        echo json_encode([
            'success' => $ok,
            'message' => $ok ? 'Inventory details updated.' : 'Update failed.'
        ]);
        exit;
    }


    // --------------------------------------------------
    // DELETE INVENTORY RECORD
    // --------------------------------------------------
    if ($action === 'delete') {

        $id = (int)($_POST['id'] ?? 0);

        if ($id < 1) {
            echo json_encode([
                'success' => false,
                'message' => 'Invalid inventory record ID.'
            ]);
            exit;
        }

        $stmt = $pdo_scott_family->prepare("
            DELETE FROM inventory
            WHERE id = ?
        ");

        $ok = $stmt->execute([$id]);

        echo json_encode([
            'success' => $ok,
            'message' => $ok ? 'Inventory record deleted.' : 'Delete failed.'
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
