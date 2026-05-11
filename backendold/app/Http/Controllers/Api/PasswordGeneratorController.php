<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\PasswordGeneratorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PasswordGeneratorController extends Controller
{
    public function __construct(private PasswordGeneratorService $generator) {}

    public function generate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'length' => 'sometimes|integer|min:8|max:128',
            'uppercase' => 'sometimes|boolean',
            'lowercase' => 'sometimes|boolean',
            'numbers' => 'sometimes|boolean',
            'symbols' => 'sometimes|boolean',
            'exclude_ambiguous' => 'sometimes|boolean',
            'pronounceable' => 'sometimes|boolean',
        ]);

        $result = $this->generator->generate($validated);

        return response()->json($result);
    }

    public function checkStrength(Request $request): JsonResponse
    {
        $request->validate(['password' => 'required|string']);

        $password = $request->input('password');

        return response()->json([
            'strength' => $this->generator->calculateStrength($password),
            'entropy' => $this->generator->calculateEntropy($password),
        ]);
    }
}
