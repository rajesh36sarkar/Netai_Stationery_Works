<?php
/**
 * cloudinary-sign.php
 * ---------------------------------------------------------------------
 * Creates short-lived Cloudinary signatures for the Firebase admin only.
 * Server-only values are loaded from process environment variables first,
 * then from a project-root .env file for shared PHP hosting.
 * ---------------------------------------------------------------------
 */

header("Content-Type: application/json");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

require_once __DIR__ . "/environment.php";

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed"]);
    exit;
}

$api_key = environment_value("CLOUDINARY_API_KEY");
$api_secret = environment_value("CLOUDINARY_API_SECRET");
$project_id = environment_value("FIREBASE_PROJECT_ID");
$admin_uid = environment_value("FIREBASE_ADMIN_UID");

if (!$api_key || !$api_secret || !$project_id || !$admin_uid) {
    http_response_code(501);
    echo json_encode([
        "success" => false,
        "message" => "cloudinary-sign.php is not configured. Add the required server environment or .env values."
    ]);
    exit;
}

$request = json_decode(file_get_contents("php://input"), true) ?: $_POST;
$action = isset($request["action"]) ? $request["action"] : "";

function base64url_decode_value($value) {
    return base64_decode(strtr($value, "-_", "+/"));
}

function fetch_firebase_certificates() {
    $url = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
    $response = @file_get_contents($url);

    if ($response === false && function_exists("curl_init")) {
        $curl = curl_init($url);
        curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($curl, CURLOPT_TIMEOUT, 10);
        $response = curl_exec($curl);
        curl_close($curl);
    }

    return $response ? json_decode($response, true) : [];
}

function is_authorized_admin($project_id, $admin_uid) {
    $authorization = isset($_SERVER["HTTP_AUTHORIZATION"]) ? $_SERVER["HTTP_AUTHORIZATION"] : "";
    if (!preg_match('/^Bearer\s+(.+)$/', $authorization, $matches)) return false;

    $tokenParts = explode(".", $matches[1]);
    if (count($tokenParts) !== 3) return false;
    $header = json_decode(base64url_decode_value($tokenParts[0]), true);
    $claims = json_decode(base64url_decode_value($tokenParts[1]), true);
    if (!$header || !$claims || !isset($header["kid"]) || ($header["alg"] ?? "") !== "RS256") return false;
    if (($claims["aud"] ?? "") !== $project_id || ($claims["iss"] ?? "") !== "https://securetoken.google.com/" . $project_id) return false;
    if (($claims["sub"] ?? "") !== $admin_uid || ($claims["exp"] ?? 0) <= time()) return false;

    $certificates = fetch_firebase_certificates();
    $certificate = $certificates[$header["kid"]] ?? null;
    if (!$certificate) return false;

    return openssl_verify($tokenParts[0] . "." . $tokenParts[1], base64url_decode_value($tokenParts[2]), $certificate, OPENSSL_ALGO_SHA256) === 1;
}

if (!is_authorized_admin($project_id, $admin_uid)) {
    http_response_code(403);
    echo json_encode(["success" => false, "message" => "Unauthorized"]);
    exit;
}

if ($action === "destroy") {
    $public_id = isset($request["public_id"]) ? $request["public_id"] : "";
    if (!preg_match('#^nswpl/products/[A-Za-z0-9_/-]+$#', $public_id)) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Invalid product image identifier"]);
        exit;
    }

    $timestamp = time();
    $params = ["invalidate" => "true", "public_id" => $public_id, "timestamp" => $timestamp];
    ksort($params);
    $paramString = "";
    foreach ($params as $key => $value) {
        $paramString .= ($paramString ? "&" : "") . $key . "=" . $value;
    }
    echo json_encode([
        "success" => true,
        "api_key" => $api_key,
        "timestamp" => $timestamp,
        "signature" => sha1($paramString . $api_secret),
    ]);
    exit;
}

if ($action !== "upload") {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Invalid image action"]);
    exit;
}

$timestamp = time();
$folder = "nswpl/products";

// Cloudinary signature = sha1("param1=value1&param2=value2..." + api_secret), params sorted alphabetically
$params = [
    "folder" => $folder,
    "timestamp" => $timestamp,
];
ksort($params);
$paramString = "";
foreach ($params as $key => $value) {
    $paramString .= ($paramString ? "&" : "") . $key . "=" . $value;
}
$signature = sha1($paramString . $api_secret);

echo json_encode([
    "success" => true,
    "api_key" => $api_key,
    "timestamp" => $timestamp,
    "folder" => $folder,
    "signature" => $signature,
]);
