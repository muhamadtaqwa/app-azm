<?php

namespace App\Services;

use Carbon\CarbonImmutable;

class Planner
{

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
            $progress <= 0 => ['emoji' => '🫘', 'name' => 'Benih', 'stage' => 0],
            $progress < .25 => ['emoji' => '🌱', 'name' => 'Tunas', 'stage' => 1],
            $progress < .60 => ['emoji' => '🪴', 'name' => 'Tumbuh', 'stage' => 2],
            $progress < 1 => ['emoji' => '🌿', 'name' => 'Kuncup', 'stage' => 3],
            default => ['emoji' => '🌻', 'name' => 'Mekar', 'stage' => 4],
        };
    }

    public static function spiritual(array $entries, PlannerSettings $history, string $asOf, int $year, bool $includeDaily = false): array
    {
        $byDate = [];
        foreach ($entries as $entry) {
            $byDate[substr((string) $entry['date'], 0, 10)] = $entry;
        }
        $totals = array_fill_keys(['night', 'duha', 'ratib', 'qmet', 'pages', 'done', 'eligible', 'plan', 'logged', 'haid', 'pause', 'qdays'], 0);
        $todayCounts = ['done' => 0, 'eligible' => 0];
        $dailyDone = [];
        $months = [];
        foreach (self::MONTHS as $i => $label) {
            $month = $i + 1;
            $start = CarbonImmutable::create($year, $month, 1, 0, 0, 0, 'Asia/Jakarta');
            $count = $start->daysInMonth;
            $s = array_fill_keys(array_keys($totals), 0);
            for ($day = 1; $day <= $count; $day++) {
                $date = $start->addDays($day - 1)->toDateString();
                $settings = $history->at($date);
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
                if ($date === $asOf) {
                    $todayCounts['eligible'] = $plan;
                }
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
                $done = $n + $d + $r + $q;
                $s['done'] += $done;
                if ($includeDaily && $plan > 0) {
                    $dailyDone[$date] = $done;
                }
                if ($date === $asOf) {
                    $todayCounts['done'] = $done;
                }
            }
            foreach ($totals as $key => $value) {
                $totals[$key] += $s[$key];
            }$progress = $s['plan'] ? $s['done'] / $s['plan'] : 0;
            $months[] = array_merge($s, ['month' => $month, 'label' => $label, 'days' => $count, 'consistency' => $s['eligible'] ? $s['done'] / $s['eligible'] : null, 'progress' => $progress, 'plant' => self::stage($progress)]);
        }
        return ['months' => $months, 'totals' => array_merge($totals, [
            'consistency' => $totals['eligible'] ? $totals['done'] / $totals['eligible'] : null,
            'progress' => $totals['plan'] ? $totals['done'] / $totals['plan'] : 0,
        ]), 'today' => $asOf, 'today_counts' => $todayCounts] + ($includeDaily ? ['daily_done' => $dailyDone] : []);
    }

    public static function tilawah(iterable $entries, PlannerSettings $history, string $today, int $year): array
    {
        $cycles = $pages = $completedThisYear = 0;
        $mushaf = (int) $history->at($today)['mushaf_pages'];
        foreach ($entries as $entry) {
            $date = substr((string) $entry['date'], 0, 10);
            $amount = (int) $entry['pages'];
            if ($date > $today || $amount <= 0 || ! in_array($entry['status'], ['done', 'haid'], true)) {
                continue;
            }

            $before = 2 * $cycles + intdiv($pages, $mushaf);
            $nextMushaf = (int) $history->at($date)['mushaf_pages'];
            if ($pages === 0) {
                $mushaf = $nextMushaf;
            }
            $pages += $amount;
            if ($pages >= 2 * $mushaf) {
                $pages -= 2 * $mushaf;
                $cycles++;
                $mushaf = $nextMushaf;
                $cycles += intdiv($pages, 2 * $mushaf);
                $pages %= 2 * $mushaf;
            }
            if ((int) substr($date, 0, 4) === $year) {
                $completedThisYear += 2 * $cycles + intdiv($pages, $mushaf) - $before;
            }
        }

        if ($pages === 0) {
            $mushaf = (int) $history->at($today)['mushaf_pages'];
        }
        $remaining = 2 * $mushaf - $pages;

        return [
            'cycle' => $cycles + 1, 'pages' => $pages, 'target' => 2 * $mushaf,
            'completed' => 2 * $cycles + intdiv($pages, $mushaf), 'completed_in_year' => $completedThisYear,
            'first' => min(1, $pages / $mushaf), 'second' => max(0, ($pages - $mushaf) / $mushaf),
            'remaining' => $remaining, 'days_remaining' => (int) ceil($remaining / $history->at($today)['daily_pages']),
        ];
    }

    public static function weekStart(string $date): CarbonImmutable
    {
        return CarbonImmutable::parse($date, 'Asia/Jakarta')->startOfWeek(CarbonImmutable::MONDAY);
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

    private static function balances(array $counts): array
    {
        return [
            'cash' => $counts['income'] - $counts['general'] - $counts['personal_transfer'] - $counts['gold_transfer'] - $counts['reserve_transfer'],
            'personal_balance' => $counts['personal_transfer'] - $counts['personal_expense'],
            'gold_balance' => $counts['gold_transfer'],
            'reserve_balance' => $counts['reserve_transfer'] - $counts['reserve_use'],
        ];
    }

    public static function finance(iterable $entries, PlannerSettings $history, int $year, string $asOf, bool $includeWeeks = true): array
    {
        $start = CarbonImmutable::create($year, 1, 1, 0, 0, 0, 'Asia/Jakarta');
        $first = $start->toDateString();
        $last = $start->endOfYear()->toDateString();
        $cutoff = min($asOf, $last);
        $firstMonday = self::weekStart($first)->toDateString();
        $lastMonday = self::weekStart($last)->toDateString();
        $weeklyCutoff = min($asOf, self::weekStart($last)->addDays(6)->toDateString());
        $base = array_fill_keys(['income', 'general', 'personal_expense', 'reserve_use', 'personal_transfer', 'gold_transfer', 'reserve_transfer', 'fuel', 'lunch', 'snack', 'other', 'skincare', 'makeup', 'clothes', 'personal_other'], 0);
        $monthCounts = array_fill(1, 12, $base);
        $weekCounts = [];
        $beforeYear = $beforeWeeks = $dayCounts = $base;

        foreach ($entries as $entry) {
            $date = substr((string) $entry['date'], 0, 10);
            $month = (int) substr($date, 5, 2);
            $kind = $entry['kind'];
            $category = $entry['category'];
            if ($date > $asOf || ! isset($monthCounts[$month], self::CATEGORIES[$kind][$category])) {
                continue;
            }

            $amount = (int) $entry['amount'];
            if ($date === $asOf) {
                self::addFinanceEntry($dayCounts, $kind, $category, $amount);
            }
            if ($date < $first) {
                self::addFinanceEntry($beforeYear, $kind, $category, $amount);
            } elseif ($date <= $cutoff) {
                self::addFinanceEntry($monthCounts[$month], $kind, $category, $amount);
            }
            if ($includeWeeks && $date <= $weeklyCutoff) {
                if ($date < $firstMonday) {
                    self::addFinanceEntry($beforeWeeks, $kind, $category, $amount);
                } else {
                    $monday = self::weekStart($date)->toDateString();
                    $weekCounts[$monday] ??= $base;
                    self::addFinanceEntry($weekCounts[$monday], $kind, $category, $amount);
                }
            }
        }

        $opening = self::balances($beforeYear);
        $balance = $opening;
        $months = [];
        $totals = $base;
        foreach ($monthCounts as $i => $counts) {
            foreach ($counts as $key => $value) {
                $totals[$key] += $value;
            }
            $monthOpening = $balance;
            foreach (self::balances($counts) as $key => $change) {
                $balance[$key] += $change;
            }
            $months[] = array_merge($counts, $balance, [
                'month' => $i, 'label' => self::MONTHS[$i - 1],
                'expense' => $counts['general'] + $counts['personal_expense'] + $counts['reserve_use'],
                'personal_start' => $monthOpening['personal_balance'], 'opening_balance' => array_sum($monthOpening),
                'total_balance' => array_sum($balance),
            ]);
        }

        $weeks = [];
        $weekBalance = self::balances($beforeWeeks);
        $budgetKeys = array_flip([...PlannerSettings::BUDGET_KEYS, 'weekly_allowance']);
        for ($monday = self::weekStart($first); $includeWeeks && $monday->toDateString() <= $lastMonday; $monday = $monday->addWeek()) {
            $weekDate = $monday->toDateString();
            $end = $monday->addDays(6)->toDateString();
            $counts = $weekCounts[$weekDate] ?? $base;
            foreach (self::balances($counts) as $key => $change) {
                $weekBalance[$key] += $change;
            }
            $weeks[] = array_merge($counts, [
                'week' => $monday->isoWeek(), 'start' => $weekDate, 'end' => $end,
                'expense' => $counts['general'] + $counts['personal_expense'] + $counts['reserve_use'],
                'gold_balance' => $weekBalance['gold_balance'], 'reserve_balance' => $weekBalance['reserve_balance'],
                'gold_progress' => $weekBalance['gold_balance'] / $history->at(min($end, $weeklyCutoff))['gold_target'],
                'budget' => array_intersect_key($history->at($weekDate), $budgetKeys),
            ]);
        }

        $goal = $history->at($cutoff)['gold_target'];
        $budget = $history->at(self::weekStart($cutoff)->toDateString());

        return ['months' => $months, 'weeks' => $weeks, 'today_expense' => $dayCounts['general'] + $dayCounts['personal_expense'] + $dayCounts['reserve_use'], 'totals' => array_merge($totals, $balance, [
            'expense' => $totals['general'] + $totals['personal_expense'] + $totals['reserve_use'],
            'opening_balance' => array_sum($opening), 'total_balance' => array_sum($balance),
            'gold_target' => $goal, 'gold_progress' => $balance['gold_balance'] / $goal,
            'gold_remaining' => max(0, $goal - $balance['gold_balance']), 'weekly_allowance' => $budget['weekly_allowance'],
            'budget_total' => array_sum(array_intersect_key($budget, array_flip(PlannerSettings::BUDGET_KEYS))),
        ])];
    }
}
