<?php

use App\Http\Controllers\PlannerController as P;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::middleware('guest')->group(function () {
    Route::get('/login', fn () => Inertia::render('Login'))->name('login');
    Route::post('/login', [P::class, 'login'])->middleware('throttle:8,1');
});
Route::middleware('auth')->group(function () {
    Route::get('/', [P::class, 'home']);
    Route::get('/ibadah', [P::class, 'spiritual']);
    Route::get('/keuangan', [P::class, 'finance']);
    Route::get('/pengaturan', [P::class, 'settings']);
    Route::post('/logout', [P::class, 'logout']);
    Route::post('/ibadah/catatan', [P::class, 'worshipSave']);
    Route::delete('/ibadah/catatan/{date}', [P::class, 'worshipDelete']);
    Route::post('/refleksi', [P::class, 'reflectionSave']);
    Route::post('/keuangan/transaksi', [P::class, 'ledgerCreate']);
    Route::put('/keuangan/transaksi/{id}', [P::class, 'ledgerUpdate']);
    Route::delete('/keuangan/transaksi/{id}', [P::class, 'ledgerDelete']);
    Route::put('/pengaturan', [P::class, 'saveSettings']);
    Route::get('/export/{module}', [P::class, 'export']);
});
