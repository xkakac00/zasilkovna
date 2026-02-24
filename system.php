<?php
session_start();
require 'db.php';

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];

// Logika pro přidání úkolu
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['add_task'])) {
    $task = trim($_POST['task_text']);
    if (!empty($task)) {
        $stmt = $pdo->prepare("INSERT INTO tasks (user_id, task_text) VALUES (?, ?)");
        $stmt->execute([$user_id, $task]);
    }
}

// Logika pro smazání úkolu
if (isset($_GET['delete'])) {
    $task_id = $_GET['delete'];
    $stmt = $pdo->prepare("DELETE FROM tasks WHERE id = ? AND user_id = ?");
    $stmt->execute([$task_id, $user_id]);
    header("Location: system.php");
    exit();
}

// Načtení úkolů uživatele
$stmt = $pdo->prepare("SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC");
$stmt->execute([$user_id]);
$tasks = $stmt->fetchAll();
?>

<!DOCTYPE html>
<html lang="cs">
<head>
    <meta charset="UTF-8">
    <title>Dashboard - Můj Systém</title>
    <style>
        :root { --primary: #4f46e5; --bg: #f3f4f6; }
        body { font-family: 'Segoe UI', sans-serif; background: var(--bg); margin: 0; display: flex; flex-direction: column; align-items: center; padding: 20px; }
        .container { background: white; padding: 2rem; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); width: 100%; max-width: 600px; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #eee; padding-bottom: 10px; margin-bottom: 20px; }
        h1 { font-size: 1.5rem; color: var(--primary); margin: 0; }
        .task-input { display: flex; gap: 10px; margin-bottom: 20px; }
        input[type="text"] { flex-grow: 1; padding: 10px; border: 1px solid #ddd; border-radius: 6px; }
        button { background: var(--primary); color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-weight: bold; }
        .task-list { list-style: none; padding: 0; }
        .task-item { background: #f9fafb; padding: 12px; border-radius: 8px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; border: 1px solid #edf2f7; }
        .task-item:hover { border-color: var(--primary); }
        .delete-btn { color: #ef4444; text-decoration: none; font-size: 0.8rem; font-weight: bold; }
        .logout { color: #6b7280; text-decoration: none; font-size: 0.9rem; }
        .logout:hover { color: #111; }
    </style>
</head>
<body>

<div class="container">
    <div class="header">
        <h1>Vítej, <?= htmlspecialchars($_SESSION['user_name']) ?>!</h1>
        <a href="logout.php" class="logout">Odhlásit se</a>
    </div>

    <h3>📝 Moje Úkoly</h3>
    <form class="task-input" method="post">
        <input type="text" name="task_text" placeholder="Co dnes uděláte?" required>
        <button type="submit" name="add_task">Přidat</button>
    </form>

    <ul class="task-list">
        <?php foreach ($tasks as $task): ?>
            <li class="task-item">
                <span><?= htmlspecialchars($task['task_text']) ?></span>
                <a href="?delete=<?= $task['id'] ?>" class="delete-btn" onclick="return confirm('Smazat?')">Odstranit</a>
            </li>
        <?php endforeach; ?>
        <?php if (empty($tasks)): ?>
            <p style="text-align:center; color: #999;">Zatím žádné úkoly. Zkuste nějaký přidat!</p>
        <?php endif; ?>
    </ul>
</div>

</body>
</html>