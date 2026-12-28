<?php

return [
    // Код для создания первого аккаунта на сайте. Пусто — создание закрыто.
    'setup_code' => env('PLANNER_SETUP_CODE', ''),

    // Контракт общий для всех частей: в сборке лежит внутри сервера, при разработке — рядом.
    'contract' => is_dir(base_path('contract')) ? base_path('contract') : base_path('../contract'),
];
