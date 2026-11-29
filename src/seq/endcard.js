import * as THREE from 'three';

export default {
  name: 'endcard',
  start: 126,
  end: 131.37,
  build() {
    return new THREE.Group();
  },
  update(t, env) {
    env.bg(0x101010);
    env.hud([]);
    env.cam({ target: [0, 0], dist: 20, pitch: 55 });
  },
};
