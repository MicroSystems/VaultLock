<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Response;

class FaviconController extends Controller
{
    public function show(string $domain): Response
    {
        $domain = base64_decode($domain);

        if (!$domain || !filter_var('http://' . $domain, FILTER_VALIDATE_URL)) {
            return response('', 404);
        }

        $services = [
            "https://www.google.com/s2/favicons?domain={$domain}&sz=64&fl=1",
            "https://icons.duckduckgo.com/ip3/{$domain}.ico",
        ];

        foreach ($services as $url) {
            try {
                $client = new \GuzzleHttp\Client([
                    'timeout' => 3,
                    'allow_redirects' => true,
                ]);
                $response = $client->get($url);

                if ($response->getStatusCode() === 200) {
                    $contentType = $response->getHeaderLine('Content-Type');

                    // Default to PNG if not detected
                    if (!$contentType || strpos($contentType, 'image') === false) {
                        $contentType = 'image/png';
                    }

                    return response($response->getBody(), 200, [
                        'Content-Type' => $contentType,
                        'Cache-Control' => 'public, max-age=86400',
                    ]);
                }
            } catch (\Exception $e) {
                continue;
            }
        }

        // Return empty 1x1 PNG as fallback
        return response(base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='), 200, [
            'Content-Type' => 'image/png',
        ]);
    }
}