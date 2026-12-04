import * as THREE from 'three';
import { KITCHEN, KITCHEN_INGREDIENTS, KITCHEN_INGREDIENT_BY_ID, KITCHEN_RECIPE } from './KitchenConfig.js';
import { PI2, makeCanvasTexture } from '../utils.js';

const M = {
  wood: new THREE.MeshStandardMaterial({ color: '#6f5138', roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: '#3f3024', roughness: 0.94 }),
  woodLight: new THREE.MeshStandardMaterial({ color: '#aa8459', roughness: 0.86 }),
  stone: new THREE.MeshStandardMaterial({ color: '#77776c', roughness: 0.7 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: '#484a43', roughness: 0.82 }),
  steel: new THREE.MeshStandardMaterial({ color: '#b8c1bd', roughness: 0.3, metalness: 0.8 }),
  steelDark: new THREE.MeshStandardMaterial({ color: '#59615d', roughness: 0.4, metalness: 0.7 }),
  black: new THREE.MeshStandardMaterial({ color: '#171b1a', roughness: 0.42, metalness: 0.25 }),
  ceramic: new THREE.MeshStandardMaterial({ color: '#f0eadb', roughness: 0.34 }),
  blueCeramic: new THREE.MeshStandardMaterial({ color: '#39627a', roughness: 0.32 }),
  clay: new THREE.MeshStandardMaterial({ color: '#935b40', roughness: 0.78 }),
  brass: new THREE.MeshStandardMaterial({ color: '#b28b4e', roughness: 0.28, metalness: 0.7 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#b8d8d5', roughness: 0.06, transparent: true, opacity: 0.28, depthWrite: false }),
  water: new THREE.MeshPhysicalMaterial({ color: '#7bb7bb', roughness: 0.12, transparent: true, opacity: 0.52, depthWrite: false }),
  rice: new THREE.MeshStandardMaterial({ color: '#efe6d3', roughness: 0.9 }),
};

function box(parent, w, h, d, x, y, z, mat, rot = null) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cyl(parent, rt, rb, h, x, y, z, mat, rot = null, seg = 14) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  mesh.position.set(x, y, z);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(parent, r, x, y, z, mat, scale = [1, 1, 1], seg = 8) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2)), mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function torus(parent, r, tube, x, y, z, mat, rot = [Math.PI / 2, 0, 0], seg = 16) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 6, seg), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(mesh);
  return mesh;
}

function wokGeometry() {
  return new THREE.LatheGeometry([
    new THREE.Vector2(0.02, 0), new THREE.Vector2(0.1, 0.02), new THREE.Vector2(0.2, 0.06),
    new THREE.Vector2(0.3, 0.14), new THREE.Vector2(0.37, 0.26), new THREE.Vector2(0.4, 0.33),
  ], 28);
}

function signTexture(title, sub) {
  return makeCanvasTexture(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#26352b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(225,195,136,.45)';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#ead39b';
    ctx.font = 'bold 64px "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, 58);
    ctx.fillStyle = 'rgba(224,202,160,.72)';
    ctx.font = '26px "Songti SC", serif';
    ctx.fillText(sub, w / 2, 116);
  });
}

function condimentTexture(label) {
  return makeCanvasTexture(192, 96, (ctx, w, h) => {
    ctx.fillStyle = '#f5edda';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(65,60,42,.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#2d3d30';
    ctx.font = '44px "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 2);
  });
}

export class KitchenStations {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'kitchen-stations';
    this.interactives = [];
    this.plates = {};
    this.wash = null;
    this.mill = null;
    this.cooking = false;
    this.fireBase = [];
    this.steamSeeds = [];
    this.time = 0;
    this.buildCounter();
    this.buildSink();
    this.buildMill();
    this.buildStove();
    this.buildCondiments();
    this.buildPlates();
    this.buildSigns();
    this.buildEffects();
  }

  buildCounter() {
    const c = KITCHEN.counter;
    box(this.group, c.width, c.height - 0.05, c.depth, c.x, (c.height - 0.05) / 2 + 0.05, c.z, M.woodDark);
    box(this.group, c.width + 0.1, 0.075, c.depth + 0.08, c.x, c.height + 0.04, c.z, M.stone);
    // 正面柜门和抽屉
    const n = 7;
    const step = c.width / n;
    for (let i = 0; i < n; i += 1) {
      const x = c.x - c.width / 2 + step * (i + 0.5);
      box(this.group, step - 0.055, 0.6, 0.035, x, 0.48, c.z + c.depth / 2 + 0.02, M.wood);
      box(this.group, 0.14, 0.028, 0.04, x + 0.22, 0.57, c.z + c.depth / 2 + 0.05, M.brass);
    }
    // 底部踢脚
    box(this.group, c.width, 0.08, c.depth - 0.1, c.x, 0.08, c.z + 0.05, M.woodDark);
  }

  buildSink() {
    const s = KITCHEN.sink;
    const topY = KITCHEN.counter.height + 0.08;
    // 真正的凹槽：外沿、内壁、槽底和排水口
    const rimMat = M.steel;
    box(this.group, 1.38, 0.035, 0.86, s.x, topY + 0.02, s.z, rimMat);
    box(this.group, 1.16, 0.02, 0.64, s.x, topY + 0.012, s.z, M.steelDark);
    box(this.group, 1.02, 0.26, 0.52, s.x, topY - 0.13, s.z, M.steelDark);
    box(this.group, 0.94, 0.018, 0.44, s.x, topY - 0.245, s.z, M.steel);
    this.sinkWater = box(this.group, 0.86, 0.012, 0.36, s.x, topY - 0.055, s.z, new THREE.MeshPhysicalMaterial({ color: '#8bc7cc', roughness: 0.08, transparent: true, opacity: 0.5, depthWrite: false }));
    cyl(this.group, 0.055, 0.055, 0.012, s.x, topY + 0.028, s.z, M.steelDark, null, 12);
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * PI2;
      box(this.group, 0.04, 0.008, 0.14, s.x + Math.cos(a) * 0.08, topY + 0.03, s.z + Math.sin(a) * 0.08, M.steel, [0, -a, 0]);
    }
    // 3D 水龙头：弯管、底座、法兰和两个十字把手
    const fz = s.z - 0.42;
    const faucet = new THREE.Group();
    faucet.name = 'kitchen-faucet';
    faucet.position.set(s.x, topY, fz);
    this.group.add(faucet);
    cyl(faucet, 0.12, 0.15, 0.06, 0, 0.03, 0, M.brass, null, 18);
    cyl(faucet, 0.075, 0.09, 0.09, 0, 0.1, 0, M.brass, null, 14);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.1, 0),
      new THREE.Vector3(0, 0.32, 0),
      new THREE.Vector3(0, 0.55, 0.03),
      new THREE.Vector3(0, 0.65, 0.19),
      new THREE.Vector3(0, 0.6, 0.34),
      new THREE.Vector3(0, 0.49, 0.37),
    ]);
    const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.038, 10, false), M.brass);
    pipe.castShadow = true;
    pipe.receiveShadow = true;
    faucet.add(pipe);
    // 管箍
    for (const t of [0.18, 0.72]) {
      const p = curve.getPoint(t);
      torus(faucet, 0.052, 0.012, p.x, p.y, p.z, M.steelDark, [0, 0, 0], 12);
    }
    // 出水口与起泡器
    cyl(faucet, 0.05, 0.058, 0.1, 0, 0.46, 0.37, M.brass, null, 12);
    cyl(faucet, 0.032, 0.038, 0.035, 0, 0.4, 0.37, M.steelDark, null, 10);
    // 十字把手
    for (const side of [-1, 1]) {
      const hx = side * 0.14;
      cyl(faucet, 0.025, 0.03, 0.12, hx, 0.08, 0, M.brass, [Math.PI / 2, 0, 0], 8);
      const cross = new THREE.Group();
      cross.position.set(hx + side * 0.04, 0.08, 0);
      faucet.add(cross);
      cyl(cross, 0.02, 0.02, 0.22, 0, 0, 0, M.brass, [0, 0, Math.PI / 2], 6);
      cyl(cross, 0.02, 0.02, 0.22, 0, 0, 0, M.brass, [0, 0, 0], 6);
    }
    this.faucetEnd = new THREE.Vector3(s.x, topY + 0.39, fz + 0.37);
    // 砧板、刀和切配区
    box(this.group, 0.9, 0.06, 0.54, s.x + 1.3, topY + 0.035, s.z + 0.02, M.woodLight);
    box(this.group, 0.86, 0.015, 0.5, s.x + 1.3, topY + 0.072, s.z + 0.02, M.wood);
    this.knife = new THREE.Group();
    this.knife.position.set(s.x + 1.3, topY + 0.45, s.z + 0.02);
    this.knife.rotation.z = -0.2;
    this.knifeBaseY = topY + 0.45;
    box(this.knife, 0.58, 0.24, 0.028, 0.14, 0, 0, M.steel);
    box(this.knife, 0.2, 0.07, 0.05, -0.25, 0.02, 0, M.woodDark);
    this.boardPieces = [];
    for (let i = 0; i < 6; i += 1) {
      const piece = box(this.group, 0.08, 0.035, 0.06, s.x + 1.25 + (Math.random() - 0.5) * 0.45, topY + 0.09, s.z + (Math.random() - 0.5) * 0.32, new THREE.MeshStandardMaterial({ color: '#c34d3d', roughness: 0.85 }));
      piece.visible = false;
      this.boardPieces.push(piece);
    }
    this.knife.visible = false;
    this.group.add(this.knife);
    // 备菜小碗
    for (const dx of [-0.8, -0.55]) cyl(this.group, 0.12, 0.09, 0.08, s.x + dx, topY + 0.06, s.z + 0.32, M.ceramic, null, 12);
    // 水花
    const dropCount = 22;
    const dp = new Float32Array(dropCount * 3);
    for (let i = 0; i < dropCount; i += 1) {
      dp[i * 3] = s.x + (Math.random() - 0.5) * 0.7;
      dp[i * 3 + 1] = topY + 0.1 + Math.random() * 0.4;
      dp[i * 3 + 2] = s.z + (Math.random() - 0.5) * 0.45;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    this.waterDrops = new THREE.Points(dg, new THREE.PointsMaterial({
      color: '#d9f7ff', size: 0.055, transparent: true, opacity: 0, depthWrite: false,
    }));
    this.waterDrops.visible = false;
    this.group.add(this.waterDrops);
    // 从 3D 龙头出水口落下的水流
    this.waterStream = cyl(this.group, 0.035, 0.045, 0.44, this.faucetEnd.x, topY + 0.17, this.faucetEnd.z, new THREE.MeshBasicMaterial({ color: '#d7f5ff', transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false }), [0.03, 0, 0], 8);
    this.waterStream.visible = false;
    // 洗切时漂浮的食材块
    this.washPieces = [];
    const colors = ['#b84435', '#5f8b45', '#d9bb6d', '#e0b85c'];
    for (let i = 0; i < 9; i += 1) {
      const p = box(this.group, 0.09, 0.04, 0.07, s.x + (Math.random() - 0.5) * 0.6, topY + 0.12, s.z + (Math.random() - 0.5) * 0.35, new THREE.MeshStandardMaterial({ color: colors[i % 4], roughness: 0.8 }));
      p.visible = false;
      this.washPieces.push(p);
    }
    this.sinkTopY = topY;
    this.addStationHitbox('sink', s.x, s.z + 0.15, 1.7, 1.3, 1.35);
  }

  buildMill() {
    const m = KITCHEN.mill;
    const topY = KITCHEN.counter.height + 0.08;
    box(this.group, 0.62, 0.07, 0.55, m.x, topY + 0.01, m.z, M.woodDark);
    cyl(this.group, 0.3, 0.32, 0.1, m.x, topY + 0.1, m.z, M.stoneDark, null, 18);
    this.millWheel = cyl(this.group, 0.28, 0.28, 0.12, m.x, topY + 0.22, m.z, M.stone, null, 18);
    // 磨盘上的木架、磨眼和漏斗
    box(this.group, 0.1, 0.55, 0.08, m.x - 0.22, topY + 0.45, m.z - 0.17, M.wood);
    box(this.group, 0.1, 0.55, 0.08, m.x + 0.22, topY + 0.45, m.z - 0.17, M.wood);
    box(this.group, 0.6, 0.08, 0.12, m.x, topY + 0.72, m.z - 0.17, M.wood);
    const hopper = cyl(this.group, 0.18, 0.27, 0.32, m.x, topY + 0.55, m.z - 0.17, M.woodLight, null, 12);
    hopper.material = M.woodLight;
    // 麦粒
    this.millGrain = new THREE.Group();
    for (let i = 0; i < 14; i += 1) {
      sphere(this.millGrain, 0.02, m.x + (Math.random() - 0.5) * 0.16, topY + 0.7, m.z - 0.17 + (Math.random() - 0.5) * 0.23, M.rice, [1, 1.5, 1], 5);
    }
    this.group.add(this.millGrain);
    // 摇柄
    this.millCrank = new THREE.Group();
    this.millCrank.position.set(m.x + 0.29, topY + 0.28, m.z);
    box(this.millCrank, 0.26, 0.035, 0.035, 0.13, 0, 0, M.woodDark);
    cyl(this.millCrank, 0.02, 0.02, 0.2, 0.26, 0.1, 0, M.brass, null, 6);
    this.group.add(this.millCrank);
    // 接粉的碟
    this.millBowl = this.createPlate(m.x + 0.05, topY + 0.02, m.z + 0.38, 0.22);
    this.millFlour = sphere(this.millBowl, 0.1, 0, 0.05, 0, M.rice, [1, 0.35, 1], 7);
    this.millBowl.visible = false;
    // 面粉流/粉尘
    this.flourStream = cyl(this.group, 0.032, 0.05, 0.3, m.x + 0.04, topY + 0.4, m.z + 0.27, new THREE.MeshBasicMaterial({ color: '#fff6dd', transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false }), [0.2, 0, 0], 8);
    this.flourStream.visible = false;
    const dustCount = 24;
    const dp = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      dp[i * 3] = m.x + (Math.random() - 0.5) * 0.35;
      dp[i * 3 + 1] = topY + 0.2 + Math.random() * 0.4;
      dp[i * 3 + 2] = m.z + (Math.random() - 0.5) * 0.35;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    this.flourDust = new THREE.Points(dg, new THREE.PointsMaterial({
      color: '#fff6dd', size: 0.045, transparent: true, opacity: 0, depthWrite: false,
    }));
    this.flourDust.visible = false;
    this.group.add(this.flourDust);
    this.millTopY = topY;
    this.addStationHitbox('mill', m.x, m.z + 0.1, 1.2, 1.4, 1.2);
  }

  buildStove() {
    const topY = KITCHEN.counter.height + 0.08;
    // 只留一个灶眼、一口炒锅
    box(this.group, 1.45, 0.045, 0.78, 0, topY, KITCHEN.stove.z, M.black);
    torus(this.group, 0.22, 0.03, 0, topY + 0.04, KITCHEN.stove.z, M.steelDark, [Math.PI / 2, 0, 0], 20);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * PI2;
      box(this.group, 0.045, 0.02, 0.22, Math.cos(a) * 0.15, topY + 0.04, KITCHEN.stove.z + Math.sin(a) * 0.15, M.steelDark, [0, -a, 0]);
    }
    const wokX = 0;
    const wok = new THREE.Mesh(wokGeometry(), M.steelDark);
    wok.position.set(wokX, topY + 0.07, KITCHEN.stove.z);
    wok.castShadow = true;
    this.group.add(wok);
    torus(this.group, 0.4, 0.02, wokX, topY + 0.4, KITCHEN.stove.z, M.steel, [Math.PI / 2, 0, 0], 24);
    for (const side of [-1, 1]) {
      cyl(this.group, 0.035, 0.04, 0.24, wokX + side * 0.42, topY + 0.36, KITCHEN.stove.z, M.woodDark, [0, 0, Math.PI / 2], 8);
    }
    const oil = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshPhysicalMaterial({ color: '#a9843a', roughness: 0.08, transparent: true, opacity: 0.55 }));
    oil.rotation.x = -Math.PI / 2;
    oil.position.set(wokX, topY + 0.24, KITCHEN.stove.z);
    this.group.add(oil);
    // 锅中食材：全部放在炒锅中心
    this.wokFood = new THREE.Group();
    for (let i = 0; i < 16; i += 1) {
      const colors = ['#d9bb6d', '#b84435', '#e0b85c', '#5f8b45', '#f1e4c8'];
      const bit = box(this.wokFood, 0.055 + Math.random() * 0.045, 0.028, 0.04, (Math.random() - 0.5) * 0.4, topY + 0.31 + Math.random() * 0.035, KITCHEN.stove.z + (Math.random() - 0.5) * 0.28, new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.82 }));
      bit.rotation.set(Math.random(), Math.random(), Math.random());
    }
    this.wokFood.visible = false;
    this.group.add(this.wokFood);
    // 灶火
    this.fire = new THREE.Group();
    this.fire.position.set(wokX, topY + 0.02, KITCHEN.stove.z);
    this.fire.visible = false;
    const fireMat = new THREE.MeshBasicMaterial({ color: '#ff9d45', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    const blueMat = new THREE.MeshBasicMaterial({ color: '#5aa9ff', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * PI2;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.27 + (i % 3) * 0.05, 6), i % 2 ? fireMat : blueMat);
      flame.position.set(Math.cos(a) * 0.14, 0.1, Math.sin(a) * 0.14);
      flame.rotation.z = Math.sin(i) * 0.2;
      this.fire.add(flame);
      this.fireBase.push({ mesh: flame, phase: Math.random() * 6.28, baseScale: flame.scale.clone() });
    }
    this.group.add(this.fire);
    this.fireLight = new THREE.PointLight('#ff7b3e', 0, 4, 2);
    this.fireLight.position.set(wokX, topY + 0.4, KITCHEN.stove.z);
    this.group.add(this.fireLight);
    // 蒸汽
    const steamCount = 30;
    const sp = new Float32Array(steamCount * 3);
    this.steamSeeds = [];
    for (let i = 0; i < steamCount; i += 1) {
      sp[i * 3] = wokX + (Math.random() - 0.5) * 0.55;
      sp[i * 3 + 1] = topY + 0.4 + Math.random() * 0.8;
      sp[i * 3 + 2] = KITCHEN.stove.z + (Math.random() - 0.5) * 0.5;
      this.steamSeeds.push(Math.random());
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const steamTex = makeCanvasTexture(64, 64, (ctx, w, h) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,248,230,.8)');
      g.addColorStop(0.45, 'rgba(255,248,230,.18)');
      g.addColorStop(1, 'rgba(255,248,230,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    this.steam = new THREE.Points(sg, new THREE.PointsMaterial({
      map: steamTex, size: 0.36, transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true,
    }));
    this.steam.frustumCulled = false;
    this.group.add(this.steam);
    this.stoveTopY = topY;
    this.addStationHitbox('stove', 0, KITCHEN.stove.z + 0.25, 2.0, 1.6, 1.2);
  }

  addStationHitbox(station, x, z, w, d, h) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }),
    );
    mesh.position.set(x, 0.05 + h / 2, z);
    mesh.userData.station = station;
    this.group.add(mesh);
    this.interactives.push(mesh);
  }

  buildCondiments() {
    const wallZ = KITCHEN.room.depth / 2 - 0.12;
    // 三维背板、立柱与两层实木托架
    box(this.group, 5.35, 1.34, 0.07, 0, 1.95, -wallZ - 0.03, new THREE.MeshStandardMaterial({ color: '#314135', roughness: 0.9 }));
    for (const x of [-2.45, 0, 2.45]) {
      box(this.group, 0.08, 1.3, 0.08, x, 1.95, -wallZ + 0.04, M.woodDark);
    }
    const shelves = [
      {
        y: 1.66,
        items: [
          { label: '酱油', type: 'bottle', color: '#2a1d14', cap: '#a3382c' },
          { label: '蚝油', type: 'jar', color: '#5f3b23', cap: '#c39b56' },
          { label: '花生油', type: 'bottle', color: '#b07832', cap: '#d9b36b' },
          { label: '料酒', type: 'bottle', color: '#a47b39', cap: '#9e3d32' },
          { label: '香醋', type: 'bottle', color: '#3b291e', cap: '#3d3b31' },
          { label: '辣椒', type: 'jar', color: '#a6382e', cap: '#d0a35b' },
        ],
      },
      {
        y: 2.17,
        items: [
          { label: '盐', type: 'jar', color: '#ece4d1', cap: '#8c6a40' },
          { label: '味精', type: 'jar', color: '#e8e1d0', cap: '#a6382e' },
          { label: '生粉', type: 'jar', color: '#e5dcc6', cap: '#536f51' },
          { label: '胡椒粉', type: 'shaker', color: '#66564a', cap: '#2e2d25' },
        ],
      },
    ];
    for (const shelf of shelves) {
      box(this.group, 5.05, 0.07, 0.43, 0, shelf.y, -wallZ + 0.08, M.woodDark);
      box(this.group, 5.05, 0.21, 0.06, 0, shelf.y + 0.13, -wallZ - 0.14, M.wood);
      // 托架斜撑
      for (const x of [-2.3, 2.3]) {
        box(this.group, 0.06, 0.06, 0.35, x, shelf.y - 0.08, -wallZ + 0.1, M.wood, [0.6, 0, 0]);
      }
      for (let i = 0; i < shelf.items.length; i += 1) {
        const x = -(shelf.items.length - 1) * 0.44 + i * 0.88;
        this.createCondiment(shelf.items[i], x, shelf.y + 0.035, -wallZ + 0.08);
      }
    }
  }

  createCondiment(def, x, y, z) {
    const g = new THREE.Group();
    g.name = `condiment-${def.label}`;
    g.userData.condiment = def.label;
    g.position.set(x, y + 0.035, z);
    this.group.add(g);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: def.color, roughness: def.type === 'bottle' ? 0.28 : 0.48,
      metalness: def.type === 'bottle' ? 0.12 : 0.04,
      transparent: def.type === 'bottle', opacity: def.type === 'bottle' ? 0.9 : 1,
    });
    const capMat = new THREE.MeshStandardMaterial({ color: def.cap, roughness: 0.28, metalness: 0.45 });
    let labelY = 0.14;
    let labelH = 0.085;
    if (def.type === 'jar') {
      cyl(g, 0.115, 0.1, 0.2, 0, 0.1, 0, bodyMat, null, 18);
      torus(g, 0.105, 0.012, 0, 0.2, 0, capMat, [Math.PI / 2, 0, 0], 16);
      cyl(g, 0.12, 0.12, 0.035, 0, 0.22, 0, capMat, null, 18);
      cyl(g, 0.035, 0.045, 0.045, 0, 0.255, 0, capMat, null, 10);
      labelY = 0.12; labelH = 0.09;
    } else if (def.type === 'shaker') {
      cyl(g, 0.075, 0.085, 0.17, 0, 0.085, 0, bodyMat, null, 16);
      cyl(g, 0.08, 0.08, 0.045, 0, 0.19, 0, capMat, null, 16);
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * PI2;
        cyl(g, 0.007, 0.007, 0.008, Math.cos(a) * 0.045, 0.216, Math.sin(a) * 0.045, M.black, null, 5);
      }
      labelY = 0.1; labelH = 0.075;
    } else {
      cyl(g, 0.06, 0.07, 0.23, 0, 0.115, 0, bodyMat, null, 16);
      cyl(g, 0.05, 0.06, 0.1, 0, 0.28, 0, bodyMat, null, 16);
      cyl(g, 0.035, 0.045, 0.1, 0, 0.37, 0, bodyMat, null, 12);
      cyl(g, 0.045, 0.05, 0.055, 0, 0.445, 0, capMat, null, 12);
      // 玻璃瓶内液面
      cyl(g, 0.052, 0.058, 0.12, 0, 0.09, 0, new THREE.MeshPhysicalMaterial({ color: def.color, roughness: 0.1, transparent: true, opacity: 0.72 }), null, 12);
      labelY = 0.15; labelH = 0.095;
    }
    // 3D 标签是一块有厚度的盒子，而不是贴在空中的平面
    const tex = condimentTexture(def.label);
    const paper = new THREE.MeshStandardMaterial({ color: '#e9ddc4', roughness: 0.82 });
    const front = new THREE.MeshBasicMaterial({ map: tex });
    const label = new THREE.Mesh(new THREE.BoxGeometry(0.19, labelH, 0.018), [paper, paper, paper, paper, front, paper]);
    label.position.set(0, labelY, def.type === 'jar' ? 0.115 : 0.07);
    label.rotation.y = Math.sin(x * 4.3) * 0.08;
    label.castShadow = true;
    g.add(label);
    // 瓶颈/罐盖上的小铜牌，让侧面也能看出是调料
    if (def.type === 'bottle') {
      const neckTag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.01), new THREE.MeshStandardMaterial({ color: '#d8c39a', roughness: 0.7 }));
      neckTag.position.set(0, 0.38, 0.06);
      g.add(neckTag);
    }
    return g;
  }

  createPlate(x, y, z, radius = 0.2) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    cyl(g, radius, radius * 0.8, 0.035, 0, 0.018, 0, M.ceramic, null, 20);
    torus(g, radius * 0.82, radius * 0.035, 0, 0.037, 0, M.blueCeramic, [Math.PI / 2, 0, 0], 20);
    this.group.add(g);
    return g;
  }

  buildPlates() {
    const topY = KITCHEN.counter.height + 0.1;
    const positions = {
      wheat: [2.75, topY, -5.12], tomato: [-1.55, topY, -5.12],
      egg: [1.35, topY, -5.12], scallion: [-4.85, topY, -5.12],
    };
    for (const item of KITCHEN_INGREDIENTS) {
      const [x, y, z] = positions[item.id];
      const plate = this.createPlate(x, y, z, 0.21);
      plate.visible = false;
      const food = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: item.id === 'wheat' ? '#f0e8d5' : item.color, roughness: 0.8 });
      for (let i = 0; i < 7; i += 1) {
        const bit = sphere(food, 0.045, (Math.random() - 0.5) * 0.22, 0.06 + Math.random() * 0.04, (Math.random() - 0.5) * 0.18, mat, [1, 0.45, 1], 6);
        bit.rotation.y = Math.random() * PI2;
      }
      if (item.id === 'egg') {
        for (let i = 0; i < 4; i += 1) sphere(food, 0.055, (Math.random() - 0.5) * 0.2, 0.06, (Math.random() - 0.5) * 0.15, new THREE.MeshStandardMaterial({ color: '#f2cd65', roughness: 0.5 }), [1, 0.4, 1], 7);
      }
      plate.add(food);
      plate.userData.food = food;
      this.plates[item.id] = plate;
    }
    // 鸡蛋一开始就是打散的
    this.plates.egg.visible = true;
  }

  setPlate(id, visible) {
    if (this.plates[id]) this.plates[id].visible = visible;
  }

  resetPlates() {
    for (const item of KITCHEN_INGREDIENTS) this.setPlate(item.id, item.id === 'egg');
  }

  buildSigns() {
    const signGeo = (station, title, sub, x) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.27), new THREE.MeshBasicMaterial({ map: signTexture(title, sub), transparent: true }));
      mesh.position.set(x, 1.03, KITCHEN.counter.z + KITCHEN.counter.depth / 2 + 0.075);
      mesh.userData.station = station;
      this.group.add(mesh);
      this.interactives.push(mesh);
    };
    signGeo('sink', '水槽 · 洗切', '放进去，水洗切好', KITCHEN.sink.x);
    signGeo('mill', '磨粉机 · 小麦', '麦粒磨成面粉', KITCHEN.mill.x);
    signGeo('stove', '炉灶 · 下锅', '四样下锅，一锅成菜', 0);
  }

  buildEffects() {
    this.waterDrops.material.opacity = 0;
    this.flourDust.material.opacity = 0;
    this.steam.material.opacity = 0;
  }

  startWash(color) {
    this.wash = { color };
    this.waterStream.visible = true;
    this.waterDrops.visible = true;
    this.waterDrops.material.opacity = 0.7;
    this.knife.visible = true;
    for (const piece of this.washPieces) {
      piece.visible = true;
      piece.material.color.set(color);
    }
    for (const piece of this.boardPieces) {
      piece.visible = true;
      piece.material.color.set(color);
    }
  }

  stopWash() {
    this.wash = null;
    this.waterStream.visible = false;
    this.waterDrops.visible = false;
    this.waterDrops.material.opacity = 0;
    this.knife.visible = false;
    for (const piece of this.washPieces) piece.visible = false;
    for (const piece of this.boardPieces) piece.visible = false;
  }

  startMill() {
    this.mill = true;
    this.flourStream.visible = true;
    this.flourDust.visible = true;
    this.flourDust.material.opacity = 0.55;
    this.millBowl.visible = true;
    this.millFlour.visible = false;
  }

  stopMill(showFlour = true) {
    this.mill = false;
    this.flourStream.visible = false;
    this.flourDust.visible = false;
    this.flourDust.material.opacity = 0;
    this.millBowl.visible = Boolean(showFlour);
    if (showFlour) this.millFlour.visible = true;
  }

  startCook() {
    this.cooking = true;
    this.fire.visible = true;
    this.wokFood.visible = true;
    this.steam.material.opacity = 0.52;
    this.setPlatesForCooking();
  }

  setPlatesForCooking() {
    for (const item of KITCHEN_INGREDIENTS) this.setPlate(item.id, false);
    this.millBowl.visible = false;
  }

  stopCook() {
    this.cooking = false;
    this.fire.visible = false;
    this.wokFood.visible = false;
    this.steam.material.opacity = 0;
  }

  reset() {
    this.stopWash();
    this.stopMill(false);
    this.stopCook();
    this.millBowl.visible = false;
    this.millFlour.visible = false;
    this.resetPlates();
  }

  update(dt, time) {
    this.time = time;
    if (this.wash) {
      this.waterStream.material.opacity = 0.45 + Math.sin(time * 18) * 0.12;
      this.waterStream.scale.y = 0.9 + Math.sin(time * 22) * 0.08;
      this.knife.position.y = this.knifeBaseY - Math.abs(Math.sin(time * 9)) * 0.25;
      this.knife.rotation.z = -0.2 + Math.sin(time * 9) * 0.1;
      const pos = this.waterDrops.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        pos.array[i * 3 + 1] -= dt * (0.6 + (i % 4) * 0.15);
        if (pos.array[i * 3 + 1] < this.sinkTopY + 0.05) {
          pos.array[i * 3 + 1] = this.sinkTopY + 0.35 + Math.random() * 0.2;
          pos.array[i * 3] = KITCHEN.sink.x + (Math.random() - 0.5) * 0.7;
          pos.array[i * 3 + 2] = KITCHEN.sink.z + (Math.random() - 0.5) * 0.4;
        }
      }
      pos.needsUpdate = true;
      this.washPieces.forEach((piece, i) => {
        piece.position.y = this.sinkTopY + 0.12 + Math.sin(time * 8 + i) * 0.04;
        piece.rotation.y += dt * 1.6;
      });
      this.boardPieces.forEach((piece, i) => {
        piece.position.y = this.sinkTopY + 0.08 + Math.abs(Math.sin(time * 9 + i)) * 0.035;
        piece.rotation.y += dt * 2.2;
      });
    }
    if (this.mill) {
      this.millWheel.rotation.y += dt * 4.2;
      this.millCrank.rotation.z += dt * 4.2;
      this.millGrain.rotation.y += dt * 1.4;
      this.flourStream.scale.y = 0.9 + Math.sin(time * 16) * 0.12;
      const pos = this.flourDust.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        pos.array[i * 3 + 1] -= dt * (0.18 + (i % 3) * 0.08);
        if (pos.array[i * 3 + 1] < this.millTopY + 0.1) {
          pos.array[i * 3 + 1] = this.millTopY + 0.3 + Math.random() * 0.3;
          pos.array[i * 3] = KITCHEN.mill.x + (Math.random() - 0.5) * 0.3;
          pos.array[i * 3 + 2] = KITCHEN.mill.z + (Math.random() - 0.5) * 0.3;
        }
      }
      pos.needsUpdate = true;
    }
    if (this.cooking) {
      for (const flame of this.fireBase) {
        const flicker = 0.85 + Math.sin(time * 10 + flame.phase) * 0.14;
        flame.mesh.scale.y = flicker;
        flame.mesh.rotation.y = time * 2.2 + flame.phase;
      }
      this.fireLight.intensity = 4.6 + Math.sin(time * 13) * 0.8 + Math.sin(time * 21) * 0.35;
      const pos = this.steam.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        pos.array[i * 3 + 1] += dt * (0.22 + this.steamSeeds[i] * 0.18);
        if (pos.array[i * 3 + 1] > this.stoveTopY + 1.7) {
          pos.array[i * 3 + 1] = this.stoveTopY + 0.4;
          pos.array[i * 3] = (Math.random() - 0.5) * 0.55;
          pos.array[i * 3 + 2] = KITCHEN.stove.z + (Math.random() - 0.5) * 0.5;
        }
      }
      pos.needsUpdate = true;
      this.wokFood.rotation.y = Math.sin(time * 1.4) * 0.1;
      this.wokFood.position.y = Math.abs(Math.sin(time * 6)) * 0.02;
    } else {
      this.fireLight.intensity += (0 - this.fireLight.intensity) * Math.min(1, dt * 5);
    }
  }
}

export function createKitchenStations() {
  return new KitchenStations();
}
