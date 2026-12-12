import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * Curated section colour compositions blending Silk, Aurora, and Grainient layers.
 * Uses Midnight Graphite (#101820), Deep Navy (#142536), Slate Blue (#263B4D),
 * Electric Teal (#29C7B7), Soft Cyan (#83E5DE), and Solar Amber (#F4B942).
 */
const SECTION_PALETTES = {
  home: {
    base: [0.063, 0.094, 0.125],      // #101820 Midnight Graphite
    navy: [0.078, 0.145, 0.212],      // #142536 Deep Navy
    slate: [0.149, 0.231, 0.302],     // #263B4D Slate Blue
    teal: [0.161, 0.780, 0.718],      // #29C7B7 Electric Teal
    cyan: [0.514, 0.898, 0.871],      // #83E5DE Soft Cyan
    amber: [0.957, 0.725, 0.259],     // #F4B942 Solar Amber
  },
  'model-3d': {
    base: [0.063, 0.094, 0.125],
    navy: [0.086, 0.165, 0.235],
    slate: [0.149, 0.245, 0.320],
    teal: [0.161, 0.780, 0.718],      // Electric Teal energy focus
    cyan: [0.514, 0.898, 0.871],
    amber: [0.957, 0.725, 0.259],
  },
  'how-it-works': {
    base: [0.070, 0.108, 0.148],
    navy: [0.092, 0.172, 0.245],
    slate: [0.160, 0.248, 0.318],
    teal: [0.514, 0.898, 0.871],      // Soft Cyan daylight horizon
    cyan: [0.957, 0.725, 0.259],      // Solar Amber warmth
    amber: [0.161, 0.780, 0.718],
  },
  dashboard: {
    base: [0.063, 0.094, 0.125],
    navy: [0.078, 0.145, 0.212],
    slate: [0.149, 0.231, 0.302],
    teal: [0.161, 0.780, 0.718],
    cyan: [0.514, 0.898, 0.871],
    amber: [0.957, 0.725, 0.259],
  },
  marketplace: {
    base: [0.068, 0.105, 0.140],
    navy: [0.085, 0.158, 0.228],
    slate: [0.155, 0.240, 0.312],
    teal: [0.161, 0.780, 0.718],
    cyan: [0.957, 0.725, 0.259],      // Amber + Teal trading accent
    amber: [0.514, 0.898, 0.871],
  },
  about: {
    base: [0.063, 0.094, 0.125],
    navy: [0.078, 0.145, 0.212],
    slate: [0.149, 0.231, 0.302],
    teal: [0.514, 0.898, 0.871],
    cyan: [0.161, 0.780, 0.718],
    amber: [0.957, 0.725, 0.259],
  },
};

const VERTEX_SHADER = `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

// Combined Silk + Aurora + Grainient shader in Graphite / Navy / Slate / Teal / Cyan / Solar Amber
const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uScroll;
  uniform vec3 uBase;
  uniform vec3 uNavy;
  uniform vec3 uSlate;
  uniform vec3 uTeal;
  uniform vec3 uCyan;
  uniform vec3 uAmber;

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
    float val = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      val += amp * noise(p);
      p = rot * p * 1.95;
      amp *= 0.5;
    }
    return val;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    vec2 mouseOffset = (uMouse - 0.5) * vec2(aspect, 1.0);
    float distMouse = length(p - mouseOffset);
    vec2 warpMouse = (p - mouseOffset) * exp(-distMouse * 1.8) * 0.2;

    float t = uTime * 0.15;
    vec2 flowUv = p * 1.42 - warpMouse + vec2(uScroll * 0.16, -uScroll * 0.24);

    // 1. SILK: Liquid navy & slate-blue satin folds
    float q = fbm(flowUv + vec2(t * 0.58, -t * 0.42));
    float r = fbm(flowUv + 1.65 * vec2(q) + vec2(-t * 0.38, t * 0.48));
    float silkWave = sin(flowUv.x * 2.7 + r * 4.0 + t * 1.25) * 0.5 + 0.5;
    float silkRidge = pow(clamp(1.0 - abs(sin(flowUv.y * 2.3 + q * 3.6 - r * 2.1)), 0.0, 1.0), 2.5);

    vec3 col = mix(uBase, uNavy, smoothstep(0.12, 0.82, q));
    col = mix(col, uSlate, silkRidge * 0.62);

    // 2. AURORA: Restrained teal, soft cyan & solar amber atmospheric curtains
    float curtainWave = sin(uv.x * 4.0 + t * 1.05 + q * 2.4) * 0.22;
    float auroraBand = smoothstep(0.54, 0.0, abs(uv.y - (0.70 + curtainWave - uScroll * 0.1)));
    float auroraShimmer = fbm(vec2(uv.x * 3.3 - t * 0.45, uv.y * 2.1 + t * 0.28));
    vec3 auroraColor = mix(uTeal, uCyan, clamp(silkWave * 0.75, 0.0, 1.0));
    col += auroraColor * auroraBand * auroraShimmer * 0.28;

    // 3. IRIDESCENT RIDGE SHEEN + SUBTLE SOLAR AMBER HIGHLIGHT
    float iridescence = pow(silkRidge, 2.2) * smoothstep(0.28, 0.9, r);
    vec3 iridHue = mix(uCyan, uAmber, 0.35 + 0.35 * sin(r * 5.2 + t));
    col += iridHue * iridescence * 0.16;

    // Restrained cursor light reflection
    float cursorHalo = exp(-distMouse * 2.7) * 0.15;
    col += mix(uCyan, uAmber, 0.32) * cursorHalo;

    // 4. GRAINIENT: Tactile subtle architectural grain
    float grain = (hash(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0) - 0.5) * 0.032;
    col += grain;

    float vignette = smoothstep(1.3, 0.25, length(p * 0.85));
    col *= mix(0.76, 1.03, vignette);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

function lerpVec3(current, target, factor) {
  current[0] += (target[0] - current[0]) * factor;
  current[1] += (target[1] - current[1]) * factor;
  current[2] += (target[2] - current[2]) * factor;
}

export default function AnimatedColorWall({ activeSection = 'home' }) {
  const canvasRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const reduceMotion = useReducedMotion();

  const stateRef = useRef({
    targetSection: activeSection,
    mouseX: 0.5,
    mouseY: 0.5,
    smoothMouseX: 0.5,
    smoothMouseY: 0.5,
  });

  useEffect(() => {
    stateRef.current.targetSection = activeSection;
  }, [activeSection]);

  useEffect(() => {
    const onPointerMove = (e) => {
      stateRef.current.mouseX = e.clientX / Math.max(window.innerWidth, 1);
      stateRef.current.mouseY = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });

    if (!gl) {
      setWebglFailed(true);
      return undefined;
    }

    const compileShader = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      setWebglFailed(true);
      return undefined;
    }

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setWebglFailed(true);
      return undefined;
    }

    gl.useProgram(program);

    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      time: gl.getUniformLocation(program, 'uTime'),
      res: gl.getUniformLocation(program, 'uResolution'),
      mouse: gl.getUniformLocation(program, 'uMouse'),
      scroll: gl.getUniformLocation(program, 'uScroll'),
      base: gl.getUniformLocation(program, 'uBase'),
      navy: gl.getUniformLocation(program, 'uNavy'),
      slate: gl.getUniformLocation(program, 'uSlate'),
      teal: gl.getUniformLocation(program, 'uTeal'),
      cyan: gl.getUniformLocation(program, 'uCyan'),
      amber: gl.getUniformLocation(program, 'uAmber'),
    };

    const currentPalette = {
      base: [...SECTION_PALETTES.home.base],
      navy: [...SECTION_PALETTES.home.navy],
      slate: [...SECTION_PALETTES.home.slate],
      teal: [...SECTION_PALETTES.home.teal],
      cyan: [...SECTION_PALETTES.home.cyan],
      amber: [...SECTION_PALETTES.home.amber],
    };

    let maxScrollCached = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.1) * 0.6;
      canvas.width = Math.max(1, Math.floor(window.innerWidth * scale));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      maxScrollCached = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            maxScrollCached = Math.max(
              document.documentElement.scrollHeight - window.innerHeight,
              1
            );
          })
        : null;
    resizeObserver?.observe(document.documentElement);

    resize();
    window.addEventListener('resize', resize);

    let rafId = null;
    let startTime = performance.now();
    let accumulatedTime = 0;

    const renderFrame = (now) => {
      const elapsed = reduceMotion ? 1.5 : accumulatedTime + (now - startTime) * 0.001;
      const st = stateRef.current;

      const liveScroll = Math.min(Math.max(window.scrollY / maxScrollCached, 0), 1);

      st.smoothMouseX += (st.mouseX - st.smoothMouseX) * 0.06;
      st.smoothMouseY += (st.mouseY - st.smoothMouseY) * 0.06;

      const target = SECTION_PALETTES[st.targetSection] || SECTION_PALETTES.home;
      lerpVec3(currentPalette.base, target.base, 0.04);
      lerpVec3(currentPalette.navy, target.navy, 0.04);
      lerpVec3(currentPalette.slate, target.slate, 0.04);
      lerpVec3(currentPalette.teal, target.teal, 0.04);
      lerpVec3(currentPalette.cyan, target.cyan, 0.04);
      lerpVec3(currentPalette.amber, target.amber, 0.04);

      gl.uniform1f(uniforms.time, elapsed);
      gl.uniform2f(uniforms.res, canvas.width, canvas.height);
      gl.uniform2f(uniforms.mouse, st.smoothMouseX, st.smoothMouseY);
      gl.uniform1f(uniforms.scroll, liveScroll);
      gl.uniform3fv(uniforms.base, currentPalette.base);
      gl.uniform3fv(uniforms.navy, currentPalette.navy);
      gl.uniform3fv(uniforms.slate, currentPalette.slate);
      gl.uniform3fv(uniforms.teal, currentPalette.teal);
      gl.uniform3fv(uniforms.cyan, currentPalette.cyan);
      gl.uniform3fv(uniforms.amber, currentPalette.amber);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reduceMotion && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const handleVisibility = () => {
      if (document.hidden && rafId) {
        accumulatedTime += (performance.now() - startTime) * 0.001;
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !reduceMotion && !rafId) {
        startTime = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
      gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [reduceMotion]);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 75% 18%, rgba(41,199,183,0.18), transparent 60%), radial-gradient(ellipse 75% 65% at 15% 45%, rgba(244,185,66,0.12), transparent 65%), linear-gradient(135deg, #101820 0%, #142536 52%, #263B4D 100%)',
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
