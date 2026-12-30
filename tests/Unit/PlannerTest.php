<?php

namespace Tests\Unit;

use App\Services\Planner;
use App\Services\PlannerSettings;
use PHPUnit\Framework\TestCase;

class PlannerTest extends TestCase
{
    public function test_initial_spiritual_plan_has_no_false_failures(): void
    {
        $s = Planner::spiritual([], new PlannerSettings(Planner::DEFAULTS), '2028-02-29', 2028);
        $this->assertSame(1464, $s['totals']['plan']);
        $this->assertNull($s['totals']['consistency']);
        $this->assertSame(0, $s['totals']['pages']);
        $this->assertSame('Benih', $s['months'][0]['plant']['name']);
        $this->assertSame(29, $s['months'][1]['days']);
    }

    public function test_haid_jeda_future_and_growth_are_separate(): void
    {
        $entries = [['date' => '2027-01-01', 'status' => 'done', 'night' => true, 'duha' => true, 'ratib' => true, 'pages' => 5], ['date' => '2027-01-02', 'status' => 'haid', 'ratib' => true, 'pages' => 2], ['date' => '2027-01-03', 'status' => 'done', 'night' => true, 'duha' => true, 'ratib' => true, 'pages' => 100], ['date' => '2027-01-04', 'status' => 'pause', 'pages' => 50]];
        $history = new PlannerSettings(Planner::DEFAULTS);
        $s = Planner::spiritual($entries, $history, '2027-01-02', 2027, includeDaily: true);
        $m = $s['months'][0];
        $this->assertSame(5, $m['done']);
        $this->assertSame(5, $m['eligible']);
        $this->assertSame(121, $m['plan']);
        $this->assertEquals(1, $m['consistency']);
        $this->assertEquals(5 / 121, $m['progress']);
        $this->assertSame(7, $m['pages']);
        $this->assertSame('Tunas', $m['plant']['name']);
        $this->assertSame(['2027-01-01' => 4, '2027-01-02' => 1], $s['daily_done']);
        $entries[1]['skip_ratib'] = true;
        $m = Planner::spiritual($entries, $history, '2027-01-02', 2027)['months'][0];
        $this->assertSame(4, $m['eligible']);
        $this->assertSame(120, $m['plan']);
        $this->assertEquals(1, $m['consistency']);
        $settings = new PlannerSettings(Planner::settings(['haid_quran_excluded' => false]));
        $entries[1]['skip_ratib'] = false;
        $entries[1]['pages'] = 5;
        $s = Planner::spiritual($entries, $settings, '2027-01-02', 2027);
        $this->assertSame(6, $s['totals']['done']);
        $this->assertSame(6, $s['totals']['eligible']);
        $entries[0]['pages'] = 604;
        $entries[1]['pages'] = 604;
        $journey = Planner::tilawah($entries, $settings, '2027-01-02', 2027);
        $this->assertSame(2, $journey['completed']);
        $this->assertSame(2, $journey['cycle']);
        $this->assertSame(0, $journey['pages']);
        $this->assertSame(1208, $journey['remaining']);
    }

    public function test_all_plant_boundaries(): void
    {
        $cases = [
            [0, 0, 'Benih'], [.01, 1, 'Tunas'], [.249, 1, 'Tunas'], [.25, 2, 'Tumbuh'],
            [.599, 2, 'Tumbuh'], [.60, 3, 'Kuncup'], [.999, 3, 'Kuncup'], [1, 4, 'Mekar'],
        ];
        foreach ($cases as [$progress, $stage, $name]) {
            $plant = Planner::stage($progress);
            $this->assertSame($stage, $plant['stage']);
            $this->assertSame($name, $plant['name']);
        }
        $this->assertSame('🌻', Planner::stage(1)['emoji']);
    }

    public function test_finance_ledger_rollover_and_no_transfer_double_counting(): void
    {
        $row = fn ($kind, $category, $amount, $date = '2027-01-01') => compact('kind', 'category', 'amount', 'date');
        $entries = [$row('income', 'allowance', 200000), $row('expense', 'fuel', 30000), $row('expense', 'lunch', 60000), $row('expense', 'snack', 30000), $row('personal_transfer', 'personal', 25000), $row('gold_transfer', 'gold', 50000), $row('reserve_transfer', 'reserve', 5000), $row('personal_expense', 'skincare', 10000, '2027-02-01'), $row('reserve_use', 'reserve', 2000, '2027-02-01')];
        $r = Planner::finance($entries, new PlannerSettings(Planner::DEFAULTS), 2027, '2028-01-02');
        $t = $r['totals'];
        $this->assertSame(200000, $t['income']);
        $this->assertSame(132000, $t['expense']);
        $this->assertSame(0, $t['cash']);
        $this->assertSame(15000, $t['personal_balance']);
        $this->assertSame(50000, $t['gold_balance']);
        $this->assertSame(3000, $t['reserve_balance']);
        $this->assertSame(68000, $t['total_balance']);
        $this->assertSame(25000, $r['months'][1]['personal_start']);
        $this->assertSame(15000, $r['months'][1]['personal_balance']);
        $this->assertCount(53, $r['weeks']);
        $this->assertSame('2026-12-28', $r['weeks'][0]['start']);
        $this->assertSame('2028-01-02', $r['weeks'][52]['end']);
        $this->assertSame(200000, $t['budget_total']);
    }

    public function test_calendar_years_keep_balances_and_share_cross_year_weeks(): void
    {
        $entries = [
            ['date' => '2027-12-31', 'kind' => 'income', 'category' => 'allowance', 'amount' => 200000],
            ['date' => '2027-12-31', 'kind' => 'gold_transfer', 'category' => 'gold', 'amount' => 50000],
            ['date' => '2028-01-01', 'kind' => 'expense', 'category' => 'fuel', 'amount' => 25000],
        ];
        $history = new PlannerSettings(Planner::DEFAULTS, ['2028-01-03' => ['budget_fuel' => 45000]]);
        $old = Planner::finance($entries, $history, 2027, '2028-01-04');
        $new = Planner::finance($entries, $history, 2028, '2028-01-04');

        $this->assertSame(0, $old['totals']['expense']);
        $this->assertSame(0, $new['totals']['income']);
        $this->assertSame(200000, $new['months'][0]['opening_balance']);
        $this->assertSame(125000, $new['totals']['cash']);
        $this->assertSame(50000, $new['totals']['gold_balance']);
        $this->assertSame($old['weeks'][52], $new['weeks'][0]);
        $this->assertSame(25000, $new['weeks'][0]['fuel']);
        $this->assertSame(30000, $new['weeks'][0]['budget']['budget_fuel']);
        $this->assertSame(45000, $new['weeks'][1]['budget']['budget_fuel']);
    }

    public function test_target_history_and_extra_pages_survive_new_year(): void
    {
        $history = new PlannerSettings(Planner::DEFAULTS, ['2028-01-01' => ['daily_pages' => 8, 'mushaf_pages' => 600]]);
        $entries = [
            ['date' => '2027-12-29', 'status' => 'done', 'pages' => 1200],
            ['date' => '2027-12-30', 'status' => 'done', 'pages' => 5],
            ['date' => '2028-01-01', 'status' => 'done', 'pages' => 6],
        ];
        $this->assertSame(2, Planner::spiritual($entries, $history, '2028-01-01', 2027)['months'][11]['qmet']);
        $this->assertSame(0, Planner::spiritual($entries, $history, '2028-01-01', 2028)['months'][0]['qmet']);
        $journey = Planner::tilawah($entries, $history, '2028-01-01', 2028);
        $this->assertSame(2, $journey['completed']);
        $this->assertSame(1, $journey['completed_in_year']);
        $this->assertSame(3, $journey['pages']);
        $this->assertSame(1200, $journey['target']);
    }
}
