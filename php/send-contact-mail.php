<?php
/**
 * send-contact-mail.php
 * ---------------------------------------------------------------------
 * Optional helper: sends an email notification to the shop owner whenever
 * someone submits the Contact form. The form already saves the message to
 * Firestore directly from the browser — this script is a "nice to have"
 * add-on that works because Hostinger's shared hosting supports PHP.
 *
 * If this script fails or is unreachable, the contact form still succeeds
 * (the JS call is fire-and-forget), so nothing breaks if you skip this file.
 *
 * SETUP:
 *   1. Update $to_email below to the address that should receive leads.
 *   2. Most Hostinger shared hosting plans support PHP's mail() function
 *      out of the box. If emails don't arrive, check your hosting panel's
 *      "Email" section, or switch to SMTP (see note at the bottom).
 * ---------------------------------------------------------------------
 */

header("Content-Type: application/json");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed"]);
    exit;
}

$clientIp = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$rateLimitFile = sys_get_temp_dir() . "/nswpl-contact-" . hash('sha256', $clientIp);
if (is_file($rateLimitFile) && filemtime($rateLimitFile) > time() - 60) {
    http_response_code(429);
    echo json_encode(["success" => false, "message" => "Please wait before sending another message."]);
    exit;
}

$to_email = "nswplsaha@yahoo.com"; // <-- change if needed

$input = json_decode(file_get_contents("php://input"), true);
if (!$input) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Invalid payload"]);
    exit;
}

$name    = isset($input['name']) ? strip_tags($input['name']) : '';
$email   = isset($input['email']) ? filter_var($input['email'], FILTER_SANITIZE_EMAIL) : '';
$phone   = isset($input['phone']) ? strip_tags($input['phone']) : '';
$subject = isset($input['subject']) && $input['subject'] !== '' ? strip_tags($input['subject']) : 'General Inquiry';
$message = isset($input['message']) ? strip_tags($input['message']) : '';

if (!$name || !$email || !$message) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Missing required fields"]);
    exit;
}

touch($rateLimitFile);

$mail_subject = "New Website Inquiry: " . $subject;
$mail_body = "You have a new message from the NSWPL website contact form:\n\n"
    . "Name: $name\n"
    . "Email: $email\n"
    . "Phone: $phone\n"
    . "Subject: $subject\n\n"
    . "Message:\n$message\n";

$host = preg_replace('/[^A-Za-z0-9.-]/', '', $_SERVER['HTTP_HOST'] ?? 'netaistationeryworks.in');
$headers = "From: NSWPL Website <no-reply@" . ($host ?: 'netaistationeryworks.in') . ">\r\n";
$headers .= "Reply-To: $email\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";

$sent = @mail($to_email, $mail_subject, $mail_body, $headers);

echo json_encode(["success" => (bool) $sent]);

/**
 * NOTE ON SMTP:
 * Some hosts disable the plain mail() function for deliverability reasons.
 * If emails aren't arriving, install PHPMailer via composer and send
 * through your Hostinger SMTP credentials (Hosting -> Emails -> Connect
 * Apps / SMTP details) instead of mail(). This file intentionally avoids
 * external dependencies to keep deployment to "just upload the folder".
 */
