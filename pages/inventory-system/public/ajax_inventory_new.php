
<?php
require_once '../config/db.php';

header('Content-Type: application/json');

$action = $_POST['action'] ?? '';

switch ($action) {

        // --------------------------------------------------
    // LIST INVENTORY
    // --------------------------------------------------
    case 'list':

        $stmt = $pdo_scott_family->query("
            WITH RECURSIVE location_tree AS (
                SELECT
                    location_id,
                    name,
                    parent_id,
                    name AS full_path
                FROM locations
                WHERE parent_id IS NULL

                UNION ALL

                SELECT
                    l.location_id,
                    l.name,
                    l.parent_id,
                    CONCAT(lt.full_path, ' → ', l.name) AS full_path
                FROM locations l
                INNER JOIN location_tree lt
                    ON l.parent_id = lt.location_id
            )

            SELECT
                inv.id,
                CONCAT(
                    i.ItemName,
                    CASE
                        WHEN inv.description IS NOT NULL
                             AND TRIM(inv.description) <> ''
                        THEN CONCAT(' — ', inv.description)
                        ELSE ''
                    END
                ) AS item_name,
                lt.full_path AS location_name,
                inv.quantity,
                inv.entry_date,
                inv.expiry_date,
                inv.item_id,
                inv.location_id,
                inv.description

            FROM inventory inv

            LEFT JOIN items i
                ON inv.item_id = i.ItemID

            LEFT JOIN location_tree lt
                ON inv.location_id = lt.location_id

            ORDER BY inv.id DESC
        ");

        echo json_encode([
            'success' => true,
            'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)
        ]);

        break;

        // EDIT INVENTORY
case 'edit':
    $stmt = $pdo_scott_family->prepare("
        UPDATE inventory
        SET
            quantity = ?,
            expiry_date = ?,
            location_id = ?
        WHERE id = ?
    ");

    $ok = $stmt->execute([
        (int)$_POST['quantity'],
        !empty($_POST['expiry_date']) ? $_POST['expiry_date'] : null,
        (int)$_POST['location_id'],
        (int)$_POST['id']
    ]);

    echo json_encode(['success' => $ok]);
    break;

// DELETE INVENTORY
case 'delete':
    $stmt = $pdo_scott_family->prepare("
        DELETE FROM inventory WHERE id = ?
    ");

    $ok = $stmt->execute([(int)$_POST['id']]);

    echo json_encode(['success' => $ok]);
    break;

    
    // MOVE INVENTORY
case 'move':
    $id              = (int)$_POST['id'];
    $new_location_id = (int)$_POST['location_id'];
    $move_qty        = (int)$_POST['move_quantity'];

    if ($move_qty <= 0) {
        echo json_encode(['success' => false, 'message' => 'Invalid quantity']);
        exit;
    }

    $pdo_scott_family->beginTransaction();

    try {
        // Lock source row
        $stmt = $pdo_scott_family->prepare("
            SELECT * FROM inventory WHERE id = ? FOR UPDATE
        ");
        $stmt->execute([$id]);
        $orig = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$orig) {
            throw new Exception('Original inventory not found');
        }

        if ($move_qty > (int)$orig['quantity']) {
            throw new Exception('Not enough quantity to move');
        }

        // Same destination: nothing to do
        if ((int)$orig['location_id'] === $new_location_id) {
            $pdo_scott_family->rollBack();
            echo json_encode(['success' => true, 'message' => 'No change (same destination)']);
            exit;
        }

        // Find matching destination record with same item,
        // description, location and expiry date.
        $expiry = $orig['expiry_date'];

        if ($expiry === null || $expiry === '' ||
            $expiry === '0000-00-00' ||
            $expiry === '0000-00-00 00:00:00') {

            $stmt = $pdo_scott_family->prepare("
                SELECT id FROM inventory
                WHERE item_id = ?
                  AND (description <=> ?)
                  AND location_id = ?
                  AND expiry_date IS NULL
                FOR UPDATE
            ");
            $stmt->execute([
                $orig['item_id'],
                $orig['description'],
                $new_location_id
            ]);

        } else {
            $stmt = $pdo_scott_family->prepare("
                SELECT id FROM inventory
                WHERE item_id = ?
                  AND (description <=> ?)
                  AND location_id = ?
                  AND expiry_date = ?
                FOR UPDATE
            ");
            $stmt->execute([
                $orig['item_id'],
                $orig['description'],
                $new_location_id,
                $expiry
            ]);
        }

        $dest = $stmt->fetch(PDO::FETCH_ASSOC);

        // Reduce source quantity
        $stmt = $pdo_scott_family->prepare("
            UPDATE inventory SET quantity = quantity - ? WHERE id = ?
        ");
        $stmt->execute([$move_qty, $id]);

        if ($dest) {
            // Merge into existing destination record
            $stmt = $pdo_scott_family->prepare("
                UPDATE inventory SET quantity = quantity + ? WHERE id = ?
            ");
            $stmt->execute([$move_qty, $dest['id']]);

        } else {
            // Create destination record
            $stmt = $pdo_scott_family->prepare("
                INSERT INTO inventory
                    (item_id, description, location_id, quantity, entry_date, expiry_date)
                VALUES (?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $orig['item_id'],
                $orig['description'],
                $new_location_id,
                $move_qty,
                $orig['entry_date'],
                ($expiry === null || $expiry === '' ||
                 $expiry === '0000-00-00' ||
                 $expiry === '0000-00-00 00:00:00') ? null : $expiry
            ]);
        }

        // Delete source if quantity reaches zero
        $stmt = $pdo_scott_family->prepare("
            DELETE FROM inventory WHERE id = ? AND quantity <= 0
        ");
        $stmt->execute([$id]);

        $pdo_scott_family->commit();

        echo json_encode(['success' => true]);

    } catch (Exception $e) {
        $pdo_scott_family->rollBack();
        echo json_encode([
            'success' => false,
            'message' => $e->getMessage()
        ]);
    }
    break;
        // --------------------------------------------------
    // ADD ITEM TO INVENTORY
    // --------------------------------------------------
    case 'add':

        $stmt = $pdo_scott_family->prepare("
            INSERT INTO inventory
                (item_id, description, location_id, quantity, entry_date, expiry_date)
            VALUES
                (?, ?, ?, ?, ?, ?)
        ");

        $ok = $stmt->execute([
            (int)$_POST['item_id'],
            !empty($_POST['description']) ? trim($_POST['description']) : null,
            (int)$_POST['location_id'],
            (int)$_POST['quantity'],
            !empty($_POST['entry_date']) ? $_POST['entry_date'] : null,
            !empty($_POST['expiry_date']) ? $_POST['expiry_date'] : null
        ]);

        echo json_encode([
            'success' => $ok
        ]);

        break;
    // --------------------------------------------------
    // GET ITEMS
    // --------------------------------------------------
    case 'get_items':

        $stmt = $pdo_scott_family->query("
            SELECT
                i.ItemID AS item_id,
                i.ItemName AS item_name,
                inv.description
            FROM items i
            LEFT JOIN inventory inv
                ON inv.item_id = i.ItemID
            ORDER BY i.ItemName, inv.description
        ");

        echo json_encode([
            'success' => true,
            'items' => $stmt->fetchAll(PDO::FETCH_ASSOC)
        ]);

        break;


    // --------------------------------------------------
    // GET LOCATIONS
    // Return active locations with their full hierarchy.
    // --------------------------------------------------
    case 'get_locations':

        $stmt = $pdo_scott_family->query("
            WITH RECURSIVE location_tree AS (
                SELECT
                    location_id,
                    name,
                    parent_id,
                    name AS full_path
                FROM locations
                WHERE parent_id IS NULL
                  AND active = 1

                UNION ALL

                SELECT
                    l.location_id,
                    l.name,
                    l.parent_id,
                    CONCAT(lt.full_path, ' → ', l.name) AS full_path
                FROM locations l
                INNER JOIN location_tree lt
                    ON l.parent_id = lt.location_id
                WHERE l.active = 1
            )
            SELECT
                location_id,
                name,
                parent_id,
                full_path
            FROM location_tree
            ORDER BY full_path
        ");

        echo json_encode([
            'success' => true,
            'locations' => $stmt->fetchAll(PDO::FETCH_ASSOC)
        ]);

        break;


    // --------------------------------------------------
    // INVALID ACTION
    // --------------------------------------------------
    default:

        echo json_encode([
            'success' => false,
            'message' => 'Invalid action'
        ]);

        break;
}
