<?php

namespace App\Http\Controllers;

use App\Models\Application;
use App\Models\Document;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class DocumentController extends Controller
{
    public function show(Request $request, int $id)
    {
        $document = Document::findOrFail($id);

        $visible = Application::visibleTo($request->user())->whereKey($document->application_id)->exists();
        abort_unless($visible, 403, 'ليس لديك صلاحية');
        abort_unless(Storage::disk('local')->exists($document->path), 404, 'الملف غير موجود');

        return Storage::disk('local')->response($document->path, null, [
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }
}
