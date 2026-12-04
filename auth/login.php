<?php
ob_start(); // start output buffering

// ensure cookies are valid for the whole site
session_set_cookie_params([
    'path' => '/',         // ✅ allows access from all folders
    'httponly' => true,
    'samesite' => 'Lax'
]);
session_start();

require_once __DIR__ . '/../config/db.php';
include __DIR__ . '/../includes/header.php';
include __DIR__ . '/../includes/navbar.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $identifier = trim($_POST['identifier'] ?? ''); // username or email
    $password   = $_POST['password'] ?? '';

    if ($identifier === '' || $password === '') {
        flash('error', 'Both fields are required.');
    } else {
        // Fetch user including role
        $stmt = $pdo->prepare("SELECT id, username, email, password_hash, role FROM users WHERE username = :i OR email = :i LIMIT 1");
        $stmt->execute([':i' => $identifier]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($user && password_verify($password, $user['password_hash'])) {
            // Set all session keys for navbar
            if (session_status() === PHP_SESSION_NONE) {
                session_start();
            }
            $_SESSION['user_id']  = (int)$user['id'];
            $_SESSION['username'] = $user['username'];
            $_SESSION['role']     = $user['role'];

            flash('success', 'Welcome back, ' . $user['username'] . '!');
            header('Location: ' . BASE_URL . 'index.php');
            exit;
        } else {
            flash('error', 'Invalid credentials.');
        }
    }
}
?>
<div class="container mt-4">
  <h1>Log In</h1>
  <?php render_flashes(); ?>
  <form method="post" action="">
    <?php csrf_field(); ?>
    <div class="mb-3">
      <label class="form-label">Username or Email</label>
      <input class="form-control" name="identifier" required>
    </div>
    <!-- Password field with reveal button - BEGIN -->
    <div class="mb-3">
      <label class="form-label" for="password">Password</label>

      <div class="input-group">
        <input
          class="form-control"
          type="password"
          id="password"
          name="password"
          required
        >

        <button
          class="btn btn-outline-secondary"
          type="button"
          id="togglePassword"
          aria-label="Show password"
          title="Show password"
        >
        <svg id="passwordEye" xmlns="http://www.w3.org/2000/svg"
     width="20" height="20" viewBox="0 0 24 24"
     fill="none" stroke="currentColor"
     stroke-width="2" stroke-linecap="round"
     stroke-linejoin="round">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/>
    <circle cx="12" cy="12" r="3"/>
</svg>
        </button>
      </div>
    </div>
    <!-- Password field with reveal button - END -->
    <button class="btn btn-primary">Log In</button>
    <a class="btn btn-link" href="<?= htmlspecialchars(BASE_URL.'auth/forgot_password.php') ?>">Forgot password?</a>
    <a class="btn btn-link" href="<?= htmlspecialchars(BASE_URL.'auth/signup.php') ?>">Sign up</a>
  </form>
</div>
<script>
  
// Password visibility toggle - BEGIN
document.getElementById('togglePassword').addEventListener('click', function () {
    const password = document.getElementById('password');
    const eye = document.getElementById('passwordEye');

    if (password.type === 'password') {
        password.type = 'text';

        // Eye with slash
        eye.innerHTML = `
            <path d="M3 3l18 18"/>
            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/>
            <path d="M9.9 5.2A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a13 13 0 0 1-3 3.7"/>
            <path d="M6.6 6.6C3.7 8.5 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4-.8"/>
        `;

        this.setAttribute('aria-label', 'Hide password');
        this.setAttribute('title', 'Hide password');

    } else {
        password.type = 'password';

        // Normal eye
        eye.innerHTML = `
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/>
            <circle cx="12" cy="12" r="3"/>
        `;

        this.setAttribute('aria-label', 'Show password');
        this.setAttribute('title', 'Show password');
    }
});
// Password visibility toggle - END
</script>
<?php include __DIR__ . '/../includes/footer.php'; ?>
