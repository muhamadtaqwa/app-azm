<?php

namespace Tests\Unit;

use App\Services\Planner;
use PHPUnit\Framework\TestCase;

class PlannerTest extends TestCase
{
    public function test_initial_spiritual_plan_has_no_false_failures(): void
    {
        $s = Planner::spiritual([], Planner::DEFAULTS, '2027-01-01');
        $this->assertSame(['target' => 1208, 'effective' => 281, 'needed' => 242, 'reserve' => 39], $s['plan']);
        $this->assertSame(1460, $s['totals']['plan']);
        $this->assertNull($s['totals']['consistency']);
        $this->assertSame(0, $s['totals']['pages']);
        $this->assertSame('Benih', $s['months'][0]['plant']['name']);
        $this->assertSame(28, $s['months'][1]['days']);
    }

    public function test_haid_jeda_future_and_growth_are_separate(): void
    {
        $entries = [['date' => '2027-01-01', 'status' => 'done', 'night' => true, 'duha' => true, 'ratib' => true, 'pages' => 5], ['date' => '2027-01-02', 'status' => 'haid', 'ratib' => true, 'pages' => 2], ['date' => '2027-01-03', 'status' => 'done', 'night' => true, 'duha' => true, 'ratib' => true, 'pages' => 100], ['date' => '2027-01-04', 'status' => 'pause', 'pages' => 50]];
        $s = Planner::spiritual($entries, Planner::DEFAULTS, '2027-01-02');
        $m = $s['months'][0];
        $this->assertSame(5, $m['done']);
        $this->assertSame(5, $m['eligible']);
        $this->assertSame(121, $m['plan']);
        $this->assertEquals(1, $m['consistency']);
        $this->assertEquals(5 / 121, $m['progress']);
        $this->assertSame(7, $m['pages']);
        $this->assertSame('Tunas', $m['plant']['name']);
        $entries[1]['skip_ratib'] = true;
        $m = Planner::spiritual($entries, Planner::DEFAULTS, '2027-01-02')['months'][0];
        $this->assertSame(4, $m['eligible']);
        $this->assertSame(120, $m['plan']);
        $this->assertEquals(1, $m['consistency']);
        $settings = Planner::settings(['haid_quran_excluded' => false]);
        $entries[1]['skip_ratib'] = false;
        $entries[1]['pages'] = 5;
        $s = Planner::spiritual($entries, $settings, '2027-01-02');
        $this->assertSame(6, $s['totals']['done']);
        $this->assertSame(6, $s['totals']['eligible']);
        $entries[0]['pages'] = 604;
        $entries[1]['pages'] = 604;
        $s = Planner::spiritual($entries, $settings, '2027-01-02');
        $this->assertSame(2, $s['totals']['khatam']);
        $this->assertSame(0, $s['totals']['remaining']);
        $this->assertEquals(1, $s['totals']['first']);
        $this->assertEquals(1, $s['totals']['second']);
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
        $r = Planner::finance($entries, Planner::DEFAULTS);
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
        $this->assertCount(52,$r['weeks']);
        $this->assertSame('2027-12-31',$r['weeks'][51]['end']);
        $this->assertSame(52,Planner::week('2027-12-31'));
        $this->assertSame(200000,$t['budget_total']);
    }
}
