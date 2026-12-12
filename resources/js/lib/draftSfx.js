let sharedAudioCtx = null;
let cachedNoiseBuffer = null;
let cachedDriveCurve = null;
let activeVoiceAudio = null;
let activeVoiceSource = null;
let activeSfxAudio = null;
let activeSfxSource = null;
let activeCountdownSource = null;
const decodedVoiceBuffers = new Map();
const pendingVoiceLoads = new Map();
const recentPlayTimestamps = new Map();

function isDuplicateTrigger(key, windowMs = 450) {
    const now = Date.now();
    const prev = recentPlayTimestamps.get(key) || 0;
    if (now - prev < windowMs) {
        return true;
    }
    recentPlayTimestamps.set(key, now);
    return false;
}

function getAudioContext() {
    if (typeof window === 'undefined') {
        return null;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
        return null;
    }
    if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
}

function getNoiseBuffer(ctx) {
    if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
        return cachedNoiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.8);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    cachedNoiseBuffer = buffer;
    return buffer;
}

function getDriveCurve(amount = 28) {
    if (cachedDriveCurve) {
        return cachedDriveCurve;
    }
    const samples = 256;
    const curve = new Float32Array(samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
        const x = (i * 2) / samples - 1;
        curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    cachedDriveCurve = curve;
    return curve;
}

function triggerSubImpact(ctx, now, startFreq, endFreq, duration, peakGain) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
}

function triggerNoiseBurst(ctx, now, startFreq, endFreq, duration, peakGain, filterType = 'bandpass') {
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
}

function triggerBrassVoice(ctx, start, freq, detuneCents, duration, peakGain, filterPeakHz = 2200) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, start);
    osc.detune.setValueAtTime(detuneCents, start);

    const shaper = ctx.createWaveShaper();
    shaper.curve = getDriveCurve(18);
    shaper.oversample = '2x';

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2.0;
    filter.frequency.setValueAtTime(280, start);
    filter.frequency.exponentialRampToValueAtTime(filterPeakHz, start + 0.045);
    filter.frequency.exponentialRampToValueAtTime(340, start + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(shaper);
    shaper.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.04);
}

export function claimSfxAction(actionId) {
    if (typeof window === 'undefined' || !actionId) {
        return true;
    }
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended' && typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return false;
    }
    try {
        const key = 'mlbb_sfx_claimed_action';
        if (window.localStorage.getItem(key) === String(actionId)) {
            return false;
        }
        window.localStorage.setItem(key, String(actionId));
        return true;
    } catch {
        return true;
    }
}

export function unlockDraftAudio() {
    const ctx = getAudioContext();
    if (!ctx) {
        return;
    }
    if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
    }
}

const BAN_SFX_URL = '/sfx/ban.mp3';
const PICK_SFX_URL = '/sfx/pick.wav';
const COUNTDOWN_SFX_URL = '/sfx/countdown.wav';

function stopActiveSfx() {
    if (activeSfxSource) {
        try {
            activeSfxSource.stop();
        } catch {
            // Already stopped.
        }
        activeSfxSource = null;
    }
    if (activeSfxAudio) {
        try {
            activeSfxAudio.pause();
            activeSfxAudio.currentTime = 0;
        } catch {
            // Ignore cleanup failure.
        }
        activeSfxAudio = null;
    }
}

function startBufferSource(ctx, buffer, volume) {
    stopActiveSfx();
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = volume;

    if (volume > 1) {
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-6, ctx.currentTime);
        compressor.knee.setValueAtTime(12, ctx.currentTime);
        compressor.ratio.setValueAtTime(6, ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, ctx.currentTime);
        compressor.release.setValueAtTime(0.15, ctx.currentTime);
        source.connect(gain);
        gain.connect(compressor);
        compressor.connect(ctx.destination);
    } else {
        source.connect(gain);
        gain.connect(ctx.destination);
    }

    source.start(0);
    activeSfxSource = source;
}

function playCachedSfx(url, fallbackFn, volume = 0.95) {
    if (typeof window === 'undefined' || isDuplicateTrigger(`sfx:${url}`, 80)) {
        return;
    }

    const ctx = getAudioContext();
    const cachedBuffer = decodedVoiceBuffers.get(url);

    if (ctx && cachedBuffer) {
        if (ctx.state === 'suspended') {
            ctx.resume()
                .then(() => {
                    startBufferSource(ctx, cachedBuffer, volume);
                })
                .catch(() => fallbackFn());
            return;
        }
        startBufferSource(ctx, cachedBuffer, volume);
        return;
    }

    stopActiveSfx();
    preloadHeroVoice(url).then((buffer) => {
        if (buffer && ctx) {
            if (ctx.state === 'suspended') {
                ctx.resume()
                    .then(() => startBufferSource(ctx, buffer, volume))
                    .catch(() => fallbackFn());
                return;
            }
            startBufferSource(ctx, buffer, volume);
            return;
        }
        fallbackFn();
    });
}

export function playBanSfx() {
    playCachedSfx(BAN_SFX_URL, playSynthBanSfx, 0.9);
}

function playSynthBanSfx() {
    const ctx = getAudioContext();
    if (!ctx) {
        return;
    }

    const now = ctx.currentTime;

    triggerSubImpact(ctx, now, 120, 26, 0.44, 0.58);
    triggerNoiseBurst(ctx, now, 2800, 180, 0.28, 0.28, 'bandpass');
    triggerBrassVoice(ctx, now, 82.41, -8, 0.38, 0.14, 1400);
    triggerBrassVoice(ctx, now + 0.015, 87.31, 9, 0.36, 0.12, 1100);
}

export function playPickSfx(team = 'blue') {
    playCachedSfx(PICK_SFX_URL, () => playSynthPickSfx(team), 2.6);
}

function playSynthPickSfx(team = 'blue') {
    const ctx = getAudioContext();
    if (!ctx) {
        return;
    }

    const now = ctx.currentTime;
    const baseFreqs = team === 'red' ? [98.0, 146.83, 196.0] : [110.0, 164.81, 220.0];

    triggerSubImpact(ctx, now, 145, 34, 0.34, 0.5);
    triggerNoiseBurst(ctx, now, 3400, 900, 0.08, 0.22, 'highpass');

    baseFreqs.forEach((freq, idx) => {
        const gain = idx === 0 ? 0.14 : idx === 1 ? 0.11 : 0.09;
        triggerBrassVoice(ctx, now + idx * 0.018, freq, -7, 0.56, gain, 2400);
        triggerBrassVoice(ctx, now + idx * 0.018, freq, 7, 0.56, gain, 2400);
    });
}

export function playLockDraftSfx() {
    const ctx = getAudioContext();
    if (!ctx) {
        return;
    }

    const now = ctx.currentTime;

    triggerSubImpact(ctx, now, 110, 28, 0.68, 0.62);
    triggerNoiseBurst(ctx, now, 3200, 260, 0.34, 0.26, 'bandpass');

    const chord = [110.0, 164.81, 220.0, 277.18];
    chord.forEach((freq, idx) => {
        const start = now + idx * 0.025;
        triggerBrassVoice(ctx, start, freq, -6, 0.92, 0.11, 2800);
        triggerBrassVoice(ctx, start, freq, 6, 0.92, 0.11, 2800);
    });
}

export function stopCountdownSfx() {
    if (activeCountdownSource) {
        try {
            activeCountdownSource.stop();
        } catch {
            // Already stopped.
        }
        activeCountdownSource = null;
    }
}

export function playTimerTickSfx(secondsLeft = 10) {
    if (typeof window === 'undefined' || isDuplicateTrigger('sfx:countdown', 450)) {
        return;
    }

    const ctx = getAudioContext();
    const cachedBuffer = decodedVoiceBuffers.get(COUNTDOWN_SFX_URL);

    const startCountdownBuffer = (buffer) => {
        stopCountdownSfx();
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        gain.gain.value = 1.0;
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start(0);
        activeCountdownSource = source;
    };

    if (ctx && cachedBuffer) {
        if (ctx.state === 'suspended') {
            ctx.resume()
                .then(() => startCountdownBuffer(cachedBuffer))
                .catch(() => playSynthTimerTickSfx(secondsLeft));
            return;
        }
        startCountdownBuffer(cachedBuffer);
        return;
    }

    preloadHeroVoice(COUNTDOWN_SFX_URL).then((buffer) => {
        if (buffer && ctx) {
            if (ctx.state === 'suspended') {
                ctx.resume()
                    .then(() => startCountdownBuffer(buffer))
                    .catch(() => playSynthTimerTickSfx(secondsLeft));
                return;
            }
            startCountdownBuffer(buffer);
            return;
        }
        playSynthTimerTickSfx(secondsLeft);
    });
}

function playSynthTimerTickSfx(secondsLeft = 5) {
    const ctx = getAudioContext();
    if (!ctx) {
        return;
    }

    const now = ctx.currentTime;
    const isFinal = secondsLeft <= 1;

    triggerSubImpact(ctx, now, isFinal ? 210 : 170, 58, 0.09, isFinal ? 0.32 : 0.22);
    triggerNoiseBurst(ctx, now, 2200, 1200, 0.045, isFinal ? 0.16 : 0.1, 'bandpass');
}

function stopActiveVoice() {
    if (activeVoiceSource) {
        try {
            activeVoiceSource.stop();
        } catch {
            // Already stopped.
        }
        activeVoiceSource = null;
    }
    if (activeVoiceAudio) {
        try {
            activeVoiceAudio.pause();
            activeVoiceAudio.currentTime = 0;
        } catch {
            // Ignore cleanup failure.
        }
        activeVoiceAudio = null;
    }
}

export async function preloadHeroVoice(url) {
    if (typeof window === 'undefined' || !url || decodedVoiceBuffers.has(url)) {
        return decodedVoiceBuffers.get(url) || null;
    }
    if (pendingVoiceLoads.has(url)) {
        return pendingVoiceLoads.get(url);
    }

    const ctx = getAudioContext();
    if (!ctx) {
        return null;
    }

    const promise = fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
        .then((buffer) => {
            if (buffer) {
                decodedVoiceBuffers.set(url, buffer);
            }
            return buffer;
        })
        .catch(() => null)
        .finally(() => {
            pendingVoiceLoads.delete(url);
        });

    pendingVoiceLoads.set(url, promise);
    return promise;
}

export function playHeroVoice(url) {
    if (typeof window === 'undefined' || !url || isDuplicateTrigger(`voice:${url}`, 600)) {
        return;
    }

    const ctx = getAudioContext();
    const cachedBuffer = decodedVoiceBuffers.get(url);

    if (ctx && cachedBuffer) {
        stopActiveVoice();
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = cachedBuffer;
        gain.gain.value = 0.92;
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start(0);
        activeVoiceSource = source;
        return;
    }

    // Fallback to HTMLAudioElement immediately without double-fetching in parallel.
    stopActiveVoice();
    try {
        const audio = new window.Audio(url);
        audio.preload = 'auto';
        audio.volume = 0.92;
        audio.addEventListener(
            'canplaythrough',
            () => {
                preloadHeroVoice(url);
            },
            { once: true },
        );
        activeVoiceAudio = audio;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {});
        }
    } catch {
        // Ignore browser autoplay or audio decode issues during live broadcast.
    }
}
