<?php

namespace Database\Seeders;

use App\Models\LedgerEntry;
use App\Models\Reflection;
use App\Models\User;
use App\Models\WorshipEntry;
use App\Services\Planner;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PlannerDemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->isLocal() || config('database.default') !== 'sqlite'
            || basename(config('database.connections.sqlite.database')) !== 'planner-demo.sqlite') {
            throw new RuntimeException('Seeder demo hanya untuk database SQLite lokal planner-demo.sqlite.');
        }

        $password = getenv('PLANNER_DEMO_PASSWORD');
        if (! is_string($password) || strlen($password) < 8) {
            throw new RuntimeException('Isi PLANNER_DEMO_PASSWORD dengan minimal 8 karakter.');
        }

        $today = CarbonImmutable::parse(Planner::today(), 'Asia/Jakarta');
        $january = $today->startOfYear();
        $december = $january->subDay();
        DB::transaction(function () use ($password, $today, $january, $december) {
            $user = User::updateOrCreate(['email' => 'demo@example.test'], ['name' => 'Demo Nae Saenghwal', 'password' => $password]);

            foreach ([$december, $january, $today->subDays(2), $today->subDay()] as $day) {
                WorshipEntry::updateOrCreate(['user_id' => $user->id, 'date' => $day->toDateString()], [
                    'night' => true, 'duha' => true, 'ratib' => $day->day % 2 === 0, 'skip_ratib' => false,
                    'pages' => $day->day % 2 === 0 ? 8 : 5, 'status' => 'done',
                ]);
            }
            foreach ([
                [$december, 'income', 'allowance', 200000, 'Uang saku akhir Desember'],
                [$december, 'gold_transfer', 'gold', 50000, 'Saldo emas dibawa ke Januari'],
                [$january, 'expense', 'fuel', 25000, 'Bensin Januari'],
                [$today, 'expense', 'lunch', 18000, 'Makan siang contoh'],
            ] as [$day, $kind, $category, $amount, $detail]) {
                LedgerEntry::updateOrCreate([
                    'user_id' => $user->id, 'date' => $day->toDateString(), 'detail' => $detail,
                ], ['kind' => $kind, 'category' => $category, 'amount' => $amount]);
            }
            foreach ([$today->year - 1, $today->year] as $year) {
                Reflection::updateOrCreate([
                    'user_id' => $user->id, 'kind' => 'monthly', 'year' => $year, 'period' => 1,
                ], ['answers' => ["Contoh refleksi Januari $year."]]);
            }
        });
    }
}
