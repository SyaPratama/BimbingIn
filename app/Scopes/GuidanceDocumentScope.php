<?php

namespace App\Scopes;

use App\Models\GuidanceDocument;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;
use Illuminate\Support\Facades\Auth;

/** @implements Scope<GuidanceDocument> */
class GuidanceDocumentScope implements Scope
{
    /**
     * @param  Builder<covariant GuidanceDocument>  $builder
     * @param  GuidanceDocument  $model
     */
    public function apply(Builder $builder, Model $model): void
    {
        if (! Auth::check()) {
            $builder->whereRaw('1 = 0');

            return;
        }

        // SupervisionScope supplies the authenticated student/lecturer boundary.
        $builder->whereHas('supervision');
    }
}
