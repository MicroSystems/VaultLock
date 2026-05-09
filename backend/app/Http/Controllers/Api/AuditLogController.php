<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $logs = AuditLog::where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->paginate(50);

        return response()->json(['data' => $logs]);
    }

    public function stats(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $thirtyDaysAgo = now()->subDays(30);

        return response()->json([
            'total_logins' => AuditLog::where('user_id', $userId)
                ->where('action', 'login_success')
                ->where('created_at', '>=', $thirtyDaysAgo)
                ->count(),
            'password_reveals' => AuditLog::where('user_id', $userId)
                ->where('action', 'password_revealed')
                ->where('created_at', '>=', $thirtyDaysAgo)
                ->count(),
            'failed_logins' => AuditLog::where('action', 'login_failed')
                ->whereJsonContains('metadata->email', $request->user()->email)
                ->where('created_at', '>=', $thirtyDaysAgo)
                ->count(),
            'recent_activity' => AuditLog::where('user_id', $userId)
                ->orderByDesc('created_at')
                ->limit(5)
                ->get(),
        ]);
    }
}
