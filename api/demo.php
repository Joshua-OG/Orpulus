<?php
/**
 * Orpulus: demo and consulting requests
 * Accepts: POST JSON { name, company, email, interest, message, website }
 * Stores to: demo_requests table in ../db/subscribers.db (see admin/)
 * Emails each request to the addresses in orpulus-notify.txt (see notify() below).
 * Sends the visitor a short confirmation (see confirm()).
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
$thanks = 'Thank you. Your request is in, and we will get back to you within a week.';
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

    // Anyone can type someone else's address, so confirm once per address per day, and at most 20 an hour.
    $sameAddress = $pdo->prepare("SELECT COUNT(*) FROM demo_requests WHERE email = ? AND created_at > datetime('now', '-1 day')");
    $sameAddress->execute([$email]);
    $lastHour = (int)$pdo->query("SELECT COUNT(*) FROM demo_requests WHERE created_at > datetime('now', '-1 hour')")->fetchColumn();
    $confirm = (int)$sameAddress->fetchColumn() === 1 && $lastHour <= 20;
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
try {
    if ($confirm) confirm($name, $email);
} catch (Throwable $e) {
    error_log('Orpulus demo confirmation error: ' . $e->getMessage());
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
            ? brevo_send('Orpulus website', lt_mail_from(), $address, $email, $subject, $html, $text)
            : lt_mail_send_one($address, $subject, $html, $text, null);
        lt_log($ok ? 'info' : 'error', $ok ? 'Demo request email accepted' : 'Demo request email failed', ['to' => $address, 'error' => $error]);
    }
}

/**
 * Tell the visitor their request arrived. It never repeats what they typed, beyond a plain first name,
 * so the form cannot be used to send someone else's words from our address.
 */
function confirm(string $name, string $email): void {
    $mailer = __DIR__ . '/livetrader/mailer.php';
    if (!is_file($mailer)) return;
    require_once $mailer;

    $first = preg_split('/\s+/', $name)[0] ?? '';
    $hello = preg_match("/^[\p{L}'\-]{1,30}$/u", $first) ? "Hi $first," : 'Hello,';
    $lines = [
        $hello,
        'Thank you for contacting Orpulus. We have your request, and we will get back to you within a week.',
        'If you would like to add anything in the meantime, just reply to this email.',
    ];
    $note = 'You are getting this one-time message because this address was entered in the request form at orpulus.com. If that was not you, you can ignore it.';
    $text = implode("\n\n", $lines) . "\n\nOrpulus\nAustin, Texas area\nhttps://orpulus.com\n\n$note\n";
    $html = '<!DOCTYPE html><html lang="en"><body style="margin:0;padding:24px;font:16px/1.6 Arial,Helvetica,sans-serif;color:#1f2937"><div style="max-width:560px">';
    foreach ($lines as $line) $html .= '<p>' . htmlspecialchars($line, ENT_QUOTES, 'UTF-8') . '</p>';
    $html .= '<p>Orpulus<br>Austin, Texas area<br><a href="https://orpulus.com" style="color:#4F46E5">orpulus.com</a></p>'
        . '<p style="font-size:13px;color:#6b7280">' . $note . '</p></div></body></html>';
    $subject = 'We received your request';

    // From the real mailbox, so replies reach us.
    $from = 'info@orpulus.com';
    [$ok, $error] = lt_mail_transport() === 'brevo_api'
        ? brevo_send('Orpulus', $from, $email, $from, $subject, $html, $text)
        : lt_mail_send_one($email, $subject, $html, $text, null);
    lt_log($ok ? 'info' : 'error', $ok ? 'Demo confirmation accepted' : 'Demo confirmation failed', ['to' => $email, 'error' => $error]);
}

function brevo_send(string $fromName, string $from, string $to, string $replyTo, string $subject, string $html, string $text): array {
    $ch = curl_init('https://api.brevo.com/v3/smtp/email');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode([
            'sender' => ['name' => $fromName, 'email' => $from],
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
