<?php

namespace Tests\Feature;

use App\Support\PostDeploy;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SiteTest extends TestCase
{
    public function test_gate_page_is_not_cached_and_unknown_api_is_json(): void
    {
        $this->get('/gate')->assertOk()->assertHeader('Cache-Control', 'no-store, private')->assertSee('plannerCall', false);
        $this->getJson('/api/v1/nope')->assertStatus(404)->assertJsonPath('error.code', 'not_found');
    }

    public function test_first_request_after_deploy_creates_the_database_without_test_data(): void
    {
        $file = tempnam(sys_get_temp_dir(), 'planner').'.sqlite';
        $version = base_path('deploy-version');
        $done = storage_path('framework/deployed-version');
        config(['database.connections.deploy' => ['database' => $file] + config('database.connections.sqlite'), 'database.default' => 'deploy']);
        file_put_contents($version, 'test-1');
        try {
            PostDeploy::runIfNeeded();
            $this->assertSame('test-1', file_get_contents($done));
            $this->assertSame(0, DB::table('users')->count());
            $this->assertSame(0, DB::table('tasks')->count());
        } finally {
            config(['database.default' => 'sqlite']);
            @unlink($version);
            @unlink($done);
            @unlink($file);
        }
    }
}
