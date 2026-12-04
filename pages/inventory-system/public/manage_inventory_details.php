
<?php
require_once '../config/db.php';

include '../../../includes/header.php';
include '../includes/header.php';

// Fetch catalogue items and their categories
$stmt = $pdo_scott_family->query("
    SELECT
        i.ItemID,
        i.ItemName,
        c.CategoryName
    FROM items i
    LEFT JOIN categories c
        ON i.CategoryID = c.CategoryID
    ORDER BY i.ItemName
");

$items = $stmt->fetchAll(PDO::FETCH_ASSOC);
?>

<div class="container-fluid mt-4">
    <h2>Manage Inventory Details</h2>

    <!-- Add Inventory Details Form -->
    <table class="table table-bordered">
        <thead class="table-dark">
            <tr>
                <th>Item</th>
                <th>Description</th>
                <th>Cost</th>
                <th>Current Value</th>
                <th>Brand</th>
                <th>Serial Number</th>
                <th>Purchase Date</th>
                <th>Action</th>
            </tr>
        </thead>

        <tbody>
            <tr>
                <td>
                    <select id="item_id" class="form-select">
                        <option value="">-- Select Item --</option>
                        <?php foreach ($items as $item): ?>
                            <option
                                value="<?= (int)$item['ItemID'] ?>"
                                data-category="<?= htmlspecialchars($item['CategoryName'] ?? '', ENT_QUOTES, 'UTF-8') ?>"
                            >
                                <?= htmlspecialchars($item['ItemName'], ENT_QUOTES, 'UTF-8') ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                </td>

                <td>
                    <input id="description" class="form-control">
                </td>


                <td>
                    <input id="cost" type="number" step="0.01" class="form-control">
                </td>

                <td>
                    <input id="currentvalue" type="number" step="0.01" class="form-control">
                </td>

                <td>
                    <input id="brand" class="form-control">
                </td>

                <td>
                    <input id="serialnumber" class="form-control">
                </td>

                <td>
                    <input id="purchasedate" type="date" class="form-control">
                </td>

                <td>
                    <button id="addItemBtn" class="btn btn-primary">Add</button>
                </td>
            </tr>
        </tbody>
    </table>

    <!-- Inventory Details Table -->
    <table id="itemsTable" class="table table-striped table-bordered" style="width:100%">
        <thead class="table-dark">
            <tr>
                <th>ID</th>
                <th>Item</th>
                <th>Description</th>
                <th>Category</th>
                <th>Cost</th>
                <th>Current Value</th>
                <th>Brand</th>
                <th>Serial Number</th>
                <th>Purchase Date</th>
                <th>Age</th>
                <th>Actions</th>
            </tr>
        </thead>
    </table>
</div>

<!-- Edit Modal -->
<div class="modal fade" id="editModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg">
        <div class="modal-content">

            <div class="modal-header">
                <h5 class="modal-title">Edit Inventory Details</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>

            <div class="modal-body">

                <input type="hidden" id="edit_id">

                <div class="mb-2">
                    <label for="edit_item_id">Item</label>
                    <select id="edit_item_id" class="form-select">
                        <option value="">-- Select Item --</option>
                        <?php foreach ($items as $item): ?>
                            <option
                                value="<?= (int)$item['ItemID'] ?>"
                                data-category="<?= htmlspecialchars($item['CategoryName'] ?? '', ENT_QUOTES, 'UTF-8') ?>"
                            >
                                <?= htmlspecialchars($item['ItemName'], ENT_QUOTES, 'UTF-8') ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                </div>

                <div class="mb-2">
                    <label for="edit_description">Description</label>
                    <textarea id="edit_description" class="form-control"></textarea>
                </div>

                <div class="mb-2">
                    <label for="edit_cost">Cost</label>
                    <input id="edit_cost" type="number" step="0.01" class="form-control">
                </div>

                <div class="mb-2">
                    <label for="edit_currentvalue">Current Value</label>
                    <input id="edit_currentvalue" type="number" step="0.01" class="form-control">
                </div>

                <div class="mb-2">
                    <label for="edit_brand">Brand</label>
                    <input id="edit_brand" class="form-control">
                </div>

                <div class="mb-2">
                    <label for="edit_serialnumber">Serial Number</label>
                    <input id="edit_serialnumber" class="form-control">
                </div>

                <div class="mb-2">
                    <label for="edit_purchasedate">Purchase Date</label>
                    <input id="edit_purchasedate" type="date" class="form-control">
                </div>

                <div class="mb-2">
                    <label for="edit_age">Age</label>
                    <input id="edit_age" class="form-control" readonly>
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
// Calculate the age of an inventory record from its purchase date
function calculateAge(purchaseDate) {
    if (!purchaseDate) return '';

    const start = new Date(purchaseDate + 'T00:00:00');
    if (isNaN(start.getTime())) return '';

    const now = new Date();

    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    let days = now.getDate() - start.getDate();

    if (days < 0) {
        months--;
        days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    }

    if (months < 0) {
        years--;
        months += 12;
    }

    return `${years} years, ${months} months, ${days} days`;
}

// Get the category belonging to the selected catalogue item
function updateCategory(selectId, categoryInputId) {
    const selected = $(selectId).find(':selected');
    $(categoryInputId).val(selected.data('category') || '');
}

$(function () {

    // Bootstrap 5 modal instance
    const editModalElement = document.getElementById('editModal');
    const editModal = new bootstrap.Modal(editModalElement);

    // Update category when an item is selected
    $('#item_id').on('change', function () {
        updateCategory('#item_id', '#category_name');
    });

    $('#edit_item_id').on('change', function () {
        updateCategory('#edit_item_id', '#edit_category_name');
    });

    // Inventory Details DataTable
    const table = $('#itemsTable').DataTable({
        ajax: 'ajax_inventory_details.php?action=list',

        columns: [
            { data: 'id' },
            { data: 'item_name' },
            { data: 'description', defaultContent: '' },
            { data: 'category_name', defaultContent: '' },
            { data: 'cost', defaultContent: '' },
            { data: 'currentvalue', defaultContent: '' },
            { data: 'brand', defaultContent: '' },
            { data: 'serialnumber', defaultContent: '' },
            { data: 'purchasedate', defaultContent: '' },
            {
                data: null,
                render: function (data, type, row) {
                    return calculateAge(row.purchasedate);
                }
            },
            {
                data: 'actions',
                orderable: false,
                searchable: false
            }
        ],

        columnDefs: [
            { targets: 10, width: '120px' }
        ],

        scrollX: true
    });

    // Add a new inventory details record
    $('#addItemBtn').click(function () {

        const data = {
            action: 'add',
            item_id: $('#item_id').val(),
            description: $('#description').val(),
            cost: $('#cost').val(),
            currentvalue: $('#currentvalue').val(),
            brand: $('#brand').val(),
            serialnumber: $('#serialnumber').val(),
            purchasedate: $('#purchasedate').val()
        };

        if (!data.item_id) {
            alert('Please select an item.');
            return;
        }

        $.post('ajax_inventory_details.php', data, function (resp) {

            if (resp.success) {
                table.ajax.reload();

                $('#item_id').val('').trigger('change');
                $('#description, #cost, #currentvalue, #brand, #serialnumber, #purchasedate').val('');

            } else {
                alert(resp.message || 'Unable to add inventory details.');
            }

        }, 'json').fail(function (xhr) {
            console.error('Add error:', xhr.responseText);
            alert('An error occurred while adding the inventory details.');
        });
    });

    // Open the Edit modal
    $('#itemsTable').on('click', '.edit-btn', function () {

        const row = table.row($(this).closest('tr')).data();

        $('#edit_id').val(row.id);
        $('#edit_item_id').val(row.item_id).trigger('change');
        $('#edit_description').val(row.description);
        $('#edit_cost').val(row.cost);
        $('#edit_currentvalue').val(row.currentvalue);
        $('#edit_brand').val(row.brand);
        $('#edit_serialnumber').val(row.serialnumber);
        $('#edit_purchasedate').val(row.purchasedate);
        $('#edit_age').val(calculateAge(row.purchasedate));

        editModal.show();
    });

    // Recalculate age when purchase date changes
    $('#edit_purchasedate').on('input change', function () {
        $('#edit_age').val(calculateAge(this.value));
    });

    // Save edited inventory details
    $('#saveEditBtn').click(function () {

        const data = {
            action: 'edit',
            id: $('#edit_id').val(),
            item_id: $('#edit_item_id').val(),
            description: $('#edit_description').val(),
            cost: $('#edit_cost').val(),
            currentvalue: $('#edit_currentvalue').val(),
            brand: $('#edit_brand').val(),
            serialnumber: $('#edit_serialnumber').val(),
            purchasedate: $('#edit_purchasedate').val()
        };

        if (!data.item_id) {
            alert('Please select an item.');
            return;
        }

        $.post('ajax_inventory_details.php', data, function (resp) {

            if (resp.success) {
                editModal.hide();
                table.ajax.reload();
            } else {
                alert(resp.message || 'Unable to update inventory details.');
            }

        }, 'json').fail(function (xhr) {
            console.error('Edit error:', xhr.responseText);
            alert('An error occurred while updating the inventory details.');
        });
    });

    // Delete an inventory record
    $('#itemsTable').on('click', '.delete-btn', function () {

        if (!confirm('Delete this inventory record?')) return;

        const row = table.row($(this).closest('tr')).data();

        $.post('ajax_inventory_details.php', {
            action: 'delete',
            id: row.id
        }, function (resp) {

            if (resp.success) {
                table.ajax.reload();
            } else {
                alert(resp.message || 'Unable to delete the inventory record.');
            }

        }, 'json').fail(function (xhr) {
            console.error('Delete error:', xhr.responseText);
            alert('An error occurred while deleting the inventory record.');
        });
    });

});
</script>
</div>

<?php include '../../../includes/footer.php'; ?>
