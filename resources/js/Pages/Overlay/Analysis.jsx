import { Head } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import DraftAnalysisOverlayCanvas from '../../Components/DraftAnalysisOverlayCanvas';
import { subscribeOverlayChannel } from '../../lib/overlayHelpers';

export default function Analysis({
    match: initialMatch,
    roomSlug = null,
    heroes,
    stateUrl,
    initialArtworkMap = {},
}) {
    const [match, setMatch] = useState(initialMatch);
    const [artworkMap, setArtworkMap] = useState(initialArtworkMap);
    const versionRef = useRef(initialMatch.state_version);

    const previewParam =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('preview') : null;
    const isTransparent = !previewParam || previewParam === 'transparent';
    const backdrop = previewParam === 'chroma' ? 'chroma' : 'studio';

    useEffect(() => {
        if (isTransparent) {
            document.body.classList.add('obs-transparent');
        }
        return () => {
            document.body.classList.remove('obs-transparent');
        };
    }, [isTransparent]);

    useEffect(() => {
        const applyIncoming = (payload) => {
            if (!payload || payload.unchanged) {
                return;
            }
            if (payload.state_version && payload.state_version > versionRef.current) {
                versionRef.current = payload.state_version;
                if (payload.match) {
                    setMatch(payload.match);
                }
            }
            if (payload.artwork_map) {
                setArtworkMap((prev) => ({ ...prev, ...payload.artwork_map }));
            }
        };

        const unsubscribePrimary = subscribeOverlayChannel(roomSlug || initialMatch.slug, applyIncoming);
        const unsubscribeRoom =
            roomSlug && roomSlug !== initialMatch.slug
                ? subscribeOverlayChannel(initialMatch.slug, applyIncoming)
                : null;

        let active = true;
        let timeoutId = null;
        let inFlightController = null;

        const pollState = async () => {
            if (!active) {
                return;
            }

            const controller = new AbortController();
            inFlightController = controller;
            const abortGuard = setTimeout(() => controller.abort(), 4000);

            try {
                const separator = stateUrl.includes('?') ? '&' : '?';
                const response = await fetch(`${stateUrl}${separator}v=${versionRef.current}`, {
                    headers: { Accept: 'application/json' },
                    cache: 'no-store',
                    signal: controller.signal,
                });

                if (response.ok && active) {
                    const payload = await response.json();
                    applyIncoming(payload);
                }
            } catch {
                // Ignore aborted or transient polling errors so OBS stream stays uninterrupted.
            } finally {
                clearTimeout(abortGuard);
                if (inFlightController === controller) {
                    inFlightController = null;
                }
                if (active) {
                    timeoutId = setTimeout(pollState, 180);
                }
            }
        };

        const triggerImmediatePoll = () => {
            if (!inFlightController && active) {
                if (timeoutId) {
                    clearTimeout(timeoutId);
                    timeoutId = null;
                }
                pollState();
            }
        };

        pollState();
        window.addEventListener('focus', triggerImmediatePoll);
        document.addEventListener('visibilitychange', triggerImmediatePoll);

        return () => {
            active = false;
            unsubscribePrimary();
            if (unsubscribeRoom) {
                unsubscribeRoom();
            }
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
            if (inFlightController) {
                inFlightController.abort();
            }
            window.removeEventListener('focus', triggerImmediatePoll);
            document.removeEventListener('visibilitychange', triggerImmediatePoll);
        };
    }, [initialMatch.slug, roomSlug, stateUrl]);

    return (
        <>
            <Head title={`OBS Overlay Draft Analysis - ${match.tournament_name}`} />
            <main className="flex min-h-screen w-full items-center justify-center">
                <div className="w-full max-w-[1920px]">
                    <DraftAnalysisOverlayCanvas
                        match={match}
                        heroes={heroes}
                        artworkMap={artworkMap}
                        backdrop={backdrop}
                        transparent={isTransparent}
                    />
                </div>
            </main>
        </>
    );
}
