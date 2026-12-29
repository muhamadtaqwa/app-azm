<?php

namespace Tests\Feature;

use App\Models\LedgerEntry;
use App\Models\Reflection;
use App\Models\User;
use App\Models\WorshipEntry;
use App\Services\Planner;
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

    public function test_worship_upsert_reflection_and_scope(): void
    {
        $u = User::factory()->create();
        $other = User::factory()->create();
        $data = ['date' => '2027-01-01', 'night' => true, 'duha' => true, 'ratib' => true, 'skip_ratib' => false, 'pages' => 5, 'status' => 'done', 'note' => ''];
        $this->actingAs($u)->post('/ibadah/catatan', $data)->assertRedirect();
        $this->post('/ibadah/catatan', array_replace($data, ['pages' => 10]))->assertRedirect();
        $this->assertDatabaseCount('worship_entries', 1);
        $this->assertDatabaseHas('worship_entries', ['user_id' => $u->id, 'pages' => 10]);
        $this->post('/refleksi', ['kind' => 'annual', 'period' => 0, 'answers' => ['Syukur']])->assertRedirect();
        $this->assertDatabaseHas('reflections', ['user_id' => $u->id, 'kind' => 'annual', 'period' => 0]);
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
        $u = User::factory()->create();
        $data = Planner::settings(['daily_pages' => 6, 'gold_target' => 3000000]);
        $this->actingAs($u)->put('/pengaturan', $data)->assertRedirect();
        $this->assertEquals(6, $u->fresh()->planner_settings['daily_pages']);
        $this->assertEquals(3000000, $u->fresh()->planner_settings['gold_target']);
    }

    public function test_pages_only_send_data_needed_for_their_module(): void
    {
        $user = User::factory()->create();
        WorshipEntry::create(['user_id' => $user->id, 'date' => '2027-01-01', 'status' => 'done', 'note' => 'Catatan pribadi']);
        LedgerEntry::create(['user_id' => $user->id, 'date' => '2027-01-01', 'kind' => 'expense', 'category' => 'fuel', 'amount' => 21000, 'note' => 'Rincian transaksi']);
        Reflection::create(['user_id' => $user->id, 'kind' => 'monthly', 'period' => 1, 'answers' => ['Refleksi ibadah']]);
        Reflection::create(['user_id' => $user->id, 'kind' => 'finance', 'period' => 1, 'answers' => ['Refleksi keuangan']]);

        $this->actingAs($user)->get('/')->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Home')
            ->where('worship.0.date', '2027-01-01')->where('worship.0.status', 'done')->missing('worship.0.note')
            ->where('finance.months.0.expense', 21000)->missing('finance.weeks')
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
