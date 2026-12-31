import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// The light REINS is shown in: a filmic tone, a soft room for the reflections, a warm key from the
// front left, a neutral white rim from behind and a dim fill from the sky. The scene (src/scene.ts) and the
// 3D monogram (src/adl-egg.ts) both use it. The lights only have a direction, so the size of the
// scene does not matter.
export function studio(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  pmrem.dispose();
  room.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.75;
  const key = new THREE.DirectionalLight(0xfff3e6, 2.4);
  key.position.set(-300, 520, 420);
  const rim = new THREE.DirectionalLight(0xffffff, 1.3);
  rim.position.set(480, 140, -520);
  const fill = new THREE.HemisphereLight(0xb4b0aa, 0x0a0a0b, 0.45);
  scene.add(key, rim, fill);
  return { env };
}
