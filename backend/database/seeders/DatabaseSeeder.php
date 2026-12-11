<?php

namespace Database\Seeders;

use Database\Seeders\Essential\BrandSeeder;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class DatabaseSeeder extends Seeder
{
    /**
     * Seeders that must run on every deploy (idempotent system data).
     */
    protected array $alwaysRun = [
        RoleSeeder::class,
    ];

    /**
     * Non-catalog content seeders: run ONCE per database, never again on
     * redeploy, so admin-edited or admin-deleted banners are preserved.
     */
    protected array $runOnce = [
        BannerSeeder::class,
    ];

    /**
     * Catalog seeders are intentionally opt-in. Production data should come
     * from the admin/vendor workflows, not from a deploy-time fixture.
     */
    protected array $catalogSeeders = [
        CommerceAndTelegramSeeder::class,
        UniversalCategorySeeder::class,
        BrandSeeder::class,
        ProductGallerySeeder::class,
    ];

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call($this->alwaysRun);

        $seeders = $this->runOnce;
        if ($this->catalogSeedEnabled()) {
            $seeders = array_merge($this->catalogSeeders, $seeders);
        }

        $tracked = Schema::hasTable('seeder_runs');
        $force = filter_var(env('FORCE_RESEED', false), FILTER_VALIDATE_BOOLEAN);

        foreach ($seeders as $seeder) {
            if ($tracked && ! $force && DB::table('seeder_runs')->where('seeder', $seeder)->exists()) {
                if ($this->command) {
                    $this->command->line("Skipping {$seeder} (already seeded; preserving existing data)");
                }

                continue;
            }

            $this->call($seeder);

            if ($tracked) {
                DB::table('seeder_runs')->insertOrIgnore(['seeder' => $seeder, 'ran_at' => now()]);
            }
        }
    }

    private function catalogSeedEnabled(): bool
    {
        return app()->environment('testing')
            || filter_var(env('SEED_CATALOG_DATA', false), FILTER_VALIDATE_BOOLEAN);
    }
}
