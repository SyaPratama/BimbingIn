<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LecturerPortalController extends Controller
{
    private const TABS = ['semua', 'aktif', 'perlu-perhatian'];

    public function students(Request $request): Response
    {
        $tab = $request->query('tab');

        return $this->render($request, 'lecturer/students', [
            'initialTab' => in_array($tab, self::TABS, true) ? $tab : 'semua',
        ]);
    }

    public function verificationIndex(Request $request): Response
    {
        return $this->render($request, 'lecturer/verification-index');
    }

    public function verification(Request $request): Response
    {
        return $this->render($request, 'lecturer/verification', [
            'noteId' => (string) $request->route('noteId'),
        ]);
    }

    /**
     * @param  array<string, mixed>  $props
     */
    private function render(Request $request, string $component, array $props = []): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);
        abort_unless($user->portal_role && $user->portal_role->isLecturer(), 403);

        return Inertia::render($component, [
            ...$props,
            'userName' => $user->name,
            'department' => $user->department,
            'teamSlug' => (string) $request->route('current_team'),
        ]);
    }
}
