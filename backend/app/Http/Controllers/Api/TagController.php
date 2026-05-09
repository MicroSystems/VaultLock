<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tag;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TagController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tags = $request->user()->tags()
            ->withCount('passwordEntries')
            ->orderBy('name')
            ->get();

        return response()->json(['data' => $tags]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:50',
            'color' => 'nullable|string|regex:/^#[0-9A-Fa-f]{6}$/',
        ]);

        $tag = $request->user()->tags()->firstOrCreate(
            ['name' => $data['name']],
            ['color' => $data['color'] ?? '#6366f1']
        );

        return response()->json(['data' => $tag], 201);
    }

    public function update(Request $request, Tag $tag): JsonResponse
    {
        abort_if($tag->user_id !== $request->user()->id, 403);

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:50',
            'color' => 'nullable|string|regex:/^#[0-9A-Fa-f]{6}$/',
        ]);

        $tag->update($data);

        return response()->json(['data' => $tag]);
    }

    public function destroy(Request $request, Tag $tag): JsonResponse
    {
        abort_if($tag->user_id !== $request->user()->id, 403);

        $tag->delete();

        return response()->json(['message' => 'Tag deleted.']);
    }
}
