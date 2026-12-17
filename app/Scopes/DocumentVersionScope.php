<?php

namespace App\Scopes;

use App\Models\DocumentVersion;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;
use Illuminate\Support\Facades\Auth;

/** @implements Scope<DocumentVersion> */
class DocumentVersionScope implements Scope
{
    /**
     * @param  Builder<covariant DocumentVersion>  $builder
     * @param  DocumentVersion  $model
     */
    public function apply(Builder $builder, Model $model): void
    {
        if (! Auth::check()) {
            $builder->whereRaw('1 = 0');

            return;
        }

        // GuidanceDocumentScope narrows the parent document to the authenticated owner.
        $builder->whereHas('document');
    }
}
