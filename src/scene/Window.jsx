// The bedroom window, with a little world outside: sky, sun or moon, clouds,
// hills, trees, birds by day, stars and fireflies by night. The sky follows the
// player's own clock (src/game/logic/daylight.js).
//
// The view is drawn in a shader on the glass, as if it were far away behind it
// (each layer is a plane at its own depth, so it shifts as the camera moves).
// Nothing is built outside the walls, so nothing pokes out above them.
import { useEffect, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { localHour, skyAt } from '../game/logic/daylight.js';

/** The sky for now, refreshed every minute. */
export function useDaylight() {
  const [sky, setSky] = useState(() => skyAt(localHour()));
  useEffect(() => {
    const id = setInterval(() => setSky(skyAt(localHour())), 60_000);
    return () => clearInterval(id);
  }, []);
  return sky;
}

const VERT = /* glsl */ `
  varying vec2 vLocal;
  void main() {
    vLocal = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCam;        // camera in the window's own space (z = into the room)
  uniform vec3 uTop, uHorizon;
  uniform float uNight, uGolden;
  uniform vec3 uBody;       // sun or moon: x, height; z = 1 for the moon
  varying vec2 vLocal;      // metres on the glass, centre = 0

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
  }

  void main() {
    // A gentle, stylised parallax: each layer slides a little as the camera moves,
    // more for far layers. The view stays level (you always see the sky), even from above.
    vec3 dir = normalize(vec3(vLocal, 0.0) - uCam);
    vec2 view = clamp(dir.xy / max(-dir.z, 0.05), -3.0, 3.0) * vec2(0.3, 0.08);
    #define AT(d) (vLocal + view * (d))
    float day = 1.0 - uNight;

    // sky
    vec2 sp = AT(3.0);
    vec3 col = mix(uHorizon, uTop, smoothstep(-0.3, 0.6, sp.y));
    vec2 sg = sp * 14.0;
    float star = step(0.97, hash(floor(sg))) * smoothstep(0.3, 0.0, length(fract(sg) - 0.5));
    col += vec3(star) * uNight * (0.55 + 0.45 * sin(uTime * 2.0 + hash(floor(sg)) * 30.0));

    // sun or moon
    vec2 bodyPos = vec2(uBody.x * 0.55, -0.3 + uBody.y * 0.72);
    float dist = length(sp - bodyPos);
    if (uBody.z > 0.5) {
      float moon = smoothstep(0.075, 0.068, dist) * (1.0 - smoothstep(0.075, 0.068, length(sp - bodyPos - vec2(0.03, 0.02))));
      col = mix(col, vec3(0.97, 0.95, 0.86), moon);
      col += vec3(0.5, 0.55, 0.8) * 0.12 * smoothstep(0.35, 0.0, dist);
    } else {
      vec3 sunCol = mix(vec3(1.0, 0.96, 0.82), vec3(1.0, 0.66, 0.42), uGolden);
      col = mix(col, sunCol, smoothstep(0.085, 0.075, dist));
      col += sunCol * 0.3 * smoothstep(0.45, 0.0, dist);
    }

    // clouds, drifting
    vec2 c = AT(2.0);
    float cn = fbm(vec2(c.x * 2.4 + uTime * 0.035, c.y * 6.0));
    float band = smoothstep(-0.12, 0.05, c.y) * smoothstep(0.62, 0.35, c.y);
    float cloud = smoothstep(0.5, 0.7, cn) * band;
    vec3 cloudCol = mix(vec3(1.0), vec3(1.0, 0.83, 0.78), uGolden);
    cloudCol = mix(cloudCol, vec3(0.3, 0.34, 0.48), uNight);
    col = mix(col, cloudCol, cloud * 0.92);

    // far hills
    vec2 hp = AT(1.2);
    float hill = -0.16 + 0.06 * sin(hp.x * 3.1 + 1.0) + 0.035 * sin(hp.x * 7.3 + 2.0);
    vec3 hillCol = mix(vec3(0.66, 0.75, 0.64), vec3(0.17, 0.2, 0.29), uNight);
    hillCol *= mix(vec3(1.0), vec3(1.08, 0.94, 0.88), uGolden);
    col = mix(col, hillCol, smoothstep(0.004, -0.004, hp.y - hill));

    // trees and the near meadow
    vec2 np = AT(0.6);
    float ground = -0.36 + 0.03 * sin(np.x * 4.0);
    vec3 nearCol = mix(vec3(0.5, 0.64, 0.46), vec3(0.11, 0.15, 0.21), uNight);
    float trees = 0.0;
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float x = -0.75 + fi * 0.3 + sin(fi * 7.0) * 0.06;
      float r = 0.075 + 0.03 * sin(fi * 3.0 + 1.0);
      vec2 tp = vec2(x, ground + 0.06 + r);
      trees = max(trees, smoothstep(0.004, -0.004, length((np - tp) * vec2(1.0, 0.85)) - r));
      trees = max(trees, step(abs(np.x - x), 0.008) * step(np.y, tp.y) * step(ground - 0.02, np.y));
    }
    col = mix(col, nearCol * 0.85, trees);
    col = mix(col, nearCol, smoothstep(0.004, -0.004, np.y - ground));

    // birds by day
    vec2 bp = AT(0.35);
    float birds = 0.0;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float period = 11.0 + fi * 4.0;
      float ph = fract((uTime + fi * 5.3) / period);
      vec2 b = vec2(mix(-1.1, 1.1, ph), 0.08 + 0.09 * fi + 0.02 * sin(uTime * 0.9 + fi));
      if (mod(fi, 2.0) > 0.5) b.x = -b.x; // some fly the other way
      vec2 q = (bp - b) / 0.022;
      float flap = 0.5 * sin(uTime * 9.0 + fi * 2.0);
      float d = min(segment(q, vec2(0.0), vec2(-1.0, 0.3 + flap)), segment(q, vec2(0.0), vec2(1.0, 0.3 + flap)));
      birds = max(birds, smoothstep(0.22, 0.08, d));
    }
    col = mix(col, vec3(0.27, 0.24, 0.26), birds * day);

    // fireflies by night
    vec2 fp = AT(0.25);
    float flies = 0.0;
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      vec2 f = vec2(sin(uTime * 0.25 + fi * 2.1) * 0.6, -0.3 + 0.12 * sin(uTime * 0.45 + fi * 1.7));
      flies += smoothstep(0.012, 0.0, length(fp - f)) * (0.5 + 0.5 * sin(uTime * 3.0 + fi * 4.0));
    }
    col += vec3(1.0, 0.88, 0.45) * flies * uNight;

    // a soft sheen on the glass
    col += vec3(0.1) * smoothstep(0.05, 0.0, abs(vLocal.x + vLocal.y * 0.7 - 0.25));
    gl_FragColor = vec4(col, 1.0); // already display colours (sRGB)
  }
`;

/**
 * One window. `wall` = 'back' or 'left', `along` = centre along the wall (m),
 * `width`, `bottom`, `top` (m above the floor). `cols`/`rows` = room size, `t` = wall thickness.
 */
export default function RoomWindow({ wall, along, width, bottom, top, cols, rows, t, trim, sky }) {
  const h = top - bottom;
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uCam: { value: new THREE.Vector3() },
    uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
    uNight: { value: 0 }, uGolden: { value: 0 }, uBody: { value: new THREE.Vector3() },
  }), []);
  useEffect(() => {
    uniforms.uTop.value.setRGB(...sky.top);
    uniforms.uHorizon.value.setRGB(...sky.horizon);
    uniforms.uNight.value = sky.night;
    uniforms.uGolden.value = sky.golden;
    uniforms.uBody.value.set(sky.body.x, sky.body.y, sky.body.moon ? 1 : 0);
  }, [sky, uniforms]);

  const [glass, setGlass] = useState(null);
  useFrame(({ clock, camera }) => {
    uniforms.uTime.value = clock.elapsedTime;
    if (glass) uniforms.uCam.value.copy(glass.worldToLocal(camera.position.clone()));
  });

  // the window's own frame: x along the wall, y up, z into the room
  const pos = wall === 'left'
    ? [-cols / 2, bottom + h / 2, along - rows / 2]
    : [along - cols / 2, bottom + h / 2, -rows / 2];
  const rotY = wall === 'left' ? Math.PI / 2 : 0;
  const frame = 0.07;
  const trimMat = useMemo(() => new THREE.MeshStandardMaterial({ color: trim, roughness: 0.7 }), [trim]);
  const light = 0.16 * sky.day;

  return (
    <group position={pos} rotation-y={rotY} name="window">
      {/* the view, in the middle of the wall */}
      <mesh ref={setGlass} position={[0, 0, -t / 2]} raycast={() => null}>
        <planeGeometry args={[width, h]} />
        <shaderMaterial vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} />
      </mesh>
      {/* frame, cross bars and sill */}
      {[[h / 2 + frame / 2, width + frame * 2, frame], [-h / 2 - frame / 2, width + frame * 2, frame]].map(([y, w, hh], i) => (
        <mesh key={`h${i}`} position={[0, y, 0.01]} material={trimMat} castShadow><boxGeometry args={[w, hh, 0.06]} /></mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`v${s}`} position={[s * (width / 2 + frame / 2), 0, 0.01]} material={trimMat} castShadow><boxGeometry args={[frame, h, 0.06]} /></mesh>
      ))}
      <mesh position={[0, 0, -t / 2 + 0.01]} material={trimMat}><boxGeometry args={[0.035, h, 0.03]} /></mesh>
      <mesh position={[0, h * 0.08, -t / 2 + 0.01]} material={trimMat}><boxGeometry args={[width, 0.035, 0.03]} /></mesh>
      <mesh position={[0, -h / 2 - frame - 0.02, 0.06]} material={trimMat} castShadow receiveShadow><boxGeometry args={[width + frame * 2 + 0.12, 0.04, 0.16]} /></mesh>
      {/* the side walls of the opening */}
      {[-1, 1].map((s) => (
        <mesh key={`r${s}`} position={[s * width / 2, 0, -t / 2]} material={trimMat}><boxGeometry args={[0.01, h, t]} /></mesh>
      ))}
      {/* daylight falling on the floor */}
      {light > 0.01 && (
        <mesh position={[0, -(bottom + h / 2) + 0.004, 0.75]} rotation-x={-Math.PI / 2} raycast={() => null}>
          <planeGeometry args={[width * 1.05, 1.3]} />
          <meshBasicMaterial color={sky.golden > 0.3 ? '#FFD7A8' : '#FFF6DD'} transparent opacity={light} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
    </group>
  );
}
