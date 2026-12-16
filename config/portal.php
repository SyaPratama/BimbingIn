<?php

return [

    'documents' => [
        'disk' => env('PORTAL_DOCUMENT_DISK', 'private'),
        'max_size_mb' => (int) env('PORTAL_DOCUMENT_MAX_SIZE_MB', 15),
        'max_size_kb' => (int) env('PORTAL_DOCUMENT_MAX_SIZE_MB', 15) * 1024,
    ],

    'max_body_size_mb' => (int) env('PORTAL_MAX_BODY_SIZE_MB', 20),

];
