import * as THREE from 'three';
import { LAYOUT } from './layout.js';
import {
  PI2,
  createSoftGlowTexture,
  makeCanvasTexture,
} from '../utils.js';

function createRoofTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#334d46';
    ctx.fillRect(0, 0, w, h);
    // 鱼鳞瓦
    const stepX = 42;
    const stepY = 28;
    for (let row = -1; row < h / stepY + 1; row += 1) {
      const offset = (row % 2) * (stepX / 2);
      for (let col = -1; col < w / stepX + 1; col += 1) {
        const x = col * stepX + offset;
        const y = row * stepY;
        ctx.fillStyle = row % 3 === 0 ? 'rgba(12,30,27,.22)' : 'rgba(216,218,188,.035)';
        ctx.beginPath();
        ctx.arc(x, y, stepX * 0.48, 0.18, Math.PI - 0.18);
        ctx.lineTo(x + stepX * 0.48, y + 6);
        ctx.lineTo(x - stepX * 0.48, y + 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(7,20,18,.26)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x, y - 1, stepX * 0.5, 0.08, Math.PI - 0.08);
        ctx.stroke();
      }
    }
    const wash = ctx.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, 'rgba(240,215,168,.15)');
    wash.addColorStop(0.45, 'rgba(255,255,255,0)');
    wash.addColorStop(1, 'rgba(9,24,22,.2)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [4, 4] });
}

function curvedRoofGeometry(half, height, eaveLift, segments = 72, rings = 10) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let ring = 0; ring <= rings; ring += 1) {
    const t = ring / rings;
    for (let seg = 0; seg <= segments; seg += 1) {
      const angle = (seg / segments) * PI2;
      const corner = Math.pow(Math.abs(Math.sin(angle * 2)), 4);
      const radius = half / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
      const x = Math.cos(angle) * radius * t;
      const z = Math.sin(angle) * radius * t;
      const y = height * Math.pow(1 - t, 0.72) + eaveLift * corner * Math.pow(t, 4.6);
      positions.push(x, y, z);
      uvs.push(x / (half * 2) + 0.5, z / (half * 2) + 0.5);
      if (seg < segments && ring < rings) {
        const a = ring * (segments + 1) + seg;
        const b = a + 1;
        const c = a + (segments + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createRoofRim(half, eaveLift, segments = 72) {
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * PI2;
    const corner = Math.pow(Math.abs(Math.sin(angle * 2)), 4);
    const radius = half / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
    points.push(new THREE.Vector3(
      Math.cos(angle) * radius,
      eaveLift * corner + 0.03,
      Math.sin(angle) * radius,
    ));
  }
  const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
  return new THREE.TubeGeometry(curve, 160, 0.075, 5, true);
}

function makePavilion() {
  const group = new THREE.Group();
  group.name = 'rain-listening-pavilion';
  group.position.set(LAYOUT.pavilion.x, LAYOUT.walkY, LAYOUT.pavilion.z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#7e8378', roughness: 0.97, flatShading: true });
  const stoneDark = new THREE.MeshStandardMaterial({ color: '#5f675e', roughness: 0.96, flatShading: true });
  const cedarMat = new THREE.MeshStandardMaterial({ color: '#7a432f', roughness: 0.8, metalness: 0.02 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#3b2b22', roughness: 0.88 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#b58e4f', roughness: 0.45, metalness: 0.55 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: createRoofTexture(),
    color: '#d4d4bd',
    roughness: 0.62,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });

  // 台基与两级石阶
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 5.1, 0.48, 4), stoneMat);
  base.rotation.y = Math.PI / 4;
  base.position.y = 0.24;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const stepGeo = new THREE.BoxGeometry(3.1, 0.18, 0.75);
  for (let i = 0; i < 3; i += 1) {
    const step = new THREE.Mesh(stepGeo, stoneDark);
    step.position.set(0, 0.1 + i * 0.13, 4.65 - i * 0.66);
    step.receiveShadow = true;
    step.castShadow = true;
    group.add(step);
  }

  // 四根朱柱与柱础
  const columns = [];
  const columnPositions = [
    [-3.05, -2.35], [3.05, -2.35], [-3.05, 2.35], [3.05, 2.35],
  ];
  const colGeo = new THREE.CylinderGeometry(0.15, 0.18, 4.05, 10);
  const plinthGeo = new THREE.CylinderGeometry(0.29, 0.35, 0.22, 8);
  for (const [x, z] of columnPositions) {
    const col = new THREE.Mesh(colGeo, cedarMat);
    col.position.set(x, 2.5, z);
    col.castShadow = true;
    group.add(col);
    columns.push(col);
    const plinth = new THREE.Mesh(plinthGeo, stoneDark);
    plinth.position.set(x, 0.53, z);
    group.add(plinth);
  }

  // 美人靠：三面，一面留作临水入口
  const railGeos = [];
  const railY = 1.14;
  const sides = [
    { a: new THREE.Vector3(-3.05, railY, -2.35), b: new THREE.Vector3(3.05, railY, -2.35) },
    { a: new THREE.Vector3(-3.05, railY, -2.35), b: new THREE.Vector3(-3.05, railY, 2.35) },
    { a: new THREE.Vector3(3.05, railY, -2.35), b: new THREE.Vector3(3.05, railY, 2.35) },
  ];
  for (const side of sides) {
    for (const y of [0.62, 1.12]) {
      const len = side.a.distanceTo(side.b);
      const geo = new THREE.BoxGeometry(
        Math.abs(side.b.x - side.a.x) + 0.16,
        0.075,
        Math.abs(side.b.z - side.a.z) + 0.06,
      );
      if (Math.abs(side.b.z - side.a.z) > 0.1) geo.scale(0.26 / Math.max(0.26, len), 1, 1);
      const mesh = new THREE.Mesh(geo, darkWoodMat);
      mesh.position.set((side.a.x + side.b.x) / 2, y, (side.a.z + side.b.z) / 2);
      mesh.castShadow = true;
      group.add(mesh);
    }
    const count = 5;
    for (let i = 1; i < count; i += 1) {
      const t = i / count;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.07), darkWoodMat);
      post.position.set(
        side.a.x + (side.b.x - side.a.x) * t,
        0.88,
        side.a.z + (side.b.z - side.a.z) * t,
      );
      group.add(post);
    }
  }

  // 檐下横梁
  for (const z of [-2.35, 2.35]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 0.18), cedarMat);
    beam.position.set(0, 4.1, z);
    beam.castShadow = true;
    group.add(beam);
  }
  for (const x of [-3.05, 3.05]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 5.0), cedarMat);
    beam.position.set(x, 4.1, 0);
    beam.castShadow = true;
    group.add(beam);
  }

  // 曲面大屋顶
  const roof = new THREE.Mesh(curvedRoofGeometry(4.85, 1.65, 0.5), roofMat);
  roof.position.y = 4.22;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  const rim = new THREE.Mesh(createRoofRim(4.86, 0.49), goldMat);
  rim.position.y = 4.22;
  group.add(rim);

  // 四条垂脊
  for (let i = 0; i < 4; i += 1) {
    const angle = Math.PI / 4 + i * Math.PI / 2;
    const cornerT = new THREE.Vector3(Math.cos(angle) * 4.86, 4.22 + 0.49, Math.sin(angle) * 4.86);
    const top = new THREE.Vector3(0, 4.22 + 1.65, 0);
    const mid = new THREE.Vector3().lerpVectors(top, cornerT, 0.55);
    mid.y += 0.36;
    const ridge = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(top, mid, cornerT), 22, 0.055, 5),
      darkWoodMat,
    );
    group.add(ridge);
  }

  // 宝顶
  const finialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 0.25, 8), goldMat);
  finialBase.position.y = 5.98;
  group.add(finialBase);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), goldMat);
  finial.position.y = 6.3;
  group.add(finial);
  const finialTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 8), goldMat);
  finialTip.position.y = 6.58;
  group.add(finialTip);

  // 匾额
  const plaqueTex = makeCanvasTexture(640, 220, (ctx, w, h) => {
    const grd = ctx.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#3e2c21');
    grd.addColorStop(0.5, '#523727');
    grd.addColorStop(1, '#36251c');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(214,178,108,.55)';
    ctx.lineWidth = 7;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#dcc18a';
    ctx.font = '500 104px "Songti SC", "STSong", serif';
    ctx.fillText('听 雨', w / 2, h / 2 - 5);
  });
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.75),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.82, metalness: 0.02 }),
  );
  plaque.position.set(0, 3.62, 2.48);
  group.add(plaque);
  const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.92, 0.08), darkWoodMat);
  plaqueFrame.position.set(0, 3.62, 2.42);
  group.add(plaqueFrame);

  // 挂在檐角的红灯笼
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#bb4a32',
    emissive: new THREE.Color('#7a2415'),
    emissiveIntensity: 0.65,
    roughness: 0.7,
  });
  const glowTex = createSoftGlowTexture([255, 179, 111]);
  const lanternGroups = [];
  for (const [x, z] of [[-4.15, 2.1], [4.15, 2.1]]) {
    const lantern = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.56, 10), lanternMat);
    lantern.add(body);
    const capGeo = new THREE.CylinderGeometry(0.13, 0.17, 0.06, 10);
    const top = new THREE.Mesh(capGeo, darkWoodMat);
    top.position.y = 0.3;
    lantern.add(top);
    const bottom = new THREE.Mesh(capGeo, darkWoodMat);
    bottom.position.y = -0.3;
    lantern.add(bottom);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex,
      color: '#ffc07d',
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    glow.scale.set(1.7, 1.7, 1);
    lantern.add(glow);
    lantern.position.set(x, 4.62, z);
    lantern.userData.phase = x;
    group.add(lantern);
    lanternGroups.push(lantern);
  }

  // 侧边布幡
  const bannerTex = makeCanvasTexture(220, 740, (ctx, w, h) => {
    ctx.fillStyle = '#d7c8a6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(71,67,45,.08)';
    for (let y = 0; y < h; y += 7) {
      ctx.fillRect(0, y, w, 1);
    }
    ctx.strokeStyle = 'rgba(104,81,42,.5)';
    ctx.lineWidth = 5;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#844433';
    ctx.textAlign = 'center';
    ctx.font = '500 74px "Songti SC", "STSong", serif';
    const chars = ['塘', '上', '清', '风'];
    chars.forEach((ch, i) => ctx.fillText(ch, w / 2, 145 + i * 125));
  });
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 2.65),
    new THREE.MeshStandardMaterial({ map: bannerTex, side: THREE.DoubleSide, roughness: 0.96 }),
  );
  banner.position.set(4.35, 3.35, 1.2);
  banner.rotation.y = -0.3;
  group.add(banner);

  // 让远处的凉亭有一点暖光
  const pavilionLight = new THREE.PointLight('#ffb879', 7, 12, 2);
  pavilionLight.position.set(0, 3.8, 0.8);
  group.add(pavilionLight);

  return {
    group,
    update(time) {
      lanternGroups.forEach((lantern) => {
        lantern.rotation.z = Math.sin(time * 0.55 + lantern.userData.phase) * 0.055;
      });
      banner.rotation.z = Math.sin(time * 0.68) * 0.018;
    },
  };
}

function hullGeometry() {
  const stations = [
    { z: -2.65, w: 0.08, y: 0.48 },
    { z: -2.15, w: 0.56, y: 0.5 },
    { z: -1.25, w: 0.82, y: 0.45 },
    { z: -0.1, w: 0.9, y: 0.38 },
    { z: 1.1, w: 0.79, y: 0.43 },
    { z: 1.95, w: 0.5, y: 0.5 },
    { z: 2.55, w: 0.07, y: 0.56 },
  ];
  const positions = [];
  const indices = [];
  const section = [
    [-1, 0],
    [-0.86, -0.24],
    [-0.64, -0.52],
    [-0.25, -0.72],
    [0, -0.78],
    [0.25, -0.72],
    [0.64, -0.52],
    [0.86, -0.24],
    [1, 0],
  ];

  stations.forEach((st) => {
    section.forEach(([sx, sy]) => {
      positions.push(sx * st.w, st.y + sy * Math.min(0.9, st.w * 1.5 + 0.22), st.z);
    });
  });

  for (let i = 0; i < stations.length - 1; i += 1) {
    for (let j = 0; j < section.length - 1; j += 1) {
      const a = i * section.length + j;
      const b = a + 1;
      const c = (i + 1) * section.length + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createBoat() {
  const boat = new THREE.Group();
  boat.name = 'moored-boat';
  const wood = new THREE.MeshStandardMaterial({ color: '#5b412e', roughness: 0.88, side: THREE.DoubleSide });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#382a20', roughness: 0.92 });
  const interior = new THREE.MeshStandardMaterial({ color: '#8b6948', roughness: 0.94 });
  const canvasMat = new THREE.MeshStandardMaterial({ color: '#777e6a', roughness: 0.97, side: THREE.DoubleSide });

  const hull = new THREE.Mesh(hullGeometry(), wood);
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 3.5), interior);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.13;
  boat.add(floor);

  for (const z of [-0.8, 0.95]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.09, 0.34), darkWood);
    bench.position.set(0, 0.47, z);
    bench.castShadow = true;
    boat.add(bench);
  }

  // 乌篷
  const canopyPositions = [];
  const canopyIndices = [];
  const segments = 16;
  const zSegments = 8;
  for (let zi = 0; zi <= zSegments; zi += 1) {
    const z = -1.3 + (zi / zSegments) * 2.6;
    for (let si = 0; si <= segments; si += 1) {
      const angle = (si / segments) * Math.PI;
      const x = Math.cos(angle) * 0.83;
      const y = 1.05 + Math.sin(angle) * 0.54;
      canopyPositions.push(x, y, z);
      if (zi < zSegments && si < segments) {
        const a = zi * (segments + 1) + si;
        const b = a + 1;
        const c = a + segments + 1;
        const d = c + 1;
        canopyIndices.push(a, c, b, b, c, d);
      }
    }
  }
  const canopyGeo = new THREE.BufferGeometry();
  canopyGeo.setAttribute('position', new THREE.Float32BufferAttribute(canopyPositions, 3));
  canopyGeo.setIndex(canopyIndices);
  canopyGeo.computeVertexNormals();
  const canopy = new THREE.Mesh(canopyGeo, canvasMat);
  canopy.castShadow = true;
  boat.add(canopy);

  for (const x of [-0.73, 0.73]) {
    for (const z of [-1.5, 1.5]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.3, 5), darkWood);
      pole.position.set(x, 0.88, z);
      boat.add(pole);
    }
  }

  // 撑篙
  const oar = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 3.2, 5), darkWood);
  shaft.rotation.z = Math.PI / 2.3;
  oar.add(shaft);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.035, 0.24), wood);
  blade.position.set(1.35, -0.78, 0);
  blade.rotation.z = Math.PI / 2.3;
  oar.add(blade);
  oar.position.set(-1.0, 0.48, 0.8);
  boat.add(oar);

  // 船头小灯
  const glowTex = createSoftGlowTexture([255, 188, 112]);
  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 0.2, 8),
    new THREE.MeshStandardMaterial({ color: '#ffd39b', emissive: '#d8864b', emissiveIntensity: 1.4, roughness: 0.6 }),
  );
  lamp.position.set(0, 0.86, 1.85);
  boat.add(lamp);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex,
    color: '#ffbc72',
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  glow.position.set(0, 0.88, 1.85);
  glow.scale.set(1.5, 1.5, 1);
  boat.add(glow);

  boat.position.set(19.2, 0.04, 6.8);
  boat.rotation.y = -0.45;
  boat.rotation.z = 0.025;
  boat.userData.phase = 0.8;
  return boat;
}

function createStoneLantern() {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#7b7e70', roughness: 0.97, flatShading: true });
  const moss = new THREE.MeshStandardMaterial({ color: '#6b7354', roughness: 1, flatShading: true });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.18, 6), stone);
  base.position.y = 0.09;
  group.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.72, 6), stone);
  stem.position.y = 0.53;
  group.add(stem);
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.3, 0.14, 6), stone);
  tray.position.y = 0.95;
  group.add(tray);
  const cabin = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.4, 6), stone);
  cabin.position.y = 1.22;
  group.add(cabin);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.36, 6), stone);
  roof.position.y = 1.6;
  group.add(roof);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 6), stone);
  finial.position.y = 1.82;
  group.add(finial);
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * PI2;
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.25, 0.23),
      new THREE.MeshBasicMaterial({ color: '#e6b76e', transparent: true, opacity: 0.5 }),
    );
    pane.position.set(Math.cos(angle) * 0.34, 1.22, Math.sin(angle) * 0.34);
    pane.rotation.y = -angle + Math.PI / 2;
    group.add(pane);
  }
  const capMoss = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), moss);
  capMoss.scale.set(1, 0.2, 1);
  capMoss.position.y = 1.77;
  group.add(capMoss);
  return group;
}

function makeSign() {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#58432c', roughness: 0.9 });
  const boardTex = makeCanvasTexture(360, 720, (ctx, w, h) => {
    const grd = ctx.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#354c3d');
    grd.addColorStop(0.55, '#2a3e32');
    grd.addColorStop(1, '#24362c');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(207,174,104,.48)';
    ctx.lineWidth = 5;
    ctx.strokeRect(13, 13, w - 26, h - 26);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d9be80';
    ctx.font = '500 146px "Songti SC", "STSong", serif';
    ctx.fillText('鱼', w / 2, 245);
    ctx.fillText('塘', w / 2, 418);
    ctx.font = '400 33px "Songti SC", serif';
    ctx.fillStyle = 'rgba(218,198,150,.45)';
    ctx.fillText('寻 味 之 所', w / 2, 550);
    ctx.fillStyle = '#b14b36';
    ctx.fillRect(w / 2 - 29, 590, 58, 58);
    ctx.fillStyle = '#f2dfbe';
    ctx.font = '400 33px "Songti SC", serif';
    ctx.fillText('鲜', w / 2, 632);
  });
  const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.86 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.72, 0.08), boardMat);
  // box 的贴图只放在正面会复用六面，这里用正面薄片遮住侧边
  board.position.y = 1.68;
  group.add(board);
  const boardFront = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.7), boardMat);
  boardFront.position.set(0, 1.68, 0.045);
  group.add(boardFront);
  for (const x of [-0.56, 0.56]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.55, 6), postMat);
    post.position.set(x, 1.27, 0);
    post.castShadow = true;
    group.add(post);
  }
  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 5), postMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.y = 2.45;
  group.add(crossbar);
  group.rotation.y = -0.22;
  return group;
}

function createBasket() {
  const group = new THREE.Group();
  const wickerMat = new THREE.MeshStandardMaterial({ color: '#937349', roughness: 0.97, side: THREE.DoubleSide });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#b19669', roughness: 1 });
  const points = [
    [0.22, 0], [0.31, 0.04], [0.38, 0.16], [0.43, 0.4], [0.42, 0.48],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const basket = new THREE.Mesh(new THREE.LatheGeometry(points, 14), wickerMat);
  basket.castShadow = true;
  basket.receiveShadow = true;
  group.add(basket);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 5, 14), wickerMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.48;
  group.add(rim);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.018, 4, 14, Math.PI), ropeMat);
  handle.position.y = 0.48;
  group.add(handle);
  return group;
}

export function createArchitecture() {
  const group = new THREE.Group();
  group.name = 'architecture';

  const pavilion = makePavilion();
  group.add(pavilion.group);

  const boat = createBoat();
  group.add(boat);

  const lanternOne = createStoneLantern();
  lanternOne.position.set(-7.4, LAYOUT.walkY, 25.2);
  lanternOne.rotation.y = -0.35;
  group.add(lanternOne);

  const lanternTwo = createStoneLantern();
  lanternTwo.position.set(7.8, LAYOUT.walkY, 29.4);
  lanternTwo.rotation.y = 0.7;
  lanternTwo.scale.setScalar(0.8);
  group.add(lanternTwo);

  const sign = makeSign();
  sign.position.set(7.15, LAYOUT.walkY, 24.6);
  sign.rotation.y = -0.3;
  group.add(sign);

  const basketOne = createBasket();
  basketOne.position.set(3.35, LAYOUT.walkY, 24.6);
  basketOne.rotation.y = 0.4;
  group.add(basketOne);

  const basketTwo = createBasket();
  basketTwo.position.set(4.55, LAYOUT.walkY, 23.4);
  basketTwo.rotation.y = -0.8;
  basketTwo.scale.setScalar(0.82);
  group.add(basketTwo);

  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.48, 0.7),
    new THREE.MeshStandardMaterial({ color: '#604632', roughness: 0.92 }),
  );
  crate.position.set(-3.8, LAYOUT.walkY + 0.22, 24.4);
  crate.rotation.y = 0.2;
  crate.castShadow = true;
  group.add(crate);

  const rope = new THREE.Group();
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#ae9463', roughness: 1 });
  for (let i = 0; i < 3; i += 1) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.23 - i * 0.025, 0.017, 4, 18), ropeMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = LAYOUT.walkY + 0.06 + i * 0.025;
    rope.add(coil);
  }
  rope.position.set(-4.3, 0, 25.7);
  group.add(rope);

  return {
    group,
    update(time) {
      pavilion.update(time);
      boat.position.y = 0.035 + Math.sin(time * 0.48 + boat.userData.phase) * 0.035;
      boat.rotation.z = 0.025 + Math.sin(time * 0.37 + 1.2) * 0.014;
      boat.rotation.x = Math.sin(time * 0.31) * 0.012;
    },
  };
}
