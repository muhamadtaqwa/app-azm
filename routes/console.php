<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

Artisan::command('planner:create-user', function () {
    $name = $this->ask('Nama');
    $email = $this->ask('Email');
    $password = $this->secret('Kata sandi (minimal 8 karakter)');
    $confirmation = $this->secret('Ulangi kata sandi');
    $validation = Validator::make(['name' => $name, 'email' => $email, 'password' => $password, 'password_confirmation' => $confirmation], ['name' => 'required|string|max:100', 'email' => 'required|email|unique:users,email', 'password' => 'required|string|min:8|confirmed']);
    if ($validation->fails()) {
        foreach ($validation->errors()->all() as $err) {
            $this->error($err);
        }

return 1;
    }
    User::create(['name' => $name, 'email' => $email, 'password' => Hash::make($password)]);
    $this->info('Akun berhasil dibuat. Silakan masuk melalui /login.');

    return 0;
})->purpose('Membuat akun planner pribadi tanpa registrasi publik');

Artisan::command('planner:ensure-key', function () {
    if (filled(config('app.key'))) {
        return 0;
    }

    return $this->call('key:generate');
})->purpose('Menyiapkan kunci aplikasi untuk instalasi baru');
