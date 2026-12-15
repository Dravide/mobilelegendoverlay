import { useEffect, useRef, useState } from 'react';

export const CAPTURE_DEVICE_STORAGE_KEY = 'mlbb_capture_video_device_id';
export const CAPTURE_AUDIO_DEVICE_STORAGE_KEY = 'mlbb_capture_audio_device_id';
export const CAPTURE_AUDIO_STORAGE_KEY = 'mlbb_capture_audio_enabled';

export function readCaptureSettings() {
    if (typeof window === 'undefined') {
        return { deviceId: '', audioDeviceId: '', audioEnabled: true };
    }
    try {
        const audioRaw = window.localStorage.getItem(CAPTURE_AUDIO_STORAGE_KEY);
        return {
            deviceId: window.localStorage.getItem(CAPTURE_DEVICE_STORAGE_KEY) || '',
            audioDeviceId: window.localStorage.getItem(CAPTURE_AUDIO_DEVICE_STORAGE_KEY) || '',
            audioEnabled: audioRaw === null ? true : audioRaw === '1',
        };
    } catch {
        return { deviceId: '', audioDeviceId: '', audioEnabled: true };
    }
}

export function writeCaptureSettings(deviceId, audioEnabled, audioDeviceId = undefined) {
    if (typeof window === 'undefined') {
        return;
    }
    try {
        if (deviceId) {
            window.localStorage.setItem(CAPTURE_DEVICE_STORAGE_KEY, deviceId);
        } else {
            window.localStorage.removeItem(CAPTURE_DEVICE_STORAGE_KEY);
        }

        if (audioDeviceId !== undefined) {
            if (audioDeviceId) {
                window.localStorage.setItem(CAPTURE_AUDIO_DEVICE_STORAGE_KEY, audioDeviceId);
            } else {
                window.localStorage.removeItem(CAPTURE_AUDIO_DEVICE_STORAGE_KEY);
            }
        }

        window.localStorage.setItem(CAPTURE_AUDIO_STORAGE_KEY, audioEnabled ? '1' : '0');
        window.dispatchEvent(new CustomEvent('mlbb:capture-settings-changed'));
    } catch {
        // Ignore storage restrictions.
    }
}

export async function listAllCaptureDevices() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
        return { videoDevices: [], audioDevices: [] };
    }

    try {
        const initial = await navigator.mediaDevices.enumerateDevices();
        const videos = initial.filter((d) => d.kind === 'videoinput');
        const audios = initial.filter((d) => d.kind === 'audioinput');
        const hasVideoLabels = videos.some((d) => Boolean(d.label));
        const hasAudioLabels = audios.some((d) => Boolean(d.label));

        if ((!hasVideoLabels || !hasAudioLabels) && navigator.mediaDevices.getUserMedia) {
            try {
                const tempStream = await navigator.mediaDevices.getUserMedia({
                    video: !hasVideoLabels,
                    audio: !hasAudioLabels,
                });
                tempStream.getTracks().forEach((t) => t.stop());
            } catch {
                // Fallback to video-only permission if microphone permission was denied.
                if (!hasVideoLabels) {
                    const videoOnly = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                    videoOnly.getTracks().forEach((t) => t.stop());
                }
            }
        }

        const refreshed = await navigator.mediaDevices.enumerateDevices();
        return {
            videoDevices: refreshed.filter((d) => d.kind === 'videoinput'),
            audioDevices: refreshed.filter((d) => d.kind === 'audioinput' && d.deviceId !== 'default' && d.deviceId !== 'communications'),
        };
    } catch {
        return { videoDevices: [], audioDevices: [] };
    }
}

export async function listVideoCaptureDevices() {
    const { videoDevices } = await listAllCaptureDevices();
    return videoDevices;
}

async function resolveCaptureAudioDeviceId(videoDeviceId, preferredAudioDeviceId) {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
        return preferredAudioDeviceId || '';
    }

    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const audioInputs = devices.filter((d) => d.kind === 'audioinput');

        if (preferredAudioDeviceId && audioInputs.some((d) => d.deviceId === preferredAudioDeviceId)) {
            return preferredAudioDeviceId;
        }

        const selectedVideo = devices.find((d) => d.kind === 'videoinput' && d.deviceId === videoDeviceId);
        if (selectedVideo?.groupId) {
            const sameGroupAudio = audioInputs.find(
                (d) => d.groupId && d.groupId === selectedVideo.groupId && d.deviceId !== 'default' && d.deviceId !== 'communications',
            );
            if (sameGroupAudio) {
                return sameGroupAudio.deviceId;
            }
        }

        const captureNamedAudio = audioInputs.find((d) =>
            /(usb|hdmi|capture|digital audio|game|elgato|avermedia|cam link|ms21)/i.test(d.label || ''),
        );
        return captureNamedAudio?.deviceId || '';
    } catch {
        return preferredAudioDeviceId || '';
    }
}

export default function VideoCaptureLayer({ enabled = false, mutedOverride = false, onStreamChange = null }) {
    const videoRef = useRef(null);
    const [settings, setSettings] = useState(() => readCaptureSettings());

    useEffect(() => {
        const sync = () => setSettings(readCaptureSettings());
        window.addEventListener('mlbb:capture-settings-changed', sync);
        window.addEventListener('storage', sync);
        return () => {
            window.removeEventListener('mlbb:capture-settings-changed', sync);
            window.removeEventListener('storage', sync);
        };
    }, []);

    useEffect(() => {
        if (!enabled || !settings.deviceId || typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
            if (videoRef.current) {
                videoRef.current.srcObject = null;
            }
            onStreamChange?.(false);
            return undefined;
        }

        let cancelled = false;
        let activeStream = null;
        let cleanupGesture = null;

        const attachAutoplayUnlock = (videoEl) => {
            const unlock = () => {
                if (!videoEl || cancelled) {
                    return;
                }
                videoEl.muted = false;
                videoEl.volume = 1;
                videoEl.play().catch(() => {});
                window.removeEventListener('pointerdown', unlock);
                window.removeEventListener('keydown', unlock);
            };
            window.addEventListener('pointerdown', unlock, { once: true });
            window.addEventListener('keydown', unlock, { once: true });
            cleanupGesture = () => {
                window.removeEventListener('pointerdown', unlock);
                window.removeEventListener('keydown', unlock);
            };
        };

        const startCapture = async () => {
            const wantAudio = settings.audioEnabled && !mutedOverride;
            const resolvedAudioId = wantAudio
                ? await resolveCaptureAudioDeviceId(settings.deviceId, settings.audioDeviceId)
                : '';

            const videoConstraints = {
                deviceId: { exact: settings.deviceId },
                width: { ideal: 1920 },
                height: { ideal: 1080 },
                frameRate: { ideal: 60 },
            };

            const audioConstraints = wantAudio
                ? {
                      ...(resolvedAudioId ? { deviceId: { exact: resolvedAudioId } } : {}),
                      echoCancellation: false,
                      noiseSuppression: false,
                      autoGainControl: false,
                      channelCount: 2,
                  }
                : false;

            try {
                activeStream = await navigator.mediaDevices.getUserMedia({
                    video: videoConstraints,
                    audio: audioConstraints,
                });
            } catch {
                // If audio device/permission fails, still render the capture video cleanly.
                if (wantAudio) {
                    try {
                        activeStream = await navigator.mediaDevices.getUserMedia({
                            video: videoConstraints,
                            audio: false,
                        });
                    } catch {
                        if (!cancelled) {
                            onStreamChange?.(false);
                        }
                        return;
                    }
                } else {
                    if (!cancelled) {
                        onStreamChange?.(false);
                    }
                    return;
                }
            }

            if (cancelled) {
                activeStream.getTracks().forEach((t) => t.stop());
                return;
            }

            const videoEl = videoRef.current;
            if (videoEl) {
                videoEl.srcObject = activeStream;
                videoEl.volume = 1;
                videoEl.muted = !wantAudio;
                try {
                    await videoEl.play();
                } catch {
                    // Browser blocked unmuted autoplay before first interaction; start muted and unmute on click/key.
                    if (wantAudio) {
                        videoEl.muted = true;
                        videoEl.play().catch(() => {});
                        attachAutoplayUnlock(videoEl);
                    }
                }
            }
            onStreamChange?.(true);
        };

        startCapture();

        return () => {
            cancelled = true;
            if (cleanupGesture) {
                cleanupGesture();
            }
            if (activeStream) {
                activeStream.getTracks().forEach((t) => t.stop());
            }
            if (videoRef.current) {
                videoRef.current.srcObject = null;
            }
            onStreamChange?.(false);
        };
    }, [enabled, settings.deviceId, settings.audioDeviceId, settings.audioEnabled, mutedOverride]);

    if (!enabled || !settings.deviceId) {
        return null;
    }

    return (
        <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={!settings.audioEnabled || mutedOverride}
            className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
        />
    );
}
