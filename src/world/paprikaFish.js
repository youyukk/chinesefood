import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

/**
 * 精选的 paprika3d CC BY 鱼类资产（原始来源为 Sketchfab，paprika3D 做 meshopt/WebP 优化）。
 * 这些高模用于代表性鱼种；其余 100 余种水产仍使用程序化模型。
 * 许可和作者见 public/assets/CREDITS.md 与 ASSET_REFERENCES.md。
 */
export const PAPRIKA_FISH = {
  bass: {
    file: 'bass-fish-9bca3b.glb',
    rotationY: Math.PI,
    animated: false,
    credit: 'Bass Fish by Libraries of Life',
  },
  'bd-sea-bass': {
    file: 'bass-fish-9bca3b.glb',
    rotationY: Math.PI,
    animated: false,
    credit: 'Bass Fish by Libraries of Life',
  },
  'bd-yellowfin-tuna': {
    file: 'tuna-fish-c5fad9.glb',
    rotationY: Math.PI / 2,
    animated: true,
    credit: 'Tuna Fish by GoldenZtuff',
  },
  'bd-puffer': {
    file: 'puffer-fish-f93570.glb',
    rotationY: Math.PI / 2,
    animated: false,
    credit: 'Puffer Fish by vildurr',
  },
  'bd-grass-carp': {
    file: 'smallmouth-red-horse-09b4c4.glb',
    rotationY: Math.PI,
    animated: false,
    credit: 'Smallmouth Red Horse Fish by rkaundinya',
  },
  'bd-mud-carp': {
    file: 'smallmouth-red-horse-09b4c4.glb',
    rotationY: Math.PI,
    animated: false,
    credit: 'Smallmouth Red Horse Fish by rkaundinya',
  },
  'bd-common-carp': {
    file: 'koi-fish-f7e2e4.glb',
    rotationY: 0,
    animated: true,
    credit: 'Koi Fish by lesliestowe',
  },
};

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const fileCache = new Map();
const assetBase = `${import.meta.env.BASE_URL || './'}assets/paprika/`;

function loadFile(file) {
  if (!fileCache.has(file)) {
    fileCache.set(file, loader.loadAsync(`${assetBase}${file}`).then((gltf) => {
      gltf.scene.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = false;
          object.receiveShadow = false;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of materials) {
            if (!material) continue;
            material.envMapIntensity = 1.15;
            material.needsUpdate = true;
          }
        }
        if (object.isLight || object.isCamera) object.visible = false;
      });
      return gltf;
    }));
  }
  return fileCache.get(file);
}

/** 预加载去重后的高模文件。失败时返回空表，让程序化模型继续工作。 */
export async function loadPaprikaFishAssets() {
  const uniqueFiles = [...new Set(Object.values(PAPRIKA_FISH).map((entry) => entry.file))];
  const loaded = new Map();
  await Promise.all(uniqueFiles.map(async (file) => {
    try {
      loaded.set(file, await loadFile(file));
    } catch (error) {
      console.warn(`paprika3d asset ${file} failed; procedural fish stays`, error);
    }
  }));
  return loaded;
}

/**
 * 为一个 FishSystem 个体克隆外部模型。
 * 原模型原点在脚底中央，这里旋转、按物种长度缩放，并把包围盒中心对齐到鱼根节点，
 * 这样与现有程序化鱼共用同一套游动/捕捞变换。
 */
export function instantiatePaprikaFish(species, config, gltf, rootScale = 1) {
  if (!gltf?.scene) return null;
  const model = cloneSkeleton(gltf.scene);
  model.rotation.y = config.rotationY;
  model.scale.setScalar(1);
  model.updateMatrixWorld(true);

  const initialBox = new THREE.Box3().setFromObject(model);
  const initialSize = new THREE.Vector3();
  initialBox.getSize(initialSize);
  // 旋转后，水平最长轴就是鱼的长轴。
  const rawLength = Math.max(0.001, Math.max(initialSize.x, initialSize.z));
  const targetLength = Math.max(0.14, species.length);
  const scale = targetLength / (rawLength * Math.max(0.1, rootScale));
  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  box.getCenter(center);
  model.position.sub(center);

  const holder = new THREE.Group();
  holder.name = `paprika-${species.id}`;
  holder.add(model);

  let mixer = null;
  if (config.animated && gltf.animations?.length) {
    mixer = new THREE.AnimationMixer(model);
    const clip = gltf.animations.find((animation) => /swim|idle|loop/i.test(animation.name)) || gltf.animations[0];
    mixer.clipAction(clip).play();
  }

  return { object: holder, mixer };
}

export async function applyPaprikaFishToSystem(fishSystem) {
  const assets = await loadPaprikaFishAssets();
  if (!assets.size) return 0;
  let replaced = 0;
  for (const fish of fishSystem.fish) {
    const config = PAPRIKA_FISH[fish.species.id];
    if (!config) continue;
    const gltf = assets.get(config.file);
    if (!gltf) continue;
    const instance = instantiatePaprikaFish(fish.species, config, gltf, fish.root.scale.x);
    if (!instance) continue;
    while (fish.root.children.length) fish.root.remove(fish.root.children[0]);
    fish.root.add(instance.object);
    fish.mixer = instance.mixer;
    fish.externalModel = true;
    fish.root.userData.externalModel = true;
    replaced += 1;
  }
  return replaced;
}
