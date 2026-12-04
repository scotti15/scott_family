
<?php
require_once '../config/db.php';
include '../../../includes/header.php';
include '../includes/header.php';
?>

<div class="container mt-4">
  <h2>Manage Categories</h2>

  <!-- ======================================
       ADD CATEGORY
  ====================================== -->
  <table class="table table-bordered">
    <thead class="table-dark">
      <tr>
        <th>Category Name</th>
        <th>Food Category?</th>
        <th>Action</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>
          <input id="category_name" class="form-control">
        </td>
        <td class="text-center">
          <input type="checkbox" id="is_food" class="form-check-input">
        </td>
        <td>
          <button id="addCategoryBtn" class="btn btn-primary">Add</button>
        </td>
      </tr>
    </tbody>
  </table>

  <!-- ======================================
       CATEGORY LIST
  ====================================== -->
  <h4 class="mt-4">Categories List</h4>

  <table id="categoriesTable" class="table table-striped" style="width:100%">
    <thead class="table-dark">
      <tr>
        <th>ID</th>
        <th>Name</th>
        <th>Food Category?</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody></tbody>
  </table>
</div>

<!-- ======================================
     EDIT CATEGORY DIALOG
====================================== -->
<div id="editCategoryDialog"
     style="display:none; position:fixed; inset:0; background:rgba(0,0,0,.5); z-index:9999;">

  <div style="background:white; width:350px; max-width:90%; margin:12% auto; padding:20px; border-radius:6px;">

    <h4>Edit Category</h4>

    <input type="hidden" id="edit_category_id">

    <div class="mb-3">
      <label for="edit_category_name" class="form-label">Category Name</label>
      <input type="text" id="edit_category_name" class="form-control">
    </div>

    <div class="mb-3">
      <input type="checkbox" id="edit_is_food" class="form-check-input">
      <label for="edit_is_food" class="form-check-label">Food Category</label>
    </div>

    <button id="saveCategoryBtn" class="btn btn-primary">Save</button>
    <button id="cancelEditBtn" class="btn btn-secondary">Cancel</button>

  </div>
</div>

<link rel="stylesheet" href="https://cdn.datatables.net/1.13.6/css/jquery.dataTables.min.css">
<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
<script src="https://cdn.datatables.net/1.13.6/js/jquery.dataTables.min.js"></script>

<script>
$(function(){

  // ======================================
  // CATEGORY TABLE
  // ======================================
  const table = $('#categoriesTable').DataTable({
    ajax: 'fetch_categories.php',
    columns: [
      { data: 'CategoryID' },
      { data: 'CategoryName' },
      {
        data: 'is_food',
        render: function(value) {
          return Number(value) === 1 ? 'Yes' : 'No';
        }
      },
      {
        data: 'actions',
        orderable: false,
        searchable: false
      }
    ]
  });

  // ======================================
  // ADD CATEGORY
  // ======================================
  $('#addCategoryBtn').click(function(){

    const name = $('#category_name').val().trim();
    const isFood = $('#is_food').is(':checked') ? 1 : 0;

    if (!name) {
      alert('Category name required');
      return;
    }

    $.post(
      'insert_category.php',
      {
        CategoryName: name,
        is_food: isFood
      },
      function(resp){

        if (resp.status === 'success') {
          table.ajax.reload();
          $('#category_name').val('');
          $('#is_food').prop('checked', false);
        } else {
          alert(resp.message);
        }

      },
      'json'
    );
  });

  // ======================================
  // OPEN EDIT DIALOG
  // ======================================
  $('#categoriesTable').on('click', '.edit-btn', function(){

    const row = table.row($(this).closest('tr')).data();

    $('#edit_category_id').val(row.CategoryID);
    $('#edit_category_name').val(row.CategoryName);
    $('#edit_is_food').prop('checked', Number(row.is_food) === 1);

    $('#editCategoryDialog').show();
  });

  // ======================================
  // SAVE CATEGORY EDIT
  // ======================================
  $('#saveCategoryBtn').click(function(){

    const id = $('#edit_category_id').val();
    const name = $('#edit_category_name').val().trim();
    const isFood = $('#edit_is_food').is(':checked') ? 1 : 0;

    if (!name) {
      alert('Category name required');
      return;
    }

    $.post(
      'update_category.php',
      {
        CategoryID: id,
        CategoryName: name,
        is_food: isFood
      },
      function(resp){

        if (resp.status === 'success') {
          $('#editCategoryDialog').hide();
          table.ajax.reload();
        } else {
          alert(resp.message);
        }

      },
      'json'
    );
  });

  // ======================================
  // CANCEL EDIT
  // ======================================
  $('#cancelEditBtn').click(function(){
    $('#editCategoryDialog').hide();
  });

  // ======================================
  // DELETE CATEGORY
  // ======================================
  $('#categoriesTable').on('click', '.delete-btn', function(){

    if (!confirm('Delete category?')) return;

    const row = table.row($(this).closest('tr')).data();

    $.post(
      'delete_category.php',
      {
        CategoryID: row.CategoryID
      },
      function(resp){

        if (resp.status === 'success') {
          table.ajax.reload();
        } else {
          alert(resp.message);
        }

      },
      'json'
    );
  });

});
</script>
