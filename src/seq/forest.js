import * as THREE from 'three';

export default {
  name: 'forest',
  start: 46.5,
  end: 90.5,
  build() {
    return new THREE.Group();
  },
  update(t, env) {
    env.bg(0x101010);
    env.hud([]);
    env.cam({ target: [0, 0], dist: 20, pitch: 55 });
  },
};
