<?php

return [
    // تسجيل أدمن جديد: مقفول افتراضيًا. افتحه مؤقتًا في .env أول مرة بس.
    'admin_registration_enabled' => (bool) env('PLATFORM_ADMIN_REGISTRATION_ENABLED', false),
    'admin_registration_key'     => env('PLATFORM_ADMIN_REGISTRATION_KEY'),
];
