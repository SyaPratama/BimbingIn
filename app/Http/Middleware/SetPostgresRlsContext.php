<?php

namespace App\Http\Middleware;

use App\Enums\PortalRole;
use Closure;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class SetPostgresRlsContext
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $connection = DB::connection();

        if ($user === null || $connection->getDriverName() !== 'pgsql' || ! $request->is('api/*')) {
            return $next($request);
        }

        $connection->beginTransaction();

        try {
            $this->setLocal($connection, 'app.current_user_uuid', (string) $user->public_uuid);
            $role = $user->portal_role instanceof PortalRole ? $user->portal_role->value : '';
            $this->setLocal($connection, 'app.current_user_role', $role);

            $response = $next($request);
            $connection->commit();

            return $response;
        } catch (\Throwable $exception) {
            $connection->rollBack();

            throw $exception;
        }
    }

    private function setLocal(ConnectionInterface $connection, string $key, string $value): void
    {
        $connection->statement('SELECT set_config(?, ?, true)', [$key, $value]);
    }
}
