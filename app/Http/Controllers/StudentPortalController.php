<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class StudentPortalController extends Controller
{
    public function schedule(Request $request): Response
    {
        return $this->render($request, 'student/schedule');
    }

    public function session(Request $request): Response
    {
        return $this->render($request, 'student/session', [
            'sessionId' => (string) $request->route('sessionId'),
        ]);
    }

    public function logbook(Request $request): Response
    {
        return $this->render($request, 'student/logbook');
    }

    public function documents(Request $request): Response
    {
        return $this->render($request, 'student/documents');
    }

    public function document(Request $request): Response
    {
        return $this->render($request, 'student/document-detail', [
            'documentId' => (string) $request->route('documentId'),
        ]);
    }

    public function documentUpload(Request $request): Response
    {
        $documentId = $request->query('documentId');

        return $this->render($request, 'student/document-upload', [
            'documentId' => is_string($documentId) && Str::isUuid($documentId) ? $documentId : null,
        ]);
    }

    public function profile(Request $request): Response
    {
        return $this->render($request, 'student/profile');
    }

    /**
     * @param  array<string, mixed>  $props
     */
    private function render(Request $request, string $component, array $props = []): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);
        abort_unless($user->portal_role && $user->portal_role->isStudent(), 403);

        return Inertia::render($component, [
            ...$props,
            'userName' => $user->name,
            'teamSlug' => (string) $request->route('current_team'),
        ]);
    }
}
