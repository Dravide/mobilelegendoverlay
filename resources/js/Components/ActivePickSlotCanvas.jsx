import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const VERTEX_SHADER = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
uniform float uTime;
uniform float uDirection;
uniform vec3 uBaseColor;
uniform vec3 uMistPrimary;
uniform vec3 uMistSoft;
varying vec2 vUv;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 3; i++) {
        value += amp * noise(p);
        p *= 2.04;
        amp *= 0.5;
    }
    return value;
}

void main() {
    vec2 uv = vUv;
    vec2 driftA = vec2(uTime * 0.14 * uDirection, -uTime * 0.42);
    vec2 driftB = vec2(-uTime * 0.09 * uDirection, -uTime * 0.27);

    float n1 = fbm(uv * vec2(2.4, 2.8) + driftA);
    float n2 = fbm(uv * vec2(3.4, 2.2) + driftB + vec2(n1 * 0.85, 0.0));

    float mistShape = smoothstep(0.22, 0.78, n1 * 0.52 + n2 * 0.48);
    float verticalProfile = smoothstep(1.05, 0.06, uv.y) * 0.78 + 0.22;
    float mist = mistShape * verticalProfile;

    vec3 col = mix(uBaseColor, uMistPrimary, clamp(mist * 0.72, 0.0, 0.72));
    col = mix(col, uMistSoft, clamp(smoothstep(0.38, 0.92, mist) * 0.58, 0.0, 0.58));

    gl_FragColor = vec4(col, 1.0);
}
`;

export default function ActivePickSlotCanvas({ team = 'blue' }) {
    const containerRef = useRef(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) {
            return undefined;
        }

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: false,
                powerPreference: 'high-performance',
            });
        } catch {
            return undefined;
        }

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.domElement.style.display = 'block';
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
        camera.position.z = 2;

        const isBlue = team !== 'red';

        const shaderUniforms = {
            uTime: { value: 0 },
            uDirection: { value: isBlue ? 1.0 : -1.0 },
            uBaseColor: { value: new THREE.Color(isBlue ? '#061826' : '#1B0A14') },
            uMistPrimary: { value: new THREE.Color(isBlue ? '#0284C7' : '#BE123C') },
            uMistSoft: { value: new THREE.Color(isBlue ? '#5EEAD4' : '#FB7185') },
        };

        const planeGeometry = new THREE.PlaneGeometry(2, 2);
        const planeMaterial = new THREE.ShaderMaterial({
            vertexShader: VERTEX_SHADER,
            fragmentShader: FRAGMENT_SHADER,
            uniforms: shaderUniforms,
            depthWrite: false,
            depthTest: false,
        });
        const mistPlane = new THREE.Mesh(planeGeometry, planeMaterial);
        scene.add(mistPlane);

        const updateSize = () => {
            const width = Math.max(1, container.clientWidth);
            const height = Math.max(1, container.clientHeight);
            renderer.setSize(width, height, false);
        };
        updateSize();

        const resizeObserver = new ResizeObserver(updateSize);
        resizeObserver.observe(container);

        const timer = new THREE.Timer();
        timer.connect(document);

        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const isReducedMotion = () =>
            mediaQuery.matches || document.documentElement.classList.contains('reduced-motion');

        const renderFrame = () => {
            timer.update();
            shaderUniforms.uTime.value = timer.getElapsed();
            renderer.render(scene, camera);
        };

        const syncAnimationState = () => {
            if (isReducedMotion()) {
                renderer.setAnimationLoop(null);
                renderer.render(scene, camera);
            } else {
                renderer.setAnimationLoop(renderFrame);
            }
        };

        syncAnimationState();

        const classObserver = new MutationObserver(syncAnimationState);
        classObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

        const handleMediaChange = () => syncAnimationState();
        if (typeof mediaQuery.addEventListener === 'function') {
            mediaQuery.addEventListener('change', handleMediaChange);
        }

        return () => {
            renderer.setAnimationLoop(null);
            timer.disconnect();
            resizeObserver.disconnect();
            classObserver.disconnect();
            if (typeof mediaQuery.removeEventListener === 'function') {
                mediaQuery.removeEventListener('change', handleMediaChange);
            }
            planeGeometry.dispose();
            planeMaterial.dispose();
            renderer.dispose();
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement);
            }
        };
    }, [team]);

    return (
        <div
            ref={containerRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        />
    );
}
