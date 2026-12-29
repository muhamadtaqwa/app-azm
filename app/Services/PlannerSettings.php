<?php

namespace App\Services;

use App\Models\PlannerSettingVersion;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

final class PlannerSettings
{
    public const BUDGET_KEYS = ['budget_fuel', 'budget_lunch', 'budget_snack', 'budget_personal', 'budget_gold', 'budget_reserve'];

    public function __construct(private array $baseline, private array $versions = []) {}

    public static function forUser(User $user): self
    {
        $versions = PlannerSettingVersion::where('user_id', $user->id)->orderBy('effective_on')
            ->pluck('settings', 'effective_on')->all();

        return new self(Planner::settings($user->planner_settings), $versions);
    }

    public function at(string $date): array
    {
        $settings = $this->baseline;
        foreach ($this->versions as $effectiveOn => $version) {
            if ($effectiveOn > $date) {
                break;
            }
            $settings = array_replace($settings, $version);
        }

        return $settings;
    }

    public static function save(User $user, array $settings, string $today): void
    {
        $weeklyKeys = array_flip([...self::BUDGET_KEYS, 'weekly_allowance']);
        $date = CarbonImmutable::parse($today, 'Asia/Jakarta');

        DB::transaction(function () use ($user, $settings, $date, $weeklyKeys) {
            $user = User::query()->lockForUpdate()->findOrFail($user->id);
            PlannerSettingVersion::firstOrCreate(
                ['user_id' => $user->id, 'effective_on' => '0001-01-01'],
                ['settings' => Planner::settings($user->planner_settings)],
            );

            // A Monday save takes effect the following Monday.
            $tomorrow = $date->addDay()->toDateString();
            $monday = $date->next(CarbonImmutable::MONDAY)->toDateString();
            $changes = [$tomorrow => array_diff_key($settings, $weeklyKeys)];
            $changes[$monday] = array_replace($changes[$monday] ?? [], array_intersect_key($settings, $weeklyKeys));

            foreach ($changes as $effectiveOn => $patch) {
                $version = PlannerSettingVersion::firstOrNew(['user_id' => $user->id, 'effective_on' => $effectiveOn]);
                $version->settings = array_replace($version->settings ?? [], $patch);
                $version->save();
            }

            $user->forceFill(['planner_settings' => $settings])->save();
        }, 3);
    }
}
