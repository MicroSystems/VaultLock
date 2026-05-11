<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PasswordEntry\StorePasswordEntryRequest;
use App\Http\Requests\PasswordEntry\UpdatePasswordEntryRequest;
use App\Http\Resources\PasswordEntryResource;
use App\Models\PasswordEntry;
use App\Models\Vault;
use App\Services\PasswordVaultService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use League\Csv\Reader;

class PasswordEntryController extends Controller
{
    public function __construct(private PasswordVaultService $vaultService) {}

    public function index(Request $request): JsonResponse
    {
        $entries = $this->vaultService->listEntries($request->user(), $request->all());

        return response()->json([
            'data' => PasswordEntryResource::collection($entries),
            'meta' => [
                'current_page' => $entries->currentPage(),
                'last_page' => $entries->lastPage(),
                'per_page' => $entries->perPage(),
                'total' => $entries->total(),
            ],
        ]);
    }

    public function store(StorePasswordEntryRequest $request): JsonResponse
    {
        $vault = $request->user()->vaults()->findOrFail(
            $request->input('vault_id', $request->user()->defaultVault()?->id)
        );

        $entry = $this->vaultService->createEntry(
            $request->user(),
            $vault,
            $request->validated()
        );

        return response()->json([
            'message' => 'Password entry created.',
            'data' => new PasswordEntryResource($entry),
        ], 201);
    }

    public function show(Request $request, PasswordEntry $passwordEntry): JsonResponse
    {
        $this->authorize('view', $passwordEntry);

        return response()->json([
            'data' => new PasswordEntryResource($passwordEntry->load('tags', 'vault')),
        ]);
    }

    public function update(UpdatePasswordEntryRequest $request, PasswordEntry $passwordEntry): JsonResponse
    {
        $this->authorize('update', $passwordEntry);

        $entry = $this->vaultService->updateEntry(
            $request->user(),
            $passwordEntry,
            $request->validated()
        );

        return response()->json([
            'message' => 'Password entry updated.',
            'data' => new PasswordEntryResource($entry),
        ]);
    }

    public function destroy(Request $request, PasswordEntry $passwordEntry): JsonResponse
    {
        $this->authorize('delete', $passwordEntry);

        $passwordEntry->delete();

        return response()->json(['message' => 'Password entry deleted.']);
    }

    public function restore(Request $request, int $id): JsonResponse
    {
        $entry = PasswordEntry::withTrashed()
            ->where('user_id', $request->user()->id)
            ->findOrFail($id);

        $entry->restore();

        return response()->json([
            'message' => 'Password entry restored.',
            'data' => new PasswordEntryResource($entry),
        ]);
    }

    public function reveal(Request $request, PasswordEntry $passwordEntry): JsonResponse
    {
        $this->authorize('view', $passwordEntry);

        $password = $this->vaultService->revealPassword($request->user(), $passwordEntry);

        return response()->json(['password' => $password]);
    }

    public function history(Request $request, PasswordEntry $passwordEntry): JsonResponse
    {
        $this->authorize('view', $passwordEntry);

        $history = $passwordEntry->histories()
            ->select(['id', 'password_strength', 'changed_at', 'created_at'])
            ->paginate(10);

        return response()->json(['data' => $history]);
    }

    public function toggleFavorite(Request $request, PasswordEntry $passwordEntry): JsonResponse
    {
        $this->authorize('update', $passwordEntry);

        $passwordEntry->update(['is_favorite' => !$passwordEntry->is_favorite]);

        return response()->json([
            'is_favorite' => $passwordEntry->is_favorite,
        ]);
    }

    public function importCsv(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt|max:5120',
            'vault_id' => 'nullable|integer',
        ]);

        $vault = $request->user()->vaults()->findOrFail(
            $request->input('vault_id', $request->user()->defaultVault()?->id)
        );

        $csv = Reader::createFromPath($request->file('file')->getPathname(), 'r');
        $csv->setHeaderOffset(0);
        $rows = iterator_to_array($csv->getRecords());

        $result = $this->vaultService->importFromCsv($request->user(), $vault, $rows);

        return response()->json([
            'message' => "Imported {$result['imported']} entries.",
            'imported' => $result['imported'],
            'total' => $result['total'],
            'errors' => $result['errors'],
            'skipped' => $result['skipped'],
        ]);
    }

    public function exportCsv(Request $request): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        $entries = PasswordEntry::where('user_id', $request->user()->id)->with('tags')->get();

        $filename = 'vaultlock-export-' . now()->format('Y-m-d') . '.csv';

        return response()->streamDownload(function () use ($entries) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['title', 'username', 'url', 'notes', 'category', 'tags', 'created_at']);

            foreach ($entries as $entry) {
                fputcsv($handle, [
                    $entry->title,
                    $entry->username,
                    $entry->url,
                    '', // Don't export encrypted notes as plaintext; user must view individually
                    $entry->category,
                    $entry->tags->pluck('name')->join(', '),
                    $entry->created_at->toISOString(),
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv',
        ]);
    }

    public function trash(Request $request): JsonResponse
    {
        $entries = PasswordEntry::withTrashed()
            ->where('user_id', $request->user()->id)
            ->whereNotNull('deleted_at')
            ->paginate(20);

        return response()->json([
            'data' => PasswordEntryResource::collection($entries),
        ]);
    }
}
