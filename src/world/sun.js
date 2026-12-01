import * as THREE from 'three';

// 主光与天空、水面高光共用同一个方向，保证倒影和高光不打假。
export const SUN_DIRECTION = new THREE.Vector3(0.27, 0.305, -0.914).normalize();
