<?php
require_once __DIR__ . '/../config/db.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
// Determine role
$role = $_SESSION['role'] ?? 'guest';

// Prepare query based on role
if ($role === 'admin') {
    $stmt = $pdo->query("SELECT * FROM menu_items ORDER BY sort_order ASC");
} else {
    // Only show 'user' menu items for non-admins
    $stmt = $pdo->prepare("SELECT * FROM menu_items WHERE min_role = 'user' ORDER BY sort_order ASC");
    $stmt->execute();
}


$items = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Build tree
$menu_tree = [];
foreach ($items as $item) {
    $menu_tree[$item['parent_id']][] = $item;
}

function renderMenu($parent_id, $menu_tree, $isSubmenu = false) {
    if (!isset($menu_tree[$parent_id])) return;

    foreach ($menu_tree[$parent_id] as $item) {
        $hasChildren = isset($menu_tree[$item['id']]);

        // Determine the href
        if (!$item['link'] || $item['link'] === '#') {
            $link = '#';
        } elseif (preg_match('/^https?:\/\//', $item['link'])) {
            // External link — leave as-is
            $link = $item['link'];
        } else {
            // Internal link — prepend BASE_URL
            $link = rtrim(BASE_URL, '/') . '/' . ltrim($item['link'], '/');
        }

        if ($hasChildren) {
            echo '<li class="' . ($isSubmenu ? 'dropdown-submenu' : 'nav-item dropdown') . '">';
            echo '<a class="' . ($isSubmenu ? 'dropdown-item dropdown-toggle' : 'nav-link dropdown-toggle') . '" href="' . htmlspecialchars($link) . '" data-bs-toggle="dropdown" aria-expanded="false">'
                . htmlspecialchars($item['title']) . '</a>';
            echo '<ul class="dropdown-menu">';
            renderMenu($item['id'], $menu_tree, true);
            echo '</ul>';
            echo '</li>';
        } else {
            echo '<li>';
            echo '<a class="dropdown-item" href="' . htmlspecialchars($link) . '">' 
                . htmlspecialchars($item['title']) . '</a>';
            echo '</li>';
        }
    }
}


// BEGIN: Recursive mobile menu
function renderFlatMenu($parent_id, $menu_tree, $level = 0) {
    if (!isset($menu_tree[$parent_id])) {
        return;
    }

    foreach ($menu_tree[$parent_id] as $item) {
        $hasChildren = isset($menu_tree[$item['id']]);

        // Items with children are expandable buttons
        if ($hasChildren) {
            echo '<li class="mobile-menu-item">';

            echo '<button type="button" class="mobile-menu-toggle"'
                . ' aria-expanded="false">'
                . htmlspecialchars($item['title'])
                . ' <span class="submenu-arrow">›</span>'
                . '</button>';

            echo '<ul class="mobile-submenu">';

            renderFlatMenu($item['id'], $menu_tree, $level + 1);

            echo '</ul>';
            echo '</li>';
        } else {
            // Items without children are normal links
            if (!$item['link'] || $item['link'] === '#') {
                $link = '#';
            } elseif (preg_match('/^https?:\/\//', $item['link'])) {
                $link = $item['link'];
            } else {
                $link = rtrim(BASE_URL, '/') . '/'
                    . ltrim($item['link'], '/');
            }

            echo '<li>';
            echo '<a href="' . htmlspecialchars($link) . '"'
                . ' class="mobile-menu-link">'
                . htmlspecialchars($item['title'])
                . '</a>';
            echo '</li>';
        }
    }
}
// END: Recursive mobile menu


?>

<!-- Navbar HTML -->
<nav class="navbar navbar-expand-lg">
    <div class="container-fluid">
        <a class="navbar-brand text-white fw-bold" href="<?php echo BASE_URL; ?>">My Site</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNavDropdown"
                aria-controls="navbarNavDropdown" aria-expanded="false" aria-label="Toggle navigation">
            <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navbarNavDropdown">
            <ul class="navbar-nav">
                <?php renderMenu(null, $menu_tree); ?>

                <?php if (isset($_SESSION['role']) && $_SESSION['role'] === 'admin'): ?>
                    <li class="nav-item">
                        <a class="nav-link text-white" href="<?php echo BASE_URL; ?>admin/dashboard.php">Admin Dashboard</a>
                    </li>
                <?php endif; ?>

                <?php if (isset($_SESSION['username'])): ?>
                    <li class="nav-item">
                        <span class="navbar-text text-white me-2">
                            Hello, <?php echo htmlspecialchars($_SESSION['username']); ?>
                        </span>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link text-white" href="<?php echo BASE_URL; ?>auth/logout.php">Logout</a>
                    </li>
                <?php else: ?>
                    <li class="nav-item">
                        <a class="nav-link text-white" href="<?php echo BASE_URL; ?>auth/login.php">Login</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link text-white" href="<?php echo BASE_URL; ?>auth/signup.php">Sign Up</a>
                    </li>
                <?php endif; ?>
            </ul>
        </div>
    </div>
</nav>

<!-- Mobile Flat Menu -->
<nav class="mobile-menu d-lg-none">
  <div class="container-fluid py-3">
    <ul class="list-unstyled m-0">
      <?php renderFlatMenu(null, $menu_tree); ?>

      <?php if (isset($_SESSION['username'])): ?>
        <li>
          <span class="text-white d-block py-1">
            Hello, <?= htmlspecialchars($_SESSION['username']) ?>
          </span>
        </li>
        <li>
          <a href="<?= BASE_URL ?>auth/logout.php" class="text-white d-block py-1">Logout</a>
        </li>
      <?php else: ?>
        <li>
          <a href="<?= BASE_URL ?>auth/login.php" class="text-white d-block py-1">Login</a>
        </li>
        <li>
          <a href="<?= BASE_URL ?>auth/signup.php" class="text-white d-block py-1">Sign Up</a>
        </li>
      <?php endif; ?>

      <?php if (isset($_SESSION['role']) && $_SESSION['role'] === 'admin'): ?>
        <li>
          <a href="<?= BASE_URL ?>admin/dashboard.php" class="text-white d-block py-1">Admin Dashboard</a>
        </li>
      <?php endif; ?>
    </ul>
  </div>
</nav>



<!-- Styles -->
<style>
/* Navbar background */
.navbar {
    background: linear-gradient(90deg, #4e73df, #1cc88a);
    padding: 0.75rem 1rem;
    position: sticky;
top: 0;
z-index: 1000;
}

/* Top-level links */
.navbar .nav-link {
    color: white !important;
    font-weight: 500;
    padding: 0.75rem 1rem;
    transition: background 0.3s, color 0.3s;
}

.navbar .nav-link:hover {
    background: rgba(255, 255, 255, 0.15);
    border-radius: 0.5rem;
}

/* Dropdown menu styling */
.navbar .dropdown-menu {
    background: #ffffff;
    border: none;
    box-shadow: 0 6px 18px rgba(0,0,0,0.15);
    border-radius: 0.5rem;
    padding: 0.5rem 0;
    min-width: 220px;
    display: none;
    opacity: 0;
    transform: translateY(10px);
    transition: all 0.25s ease;
}

.navbar .dropdown-menu.show {
    display: block;
    opacity: 1;
    transform: translateY(0);
}

/* Dropdown items */
.navbar .dropdown-item {
    padding: 0.5rem 1rem;
    transition: background 0.3s, color 0.3s;
}
.navbar .dropdown-item:hover {
    background: #f8f9fc;
    color: #4e73df;
}

/* Submenu */
.dropdown-submenu {
    position: relative;
}

.dropdown-submenu > .dropdown-menu {
    top: 0;
    left: 100%;
    margin-top: 0;
    margin-left: -1px; /* overlap border */
}

/* Submenu indicator */
.dropdown-submenu > a::after {
    content: "›";
    float: right;
    margin-left: 0.5rem;
    font-weight: bold;
}

/* Optional mega menu */
.navbar .dropdown-menu.mega {
    width: 100%;
    left: 0;
    right: 0;
    padding: 1.5rem;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1rem;
}
@media (max-width: 992px) {
  /* Make submenu visible when .show is added */
  .dropdown-submenu > .dropdown-menu {
    position: static !important;
    display: none !important;
    margin-left: 1rem;
    margin-top: 0.5rem;
    padding-left: 0.5rem;
    border-left: 2px solid #ddd;
  }
  .dropdown-submenu > .dropdown-menu.show {
    display: block !important;
  }
}


/* Mobile menu */
.mobile-menu {
    background: linear-gradient(90deg, #4e73df, #1cc88a);
    color: white;
}

.mobile-menu ul {
    padding-left: 0;
    margin: 0;
    list-style: none;
}

.mobile-menu li {
    margin-left: 0;
}

/* Mobile menu links and expandable buttons */
.mobile-menu-link,
.mobile-menu-toggle {
    color: #e0f7fa;
    font-weight: 500;
    display: block;
    width: 100%;
    padding: 0.65rem 1rem;
    text-align: left;
    text-decoration: none;
    background: transparent;
    border: none;
    cursor: pointer;
    font-size: 1rem;
}

.mobile-menu-link:hover,
.mobile-menu-toggle:hover {
    color: #fff;
    background: rgba(255, 255, 255, 0.15);
    border-radius: 0.25rem;
}

/* Submenus hidden until expanded */
.mobile-menu .mobile-submenu {
    display: none;
    margin-left: 1rem;
    padding-left: 0.5rem;
    border-left: 2px solid rgba(255, 255, 255, 0.5);
}

.mobile-menu-item.is-open > .mobile-submenu {
    display: block;
}

/* Expand/collapse arrow */
.submenu-arrow {
    float: right;
    font-size: 1.3rem;
    transition: transform 0.2s;
}

.mobile-menu-item.is-open > .mobile-menu-toggle .submenu-arrow {
    transform: rotate(90deg);
}


/* Hide on desktop */
@media (min-width: 992px) {
  .mobile-menu {
    display: none;
  }
}

</style>

<!-- Bootstrap JS -->
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>

<!-- Dropdown hover logic with delay -->
<script>
document.addEventListener("DOMContentLoaded", function(){
    if (window.innerWidth > 992) {
        // Top-level dropdowns
        document.querySelectorAll('.navbar .dropdown').forEach(function(dropdown){
            let timeout;
            dropdown.addEventListener('mouseenter', function(){
                clearTimeout(timeout);
                const toggle = dropdown.querySelector('[data-bs-toggle="dropdown"]');
                if (toggle) bootstrap.Dropdown.getOrCreateInstance(toggle).show();
            });
            dropdown.addEventListener('mouseleave', function(){
                const toggle = dropdown.querySelector('[data-bs-toggle="dropdown"]');
                if (toggle) {
                    timeout = setTimeout(() => {
                        bootstrap.Dropdown.getOrCreateInstance(toggle).hide();
                    }, 200);
                }
            });
        });

        // Submenus
        document.querySelectorAll('.dropdown-submenu').forEach(function(submenu){
            let timeout;
            submenu.addEventListener('mouseenter', function(){
                clearTimeout(timeout);
                const menu = submenu.querySelector('.dropdown-menu');
                if (menu) menu.classList.add('show');
            });
            submenu.addEventListener('mouseleave', function(){
                const menu = submenu.querySelector('.dropdown-menu');
                if (menu) {
                    timeout = setTimeout(() => menu.classList.remove('show'), 200);
                }
            });
        });
    }
});
</script>

<script>

// BEGIN: Mobile submenu tap handling
document.addEventListener("DOMContentLoaded", function() {

document.querySelectorAll(".mobile-menu-toggle").forEach(function(button) {

    button.addEventListener("click", function() {

        const menuItem = this.closest(".mobile-menu-item");
        const isOpen = menuItem.classList.contains("is-open");

        // Toggle this submenu
        menuItem.classList.toggle("is-open", !isOpen);

        // Update accessibility state
        this.setAttribute("aria-expanded", !isOpen);

    });

});

});
// END: Mobile submenu tap handling

</script>
