```php
<?php
require_once __DIR__ . '/../config/db.php';

$token = $_GET['token'] ?? $_POST['token'] ?? '';
$valid = false;
$userId = null;

// Check the token and expiry.
if (preg_match('/^[a-f0-9]{64}$/i', $token)) {
    $stmt = $pdo->prepare("
        SELECT id
        FROM users
        WHERE reset_token = :t
          AND reset_token_expires > NOW()
        LIMIT 1
    ");

    $stmt->execute([':t' => $token]);

    if ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $valid = true;
        $userId = (int)$row['id'];
    }
}

// Process submitted password.
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();

    // Revalidate the token during submission.
    if (!$valid || !$userId) {
        flash('error', 'This reset link is invalid or has expired.');
    } else {
        $password = $_POST['password'] ?? '';
        $confirm  = $_POST['confirm'] ?? '';

        if (strlen($password) < 8) {
            flash('error', 'Your password must be at least 8 characters long.');
        } elseif ($password !== $confirm) {
            flash('error', 'The passwords do not match.');
        } else {
            $hash = password_hash($password, PASSWORD_DEFAULT);

            $upd = $pdo->prepare("
                UPDATE users
                SET password_hash = :p,
                    reset_token = NULL,
                    reset_token_expires = NULL
                WHERE id = :id
                  AND reset_token = :t
                  AND reset_token_expires > NOW()
            ");

            $upd->execute([
                ':p'  => $hash,
                ':id' => $userId,
                ':t'  => $token
            ]);

            if ($upd->rowCount() === 1) {
                flash('success', 'Password reset. You can log in now.');
                header('Location: ' . BASE_URL . 'auth/login.php');
                exit;
            } else {
                flash('error', 'This reset link is invalid or has expired.');
            }
        }
    }
}

include __DIR__ . '/../includes/header.php';
include __DIR__ . '/../includes/navbar.php';
?>

<div class="container mt-4">
    <h1>Reset Password</h1>

    <?php render_flashes(); ?>

    <?php if (!$valid): ?>

        <div class="alert alert-danger">
            This reset link is invalid or has expired.
        </div>

        <a href="<?= BASE_URL ?>auth/forgot_password.php"
           class="btn btn-primary">
            Request a New Reset Link
        </a>

    <?php else: ?>

        <form method="post" action="">
            <?php csrf_field(); ?>

            <input type="hidden" name="token"
                   value="<?= htmlspecialchars($token, ENT_QUOTES, 'UTF-8') ?>">

            <div class="mb-3">
                <label class="form-label" for="password">
                    New Password
                </label>
                <input
                    class="form-control"
                    type="password"
                    name="password"
                    id="password"
                    minlength="8"
                    autocomplete="new-password"
                    required
                >
            </div>

            <div class="mb-3">
                <label class="form-label" for="confirm">
                    Confirm Password
                </label>
                <input
                    class="form-control"
                    type="password"
                    name="confirm"
                    id="confirm"
                    minlength="8"
                    autocomplete="new-password"
                    required
                >
            </div>

            <button type="submit" class="btn btn-primary">
                Set New Password
            </button>
        </form>

    <?php endif; ?>
</div>

<?php include __DIR__ . '/../includes/footer.php'; ?>
```