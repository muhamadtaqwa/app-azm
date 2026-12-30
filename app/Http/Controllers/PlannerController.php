<?php

namespace App\Http\Controllers;

use App\Models\LedgerEntry;
use App\Models\Reflection;
use App\Models\WorshipEntry;
use App\Services\Planner;
use App\Services\PlannerSettings;
use Carbon\CarbonImmutable;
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

    private function reflections(int $userId, array $kinds, int $year): array
    {
        return Reflection::query()->where('user_id', $userId)->whereIn('kind', $kinds)->where('year', $year)
            ->get(['kind', 'period', 'answers'])->toArray();
    }

    private function selectedYear(Request $request, string $today, string $parameter = 'year'): int
    {
        return filter_var($request->query($parameter), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 9998]])
            ?: (int) substr($today, 0, 4);
    }

    private function reportYears(Builder $entries, int $userId, int $todayYear, int $year, array $kinds): array
    {
        $years = $entries->reorder()->selectRaw('substr(date, 1, 4) as year')->distinct()->pluck('year');
        $reflections = Reflection::where('user_id', $userId)->whereIn('kind', $kinds)->distinct()->pluck('year');

        return $years->concat($reflections)->concat([$todayYear, $year])
            ->map(fn ($value) => (int) $value)->unique()->sortDesc()->values()->all();
    }

    public function home(Request $request)
    {
        $user = $request->user();
        $today = Planner::today();
        $year = (int) substr($today, 0, 4);
        $calendarYear = $this->selectedYear($request, $today, 'calendarYear');
        $calendarMonth = max(1, min(12, $request->integer('calendarMonth', $calendarYear === $year ? (int) substr($today, 5, 2) : 1)));
        $start = CarbonImmutable::create($calendarYear, $calendarMonth, 1, 0, 0, 0, 'Asia/Jakarta');
        $firstDay = $start->toDateString();
        $lastDay = $start->endOfMonth()->toDateString();
        $history = PlannerSettings::forUser($user);
        $columns = ['date', 'night', 'duha', 'ratib', 'skip_ratib', 'pages', 'status'];
        $worship = $this->worshipQuery($user->id)->whereDate('date', '>=', "$year-01-01")->whereDate('date', '<=', "$year-12-31")->get($columns)->toArray();
        $ledger = $this->ledgerQuery($user->id)->whereDate('date', '<=', $today)->reorder()->select('date', 'kind', 'category', 'amount')
            ->cursor()->map(fn (LedgerEntry $entry) => $entry->attributesToArray());
        $finance = Planner::finance($ledger, $history, $year, $today, includeWeeks: false);
        $sameYear = $calendarYear === $year;
        $spiritual = Planner::spiritual($worship, $history, $today, $year, includeDaily: $sameYear);
        $calendarEntries = $sameYear
            ? array_values(array_filter($worship, fn (array $entry) => $entry['date'] >= $firstDay && $entry['date'] <= $lastDay))
            : $this->worshipQuery($user->id)->whereDate('date', '>=', $firstDay)->whereDate('date', '<=', $lastDay)->get($columns)->toArray();
        $dailyDone = $sameYear ? $spiritual['daily_done']
            : Planner::spiritual($calendarEntries, $history, $today, $calendarYear, includeDaily: true)['daily_done'];
        unset($spiritual['daily_done']);

        return Inertia::render('Home', [
            'calendar' => ['year' => $calendarYear, 'month' => $calendarMonth, 'label' => Planner::MONTHS[$calendarMonth - 1], 'days' => $start->daysInMonth],
            'todayStatus' => collect($worship)->firstWhere('date', $today)['status'] ?? 'draft',
            'worship' => array_map(fn (array $entry) => [
                'date' => $entry['date'], 'status' => $entry['status'], 'done' => $dailyDone[$entry['date']] ?? null,
            ], $calendarEntries),
            'spiritual' => $spiritual,
            'finance' => [
                'todayExpense' => $finance['today_expense'],
                'totals' => array_intersect_key($finance['totals'], array_flip(['cash', 'gold_balance'])),
            ],
        ]);
    }

    public function spiritual(Request $request)
    {
        $user = $request->user();
        $today = Planner::today();
        $recordToday = $request->query('catat') === 'hari-ini';
        $currentYear = (int) substr($today, 0, 4);
        $year = $recordToday ? $currentYear : $this->selectedYear($request, $today);
        $history = PlannerSettings::forUser($user);
        $from = sprintf('%04d-01-01', $year);
        $to = sprintf('%04d-12-31', $year);
        $worship = $this->worshipQuery($user->id)->whereDate('date', '>=', $from)->whereDate('date', '<=', $to)
            ->get(['id', 'date', 'night', 'duha', 'ratib', 'skip_ratib', 'pages', 'status', 'note'])->toArray();
        $defaultMonth = $currentYear === $year ? (int) substr($today, 5, 2) : 1;
        $reading = $this->worshipQuery($user->id)->whereDate('date', '<=', $today)->where('pages', '>', 0)
            ->select('date', 'pages', 'status')->cursor()->map(fn (WorshipEntry $entry) => $entry->attributesToArray());
        $targets = [];
        for ($day = CarbonImmutable::parse($from); $day->toDateString() <= $to; $day = $day->addDay()) {
            $targets[$day->toDateString()] = $history->at($day->toDateString());
        }

        $tab = $recordToday ? 'tracker' : $request->query('tab', 'garden');
        if (! in_array($tab, ['garden', 'tracker', 'reflection', 'annual'], true)) {
            $tab = 'garden';
        }

        return Inertia::render('Spiritual', [
            'year' => $year,
            'targets' => array_map(fn ($settings) => array_intersect_key($settings, array_flip(['daily_pages', 'haid_quran_excluded'])), $targets),
            'settings' => array_intersect_key($history->at($today), array_flip(['daily_pages', 'haid_quran_excluded'])),
            'worship' => $worship,
            'spiritual' => Planner::spiritual($worship, $history, $today, $year),
            'tilawah' => Planner::tilawah($reading, $history, $today, $year),
            'reflections' => $this->reflections($user->id, ['monthly', 'annual'], $year),
            'initialTab' => $tab,
            'initialMonth' => $recordToday ? $defaultMonth : max(1, min(12, $request->integer('month', $defaultMonth))),
            'initialDay' => $recordToday ? (int) substr($today, 8, 2) : (filter_var($request->query('day'), FILTER_VALIDATE_INT) ?: null),
        ]);
    }

    public function finance(Request $request)
    {
        $user = $request->user();
        $today = Planner::today();
        $year = $this->selectedYear($request, $today);
        $history = PlannerSettings::forUser($user);
        $firstWeek = Planner::weekStart(sprintf('%04d-01-01', $year))->toDateString();
        $lastDay = Planner::weekStart(sprintf('%04d-12-31', $year))->addDays(6)->toDateString();
        $ledger = $this->ledgerQuery($user->id)->whereDate('date', '>=', $firstWeek)->whereDate('date', '<=', $lastDay)
            ->get(['id', 'date', 'kind', 'category', 'amount', 'detail', 'note'])->toArray();
        $earlier = $this->ledgerQuery($user->id)->where('date', '<', $firstWeek)->reorder()
            ->select('date', 'kind', 'category', 'amount')->cursor()->map(fn (LedgerEntry $entry) => $entry->attributesToArray());
        $entries = (function () use ($earlier, $ledger) {
            yield from $earlier;
            yield from $ledger;
        })();
        // An explicitly selected future year can still show records already stored for that year.
        $reportDate = $year > (int) substr($today, 0, 4) ? $lastDay : $today;

        $tab = $request->query('tab', 'overview');
        if (! in_array($tab, ['overview', 'income', 'weekly', 'personal', 'savings', 'reserve', 'recap'], true)) {
            $tab = 'overview';
        }

        return Inertia::render('Finance', [
            'year' => $year,
            'years' => $this->reportYears($this->ledgerQuery($user->id), $user->id, (int) substr($today, 0, 4), $year, ['finance']),
            'ledger' => $ledger,
            'finance' => Planner::finance($entries, $history, $year, $reportDate),
            'reflections' => $this->reflections($user->id, ['finance'], $year),
            'today' => $today,
            'initialTab' => $tab,
            'initialMonth' => max(1, min(12, $request->integer('month', (int) substr($today, 0, 4) === $year ? (int) substr($today, 5, 2) : 1))),
            'initialWeek' => $request->query('week'),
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
        $v = $r->validate(['date' => 'required|date_format:Y-m-d|after_or_equal:0001-01-01|before_or_equal:9998-12-31', 'night' => 'required|boolean', 'duha' => 'required|boolean', 'ratib' => 'required|boolean', 'skip_ratib' => 'required|boolean', 'pages' => 'nullable|integer|min:0|max:100000', 'status' => ['required', Rule::in(['draft', 'done', 'haid', 'pause'])], 'note' => 'nullable|string|max:2000']);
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
        $v = $r->validate(['kind' => ['required', Rule::in(['monthly', 'annual', 'finance'])], 'year' => 'required|integer|min:1|max:9998', 'period' => 'required|integer|min:0|max:12', 'answers' => 'required|array|max:5', 'answers.*' => 'nullable|string|max:5000']);
        if (($v['kind'] === 'annual' && (int) $v['period'] !== 0) || ($v['kind'] !== 'annual' && $v['period'] < 1)) {
            throw ValidationException::withMessages(['period' => 'Periode tidak valid.']);
        }Reflection::updateOrCreate(['user_id' => $r->user()->id, 'kind' => $v['kind'], 'year' => $v['year'], 'period' => $v['period']], ['answers' => array_values($v['answers'])]);

        return back()->with('success', 'Refleksi tersimpan.');
    }

    private function validLedger(Request $r): array
    {
        $v = $r->validate(['date' => 'required|date_format:Y-m-d|after_or_equal:0001-01-01|before_or_equal:9998-12-31', 'kind' => ['required', Rule::in(array_keys(Planner::CATEGORIES))], 'category' => 'required|string', 'amount' => 'required|integer|min:1|max:1000000000', 'detail' => 'nullable|string|max:180', 'note' => 'nullable|string|max:2000']);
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
        PlannerSettings::save($r->user(), $v, Planner::today());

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
