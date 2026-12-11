<?php

namespace App\Http\Controllers;

use App\Http\Requests\UploadLogoRequest;
use App\Models\OverlayMatch;
use App\Models\TeamLogo;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class LogoController extends Controller
{
    public function store(UploadLogoRequest $request, OverlayMatch $match): JsonResponse
    {
        $validated = $request->validated();
        $slot = (string) $validated['slot'];
        $column = $slot.'_logo_path';
        $path = $request->file('file')->store($slot, 'logos');

        $updatedMatch = DB::transaction(function () use ($match, $slot, $column, $path): OverlayMatch {
            $locked = OverlayMatch::query()->whereKey($match->id)->lockForUpdate()->firstOrFail();
            $oldPath = $locked->{$column};
            $locked->{$column} = $path;
            $locked->state_version = $locked->state_version + 1;
            $locked->save();

            if (in_array($slot, ['blue', 'red'], true)) {
                $teamName = $slot === 'blue' ? $locked->blue_team_name : $locked->red_team_name;
                $teamSlug = Str::slug((string) $teamName);
                if ($teamSlug !== '') {
                    TeamLogo::query()->updateOrCreate(
                        ['slug' => $teamSlug],
                        [
                            'name' => (string) $teamName,
                            'logo_path' => $path,
                        ],
                    );
                }
            }

            if (is_string($oldPath) && $oldPath !== '' && $oldPath !== $path) {
                $this->deleteFileIfUnused($oldPath, $locked);
            }

            return $locked;
        });

        return response()->json([
            'state_version' => $updatedMatch->state_version,
            'match' => $updatedMatch->toOverlayPayload(),
        ]);
    }

    public function destroy(OverlayMatch $match, string $slot): JsonResponse
    {
        if (! in_array($slot, ['event', 'sponsor', 'blue', 'red'], true)) {
            abort(404);
        }

        $column = $slot.'_logo_path';

        $updatedMatch = DB::transaction(function () use ($match, $slot, $column): OverlayMatch {
            $locked = OverlayMatch::query()->whereKey($match->id)->lockForUpdate()->firstOrFail();
            $oldPath = $locked->{$column};
            $locked->{$column} = null;
            $locked->state_version = $locked->state_version + 1;
            $locked->save();

            if (in_array($slot, ['blue', 'red'], true)) {
                $teamName = $slot === 'blue' ? $locked->blue_team_name : $locked->red_team_name;
                $teamSlug = Str::slug((string) $teamName);
                if ($teamSlug !== '') {
                    TeamLogo::query()->where('slug', $teamSlug)->delete();
                }
            }

            if (is_string($oldPath) && $oldPath !== '') {
                $this->deleteFileIfUnused($oldPath, $locked);
            }

            return $locked;
        });

        return response()->json([
            'state_version' => $updatedMatch->state_version,
            'match' => $updatedMatch->toOverlayPayload(),
        ]);
    }

    private function deleteFileIfUnused(string $path, OverlayMatch $match): void
    {
        $stillUsedOnMatch = in_array($path, [
            $match->event_logo_path,
            $match->sponsor_logo_path,
            $match->blue_logo_path,
            $match->red_logo_path,
        ], true);

        if ($stillUsedOnMatch || TeamLogo::query()->where('logo_path', $path)->exists()) {
            return;
        }

        Storage::disk('logos')->delete($path);
    }
}
