import * as THREE from 'three';
import { KITCHEN } from './KitchenConfig.js';
import { PI2, makeCanvasTexture } from '../utils.js';

function tileTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#6d6454';
    ctx.fillRect(0, 0, w, h);
    const tile = 64;
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const v = 0.82 + Math.random() * 0.25;
        ctx.fillStyle = `rgb(${Math.floor(126 * v)},${Math.floor(113 * v)},${Math.floor(91 * v)})`;
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        ctx.strokeStyle = 'rgba(51,44,35,.32)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
        for (let i = 0; i < 9; i += 1) {
          ctx.fillStyle = `rgba(58,49,37,${0.02 + Math.random() * 0.05})`;
          ctx.beginPath();
          ctx.arc(x + Math.random() * tile, y + Math.random() * tile, 1 + Math.random() * 4, 0, PI2);
          ctx.fill();
        }
      }
    }
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [7, 5], anisotropy: 8 });
}

function backsplashTexture() {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c9d3c7';
    ctx.fillRect(0, 0, w, h);
    const tile = 64;
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        ctx.fillStyle = (Math.floor(x / tile) + Math.floor(y / tile)) % 2 ? '#d8e1d3' : '#c4d1c4';
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        ctx.strokeStyle = 'rgba(85,104,91,.25)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);
      }
    }
    // 手绘青花小点
    ctx.fillStyle = 'rgba(51,86,104,.24)';
    for (let i = 0; i < 80; i += 1) {
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, PI2);
      ctx.fill();
    }
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [5, 1], anisotropy: 4 });
}

function courtyardTexture() {
  return makeCanvasTexture(768, 512, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#dcebf0');
    sky.addColorStop(0.48, '#f1e2c2');
    sky.addColorStop(1, '#927c56');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // 远树
    for (let i = 0; i < 26; i += 1) {
      const x = Math.random() * w;
      const y = h * 0.36 + Math.random() * h * 0.16;
      ctx.fillStyle = `rgba(65,${84 + Math.random() * 30},${54 + Math.random() * 20},${0.4 + Math.random() * 0.3})`;
      ctx.beginPath();
      ctx.ellipse(x, y, 25 + Math.random() * 55, 18 + Math.random() * 42, Math.random() * 0.8, 0, PI2);
      ctx.fill();
    }
    // 瓦檐
    ctx.fillStyle = '#6f5a48';
    ctx.beginPath();
    ctx.moveTo(-20, h * 0.58);
    ctx.lineTo(w + 20, h * 0.48);
    ctx.lineTo(w + 20, h * 0.62);
    ctx.lineTo(-20, h * 0.72);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 17; i += 1) {
      ctx.strokeStyle = 'rgba(40,34,28,.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(i * w / 17, h * 0.56);
      ctx.lineTo(i * w / 17 + 30, h * 0.68);
      ctx.stroke();
    }
    // 院墙与一株芭蕉
    ctx.fillStyle = '#b5a181';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = '#4b6e42';
    for (let i = 0; i < 7; i += 1) {
      ctx.save();
      ctx.translate(w * 0.78, h * 0.72);
      ctx.rotate(-1.1 + i * 0.27);
      ctx.beginPath();
      ctx.ellipse(80, 0, 90, 16, 0, 0, PI2);
      ctx.fill();
      ctx.restore();
    }
    // 光线
    const glow = ctx.createRadialGradient(w * 0.3, h * 0.15, 0, w * 0.3, h * 0.15, w * 0.7);
    glow.addColorStop(0, 'rgba(255,240,190,.65)');
    glow.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  });
}

function makeFabricTexture(color) {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i += 1) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.04)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1);
    }
  });
}

export function createKitchenRoom() {
  const group = new THREE.Group();
  group.name = 'kitchen-room';
  const { width, depth, height } = KITCHEN.room;
  const plaster = new THREE.MeshStandardMaterial({ color: '#d7c9ad', roughness: 0.96 });
  const plasterWarm = new THREE.MeshStandardMaterial({ color: '#c8b596', roughness: 0.98 });
  const wood = new THREE.MeshStandardMaterial({ color: '#5d4633', roughness: 0.88, map: makeFabricTexture('#5f4631') });
  const woodDark = new THREE.MeshStandardMaterial({ color: '#3e3025', roughness: 0.92 });
  const beam = new THREE.MeshStandardMaterial({ color: '#5a4430', roughness: 0.9 });
  const tile = new THREE.MeshStandardMaterial({ map: tileTexture(), roughness: 0.72, metalness: 0.04 });
  const backsplash = new THREE.MeshStandardMaterial({ map: backsplashTexture(), roughness: 0.5 });
  const stone = new THREE.MeshStandardMaterial({ color: '#6c6658', roughness: 0.82 });
  const brass = new THREE.MeshStandardMaterial({ color: '#b59252', roughness: 0.32, metalness: 0.72 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#cfe0d8', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });

  const addBox = (w, h, d, x, y, z, mat, rotation = null) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), tile);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.075;
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), plasterWarm);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = height;
  ceiling.receiveShadow = true;
  group.add(ceiling);
  // 高梁木顶
  for (let z = -5.2; z <= 5.2; z += 2.1) {
    addBox(width + 0.3, 0.2, 0.22, 0, height - 0.1, z, beam);
  }
  addBox(0.3, 0.26, depth, 0, height - 0.24, 0, beam);

  // 北墙与青花瓷砖挡板
  addBox(width, height, 0.22, 0, height / 2, -depth / 2 - 0.08, plaster);
  addBox(7.2, 1.35, 0.05, 0, 1.52, -depth / 2 + 0.035, backsplash);
  addBox(width, 0.1, 0.4, 0, 0.79, -depth / 2 + 0.12, stone);
  // 北墙上的两幅小画
  const paintingMat = new THREE.MeshStandardMaterial({ color: '#e5dcc5', roughness: 0.9 });
  addBox(0.85, 1.05, 0.04, -5.1, 2.8, -depth / 2 + 0.06, paintingMat, [0, 0, 0.02]);
  addBox(0.85, 1.05, 0.04, 5.1, 2.8, -depth / 2 + 0.06, paintingMat, [0, 0, -0.02]);

  // 东墙
  addBox(0.22, height, depth, width / 2 + 0.08, height / 2, 0, plaster);
  addBox(0.03, 1.2, depth - 0.2, width / 2 - 0.02, 1.6, 0, backsplash);

  // 南墙与木门（入口）
  addBox(width, height, 0.22, 0, height / 2, depth / 2 + 0.08, plaster);
  const doorMat = new THREE.MeshStandardMaterial({ color: '#9a714d', roughness: 0.9, map: makeFabricTexture('#82603f') });
  addBox(1.5, 2.45, 0.08, 0, 1.225, depth / 2 - 0.03, doorMat);
  addBox(1.1, 0.9, 0.03, 0, 1.7, depth / 2 - 0.08, woodDark);
  addBox(1.1, 0.7, 0.03, 0, 0.65, depth / 2 - 0.08, woodDark);
  addBox(1.8, 0.14, 0.16, 0, 2.48, depth / 2 - 0.06, woodDark);
  addBox(0.14, 2.6, 0.16, -0.82, 1.3, depth / 2 - 0.06, woodDark);
  addBox(0.14, 2.6, 0.16, 0.82, 1.3, depth / 2 - 0.06, woodDark);
  addBox(0.06, 0.3, 0.06, 0.53, 1.15, depth / 2 - 0.11, brass);
  // 福字红纸
  const fu = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#b44935';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(250,230,180,.5)';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#f2dcab';
    ctx.font = '150px "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('福', w / 2, h / 2 + 10);
  });
  const fuMat = new THREE.MeshStandardMaterial({ map: fu, transparent: true, roughness: 0.8 });
  const fuPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), fuMat);
  fuPlane.position.set(0, 3.2, depth / 2 - 0.015);
  fuPlane.rotation.z = Math.PI / 4;
  group.add(fuPlane);

  // 西墙：留出窗洞，装木格窗和院落背景。
  const win = KITCHEN.window;
  const wx = -width / 2 - 0.08;
  const winZ0 = win.z - win.width / 2;
  const winZ1 = win.z + win.width / 2;
  // 窗洞两侧与上下墙体
  addBox(0.22, height, winZ0 + depth / 2, wx, height / 2, (-depth / 2 + winZ0) / 2, plaster);
  addBox(0.22, height, depth / 2 - winZ1, wx, height / 2, (winZ1 + depth / 2) / 2, plaster);
  addBox(0.22, win.sill - 0.1, win.width, wx, (win.sill - 0.1) / 2, win.z, plaster);
  addBox(0.22, height - win.sill - win.height, win.width, wx, win.sill + win.height + (height - win.sill - win.height) / 2, win.z, plaster);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(win.width + 0.2, win.height + 0.2), new THREE.MeshBasicMaterial({ map: courtyardTexture() }));
  outside.rotation.y = Math.PI / 2;
  outside.position.set(-width / 2 - 0.08, win.sill + win.height / 2, win.z);
  group.add(outside);
  // 窗框
  const frameMat = woodDark;
  addBox(0.16, 0.16, win.width + 0.32, -width / 2 + 0.03, win.sill, win.z, frameMat);
  addBox(0.16, 0.16, win.width + 0.32, -width / 2 + 0.03, win.sill + win.height, win.z, frameMat);
  for (const zz of [winZ0, winZ1]) addBox(0.16, win.height + 0.2, 0.16, -width / 2 + 0.03, win.sill + win.height / 2, zz, frameMat);
  // 木格
  const latticeMat = new THREE.MeshStandardMaterial({ color: '#463426', roughness: 0.9 });
  for (let i = 1; i < 4; i += 1) {
    const zz = winZ0 + (win.width / 4) * i;
    addBox(0.06, win.height - 0.1, 0.055, -width / 2 + 0.04, win.sill + win.height / 2, zz, latticeMat);
  }
  for (let i = 1; i < 3; i += 1) {
    const yy = win.sill + (win.height / 3) * i;
    addBox(0.06, 0.06, win.width - 0.1, -width / 2 + 0.04, yy, win.z, latticeMat);
  }
  const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(win.width, win.height), glass);
  glassPane.rotation.y = Math.PI / 2;
  glassPane.position.set(-width / 2 + 0.05, win.sill + win.height / 2, win.z);
  group.add(glassPane);
  // 窗台
  addBox(0.5, 0.1, win.width + 0.5, -width / 2 + 0.23, win.sill - 0.02, win.z, stone);

  // 厨房门与窗之间的木挂钩条
  addBox(0.1, 0.16, 2.3, -width / 2 + 0.12, 2.2, 3.2, woodDark);

  // 两盏吊灯，灯罩和吊线由 KitchenWorld 补光。
  const lampShades = [];
  for (const x of [-1.15, 1.15]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 5), new THREE.MeshStandardMaterial({ color: '#2e2820', roughness: 0.9 }));
    cord.position.set(x, 3.85, 0);
    group.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.36, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#d7b573', roughness: 0.6, metalness: 0.18, side: THREE.DoubleSide }));
    shade.position.set(x, 3.05, 0);
    shade.rotation.x = Math.PI;
    group.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe6b0' }));
    bulb.position.set(x, 2.92, 0);
    group.add(bulb);
    lampShades.push(new THREE.Vector3(x, 2.9, 0));
  }

  return {
    group,
    lampPositions: lampShades,
    windowPosition: new THREE.Vector3(-6.9, 2.0, win.z),
  };
}
