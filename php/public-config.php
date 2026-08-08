<?php

require_once __DIR__ . "/environment.php";

header("Content-Type: application/json");
header("Cache-Control: no-store");

$firebaseConfig = [
    "apiKey" => environment_value("FIREBASE_API_KEY"),
    "authDomain" => environment_value("FIREBASE_AUTH_DOMAIN"),
    "projectId" => environment_value("FIREBASE_PROJECT_ID"),
    "storageBucket" => environment_value("FIREBASE_STORAGE_BUCKET"),
    "messagingSenderId" => environment_value("FIREBASE_MESSAGING_SENDER_ID"),
    "appId" => environment_value("FIREBASE_APP_ID"),
];

foreach ($firebaseConfig as $value) {
    if (!$value) {
        http_response_code(503);
        echo json_encode(["message" => "Public application configuration is incomplete."]);
        exit;
    }
}

$cloudinaryCloudName = environment_value("CLOUDINARY_CLOUD_NAME");
$adminUid = environment_value("FIREBASE_ADMIN_UID");

echo json_encode([
    "firebaseConfig" => $firebaseConfig,
    "cloudinaryCloudName" => $cloudinaryCloudName,
    "adminUids" => $adminUid ? [$adminUid] : [],
]);