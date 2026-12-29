<?php

namespace App\Services;

use Carbon\CarbonImmutable;

class Planner
{
    public const YEAR = 2027;

    public const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    public const CATEGORIES = [
        'income' => ['allowance' => 'Uang saku', 'extra' => 'Pemasukan tambahan'],
        'expense' => ['fuel' => 'Bensin', 'lunch' => 'Makan siang', 'snack' => 'Jajan dan camilan', 'other' => 'Lainnya'],
        'personal_transfer' => ['personal' => 'Dana kebutuhan pribadi'], 'gold_transfer' => ['gold' => 'Tabungan emas'], 'reserve_transfer' => ['reserve' => 'Dana cadangan'],
        'personal_expense' => ['skincare' => 'Skincare', 'makeup' => 'Makeup', 'clothes' => 'Pakaian', 'other' => 'Lainnya'],
        'reserve_use' => ['reserve' => 'Penggunaan cadangan'],
    ];

    public const DEFAULTS = ['daily_pages' => 5, 'mushaf_pages' => 604, 'haid_days' => 7, 'haid_quran_excluded' => true, 'weekly_allowance' => 200000, 'budget_fuel' => 30000, 'budget_lunch' => 60000, 'budget_snack' => 30000, 'budget_personal' => 25000, 'budget_gold' => 50000, 'budget_reserve' => 5000, 'gold_target' => 2600000];

    public static function today(): string
    {
        $override = config('app.planner_as_of');
        if (app()->isLocal() && is_string($override) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $override) === 1) {
            return $override;
        }

        return CarbonImmutable::today('Asia/Jakarta')->toDateString();
    }

    public static function settings(?array $saved): array
    {
        return array_replace(self::DEFAULTS, array_intersect_key($saved ?? [], self::DEFAULTS));
    }

    public static function stage(float $progress): array
    {
        return match (true) {
            $progress <= 0 => ['emoji' => '🫘', 'name' => 'Benih', 'stage' => 0],$progress < .25 => ['emoji' => '🌱', 'name' => 'Tunas', 'stage' => 1],$progress < .50 => ['emoji' => '🌿', 'name' => 'Tanaman muda', 'stage' => 2],$progress < .75 => ['emoji' => '🪴', 'name' => 'Tanaman rimbun', 'stage' => 3],$progress < 1 => ['emoji' => '🌷', 'name' => 'Mulai berbunga', 'stage' => 4],default => ['emoji' => '🌸', 'name' => 'Mekar sempurna', 'stage' => 5]
        };
    }

    public static function spiritual(array $entries, array $settings, ?string $asOf = null): array
    {
        $asOf ??= CarbonImmutable::today('Asia/Jakarta')->toDateString();
        $byDate = [];
        foreach ($entries as $entry) {
            $byDate[substr((string) $entry['date'], 0, 10)] = $entry;
        }
        $totals = array_fill_keys(['night', 'duha', 'ratib', 'qmet', 'pages', 'done', 'eligible', 'plan', 'logged', 'haid', 'pause', 'qdays'], 0);
        $months = [];
        foreach (self::MONTHS as $i => $label) {
            $month = $i + 1;
            $start = CarbonImmutable::create(2027, $month, 1, 0, 0, 0, 'Asia/Jakarta');
            $count = $start->daysInMonth;
            $s = array_fill_keys(array_keys($totals), 0);
            for ($day = 1; $day <= $count; $day++) {
                $date = $start->addDays($day - 1)->toDateString();
                $e = $byDate[$date] ?? [];
                $status = $e['status'] ?? 'draft';
                $past = $date <= $asOf;
                $recorded = $past && in_array($status, ['done', 'haid'], true);
                $pause = $past && $status === 'pause';
                $haid = $past && $status === 'haid';
                $prayer = ! $pause && ! $haid;
                $ratib = ! $pause && ! ($recorded && ($e['skip_ratib'] ?? false));
                $quran = ! $pause && ! ($haid && $settings['haid_quran_excluded']);
                $plan = 2 * (int) $prayer + (int) $ratib + (int) $quran;
                $s['plan'] += $plan;
                $s['haid'] += (int) $haid;
                $s['pause'] += (int) $pause;
                if (! $recorded) {
                    continue;
                }$s['logged']++;
                $s['eligible'] += $plan;
                $n = (int) ($prayer && ($e['night'] ?? false));
                $d = (int) ($prayer && ($e['duha'] ?? false));
                $r = (int) ($ratib && ($e['ratib'] ?? false));
                $p = max(0, (int) ($e['pages'] ?? 0));
                $q = (int) ($quran && $p >= $settings['daily_pages']);
                $s['night'] += $n;
                $s['duha'] += $d;
                $s['ratib'] += $r;
                $s['pages'] += $p;
                $s['qmet'] += $q;
                $s['qdays'] += (int) ($p > 0);
                $s['done'] += $n + $d + $r + $q;
            }
            foreach ($totals as $key => $value) {
                $totals[$key] += $s[$key];
            }$progress = $s['plan'] ? $s['done'] / $s['plan'] : 0;
            $months[] = array_merge($s, ['month' => $month, 'label' => $label, 'days' => $count, 'consistency' => $s['eligible'] ? $s['done'] / $s['eligible'] : null, 'progress' => $progress, 'plant' => self::stage($progress)]);
        }
        $pages = $totals['pages'];
        $mushaf = max(1, (int) $settings['mushaf_pages']);
        $target = 2 * $mushaf;
        $effective = max(0, 365 - 12 * (int) $settings['haid_days']);
        $needed = (int) ceil($target / max(1, $settings['daily_pages']));

        return ['months' => $months, 'totals' => array_merge($totals, ['consistency' => $totals['eligible'] ? $totals['done'] / $totals['eligible'] : null, 'progress' => $totals['plan'] ? $totals['done'] / $totals['plan'] : 0, 'khatam' => intdiv($pages, $mushaf), 'first' => min(1, $pages / $mushaf), 'second' => max(0, min(1, ($pages - $mushaf) / $mushaf)), 'remaining' => max(0, $target - $pages)]), 'plan' => ['target' => $target, 'effective' => $effective, 'needed' => $needed, 'reserve' => $effective - $needed], 'today' => $asOf];
    }

    public static function week(string $date): int
    {
        $start = CarbonImmutable::parse('2027-01-01');
        $day = (int) $start->diffInDays(CarbonImmutable::parse($date));

        return max(1, min(52, intdiv($day, 7) + 1));
    }

    private static function addFinanceEntry(array &$row, string $kind, string $category, int $amount): void
    {
        $row[$kind === 'expense' ? 'general' : $kind] += $amount;
        if ($kind === 'expense') {
            $row[$category] += $amount;
        }
        if ($kind === 'personal_expense') {
            $row[$category === 'other' ? 'personal_other' : $category] += $amount;
        }
    }

    public static function finance(iterable $entries, array $settings, bool $includeWeeks = true): array
    {
        $base = ['income' => 0, 'general' => 0, 'personal_expense' => 0, 'reserve_use' => 0, 'personal_transfer' => 0, 'gold_transfer' => 0, 'reserve_transfer' => 0, 'fuel' => 0, 'lunch' => 0, 'snack' => 0, 'other' => 0, 'skincare' => 0, 'makeup' => 0, 'clothes' => 0, 'personal_other' => 0];
        $m = array_fill(1, 12, $base);
        $w = $includeWeeks ? array_fill(1, 52, $base) : [];
        $goal = (int) $settings['gold_target'];
        foreach ($entries as $entry) {
            $date = substr((string) $entry['date'], 0, 10);
            $month = (int) substr($date, 5, 2);
            $kind = $entry['kind'];
            $category = $entry['category'];
            if (! isset($m[$month], self::CATEGORIES[$kind][$category])) {
                continue;
            }

            $amount = (int) $entry['amount'];
            self::addFinanceEntry($m[$month], $kind, $category, $amount);
            if ($includeWeeks) {
                self::addFinanceEntry($w[self::week($date)], $kind, $category, $amount);
            }
        }

        $cash = 0;
        $personal = 0;
        $gold = 0;
        $reserve = 0;
        $income = 0;
        $expenses = 0;
        $months = [];
        $totals = $base;
        $start = CarbonImmutable::parse('2027-01-01');
        foreach ($m as $i => $x) {
            foreach ($x as $key => $value) {
                $totals[$key] += $value;
            }$personalStart = $personal;
            $personal += $x['personal_transfer'] - $x['personal_expense'];
            $gold += $x['gold_transfer'];
            $reserve += $x['reserve_transfer'] - $x['reserve_use'];
            $cash += $x['income'] - $x['general'] - $x['personal_transfer'] - $x['gold_transfer'] - $x['reserve_transfer'];
            $expense = $x['general'] + $x['personal_expense'] + $x['reserve_use'];
            $income += $x['income'];
            $expenses += $expense;
            $months[] = array_merge($x, ['month' => $i, 'label' => self::MONTHS[$i - 1], 'expense' => $expense, 'cash' => $cash, 'personal_start' => $personalStart, 'personal_balance' => $personal, 'gold_balance' => $gold, 'reserve_balance' => $reserve, 'total_balance' => $cash + $personal + $gold + $reserve]);
        }
        $weeks = [];
        $cumulativeGold = 0;
        $cumulativeReserve = 0;
        foreach ($w as $i => $x) {
            $cumulativeGold += $x['gold_transfer'];
            $cumulativeReserve += $x['reserve_transfer'] - $x['reserve_use'];
            $a = $start->addDays(($i - 1) * 7);
            $b = $i === 52 ? CarbonImmutable::parse('2027-12-31') : $a->addDays(6);
            $weeks[] = array_merge($x, ['week' => $i, 'start' => $a->toDateString(), 'end' => $b->toDateString(), 'expense' => $x['general'] + $x['personal_expense'] + $x['reserve_use'], 'gold_balance' => $cumulativeGold, 'reserve_balance' => $cumulativeReserve, 'gold_progress' => $goal > 0 ? $cumulativeGold / $goal : 0]);
        }
        $totalBalance = $cash + $personal + $gold + $reserve;

        return ['months' => $months, 'weeks' => $weeks, 'totals' => array_merge($totals, ['income' => $income, 'expense' => $expenses, 'cash' => $cash, 'personal_balance' => $personal, 'gold_balance' => $gold, 'reserve_balance' => $reserve, 'total_balance' => $totalBalance, 'gold_progress' => $goal > 0 ? $gold / $goal : 0, 'gold_remaining' => max(0, $goal - $gold), 'budget_total' => $settings['budget_fuel'] + $settings['budget_lunch'] + $settings['budget_snack'] + $settings['budget_personal'] + $settings['budget_gold'] + $settings['budget_reserve']])];
    }
}
