<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Vault;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VaultController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $vaults = $request->user()->vaults()
            ->withCount('passwordEntries')
            ->get();

        return response()->json(['data' => $vaults]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'description' => 'nullable|string|max:500',
            'color' => 'nullable|string|regex:/^#[0-9A-Fa-f]{6}$/',
            'icon' => 'nullable|string|max:50',
        ]);

        $vault = $request->user()->vaults()->create($data);

        return response()->json(['data' => $vault], 201);
    }

    public function update(Request $request, Vault $vault): JsonResponse
    {
        $this->authorize('update', $vault);

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:100',
            'description' => 'nullable|string|max:500',
            'color' => 'nullable|string|regex:/^#[0-9A-Fa-f]{6}$/',
            'icon' => 'nullable|string|max:50',
        ]);

        $vault->update($data);

        return response()->json(['data' => $vault]);
    }

    public function destroy(Request $request, Vault $vault): JsonResponse
    {
        $this->authorize('delete', $vault);

        // Cannot delete the default vault
        if ($vault->is_default) {
            return response()->json(['message' => 'Cannot delete the default vault.'], 422);
        }

        // Find the default vault - there should only be one
        $defaultVault = $request->user()->vaults()->where('is_default', true)->first();
        if ($defaultVault) {
            // Move all password entries to the default vault
            $vault->passwordEntries()->update(['vault_id' => $defaultVault->id]);
        }

        $vault->delete();

        return response()->json(['message' => 'Vault deleted.']);
    }
}
