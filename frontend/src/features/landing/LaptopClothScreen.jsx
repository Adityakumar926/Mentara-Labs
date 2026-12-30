import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const UNDER_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Renders the upcoming screenshot underneath + casts a realistic soft shadow along the peeling cloth fold!
const UNDER_FRAGMENT = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uTexAspect;
  uniform float uPlaneAspect;
  uniform float uPeel;
  uniform float uHasTex;
  varying vec2 vUv;

  vec2 coverTopUv(vec2 uv, float texAspect, float planeAspect) {
    vec2 res = uv;
    if (texAspect > planeAspect) {
      float scale = planeAspect / texAspect;
      res.x = (uv.x - 0.5) * scale + 0.5;
    } else {
      float scale = texAspect / planeAspect;
      // object-top alignment (y=1 is top in WebGL UV)
      res.y = 1.0 - (1.0 - uv.y) * scale;
    }
    return clamp(res, 0.001, 0.999);
  }

  void main() {
    if (uHasTex < 0.5) {
      gl_FragColor = vec4(0.05, 0.07, 0.12, 1.0);
      return;
    }
    vec2 cUv = coverTopUv(vUv, uTexAspect, uPlaneAspect);
    vec4 col = texture2D(uTex, cUv);

    // Diagonal peel wavefront (0 = bottom-right grab corner, 1 = top-left exit corner)
    float d = (1.0 - vUv.x) * 0.62 + vUv.y * 0.38;
    float front = mix(-0.18, 1.38, uPeel);

    // Soft cast shadow falling onto the revealed photo right beside the lifted cloth edge
    float peelActive = smoothstep(0.0, 0.06, uPeel) * (1.0 - smoothstep(0.88, 1.0, uPeel));
    float distFromFront = front - d;
    float shadowBand = exp(-pow(max(distFromFront - 0.04, 0.0) * 5.2, 2.0)) * smoothstep(-0.06, 0.08, distFromFront);
    float shadowAmount = shadowBand * 0.42 * peelActive;

    // Slight zoom-settle brightness reveal as the cloth lifts away
    col.rgb *= (1.0 - shadowAmount);
    gl_FragColor = vec4(col.rgb, 1.0);
  }
`;

// Real 3D Cloth Vertex Shader: grabs bottom-right corner, lifts in +Z, curls, gathers & billows like silk!
const CLOTH_VERTEX = /* glsl */ `
  uniform float uPeel;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vLift;
  varying float vBehind;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Diagonal peel coordinate: 0 at bottom-right (grabbed corner), 1 at top-left
    float d = (1.0 - uv.x) * 0.62 + uv.y * 0.38;
    float front = mix(-0.18, 1.38, uPeel);
    float behind = max(front - d, 0.0);
    float lift = smoothstep(0.0, 0.42, behind);
    float peelActive = smoothstep(0.0, 0.04, uPeel);

    // Cross-diagonal coordinate for cloth gathering/drape folds perpendicular to pull
    float crossDiag = (uv.x * 0.38 + uv.y * 0.62) - 0.5;

    // 1. Pull cloth smoothly up-and-left as if someone is lifting & removing a fabric veil
    float pullCurve = pow(behind, 1.55);
    pos.x -= pullCurve * 1.55 * peelActive;
    pos.y += pullCurve * 0.92 * peelActive;

    // Subtle fabric gathering toward the invisible hand's pinch line
    pos.x -= crossDiag * behind * 0.24 * peelActive;
    pos.y -= crossDiag * behind * 0.16 * peelActive;

    // 2. Lift off the glass screen toward viewer (+Z) with organic 3D cloth arch & curl
    float archZ = sin(clamp(behind * 2.6, 0.0, 3.14159)) * 0.38;
    float trailLift = behind * 0.26;

    // 3. Multi-octave billowing fabric waves & soft edge flutter
    float wave1 = sin(d * 18.0 - uPeel * 16.0 + uTime * 3.2) * 0.052;
    float wave2 = cos(crossDiag * 16.0 + d * 10.0 - uTime * 2.4) * 0.032;
    float microFold = sin(crossDiag * 26.0 - uPeel * 10.0) * 0.014;

    pos.z += (archZ + trailLift + (wave1 + wave2 + microFold) * lift) * peelActive;

    vLift = lift * peelActive;
    vBehind = behind;

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

// Real 3D Cloth Fragment Shader: computes live fold normals, silk specular highlights, crease shadows & translucent cloth backside!
const CLOTH_FRAGMENT = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uTexAspect;
  uniform float uPlaneAspect;
  uniform float uPeel;
  uniform float uHasTex;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vLift;
  varying float vBehind;

  vec2 coverTopUv(vec2 uv, float texAspect, float planeAspect) {
    vec2 res = uv;
    if (texAspect > planeAspect) {
      float scale = planeAspect / texAspect;
      res.x = (uv.x - 0.5) * scale + 0.5;
    } else {
      float scale = texAspect / planeAspect;
      res.y = 1.0 - (1.0 - uv.y) * scale;
    }
    return clamp(res, 0.001, 0.999);
  }

  void main() {
    if (uHasTex < 0.5) discard;

    vec2 cUv = coverTopUv(vUv, uTexAspect, uPlaneAspect);
    vec4 texCol = texture2D(uTex, cUv);

    // Compute real-time 3D surface normal of every cloth ripple
    vec3 fdx = dFdx(vWorldPos);
    vec3 fdy = dFdy(vWorldPos);
    vec3 N = normalize(cross(fdx, fdy));
    if (!gl_FrontFacing) N = -N;

    // Soft studio key + silk specular highlight on raised fabric folds
    vec3 L = normalize(vec3(0.45, 0.72, 1.0));
    vec3 V = normalize(vec3(0.0, 0.0, 1.0));
    vec3 H = normalize(L + V);

    float ndl = max(dot(N, L), 0.0);
    float foldShade = mix(1.0, 0.76 + ndl * 0.34, vLift);
    float silkSpec = pow(max(dot(N, H), 0.0), 16.0) * 0.24 * vLift;

    // Soft woven-cloth sheen on the reverse side when a corner curls back
    vec3 col = texCol.rgb * foldShade + vec3(silkSpec);
    if (!gl_FrontFacing) {
      col = mix(col * 0.85, vec3(0.92, 0.96, 1.0), 0.42);
    }

    // Subtle fabric-edge fade right as the pulled cloth exits out of view
    float exitFade = 1.0 - smoothstep(0.95, 1.32, vBehind);
    float endFade = 1.0 - smoothstep(0.90, 0.995, uPeel);
    float alpha = exitFade * endFade;
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

export default function LaptopClothScreen({ features, targetPosRef, activeIndex, onVisualIndexChange }) {
  const hostRef = useRef(null);
  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let animId = null;
    let disposed = false;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 350;
    const planeAspect = width / height;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      setWebglFailed(true);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Perspective camera sized so a plane of height 2.0 fills the exact viewport at z=0
    const fov = 34;
    const camZ = 1.0 / Math.tan((fov * Math.PI) / 360);
    const camera = new THREE.PerspectiveCamera(fov, planeAspect, 0.1, 30);
    camera.position.set(0, 0, camZ);
    camera.lookAt(0, 0, 0);

    // Load all feature textures eagerly
    const texLoader = new THREE.TextureLoader();
    const textures = features.map(() => ({ tex: null, aspect: 16 / 10, loaded: false }));

    features.forEach((feat, i) => {
      texLoader.load(
        feat.image,
        (tex) => {
          if (disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          const img = tex.image;
          textures[i] = {
            tex,
            aspect: img && img.width && img.height ? img.width / img.height : 16 / 10,
            loaded: true,
          };
          if (i === 0) setWebglReady(true);
        },
        undefined,
        () => {
          // Non-fatal; fallback image stays underneath if any texture fails
        }
      );
    });

    const planeH = 2.0;
    const planeW = planeH * planeAspect;

    // 1. Underneath plane (shows the next photo waiting beneath the cloth)
    const underGeo = new THREE.PlaneGeometry(planeW, planeH, 1, 1);
    const underMat = new THREE.ShaderMaterial({
      vertexShader: UNDER_VERTEX,
      fragmentShader: UNDER_FRAGMENT,
      uniforms: {
        uTex: { value: null },
        uTexAspect: { value: 16 / 10 },
        uPlaneAspect: { value: planeAspect },
        uPeel: { value: 0.0 },
        uHasTex: { value: 0.0 },
      },
      depthWrite: true,
    });
    const underMesh = new THREE.Mesh(underGeo, underMat);
    underMesh.position.z = -0.01;
    scene.add(underMesh);

    // 2. Peeling 3D Cloth Mesh (high-res 56x38 grid for ultra-smooth cloth folds & ripples!)
    let clothGeo = new THREE.PlaneGeometry(planeW, planeH, 56, 38);
    const clothMat = new THREE.ShaderMaterial({
      vertexShader: CLOTH_VERTEX,
      fragmentShader: CLOTH_FRAGMENT,
      uniforms: {
        uTex: { value: null },
        uTexAspect: { value: 16 / 10 },
        uPlaneAspect: { value: planeAspect },
        uPeel: { value: 0.0 },
        uTime: { value: 0.0 },
        uHasTex: { value: 0.0 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.position.z = 0.0;
    scene.add(clothMesh);

    // Resize handler keeps exact viewport fit
    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      const asp = w / h;
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);

      const newW = planeH * asp;
      underMesh.scale.set(newW / planeW, 1, 1);
      clothMesh.scale.set(newW / planeW, 1, 1);
      underMat.uniforms.uPlaneAspect.value = asp;
      clothMat.uniforms.uPlaneAspect.value = asp;
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Pause when off-screen
    let isVisible = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !animId && !disposed) {
          clock.getDelta();
          animate();
        } else if (!isVisible && animId) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      },
      { threshold: 0.02 }
    );
    io.observe(container);

    const clock = new THREE.Clock();
    let elapsed = 0;
    let currentPos = targetPosRef.current || 0;
    let lastReportedIdx = Math.round(currentPos);
    const numPairs = Math.max(1, features.length - 1);

    const animate = () => {
      if (!isVisible || disposed) {
        animId = null;
        return;
      }
      animId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      // Smooth exponential damping + max velocity cap during scroll; instant clean settle at top/bottom sentinels
      const rawTarget = targetPosRef.current ?? 0;
      if (rawTarget < 0) {
        currentPos = 0;
      } else if (rawTarget > numPairs) {
        currentPos = numPairs;
      } else {
        const targetPos = Math.max(0, Math.min(numPairs, rawTarget));
        const diff = targetPos - currentPos;
        if (Math.abs(diff) < 0.0008) {
          currentPos = targetPos;
        } else {
          const dampedStep = diff * (1 - Math.exp(-7.2 * dt));
          const maxStep = 1.55 * dt; // caps transition speed so every cloth visibly peels like silk
          currentPos += Math.max(-maxStep, Math.min(maxStep, dampedStep));
        }
      }

      const clamped = Math.max(0, Math.min(numPairs, currentPos));
      let fromIdx, toIdx, peel;

      if (clamped >= numPairs) {
        fromIdx = numPairs;
        toIdx = numPairs;
        peel = 0;
      } else {
        fromIdx = Math.floor(clamped);
        toIdx = Math.min(numPairs, fromIdx + 1);
        const localT = clamped - fromIdx;
        // Brief flat hold (0..0.22) so each slide settles crisply, then silky continuous cloth peel (0.22..1.0)
        if (localT <= 0.22) {
          peel = 0;
        } else {
          const raw = (localT - 0.22) / 0.78;
          peel = raw * raw * (3 - 2 * raw);
        }
      }

      // Keep the right-side feature card perfectly synced with what's visually unveiled on the laptop screen
      const visualIdx = clamped >= numPairs ? numPairs : peel >= 0.48 ? toIdx : fromIdx;
      if (visualIdx !== lastReportedIdx) {
        lastReportedIdx = visualIdx;
        if (onVisualIndexChange) onVisualIndexChange(visualIdx);
      }

      const tFrom = textures[fromIdx];
      const tTo = textures[toIdx] || tFrom;

      if (tFrom && tFrom.loaded) {
        clothMat.uniforms.uTex.value = tFrom.tex;
        clothMat.uniforms.uTexAspect.value = tFrom.aspect;
        clothMat.uniforms.uHasTex.value = 1.0;
      }
      if (tTo && tTo.loaded) {
        underMat.uniforms.uTex.value = tTo.tex;
        underMat.uniforms.uTexAspect.value = tTo.aspect;
        underMat.uniforms.uHasTex.value = 1.0;
      }

      clothMat.uniforms.uPeel.value = peel;
      clothMat.uniforms.uTime.value = elapsed;
      underMat.uniforms.uPeel.value = peel;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      if (animId) cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      io.disconnect();
      underGeo.dispose();
      underMat.dispose();
      clothGeo.dispose();
      clothMat.dispose();
      textures.forEach((t) => t.tex && t.tex.dispose());
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      scene.clear();
    };
  }, [features, targetPosRef, onVisualIndexChange]);

  const fallbackFeat = features[activeIndex] || features[0];

  return (
    <div className="relative w-full h-full bg-zinc-950 overflow-hidden">
      {/* Instant base fallback image while WebGL textures warm up or if WebGL unavailable */}
      {(!webglReady || webglFailed) && fallbackFeat && (
        <img
          src={fallbackFeat.image}
          alt={fallbackFeat.title}
          className="absolute inset-0 w-full h-full object-cover object-top select-none"
        />
      )}

      {/* Real-Time 3D Cloth-Peel WebGL Canvas */}
      {!webglFailed && (
        <div
          ref={hostRef}
          className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
            webglReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
