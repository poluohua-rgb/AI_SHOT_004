import * as THREE from 'three';

export default {
  name: 'rescue',
  start: 14.8,
  end: 32.17,
  build() {
    return new THREE.Group();
  },
  update(t, env) {
    env.bg(0x35b3a0);
    env.hud([]);
    env.cam({ target: [0, 0], dist: 30, pitch: 45 });
  },
};
