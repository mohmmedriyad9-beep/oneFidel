<?php

namespace App\Http\Controllers\Api\V1\Merchant;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class LocationSearchController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['required', 'string', 'min:3', 'max:200'],
        ]);

        $query = trim($validated['q']);
        $cache = Cache::store('file');
        $cacheKey = 'onefidel:nominatim:result:' . sha1(mb_strtolower($query));
        $cachedResults = $cache->get($cacheKey);

        if (is_array($cachedResults) && $cachedResults !== []) {
            return response()->json(['data' => $cachedResults]);
        }

        if (!$cache->add('onefidel:nominatim:request-window', true, 1)) {
            return response()->json([
                'message' => 'Veuillez patienter une seconde avant une nouvelle recherche.',
            ], 429);
        }

        $queries = [$query];
        if (!preg_match('/\b(maroc|morocco)\b/iu', $query)) {
            $queries[] = $query . ', Maroc';
        }

        try {
            $results = [];
            foreach ($queries as $index => $searchQuery) {
                if ($index > 0) {
                    // Nominatim requires at most one request per second.
                    usleep(1100000);
                }

                $response = Http::withHeaders([
                    'User-Agent' => 'OneFidel/1.0 (+https://onefidel.com)',
                ])->acceptJson()->timeout(8)->get(config('services.nominatim.url'), [
                    'q' => $searchQuery,
                    'countrycodes' => 'ma',
                    'format' => 'jsonv2',
                    'addressdetails' => 0,
                    'limit' => 5,
                    'accept-language' => 'fr',
                ]);

                if (!$response->successful()) {
                    return response()->json([
                        'message' => 'Le service de recherche de lieux est temporairement indisponible.',
                    ], 502);
                }

                $results = collect($response->json() ?? [])
                    ->map(fn (array $place) => [
                        'latitude' => (float) $place['lat'],
                        'longitude' => (float) $place['lon'],
                        'display_name' => (string) $place['display_name'],
                    ])
                    ->values()
                    ->all();

                if ($results !== []) {
                    break;
                }
            }
        } catch (\Throwable $error) {
            return response()->json([
                'message' => 'Le service de recherche de lieux est temporairement indisponible.',
            ], 502);
        }

        // Only cache successful matches. Empty searches must be retried so a past miss
        // cannot hide a result for weeks after the query or map data changes.
        if ($results !== []) {
            $cache->put($cacheKey, $results, now()->addDays(30));
        }

        return response()->json(['data' => $results]);
    }
}
