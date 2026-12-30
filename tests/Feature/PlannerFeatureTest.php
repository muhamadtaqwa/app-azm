<?php

namespace Tests\Feature;

use App\Models\LedgerEntry;
use App\Models\Reflection;
use App\Models\User;
use App\Models\WorshipEntry;
use App\Services\Planner;
use App\Services\PlannerSettings;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class PlannerFeatureTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    public function test_private_routes_and_login(): void
    {
        $this->get('/')->assertRedirect('/login');
        $user = User::factory()->create(['password' => 'password123']);
        $this->post('/login', ['email' => $user->email, 'password' => 'password123'])->assertRedirect('/');
        $this->get('/')->assertOk();
        $this->post('/logout')->assertRedirect('/login');
    }

    public function test_home_uses_the_jakarta_day_and_keeps_yesterdays_balance(): void
    {
        $user = User::factory()->create();
        WorshipEntry::create(['user_id' => $user->id, 'date' => '2028-01-01', 'status' => 'haid', 'ratib' => true, 'pages' => 5]);
        LedgerEntry::create(['user_id' => $user->id, 'date' => '2027-12-31', 'kind' => 'income', 'category' => 'allowance', 'amount' => 200000]);
        LedgerEntry::create(['user_id' => $user->id, 'date' => '2028-01-01', 'kind' => 'expense', 'category' => 'fuel', 'amount' => 25000]);
        LedgerEntry::create(['user_id' => $user->id, 'date' => '2028-01-01', 'kind' => 'reserve_use', 'category' => 'reserve', 'amount' => 1000]);
        LedgerEntry::create(['user_id' => $user->id, 'date' => '2028-01-01', 'kind' => 'gold_transfer', 'category' => 'gold', 'amount' => 5000]);

        $this->travelTo(CarbonImmutable::parse('2027-12-31 16:59:00', 'UTC'));
        $this->actingAs($user)->get('/')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('spiritual.today', '2027-12-31')->has('worship', 0)
            ->where('spiritual.today_counts', ['done' => 0, 'eligible' => 4])
            ->where('finance.todayExpense', 0)->where('finance.totals.cash', 200000)->etc());
        $this->get('/?calendarYear=2028&calendarMonth=1')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('calendar', ['year' => 2028, 'month' => 1, 'label' => 'Januari', 'days' => 31])
            ->where('worship.0.date', '2028-01-01')->where('worship.0.done', null)
            ->where('todayStatus', 'draft')->where('spiritual.today', '2027-12-31')->etc());

        $this->travelTo(CarbonImmutable::parse('2027-12-31 17:01:00', 'UTC'));
        $this->get('/')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('spiritual.today', '2028-01-01')->has('worship', 1)
            ->where('worship.0.done', 1)
            ->where('spiritual.today_counts', ['done' => 1, 'eligible' => 1])
            ->where('finance.todayExpense', 26000)->where('finance.totals.cash', 170000)->etc());
        $this->get('/?calendarYear=2027&calendarMonth=12')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('calendar.year', 2027)->where('calendar.month', 12)->has('worship', 0)
            ->where('todayStatus', 'haid')->where('spiritual.today', '2028-01-01')->etc());
        $this->get('/ibadah?catat=hari-ini&year=2027&month=12&day=31')->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Spiritual')->where('year', 2028)->where('initialTab', 'tracker')
            ->where('initialMonth', 1)->where('initialDay', 1)->etc());
        $this->get('/ibadah?tab=tracker&year=2027&month=12&day=31')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('year', 2027)->where('initialMonth', 12)->where('initialDay', 31)->etc());
    }

    public function test_worship_upsert_reflection_and_scope(): void
    {
        $u = User::factory()->create();
        $other = User::factory()->create();
        $data = ['date' => '2027-01-01', 'night' => true, 'duha' => true, 'ratib' => true, 'skip_ratib' => false, 'pages' => 5, 'status' => 'done', 'note' => ''];
        $this->actingAs($u)->post('/ibadah/catatan', $data)->assertRedirect();
        $this->post('/ibadah/catatan', array_replace($data, ['pages' => 10]))->assertRedirect();
        $this->assertDatabaseCount('worship_entries', 1);
        $this->assertDatabaseHas('worship_entries', ['user_id' => $u->id, 'pages' => 10]);
        $this->post('/refleksi', ['kind' => 'annual', 'year' => 2027, 'period' => 0, 'answers' => ['Syukur']])->assertRedirect();
        $this->post('/refleksi', ['kind' => 'annual', 'year' => 2028, 'period' => 0, 'answers' => ['Catatan baru']])->assertRedirect();
        $this->assertDatabaseCount('reflections', 2);
        $this->assertDatabaseHas('reflections', ['user_id' => $u->id, 'kind' => 'annual', 'year' => 2027, 'period' => 0]);
        $this->get('/ibadah?tab=annual&year=2028')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('year', 2028)->where('initialTab', 'annual')->missing('years')
            ->has('reflections', 1)->where('reflections.0.answers.0', 'Catatan baru')->etc());
        $this->actingAs($other)->delete('/ibadah/catatan/2027-01-01')->assertRedirect();
        $this->assertDatabaseCount('worship_entries', 1);
        $this->actingAs($u)->delete('/ibadah/catatan/2027-01-01')->assertRedirect();
        $this->assertDatabaseCount('worship_entries', 0);
    }

    public function test_finance_crud_validates_categories_and_authorization(): void
    {
        $u = User::factory()->create();
        $other = User::factory()->create();
        $data = ['date' => '2027-01-01', 'kind' => 'income', 'category' => 'allowance', 'amount' => 200000, 'detail' => 'Uang saku'];
        $this->actingAs($u)->post('/keuangan/transaksi', $data)->assertRedirect();
        $record = LedgerEntry::firstOrFail();
        $this->put('/keuangan/transaksi/'.$record->id, array_replace($data, ['amount' => 250000]))->assertRedirect();
        $this->assertDatabaseHas('ledger_entries', ['id' => $record->id, 'amount' => 250000]);
        $this->post('/keuangan/transaksi', array_replace($data, ['category' => 'fuel']))->assertSessionHasErrors('category');
        $this->post('/keuangan/transaksi', array_replace($data, ['amount' => -1]))->assertSessionHasErrors('amount');
        $this->actingAs($other)->delete('/keuangan/transaksi/'.$record->id)->assertNotFound();
        $this->actingAs($u)->get('/export/finance')->assertOk()->assertDownload('nae-saenghwal-finance.csv');
        $this->delete('/keuangan/transaksi/'.$record->id)->assertRedirect();
        $this->assertDatabaseCount('ledger_entries', 0);
    }

    public function test_settings_persist(): void
    {
        $this->travelTo(CarbonImmutable::parse('2028-01-01 14:00', 'Asia/Jakarta'));
        $u = User::factory()->create();
        $data = Planner::settings(['daily_pages' => 6, 'gold_target' => 3000000, 'budget_fuel' => 45000]);
        $this->actingAs($u)->put('/pengaturan', $data)->assertRedirect();
        $this->assertEquals(6, $u->fresh()->planner_settings['daily_pages']);
        $this->assertEquals(3000000, $u->fresh()->planner_settings['gold_target']);
        $history = PlannerSettings::forUser($u->fresh());
        $this->assertEquals(5, $history->at('2028-01-01')['daily_pages']);
        $this->assertEquals(6, $history->at('2028-01-02')['daily_pages']);
        $this->assertEquals(30000, $history->at('2028-01-02')['budget_fuel']);
        $this->assertEquals(45000, $history->at('2028-01-03')['budget_fuel']);
    }

    public function test_pages_only_send_data_needed_for_their_module(): void
    {
        $this->travelTo(CarbonImmutable::parse('2027-01-01 14:00', 'Asia/Jakarta'));
        $user = User::factory()->create();
        WorshipEntry::create(['user_id' => $user->id, 'date' => '2027-01-01', 'status' => 'done', 'note' => 'Catatan pribadi']);
        LedgerEntry::create(['user_id' => $user->id, 'date' => '2027-01-01', 'kind' => 'expense', 'category' => 'fuel', 'amount' => 21000, 'note' => 'Rincian transaksi']);
        Reflection::create(['user_id' => $user->id, 'kind' => 'monthly', 'period' => 1, 'answers' => ['Refleksi ibadah']]);
        Reflection::create(['user_id' => $user->id, 'kind' => 'finance', 'period' => 1, 'answers' => ['Refleksi keuangan']]);

        $this->actingAs($user)->get('/')->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Home')
            ->where('worship.0.date', '2027-01-01')->where('worship.0.status', 'done')->where('worship.0.done', 0)->missing('worship.0.note')
            ->where('finance.todayExpense', 21000)->missing('finance.months')->missing('finance.weeks')
            ->missing('ledger')->missing('reflections'));

        $this->get('/ibadah')->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Spiritual')->where('worship.0.note', 'Catatan pribadi')
            ->has('reflections', 1)->where('reflections.0.kind', 'monthly')
            ->missing('ledger')->missing('finance'));

        $this->get('/keuangan')->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Finance')->where('ledger.0.note', 'Rincian transaksi')
            ->where('finance.weeks.0.expense', 21000)
            ->has('reflections', 1)->where('reflections.0.kind', 'finance')
            ->missing('worship')->missing('spiritual'));
    }

    public function test_csv_streams_only_the_signed_in_users_rows_with_original_format(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $ledger = ['date' => '2027-01-01', 'kind' => 'expense', 'category' => 'fuel', 'amount' => 21000];
        LedgerEntry::create($ledger + ['user_id' => $other->id, 'note' => 'Akun lain']);
        LedgerEntry::create($ledger + ['user_id' => $user->id, 'note' => 'Bensin']);
        LedgerEntry::create(array_replace($ledger, ['user_id' => $user->id, 'date' => '2027-01-02', 'note' => 'Tunai']));
        WorshipEntry::create(['user_id' => $user->id, 'date' => '2027-01-01', 'night' => true, 'pages' => 5, 'status' => 'done']);

        $finance = $this->actingAs($user)->get('/export/finance')->assertDownload('nae-saenghwal-finance.csv');
        $this->assertSame("\xEF\xBB\xBFdate,kind,category,amount,detail,note\n2027-01-02,expense,fuel,21000,,Tunai\n2027-01-01,expense,fuel,21000,,Bensin\n", $finance->streamedContent());

        $spiritual = $this->get('/export/spiritual')->assertDownload('nae-saenghwal-spiritual.csv');
        $this->assertSame("\xEF\xBB\xBFdate,night,duha,ratib,skip_ratib,pages,status,note\n2027-01-01,1,0,0,0,5,done,\n", $spiritual->streamedContent());
    }
}
