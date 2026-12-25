<?php
/**
 * Orpulus: demo and consulting requests
 * Accepts: POST JSON { name, company, email, interest, message, website }
 * Stores to: demo_requests table in ../db/subscribers.db (see admin/)
 * Emails each request to the addresses in orpulus-notify.txt (see notify() below).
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

// The request is saved, so answer the visitor now and send the email after.
ignore_user_abort(true);
echo json_encode(['success' => true, 'message' => $thanks]);
if (function_exists('litespeed_finish_request')) litespeed_finish_request();
elseif (function_exists('fastcgi_finish_request')) fastcgi_finish_request();

try {
    notify($name, $company, $email, $interest, $message);
} catch (Throwable $e) {
    error_log('Orpulus demo notification error: ' . $e->getMessage());
}

/**
 * Email the request to the team, using the mail setup Live Trader already has on the server.
 * Recipients: one address per line in orpulus-notify.txt, in the folder above the web root.
 * Results go to the Live Trader log, which the admin console shows.
 */
function notify(string $name, string $company, string $email, string $interest, string $message): void {
    $list = dirname(__DIR__, 2) . '/orpulus-notify.txt';
    $mailer = __DIR__ . '/livetrader/mailer.php';
    if (!is_file($list) || !is_file($mailer)) {
        error_log('Orpulus demo notification skipped: no recipient list or mailer.');
        return;
    }
    $to = array_values(array_filter(array_map('trim', file($list)), fn($a) => (bool)filter_var($a, FILTER_VALIDATE_EMAIL)));
    if (!$to) {
        error_log('Orpulus demo notification skipped: no valid recipients.');
        return;
    }
    require_once $mailer;

    $wants = ['demo' => 'A Suite demo', 'consulting' => 'Consulting help', 'both' => 'A Suite demo and consulting help'][$interest];
    $rows = ['Name' => $name, 'Company' => $company, 'Email' => $email, 'Would like' => $wants, 'Message' => $message === '' ? '(none)' : $message];
    $text = "New request from orpulus.com\n\n";
    $html = '<h2 style="font:600 18px sans-serif">New request from orpulus.com</h2><table style="font:15px/1.5 sans-serif" cellpadding="6">';
    foreach ($rows as $label => $value) {
        $text .= "$label: $value\n";
        $html .= '<tr><td valign="top" style="color:#666">' . $label . '</td><td>' . nl2br(htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')) . '</td></tr>';
    }
    $text .= "\nTo answer, write to $email.\n";
    $html .= '</table><p style="font:15px sans-serif">To answer, write to <a href="mailto:' . htmlspecialchars($email, ENT_QUOTES, 'UTF-8') . '">' . htmlspecialchars($email, ENT_QUOTES, 'UTF-8') . '</a>.</p>';
    $subject = lt_mail_header_plain("Demo request: $name, $company");

    foreach ($to as $address) {
        // Brevo gets a reply-to, so pressing Reply reaches the visitor.
        [$ok, $error] = lt_mail_transport() === 'brevo_api'
            ? brevo_send($address, $email, $subject, $html, $text)
            : lt_mail_send_one($address, $subject, $html, $text, null);
        lt_log($ok ? 'info' : 'error', $ok ? 'Demo request email accepted' : 'Demo request email failed', ['to' => $address, 'error' => $error]);
    }
}

function brevo_send(string $to, string $replyTo, string $subject, string $html, string $text): array {
    $ch = curl_init('https://api.brevo.com/v3/smtp/email');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode([
            'sender' => ['name' => 'Orpulus website', 'email' => lt_mail_from()],
            'to' => [['email' => $to]],
            'replyTo' => ['email' => $replyTo],
            'subject' => $subject,
            'htmlContent' => $html,
            'textContent' => $text,
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => ['accept: application/json', 'content-type: application/json', 'api-key: ' . lt_brevo_api_key()],
    ]);
    $body = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    if ($status >= 200 && $status < 300) return [true, ''];
    return [false, $body === false ? curl_error($ch) : "HTTP $status: " . substr((string)$body, 0, 200)];
}
