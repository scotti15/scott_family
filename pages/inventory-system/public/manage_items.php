
<?php
require_once '../config/db.php';

include '../../../includes/header.php';
include '../includes/header.php';

// --------------------------------------------------
// FETCH CATEGORIES
// --------------------------------------------------
$categories = $pdo_scott_family->query("
    SELECT CategoryID, CategoryName, is_food
    FROM categories
    ORDER BY CategoryName
")->fetchAll(PDO::FETCH_ASSOC);


// --------------------------------------------------
// FETCH LOCATIONS
// --------------------------------------------------
$locations = $pdo_scott_family->query("
    SELECT location_id, name, parent_id, active, display_order
    FROM locations
    ORDER BY display_order, name
")->fetchAll(PDO::FETCH_ASSOC);


// Build a location hierarchy for the dropdown
$locationChildren = [];

foreach ($locations as $location) {
    $parentKey = empty($location['parent_id'])
        ? 'root'
        : (string)$location['parent_id'];

    if (!isset($locationChildren[$parentKey])) {
        $locationChildren[$parentKey] = [];
    }

    $locationChildren[$parentKey][] = $location;
}


// Render location options recursively
function renderLocationOptions($children, $parentKey, $level, &$visited) {

    if (!isset($children[$parentKey])) {
        return;
    }

    foreach ($children[$parentKey] as $location) {

        $id = (string)$location['location_id'];

        if (isset($visited[$id])) {
            continue;
        }

        $visited[$id] = true;

        $inactive = isset($location['active']) && (int)$location['active'] === 0;
        $label = str_repeat('— ', $level) . $location['name'];

        if ($inactive) {
            $label .= ' (inactive)';
        }

        echo '<option value="' . (int)$location['location_id'] . '">'
            . htmlspecialchars($label, ENT_QUOTES, 'UTF-8')
            . '</option>';

        renderLocationOptions($children, $id, $level + 1, $visited);
    }
}


// Render all locations, including any orphaned entries
function renderAllLocationOptions($children) {

    $visited = [];

    renderLocationOptions($children, 'root', 0, $visited);

    // Include any locations not reached from the root
    foreach ($children as $parentKey => $group) {

        foreach ($group as $location) {

            $id = (string)$location['location_id'];

            if (!isset($visited[$id])) {

                $visited[$id] = true;

                $inactive = isset($location['active']) && (int)$location['active'] === 0;
                $label = $location['name'];

                if ($inactive) {
                    $label .= ' (inactive)';
                }

                echo '<option value="' . (int)$location['location_id'] . '">'
                    . htmlspecialchars($label, ENT_QUOTES, 'UTF-8')
                    . '</option>';

                renderLocationOptions($children, $id, 1, $visited);
            }
        }
    }
}
?>

<div class="container-fluid mt-4">

    <h2>Manage Items</h2>

    <!-- Add New Item Form -->
    <table class="table table-bordered">
        <thead class="table-dark">
            <tr>
                <th>Item Name</th>
                <th>Category</th>
                <th>Food</th>
                <th>Reorder Point</th>
                <th>Default Location</th>
                <th>Action</th>
            </tr>
        </thead>

        <tbody>
            <tr>
                <td>
                    <input id="item_name" class="form-control">
                </td>

                <td>
                    <select id="category_id" class="form-select">
                        <option value="">-- Select Category --</option>

                        <?php foreach ($categories as $category): ?>
                            <option
                                value="<?= (int)$category['CategoryID'] ?>"
                                data-is-food="<?= (int)$category['is_food'] ?>"
                            >
                                <?= htmlspecialchars($category['CategoryName'], ENT_QUOTES, 'UTF-8') ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                </td>

                <td>
                <div class="form-check mt-2">
    <input type="checkbox" id="food" class="form-check-input" disabled>
    <label class="form-check-label" for="food">Food</label>
</div>
                </td>

                <td>
                    <input
                        id="reorder_point"
                        type="number"
                        min="0"
                        step="0.01"
                        class="form-control"
                        placeholder="Optional"
                    >
                </td>

                <td>
                    <select id="default_location_id" class="form-select">
                        <option value="">-- Select Location --</option>
                        <?php renderAllLocationOptions($locationChildren); ?>
                    </select>
                </td>

                <td>
                    <button id="addItemBtn" class="btn btn-primary">Add</button>
                </td>
            </tr>
        </tbody>
    </table>


    <!-- Items Table -->
    <table id="itemsTable" class="table table-striped table-bordered" style="width:100%">
        <thead class="table-dark">
            <tr>
                <th>Item Name</th>
                <th>Category</th>
                <th>Food</th>
                <th>Reorder Point</th>
                <th>Default Location</th>
                <th>Actions</th>
            </tr>
        </thead>
    </table>

</div>


<!-- Edit Item Modal -->
<div class="modal fade" id="editModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg">
        <div class="modal-content">

            <div class="modal-header">
                <h5 class="modal-title">Edit Item</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>

            <div class="modal-body">

                <input type="hidden" id="edit_id">

                <div class="mb-3">
                    <label for="edit_item_name">Item Name</label>
                    <input id="edit_item_name" class="form-control">
                </div>

                <div class="mb-3">
                    <label for="edit_category_id">Category</label>
                    <select id="edit_category_id" class="form-select">
                        <option value="">-- Select Category --</option>

                        <?php foreach ($categories as $category): ?>
                            <option
                                value="<?= (int)$category['CategoryID'] ?>"
                                data-is-food="<?= (int)$category['is_food'] ?>"
                            >
                                <?= htmlspecialchars($category['CategoryName'], ENT_QUOTES, 'UTF-8') ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                </div>

                <div class="mb-3">
                    <label for="edit_is_food">Food</label>
                    <input id="edit_is_food" class="form-control" readonly>
                </div>

                <div class="mb-3">
                    <label for="edit_reorder_point">Reorder Point</label>
                    <input
                        id="edit_reorder_point"
                        type="number"
                        min="0"
                        step="0.01"
                        class="form-control"
                        placeholder="Leave blank for no reorder point"
                    >
                </div>

                <div class="mb-3">
                    <label for="edit_default_location_id">Default Location</label>
                    <select id="edit_default_location_id" class="form-select">
                        <option value="">-- Select Location --</option>
                        <?php renderAllLocationOptions($locationChildren); ?>
                    </select>
                </div>

            </div>

            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                    Cancel
                </button>

                <button type="button" id="saveEditBtn" class="btn btn-primary">
                    Save
                </button>
            </div>

        </div>
    </div>
</div>


<link rel="stylesheet" href="https://cdn.datatables.net/1.13.6/css/jquery.dataTables.min.css">

<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
<script src="https://cdn.datatables.net/1.13.6/js/jquery.dataTables.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>


<script>

// Display whether the selected category is a food category
function updateFoodDisplay(selectId, inputId) {

    const selected = $(selectId).find(':selected');
    const isFood = selected.data('is-food');

    if (isFood === undefined) {
        $(inputId).val('');
    } else {
        $(inputId).val(Number(isFood) === 1 ? 'Yes' : 'No');
    }
}


$(function () {

    // Bootstrap 5 modal
    const editModal = new bootstrap.Modal(
        document.getElementById('editModal')
    );


    // Update Food display when category changes
    $('#category_id').on('change', function () {
        updateFoodDisplay('#category_id', '#is_food');
    });

    $('#edit_category_id').on('change', function () {
        updateFoodDisplay('#edit_category_id', '#edit_is_food');
    });


    // --------------------------------------------------
    // DATATABLE
    // --------------------------------------------------
    const table = $('#itemsTable').DataTable({

        ajax: 'ajax_manage_items.php?action=list',

        columns: [
            { data: 'ItemName', render: $.fn.dataTable.render.text() },
            { data: 'CategoryName', defaultContent: '', render: $.fn.dataTable.render.text() },
            { data: 'Food' },
            { data: 'ReorderPoint', defaultContent: '' },
            { data: 'LocationName', defaultContent: '', render: $.fn.dataTable.render.text() },
            {
                data: 'actions',
                orderable: false,
                searchable: false
            }
        ],

        scrollX: true
    });


    // --------------------------------------------------
    // ADD ITEM
    // --------------------------------------------------
    $('#addItemBtn').click(function () {

        const data = {
            action: 'add',
            ItemName: $('#item_name').val().trim(),
            CategoryID: $('#category_id').val(),
            ReorderPoint: $('#reorder_point').val(),
            DefaultLocationID: $('#default_location_id').val()
        };

        if (!data.ItemName) {
            alert('Please enter an item name.');
            return;
        }

        if (!data.CategoryID) {
            alert('Please select a category.');
            return;
        }

        if (!data.DefaultLocationID) {
            alert('Please select a default location.');
            return;
        }

        $.post('ajax_manage_items.php', data, function (resp) {

            if (resp.success) {

                table.ajax.reload();

                $('#item_name').val('');
                $('#category_id').val('').trigger('change');
                $('#reorder_point').val('');
                $('#default_location_id').val('');

            } else {
                alert(resp.message || 'Unable to add item.');
            }

        }, 'json').fail(function (xhr) {
            console.error('Add item error:', xhr.responseText);
            alert('An error occurred while adding the item.');
        });

    });


    // --------------------------------------------------
    // OPEN EDIT MODAL
    // --------------------------------------------------
    $('#itemsTable').on('click', '.edit-btn', function () {

        const row = table.row($(this).closest('tr')).data();

        $('#edit_id').val(row.ItemID);
        $('#edit_item_name').val(row.ItemName);
        $('#edit_category_id').val(row.CategoryID).trigger('change');
        $('#edit_reorder_point').val(row.ReorderPoint);
        $('#edit_default_location_id').val(row.DefaultLocationID);

        editModal.show();
    });


    // --------------------------------------------------
    // SAVE EDIT
    // --------------------------------------------------
    $('#saveEditBtn').click(function () {

        const data = {
            action: 'edit',
            ItemID: $('#edit_id').val(),
            ItemName: $('#edit_item_name').val().trim(),
            CategoryID: $('#edit_category_id').val(),
            ReorderPoint: $('#edit_reorder_point').val(),
            DefaultLocationID: $('#edit_default_location_id').val()
        };

        if (!data.ItemName) {
            alert('Please enter an item name.');
            return;
        }

        if (!data.CategoryID) {
            alert('Please select a category.');
            return;
        }

        if (!data.DefaultLocationID) {
            alert('Please select a default location.');
            return;
        }

        $.post('ajax_manage_items.php', data, function (resp) {

            if (resp.success) {
                editModal.hide();
                table.ajax.reload();
            } else {
                alert(resp.message || 'Unable to update item.');
            }

        }, 'json').fail(function (xhr) {
            console.error('Edit item error:', xhr.responseText);
            alert('An error occurred while updating the item.');
        });

    });


    // --------------------------------------------------
    // DELETE ITEM
    // --------------------------------------------------
    $('#itemsTable').on('click', '.delete-btn', function () {

        if (!confirm('Delete this catalogue item?')) {
            return;
        }

        const row = table.row($(this).closest('tr')).data();

        $.post('ajax_manage_items.php', {
            action: 'delete',
            ItemID: row.ItemID
        }, function (resp) {

            if (resp.success) {
                table.ajax.reload();
            } else {
                alert(resp.message || 'Unable to delete item.');
            }

        }, 'json').fail(function (xhr) {
            console.error('Delete item error:', xhr.responseText);
            alert('An error occurred while deleting the item.');
        });

    });

});

</script>
</div>
