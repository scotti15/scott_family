
<?php
// ======================================================
// Account Statement
// ======================================================

require_once __DIR__ . '/../config/db.php';
include __DIR__ . '/../includes/header.php';
include __DIR__ . '/../includes/navbar.php';

$user_id = $_SESSION['user_id'] ?? 0;

// ------------------------------------------------------
// Default filters
// ------------------------------------------------------

$selected_account = (int)($_GET['account_id'] ?? 0);
$selected_month = $_GET['month'] ?? date('Y-m');

// Validate month
if (!preg_match('/^\d{4}-\d{2}$/', $selected_month)) {
    $selected_month = date('Y-m');
}

$start_date = $selected_month . '-01';
$end_date = date(
    'Y-m-d',
    strtotime($start_date . ' +1 month')
);

// ------------------------------------------------------
// Load accounts for this user
// ------------------------------------------------------

$stmt = $pdo->prepare("
    SELECT AccountID, AccountName
    FROM accounts
    WHERE UserID = ?
    ORDER BY AccountName
");
$stmt->execute([$user_id]);
$accounts = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Select first account if none selected
if ($selected_account === 0 && !empty($accounts)) {
    $selected_account = (int)$accounts[0]['AccountID'];
}

// Verify selected account belongs to user
$valid_account = false;

foreach ($accounts as $account) {
    if ((int)$account['AccountID'] === $selected_account) {
        $valid_account = true;
        break;
    }
}

if (!$valid_account) {
    $selected_account = 0;
}

// ------------------------------------------------------
// Load statement transactions
// ------------------------------------------------------

$statement = [];
$opening_balance = 0.00;
$closing_balance = 0.00;

if ($selected_account > 0) {

    // Retrieve all transactions for this account,
    // oldest first, to calculate the running balance.

    $stmt = $pdo->prepare("
        SELECT
            t.IDFinancialTransaction,
            t.Date,
            p.PlaceName AS Description,
            tt.TypeName,
            t.Tax,
            t.Quantity,
            t.Price
        FROM transactions t
        LEFT JOIN places p
            ON t.PlaceID = p.PlaceID
        LEFT JOIN transactiontypes tt
            ON t.TypeID = tt.TypeID
        WHERE t.UserID = ?
          AND t.AccountID = ?
        ORDER BY
            t.Date ASC,
            t.IDFinancialTransaction ASC
    ");

    $stmt->execute([$user_id, $selected_account]);
    $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Calculate balance from beginning of history.

    $balance_cents = 0;

    foreach ($transactions as $transaction) {

        $amount = abs(
            ((float)$transaction['Quantity'] * (float)$transaction['Price'])
            + (float)$transaction['Tax']
        );
        

        $amount_cents = (int)round($amount * 100);

        if ($transaction['TypeName'] === 'Debit') {
            $balance_cents += $amount_cents;
        } elseif ($transaction['TypeName'] === 'Credit') {
            $balance_cents -= $amount_cents;
        } else {
            continue;
        }

        // Transactions before selected month
        if ($transaction['Date'] < $start_date) {
            $opening_balance = $balance_cents / 100;
            continue;
        }

        // Stop processing after selected month
        if ($transaction['Date'] >= $end_date) {
            break;
        }

        // Transactions within selected month

        $transaction['amount'] = $amount;
        $transaction['withdrawal'] =
            $transaction['TypeName'] === 'Credit'
                ? $amount
                : 0;

        $transaction['deposit'] =
            $transaction['TypeName'] === 'Debit'
                ? $amount
                : 0;

        $transaction['balance'] = $balance_cents / 100;

        $statement[] = $transaction;
    }

    $closing_balance = !empty($statement)
    ? $statement[count($statement) - 1]['balance']
    : $opening_balance;
}

// ------------------------------------------------------
// Account name
// ------------------------------------------------------

$account_name = '';

foreach ($accounts as $account) {
    if ((int)$account['AccountID'] === $selected_account) {
        $account_name = $account['AccountName'];
        break;
    }
}
?>

<div class="container mt-4">

    <h2>Account Statement</h2>

    <!-- Filters -->
    <form method="GET" class="row g-3 mb-4">

        <div class="col-md-4">
            <label class="form-label">Account</label>

            <select name="account_id" class="form-select">
                <?php foreach ($accounts as $account): ?>
                    <option
                        value="<?= $account['AccountID'] ?>"
                        <?= $selected_account == $account['AccountID']
                            ? 'selected'
                            : '' ?>
                    >
                        <?= htmlspecialchars($account['AccountName']) ?>
                    </option>
                <?php endforeach; ?>
            </select>
        </div>

        <div class="col-md-3">
            <label class="form-label">Statement Month</label>

            <input
                type="month"
                name="month"
                class="form-control"
                value="<?= htmlspecialchars($selected_month) ?>"
            >
        </div>

        <div class="col-md-2 align-self-end">
            <button type="submit" class="btn btn-primary">
                Show Transactions
            </button>
        </div>

    </form>

    <?php if ($selected_account > 0): ?>

        <h4>
            <?= htmlspecialchars($account_name) ?>
            — <?= date('F Y', strtotime($start_date)) ?>
        </h4>

        <p>
            Opening Balance:
            <strong>
                <?= number_format($opening_balance, 2) ?>
            </strong>
        </p>

        <!-- Statement Table -->
        <div class="table-responsive">

            <table class="table table-striped table-bordered">

                <thead class="table-light">
                    <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th class="text-end">Withdrawal</th>
                        <th class="text-end">Deposit</th>
                        <th class="text-end">Balance</th>
                    </tr>
                </thead>

                <tbody>

                    <?php foreach ($statement as $row): ?>

                        <tr>
                            <td>
                                <?= date(
                                    'Y-m-d',
                                    strtotime($row['Date'])
                                ) ?>
                            </td>

                            <td>
                                <?= htmlspecialchars(
                                    $row['Description'] ?? ''
                                ) ?>
                            </td>

                            <td class="text-end">
                                <?= $row['withdrawal'] > 0
                                    ? number_format($row['withdrawal'], 2)
                                    : '' ?>
                            </td>

                            <td class="text-end">
                                <?= $row['deposit'] > 0
                                    ? number_format($row['deposit'], 2)
                                    : '' ?>
                            </td>

                            <td class="text-end">
                                <?= number_format(
                                    $row['balance'],
                                    2
                                ) ?>
                            </td>
                        </tr>

                    <?php endforeach; ?>

                    <?php if (empty($statement)): ?>
                        <tr>
                            <td colspan="5" class="text-center">
                                No transactions found for this month.
                            </td>
                        </tr>
                    <?php endif; ?>

                </tbody>

            </table>

        </div>

        <div class="text-end">
            <h4>
                Closing Balance:
                <?= number_format($closing_balance, 2) ?>
            </h4>
        </div>

    <?php else: ?>

        <p>No accounts found.</p>

    <?php endif; ?>

</div>

<?php include __DIR__ . '/../includes/footer.php'; ?>
