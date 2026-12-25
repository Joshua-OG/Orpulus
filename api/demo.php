<?php
/**
 * Orpulus: demo and consulting requests
 * Accepts: POST JSON { name, company, email, interest, message, website }
 * Stores to: demo_requests table in ../db/subscribers.db (see admin/)
 * "website" is a trap field: people never see it, so anything in it is spam.
 */

header('Content-Type: application/json');

function reply(int $code, bool $ok, string $message): void {
    http_response_code($code);
    echo json_encode(['success' => $ok, 'message' => $message]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') reply(405, false, 'Method not allowed');

$data = json_decode(file_get_contents('php://input', false, null, 0, 20000), true);
if (!is_array($data)) reply(400, false, 'The request could not be read.');

$text = fn(string $k): string => is_string($data[$k] ?? null) ? trim($data[$k]) : '';
$thanks = 'Thank you. Your request is in, and we will reply by email.';
if ($text('website') !== '') reply(200, true, $thanks);

[$name, $company, $email, $message] = [$text('name'), $text('company'), strtolower($text('email')), $text('message')];
$interest = in_array($text('interest'), ['demo', 'consulting', 'both'], true) ? $text('interest') : 'demo';

if ($name === '' || strlen($name) > 480) reply(422, false, 'Please add your name.');
if ($company === '' || strlen($company) > 640) reply(422, false, 'Please add your company.');
if (strlen($email) > 255 || !filter_var($email, FILTER_VALIDATE_EMAIL)) reply(422, false, 'Please add a valid email address.');
if (strlen($message) > 12000) reply(422, false, 'Please shorten your message.');

try {
    $dir = __DIR__ . '/../db';
    if (!is_dir($dir)) mkdir($dir, 0750, true);
    $pdo = new PDO('sqlite:' . $dir . '/subscribers.db');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS demo_requests (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            name       TEXT NOT NULL,
            company    TEXT NOT NULL,
            email      TEXT NOT NULL,
            interest   TEXT NOT NULL,
            message    TEXT NOT NULL DEFAULT '',
            ip         TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ");
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $recent = $pdo->prepare("SELECT COUNT(*) FROM demo_requests WHERE ip = ? AND created_at > datetime('now', '-10 minutes')");
    $recent->execute([$ip]);
    if ((int)$recent->fetchColumn() >= 5) reply(429, false, 'That is a lot of requests at once. Please try again in ten minutes.');

    $pdo->prepare('INSERT INTO demo_requests (name, company, email, interest, message, ip) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([$name, $company, $email, $interest, $message, $ip]);
} catch (Throwable $e) {
    error_log('Orpulus demo request error: ' . $e->getMessage());
    reply(500, false, 'Server error.');
}
reply(200, true, $thanks);
