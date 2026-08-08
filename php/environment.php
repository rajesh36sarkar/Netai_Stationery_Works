<?php

function environment_value($name) {
    $value = getenv($name);
    if ($value !== false && $value !== "") return $value;

    static $environment = null;
    if ($environment === null) {
        $envPath = dirname(__DIR__) . "/.env";
        $environment = is_readable($envPath) ? (parse_ini_file($envPath, false, INI_SCANNER_RAW) ?: []) : [];
    }
    return $environment[$name] ?? "";
}