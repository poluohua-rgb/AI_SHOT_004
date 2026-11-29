import * as THREE from 'three';

export default {
  name: 'raid',
  start: 32.17,
  end: 46.5,
  build() {
    return new THREE.Group();
  },
  update(t, env) {
    env.bg(0x35b3a0);
    env.hud([]);
    env.cam({ target: [0, 0], dist: 30, pitch: 45 });
  },
};
