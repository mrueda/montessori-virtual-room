import * as T from "three";
import { randomSequence } from "../textures";

// All three skies use the same geometry. Light direction, colour and haze
// change together, so the low sun really does lengthen the shadows.
const skies = {
  morning: {
    sun: "#fff0d9",
    strength: 2.49,
    x: -18,
    y: 29,
    z: -24,
    sky: "#eff7ff",
    ground: "#d9c9b6",
    ambient: 1.75,
    bounce: 0.58,
    horizon: "#d6e8ed",
    density: 0.012,
    dome: "#ffffff",
    leaves: "#d6eddb",
  },
  evening: {
    sun: "#ffbc70",
    strength: 3.45,
    x: 27,
    y: 13,
    z: -31,
    sky: "#c5d3eb",
    ground: "#f2c3ad",
    ambient: 1.62,
    bounce: 0.36,
    horizon: "#ffc18f",
    density: 0.023,
    dome: "#ffd6af",
    leaves: "#eac692",
  },
  rain: {
    sun: "#e6f4ff",
    strength: 0.32,
    x: -10,
    y: 32,
    z: -17,
    sky: "#d9e6ef",
    ground: "#bfc2bd",
    ambient: 2.33,
    bounce: 0.28,
    horizon: "#c2d0d6",
    density: 0.032,
    dome: "#abb9c5",
    leaves: "#afc8cf",
  },
};
export type Weather = keyof typeof skies;

// The drops live in the garden, so they pass behind the glass and branches.
// Only one small time uniform changes from frame to frame.
function shower() {
  const rand = randomSequence(937);
  const positions: number[] = [];
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 35 - 17.5,
      z = -9.2 - rand() * 25;
    if (Math.abs(x) < 2.95 && z < -28.15 && z > -33) continue;
    if (Math.abs(x) < 3 && z > -10.25) continue;
    positions.push(x, rand() * 8, z);
  }
  const geo = new T.InstancedBufferGeometry();
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.004, 0, 0, 0.004, 0, 0, 0.015, 0.128, 0],
      3,
    ),
  );
  geo.setAttribute(
    "drop",
    new T.InstancedBufferAttribute(new Float32Array(positions), 3),
  );
  geo.instanceCount = positions.length / 3;
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      attribute vec3 drop;
      uniform float time;
      varying float opacity;
      void main(){
        float height = mod(drop.y - time * (3.15 + .72 * fract(drop.x)), 8.);
        vec4 eye = modelViewMatrix * vec4(drop.x, height, drop.z, 1.);
        opacity = .46 * smoothstep(.5, 1.9, -eye.z) * (1.-smoothstep(7., 17., -eye.z));
        eye.xy += position.xy;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying float opacity;
      void main(){
        gl_FragColor = vec4(.82,.93,1.,opacity);
        #include <colorspace_fragment>
      }`,
  });
  material.forceSinglePass = true;
  const drops = new T.Mesh(geo, material);
  drops.frustumCulled = false;
  drops.visible = false;
  return drops;
}

export function campusLighting(scene: T.Scene, approach = false) {
  const sun = new T.DirectionalLight();
  sun.target.position.set(0, 0, approach ? 10 : -12);
  const extent = approach ? 18 : 25;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    top: extent,
    bottom: -extent,
    left: -extent,
    right: extent,
    near: 1,
    far: 69,
  });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00015;
  const bounce = new T.DirectionalLight("#fff7ec");
  bounce.position.set(2, 2, 4);
  const hemi = new T.HemisphereLight();
  const mist = new T.FogExp2("#d6e8ed");
  scene.fog = mist;
  scene.background = new T.Color("#c1deec");
  const drops = shower();
  scene.add(sun, sun.target, hemi, bounce, drops);
  const vegetation = new Set<T.Color>();
  const sky = new Set<T.Color>();
  const breeze = { value: 0 };
  scene.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    const m = node.material;
    if (m.name === "Sky") sky.add(m.color);
    if (m.name === "Garden reflections") sky.add(m.uniforms.tint.value);
    if (
      m.name === "Meadow" ||
      m.name === "Garden flowers" ||
      m.name === "Orchard foliage"
    )
      vegetation.add(m.color);
    if (m instanceof T.MeshBasicMaterial && m.name === "Orchard foliage") {
      m.onBeforeCompile = (shader) => {
        shader.uniforms.breeze = breeze;
        shader.vertexShader =
          "uniform float breeze;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `
          #include <begin_vertex>
          float gust = sin(breeze * 2.4 + position.x * .85 + position.z * .7);
          transformed.x += gust * (.006 + .024 * smoothstep(1.,6.,position.y));
          transformed.y += .012 * sin(position.z * 3. + breeze * 3.1 + position.y);
        `,
          );
      };
    }
  });
  let weather: Weather = "morning";
  function set(next: Weather) {
    weather = approach ? "morning" : next;
    const light = skies[weather];
    if (approach) sun.position.set(-14, 25, 29);
    else sun.position.set(light.x, light.y, light.z);
    sun.color.set(light.sun);
    sun.intensity = light.strength;
    hemi.color.set(light.sky);
    hemi.groundColor.set(light.ground);
    hemi.intensity = light.ambient;
    bounce.intensity = light.bounce;
    mist.color.set(light.horizon);
    mist.density = light.density;
    vegetation.forEach((color) => color.set(light.leaves));
    sky.forEach((color) => color.set(light.dome));
    drops.visible = weather === "rain";
  }
  set(weather);
  return {
    set,
    // Intermittent breezes let the renderer sleep between gusts. A paused
    // tour, a lesson, and reduced motion never require a background loop.
    animate(t: number, active: boolean) {
      drops.visible = weather === "rain" && active;
      if (!active) return 0;
      const phase = t % 11000;
      breeze.value =
        Math.floor(t / 11000) * 3.2 +
        3.2 * T.MathUtils.smoothstep(phase, 0, 3200);
      if (drops.visible) {
        drops.material.uniforms.time.value = t * 0.001;
        return 42;
      }
      return phase < 3200 ? 70 : 11000 - phase;
    },
  };
}
