
document.addEventListener('DOMContentLoaded', function () {

    const ajaxUrl = 'ajax_inventory_new.php';

    // --------------------------------------------------
    // LOAD ITEM DROPDOWN
    // --------------------------------------------------

    const itemSelect = document.getElementById('newItemId');

    fetch(ajaxUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: 'action=get_items'
    })
    .then(response => response.json())
    .then(data => {
        if (!data.success) {
            console.error('Could not load items:', data.message);
            return;
        }

        itemSelect.innerHTML = '<option value="">Select an item</option>';

        data.items.forEach(item => {
            const option = document.createElement('option');

            option.value = item.item_id;
            option.textContent = item.description
                ? `${item.item_name} — ${item.description}`
                : item.item_name;

            option.dataset.description = item.description || '';

            itemSelect.appendChild(option);
        });
    })
    .catch(error => {
        console.error('Error loading items:', error);
    });


    // --------------------------------------------------
    // LOAD LOCATION DROPDOWN
    // --------------------------------------------------

    const locationSelect = document.getElementById('newLocationId');

    fetch(ajaxUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: 'action=get_locations'
    })
    .then(response => response.json())
    .then(data => {
        if (!data.success) {
            console.error('Could not load locations:', data.message);
            return;
        }

        locationSelect.innerHTML =
            '<option value="">Select a location</option>';

        data.locations.forEach(location => {
            const option = document.createElement('option');

            option.value = location.location_id;
            option.textContent = location.full_path;

            locationSelect.appendChild(option);
        });
    })
    .catch(error => {
        console.error('Error loading locations:', error);
    });

    // --------------------------------------------------
// ADD ITEM TO INVENTORY
// --------------------------------------------------

$('#newAddInventoryForm').on('submit', function (e) {
    e.preventDefault();

    const selectedItem = $('#newItemId option:selected');

    const payload = {
        action: 'add',
        item_id: $('#newItemId').val(),
        description: selectedItem.data('description') || '',
        location_id: $('#newLocationId').val(),
        quantity: $('#newQuantity').val(),
        entry_date: $('#newEntryDate').val(),
        expiry_date: $('#newExpiryDate').val()
    };

    if (!payload.item_id || !payload.location_id || !payload.quantity) {
        return alert('Item, Location, and Quantity are required');
    }

    $.post('ajax_inventory_new.php', payload, function (resp) {
        if (resp.success) {
            alert('Item added to inventory.');

            $('#newItemId').val('');
            $('#newLocationId').val('');
            $('#newQuantity').val(1);
            $('#newEntryDate').val('');
            $('#newExpiryDate').val('');

        } else {
            alert(resp.message || 'Error adding inventory');
        }
    }, 'json')
    .fail(function (xhr) {
        console.error('Add inventory error:', xhr.responseText);
        alert('Could not add inventory. Check the console for details.');
    });
});
    
});
