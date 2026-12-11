<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
require_once __DIR__ . '/config.php';

$NODE_META = [
    ['id' => 'NODE-1', 'name' => 'Node A (Utama)',   'file' => STORAGE_DIR . '/node_1.json'],
    ['id' => 'NODE-2', 'name' => 'Node B (Kampus)',  'file' => STORAGE_DIR . '/node_2.json'],
    ['id' => 'NODE-3', 'name' => 'Node C (Auditor)', 'file' => STORAGE_DIR . '/node_3.json'],
];

function respond($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ensureDirs() {
    if (!is_dir(UPLOAD_DIR))  mkdir(UPLOAD_DIR, 0775, true);
    if (!is_dir(STORAGE_DIR)) mkdir(STORAGE_DIR, 0775, true);
}

function getPdo() {
    static $pdo = null;
    if ($pdo) return $pdo;
    $dsnNoDb = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';charset=utf8mb4';
    $opts = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ];
    $tmp = new PDO($dsnNoDb, DB_USER, DB_PASS, $opts);
    $tmp->exec('CREATE DATABASE IF NOT EXISTS `' . DB_NAME . '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');

    $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4';
    $pdo = new PDO($dsn, DB_USER, DB_PASS, $opts);

    $pdo->exec("CREATE TABLE IF NOT EXISTS `issuers` (
        `id` VARCHAR(32) NOT NULL PRIMARY KEY,
        `name` VARCHAR(150) NOT NULL,
        `public_key_jwk` TEXT NOT NULL,
        `private_key_jwk` TEXT NOT NULL,
        `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $pdo->exec("CREATE TABLE IF NOT EXISTS `certificates` (
        `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        `cert_id` VARCHAR(64) NOT NULL UNIQUE,
        `issuer_id` VARCHAR(32) NOT NULL,
        `issuer_name` VARCHAR(150) NOT NULL,
        `nama` VARCHAR(150) NOT NULL,
        `kegiatan` VARCHAR(200) NOT NULL,
        `peringkat` VARCHAR(100) NOT NULL,
        `tanggal` VARCHAR(20) NOT NULL,
        `file_name` VARCHAR(255) NOT NULL,
        `file_path` VARCHAR(255) NOT NULL,
        `file_hash` CHAR(64) NOT NULL,
        `block_index` INT NOT NULL,
        `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX `idx_issuer` (`issuer_id`),
        INDEX `idx_file_hash` (`file_hash`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    return $pdo;
}

function readNodes($NODE_META) {
    $out = [];
    foreach ($NODE_META as $m) {
        $chain = [];
        if (is_file($m['file'])) {
            $decoded = json_decode(file_get_contents($m['file']), true);
            if (is_array($decoded)) $chain = $decoded;
        }
        $out[] = ['id' => $m['id'], 'name' => $m['name'], 'chain' => $chain];
    }
    return $out;
}

function writeNodes($NODE_META, $nodes) {
    ensureDirs();
    foreach ($NODE_META as $idx => $m) {
        $chain = isset($nodes[$idx]['chain']) ? $nodes[$idx]['chain'] : [];
        file_put_contents($m['file'], json_encode($chain, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    }
}

try {
    ensureDirs();
    $pdo = getPdo();
    $action = isset($_GET['action']) ? $_GET['action'] : 'state';

    if ($action === 'state') {
        $nodes = readNodes($NODE_META);
        $keys = [];
        $stmt = $pdo->query('SELECT id, private_key_jwk FROM issuers');
        foreach ($stmt->fetchAll() as $row) {
            $priv = json_decode($row['private_key_jwk'], true);
            if ($priv) $keys[$row['id']] = $priv;
        }
        $certs = $pdo->query('SELECT * FROM certificates ORDER BY block_index ASC, id ASC')->fetchAll();
        foreach ($certs as &$c) {
            $abs = __DIR__ . '/' . ltrim($c['file_path'], '/');
            $c['file_exists'] = is_file($abs);
            $c['disk_file_hash'] = $c['file_exists'] ? hash_file('sha256', $abs) : null;
        }
        unset($c);

        respond([
            'ok'           => true,
            'mode'         => 'mysql',
            'db'           => DB_NAME,
            'nodes'        => $nodes,
            'keys'         => $keys,
            'certificates' => $certs,
        ]);
    }

    if ($action === 'save_block') {
        $body = json_decode(file_get_contents('php://input'), true);
        if (!$body || empty($body['block'])) respond(['ok' => false, 'error' => 'Payload blok tidak valid'], 400);

        $block = $body['block'];
        $nodes = readNodes($NODE_META);
        foreach ($nodes as &$n) {
            $n['chain'][] = $block;
        }
        unset($n);
        writeNodes($NODE_META, $nodes);

        if (isset($block['data']['type']) && $block['data']['type'] === 'ISSUER' && !empty($body['privKey'])) {
            $d = $block['data'];
            $stmt = $pdo->prepare('REPLACE INTO issuers (id, name, public_key_jwk, private_key_jwk) VALUES (?, ?, ?, ?)');
            $stmt->execute([
                $d['id'],
                $d['name'],
                json_encode($d['pub'], JSON_UNESCAPED_SLASHES),
                json_encode($body['privKey'], JSON_UNESCAPED_SLASHES),
            ]);
        }

        respond(['ok' => true]);
    }

    if ($action === 'issue_cert') {
        $blockJson = isset($_POST['block']) ? $_POST['block'] : '';
        $block = json_decode($blockJson, true);
        if (!$block || empty($block['data']) || $block['data']['type'] !== 'CERT') {
            respond(['ok' => false, 'error' => 'Payload blok sertifikat tidak valid'], 400);
        }
        $d = $block['data'];

        $safeId = preg_replace('/[^A-Za-z0-9_-]/', '_', $d['certId']);
        $fileName = $safeId . '.svg';
        $relPath  = 'uploads/' . $fileName;

        if (isset($_FILES['file']) && $_FILES['file']['error'] === UPLOAD_ERR_OK) {
            $orig = basename($_FILES['file']['name']);
            $ext = strtolower(pathinfo($orig, PATHINFO_EXTENSION));
            $safeExt = preg_replace('/[^a-z0-9]/', '', $ext);
            if ($safeExt === '' || in_array($safeExt, ['php', 'phtml', 'phar', 'htaccess'], true)) {
                $safeExt = 'bin';
            }
            $fileName = $safeId . '_' . time() . '.' . $safeExt;
            $relPath  = 'uploads/' . $fileName;
            if (!move_uploaded_file($_FILES['file']['tmp_name'], UPLOAD_DIR . '/' . $fileName)) {
                respond(['ok' => false, 'error' => 'Gagal menyimpan file sertifikat ke folder uploads/'], 500);
            }
        } elseif (!empty($_POST['svg'])) {
            $fileName = $safeId . '.svg';
            $relPath  = 'uploads/' . $fileName;
            file_put_contents(UPLOAD_DIR . '/' . $fileName, $_POST['svg']);
        }

        $stmt = $pdo->prepare('INSERT INTO certificates (cert_id, issuer_id, issuer_name, nama, kegiatan, peringkat, tanggal, file_name, file_path, file_hash, block_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([
            $d['certId'],
            $d['issuerId'],
            $d['issuerName'],
            $d['nama'],
            $d['kegiatan'],
            $d['peringkat'],
            $d['tanggal'],
            $fileName,
            $relPath,
            $d['fileHash'],
            (int)$block['index'],
        ]);

        $nodes = readNodes($NODE_META);
        foreach ($nodes as &$n) {
            $n['chain'][] = $block;
        }
        unset($n);
        writeNodes($NODE_META, $nodes);

        respond(['ok' => true, 'file_path' => $relPath, 'file_name' => $fileName]);
    }

    if ($action === 'sync_nodes') {
        $body = json_decode(file_get_contents('php://input'), true);
        if (!$body || empty($body['nodes']) || !is_array($body['nodes'])) {
            respond(['ok' => false, 'error' => 'Payload nodes tidak valid'], 400);
        }
        writeNodes($NODE_META, $body['nodes']);
        respond(['ok' => true]);
    }

    if ($action === 'restore_db') {
        $body = json_decode(file_get_contents('php://input'), true);
        $certs = isset($body['certs']) && is_array($body['certs']) ? $body['certs'] : [];
        $updated = 0;
        $stmt = $pdo->prepare('UPDATE certificates SET issuer_id=?, issuer_name=?, nama=?, kegiatan=?, peringkat=?, tanggal=?, file_hash=?, block_index=? WHERE cert_id=?');
        foreach ($certs as $c) {
            $stmt->execute([
                $c['issuerId'],
                $c['issuerName'],
                $c['nama'],
                $c['kegiatan'],
                $c['peringkat'],
                $c['tanggal'],
                $c['fileHash'],
                (int)$c['blockIndex'],
                $c['certId'],
            ]);
            if ($stmt->rowCount() > 0) $updated++;
        }
        respond(['ok' => true, 'updated' => $updated]);
    }

    if ($action === 'reset') {
        $pdo->exec('TRUNCATE TABLE certificates');
        $pdo->exec('TRUNCATE TABLE issuers');
        foreach ($NODE_META as $m) {
            if (is_file($m['file'])) @unlink($m['file']);
        }
        foreach (glob(UPLOAD_DIR . '/*') ?: [] as $f) {
            if (is_file($f)) @unlink($f);
        }
        respond(['ok' => true]);
    }

    respond(['ok' => false, 'error' => 'Action tidak dikenal'], 400);
} catch (Throwable $e) {
    respond(['ok' => false, 'error' => $e->getMessage()], 500);
}
