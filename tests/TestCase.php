<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\DB;
use Laravel\Fortify\Features;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Web pages render @vite; tests must not depend on a built manifest.
        $this->withoutVite();

        if (DB::connection()->getDriverName() !== 'pgsql') {
            return;
        }

        // Fixture factories run outside an HTTP request, so give the test
        // transaction an administrative RLS context. Tests that verify actor
        // isolation override it locally with set_config(..., true).
        DB::statement('SELECT set_config(?, ?, true)', ['app.current_user_role', 'admin']);
    }

    protected function skipUnlessFortifyHas(string $feature, ?string $message = null): void
    {
        if (! Features::enabled($feature)) {
            $this->markTestSkipped($message ?? "Fortify feature [{$feature}] is not enabled.");
        }
    }

    /**
     * Drop cached guard users so a test can switch bearer tokens between requests.
     */
    protected function forgetAuthGuards(): void
    {
        $this->app['auth']->forgetGuards();
    }
}
