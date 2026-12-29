<?php

namespace App\Http\Controllers;

use App\Models\LedgerEntry;
use App\Models\Reflection;
use App\Models\WorshipEntry;
use App\Services\Planner;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class PlannerController extends Controller
{
    private function worshipQuery(int $userId): Builder
    {
        return WorshipEntry::query()->where('user_id', $userId)->orderBy('date');
    }

    private function ledgerQuery(int $userId): Builder
    {
        return LedgerEntry::query()->where('user_id', $userId)->latest('date')->latest('id');
    }

    private function reflections(int $userId, array $kinds): array
    {
        return Reflection::query()->where('user_id', $userId)->whereIn('kind', $kinds)
            ->get(['kind', 'period', 'answers'])->toArray();
    }

    public function home(Request $request)
    {
        $user = $request->user();
        $settings = Planner::settings($user->planner_settings);
        $worship = $this->worshipQuery($user->id)
            ->get(['date', 'night', 'duha', 'ratib', 'skip_ratib', 'pages', 'status'])->toArray();
        $ledger = $this->ledgerQuery($user->id)->reorder()->select('date', 'kind', 'category', 'amount')
            ->cursor()->map(fn (LedgerEntry $entry) => $entry->attributesToArray());
        $finance = Planner::finance($ledger, $settings, includeWeeks: false);
        $expenseFields = array_flip(['label', 'expense', 'general', 'personal_expense', 'reserve_use']);

        return Inertia::render('Home', [
            'goldTarget' => $settings['gold_target'],
            'worship' => array_map(fn (array $entry) => ['date' => $entry['date'], 'status' => $entry['status']], $worship),
            'spiritual' => Planner::spiritual($worship, $settings, Planner::today()),
            'finance' => [
                'months' => array_map(fn (array $month) => array_intersect_key($month, $expenseFields), $finance['months']),
                'totals' => array_intersect_key($finance['totals'], array_flip(['cash', 'gold_balance', 'gold_progress'])),
            ],
        ]);
    }

    public function spiritual(Request $request)
    {
        $user = $request->user();
        $settings = Planner::settings($user->planner_settings);
        $worship = $this->worshipQuery($user->id)
            ->get(['id', 'date', 'night', 'duha', 'ratib', 'skip_ratib', 'pages', 'status', 'note'])->toArray();
        $today = Planner::today();
        $defaultMonth = (int) substr($today, 0, 4) === Planner::YEAR ? (int) substr($today, 5, 2) : 1;

        $tab = $request->query('tab', 'garden');
        if (! in_array($tab, ['garden', 'tracker', 'reflection', 'annual'], true)) {
            $tab = 'garden';
        }

        return Inertia::render('Spiritual', [
            'settings' => $settings,
            'worship' => $worship,
            'spiritual' => Planner::spiritual($worship, $settings, $today),
            'reflections' => $this->reflections($user->id, ['monthly', 'annual']),
            'initialTab' => $tab,
            'initialMonth' => max(1, min(12, (int) $request->query('month', $defaultMonth))),
        ]);
    }

    public function finance(Request $request)
    {
        $user = $request->user();
        $settings = Planner::settings($user->planner_settings);
        $ledger = $this->ledgerQuery($user->id)
            ->get(['id', 'date', 'kind', 'category', 'amount', 'detail', 'note'])->toArray();

        $tab = $request->query('tab', 'overview');
        if (! in_array($tab, ['overview', 'income', 'weekly', 'personal', 'savings', 'reserve', 'recap'], true)) {
            $tab = 'overview';
        }

        return Inertia::render('Finance', [
            'settings' => $settings,
            'ledger' => $ledger,
            'finance' => Planner::finance($ledger, $settings),
            'reflections' => $this->reflections($user->id, ['finance']),
            'today' => Planner::today(),
            'initialTab' => $tab,
        ]);
    }

    public function settings(Request $r)
    {
        return Inertia::render('Settings', ['settings' => Planner::settings($r->user()->planner_settings)]);
    }

    public function login(Request $r)
    {
        $v = $r->validate(['email' => 'required|email', 'password' => 'required|string']);
        if (! Auth::attempt($v, $r->boolean('remember'))) {
            throw ValidationException::withMessages(['email' => 'Email atau kata sandi tidak tepat.']);
        }$r->session()->regenerate();

        return redirect()->intended('/');
    }

    public function logout(Request $r)
    {
        Auth::logout();
        $r->session()->invalidate();
        $r->session()->regenerateToken();

        return redirect('/login');
    }

    public function worshipSave(Request $r)
    {
        $v = $r->validate(['date' => 'required|date_format:Y-m-d|after_or_equal:2027-01-01|before_or_equal:2027-12-31', 'night' => 'required|boolean', 'duha' => 'required|boolean', 'ratib' => 'required|boolean', 'skip_ratib' => 'required|boolean', 'pages' => 'nullable|integer|min:0|max:100000', 'status' => ['required', Rule::in(['draft', 'done', 'haid', 'pause'])], 'note' => 'nullable|string|max:2000']);
        if ($v['status'] === 'pause') {
            $v['night'] = false;
            $v['duha'] = false;
            $v['ratib'] = false;
            $v['skip_ratib'] = false;
            $v['pages'] = null;
        } elseif ($v['status'] === 'haid') {
            $v['night'] = false;
            $v['duha'] = false;
        }
        if ($v['skip_ratib']) {
            $v['ratib'] = false;
        }
        WorshipEntry::updateOrCreate(['user_id' => $r->user()->id, 'date' => $v['date']], $v);

        return back()->with('success', 'Catatan ibadah tersimpan.');
    }

    public function worshipDelete(Request $r, string $date)
    {
        abort_unless(preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) === 1, 404);
        WorshipEntry::where('user_id', $r->user()->id)->where('date', $date)->delete();

        return back()->with('success', 'Catatan hari tersebut dihapus.');
    }

    public function reflectionSave(Request $r)
    {
        $v = $r->validate(['kind' => ['required', Rule::in(['monthly', 'annual', 'finance'])], 'period' => 'required|integer|min:0|max:12', 'answers' => 'required|array|max:5', 'answers.*' => 'nullable|string|max:5000']);
        if (($v['kind'] === 'annual' && (int) $v['period'] !== 0) || ($v['kind'] !== 'annual' && $v['period'] < 1)) {
            throw ValidationException::withMessages(['period' => 'Periode tidak valid.']);
        }Reflection::updateOrCreate(['user_id' => $r->user()->id, 'kind' => $v['kind'], 'period' => $v['period']], ['answers' => array_values($v['answers'])]);

        return back()->with('success', 'Refleksi tersimpan.');
    }

    private function validLedger(Request $r): array
    {
        $v = $r->validate(['date' => 'required|date_format:Y-m-d|after_or_equal:2027-01-01|before_or_equal:2027-12-31', 'kind' => ['required', Rule::in(array_keys(Planner::CATEGORIES))], 'category' => 'required|string', 'amount' => 'required|integer|min:1|max:1000000000', 'detail' => 'nullable|string|max:180', 'note' => 'nullable|string|max:2000']);
        if (! isset(Planner::CATEGORIES[$v['kind']][$v['category']])) {
            throw ValidationException::withMessages(['category' => 'Kategori tidak sesuai jenis transaksi.']);
        }

        return $v;
    }

    public function ledgerCreate(Request $r)
    {
        LedgerEntry::create(array_merge($this->validLedger($r), ['user_id' => $r->user()->id]));

        return back()->with('success', 'Transaksi tersimpan.');
    }

    public function ledgerUpdate(Request $r, int $id)
    {
        LedgerEntry::where('user_id', $r->user()->id)->findOrFail($id)->update($this->validLedger($r));

        return back()->with('success', 'Transaksi diperbarui.');
    }

    public function ledgerDelete(Request $r, int $id)
    {
        LedgerEntry::where('user_id', $r->user()->id)->findOrFail($id)->delete();

        return back()->with('success', 'Transaksi dihapus.');
    }

    public function saveSettings(Request $r)
    {
        $v = $r->validate(['daily_pages' => 'required|integer|min:1|max:1000', 'mushaf_pages' => 'required|integer|min:1|max:10000', 'haid_days' => 'required|integer|min:0|max:28', 'haid_quran_excluded' => 'required|boolean', 'weekly_allowance' => 'required|integer|min:0|max:1000000000', 'budget_fuel' => 'required|integer|min:0|max:1000000000', 'budget_lunch' => 'required|integer|min:0|max:1000000000', 'budget_snack' => 'required|integer|min:0|max:1000000000', 'budget_personal' => 'required|integer|min:0|max:1000000000', 'budget_gold' => 'required|integer|min:0|max:1000000000', 'budget_reserve' => 'required|integer|min:0|max:1000000000', 'gold_target' => 'required|integer|min:1|max:1000000000']);
        $r->user()->forceFill(['planner_settings' => $v])->save();

        return back()->with('success', 'Pengaturan diperbarui.');
    }

    public function export(Request $request, string $module)
    {
        abort_unless(in_array($module, ['finance', 'spiritual'], true), 404);
        $userId = $request->user()->id;
        [$query, $columns] = $module === 'finance'
            ? [$this->ledgerQuery($userId), ['date', 'kind', 'category', 'amount', 'detail', 'note']]
            : [$this->worshipQuery($userId), ['date', 'night', 'duha', 'ratib', 'skip_ratib', 'pages', 'status', 'note']];

        return response()->streamDownload(function () use ($query, $columns) {
            $output = fopen('php://output', 'w');
            try {
                fwrite($output, "\xEF\xBB\xBF");
                fputcsv($output, $columns, ',', '"', '');
                foreach ($query->select($columns)->cursor() as $entry) {
                    $row = $entry->attributesToArray();
                    $values = array_map(function (string $column) use ($row) {
                        $value = $row[$column] ?? '';
                        if (is_bool($value)) {
                            return $value ? '1' : '0';
                        }
                        if (is_string($value) && preg_match('/^[=+\-@\t\r]/', $value)) {
                            return "'".$value;
                        }

                        return $value;
                    }, $columns);
                    fputcsv($output, $values, ',', '"', '');
                }
            } finally {
                fclose($output);
            }
        }, "nae-saenghwal-$module.csv", ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
