import * as THREE from 'three';
import { LAYOUT, isOnDock, isInPond } from '../world/layout.js';

class MinHeap {
  constructor() {
    this.items = [];
  }

  push(node) {
    const a = this.items;
    a.push(node);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }

  pop() {
    if (!this.items.length) return null;
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length) {
      this.items[0] = last;
      let i = 0;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < this.items.length && this.items[l].f < this.items[smallest].f) smallest = l;
        if (r < this.items.length && this.items[r].f < this.items[smallest].f) smallest = r;
        if (smallest === i) break;
        [this.items[smallest], this.items[i]] = [this.items[i], this.items[smallest]];
        i = smallest;
      }
    }
    return top;
  }

  get length() {
    return this.items.length;
  }
}

/**
 * 鱼塘不是一整块平地：水不能走，栈桥可以走。
 * 以 1m 的网格做 A*，再对路径做视线拉直，得到自然的绕塘路线。
 */
export class NavGrid {
  constructor() {
    this.minX = -52;
    this.maxX = 52;
    this.minZ = -46;
    this.maxZ = 46;
    this.cell = 1;
    this.cols = Math.round((this.maxX - this.minX) / this.cell) + 1;
    this.rows = Math.round((this.maxZ - this.minZ) / this.cell) + 1;
    this.total = this.cols * this.rows;
    this.walkable = new Uint8Array(this.total);
    this.gScore = new Float32Array(this.total);
    this.fScore = new Float32Array(this.total);
    this.cameFrom = new Int32Array(this.total);
    this.closed = new Uint8Array(this.total);
    this.stamp = new Uint32Array(this.total);
    this.visitId = 0;
    this.build();
  }

  build() {
    for (let z = 0; z < this.rows; z += 1) {
      for (let x = 0; x < this.cols; x += 1) {
        const wx = this.minX + x * this.cell;
        const wz = this.minZ + z * this.cell;
        this.walkable[z * this.cols + x] = this.isWalkable(wx, wz) ? 1 : 0;
      }
    }
  }

  isWalkable(x, z) {
    if (Math.abs(x) > LAYOUT.outer.rx + 7 || Math.abs(z) > LAYOUT.outer.rz + 7) return false;
    // 陆地：鱼塘外的一圈
    const margin = LAYOUT.shoreMargin;
    const outsidePond = (x * x) / ((LAYOUT.pond.rx + margin) ** 2) + (z * z) / ((LAYOUT.pond.rz + margin) ** 2) >= 1;
    const insideOuter = (x * x) / (LAYOUT.outer.rx ** 2) + (z * z) / (LAYOUT.outer.rz ** 2) <= 1;
    const onLand = outsidePond && insideOuter;
    const onDock = isOnDock(x, z, 0.26);
    if (!onLand && !onDock) return false;

    for (const blocker of LAYOUT.navBlockers) {
      const dx = (x - blocker.x) / blocker.rx;
      const dz = (z - blocker.z) / blocker.rz;
      if (dx * dx + dz * dz < 1) return false;
    }
    return true;
  }

  worldToIndex(x, z) {
    const ix = Math.round((x - this.minX) / this.cell);
    const iz = Math.round((z - this.minZ) / this.cell);
    return { ix, iz };
  }

  indexToWorld(ix, iz) {
    return { x: this.minX + ix * this.cell, z: this.minZ + iz * this.cell };
  }

  isWalkableIndex(ix, iz) {
    return ix >= 0 && iz >= 0 && ix < this.cols && iz < this.rows && this.walkable[iz * this.cols + ix] === 1;
  }

  nearestWalkable(x, z) {
    const { ix, iz } = this.worldToIndex(x, z);
    if (this.isWalkableIndex(ix, iz)) return { ix, iz };
    for (let radius = 1; radius <= 4; radius += 1) {
      let best = null;
      let bestDist = Infinity;
      for (let dz = -radius; dz <= radius; dz += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          if (Math.abs(dx) !== radius && Math.abs(dz) !== radius) continue;
          if (!this.isWalkableIndex(ix + dx, iz + dz)) continue;
          const d = dx * dx + dz * dz;
          if (d < bestDist) {
            bestDist = d;
            best = { ix: ix + dx, iz: iz + dz };
          }
        }
      }
      if (best) return best;
    }
    return null;
  }

  canWalkLine(ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, dz);
    const steps = Math.max(2, Math.ceil(dist / 0.24));
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      if (!this.isWalkable(ax + dx * t, az + dz * t)) return false;
    }
    return true;
  }

  findPath(start, target) {
    if (!this.isWalkable(target.x, target.z)) return null;
    const startNode = this.nearestWalkable(start.x, start.z);
    const goalNode = this.nearestWalkable(target.x, target.z);
    if (!startNode || !goalNode) return null;

    if (startNode.ix === goalNode.ix && startNode.iz === goalNode.iz) {
      return [new THREE.Vector3(target.x, 0, target.z)];
    }

    const cols = this.cols;
    const visitId = ++this.visitId;
    const startIndex = startNode.iz * cols + startNode.ix;
    const goalIndex = goalNode.iz * cols + goalNode.ix;
    const open = new MinHeap();

    const heuristic = (ix, iz) => {
      const dx = Math.abs(ix - goalNode.ix);
      const dz = Math.abs(iz - goalNode.iz);
      return Math.max(dx, dz) + 0.41421356 * Math.min(dx, dz);
    };

    this.stamp[startIndex] = visitId;
    this.gScore[startIndex] = 0;
    this.fScore[startIndex] = heuristic(startNode.ix, startNode.iz);
    this.cameFrom[startIndex] = -1;
    this.closed[startIndex] = 0;
    open.push({ index: startIndex, ix: startNode.ix, iz: startNode.iz, f: this.fScore[startIndex] });

    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.41421356], [1, -1, 1.41421356], [-1, 1, 1.41421356], [-1, -1, 1.41421356],
    ];

    let found = false;
    let iterations = 0;
    while (open.length && iterations < 20000) {
      iterations += 1;
      const current = open.pop();
      if (!current) break;
      if (this.stamp[current.index] !== visitId || this.closed[current.index]) continue;
      if (current.index === goalIndex) {
        found = true;
        break;
      }
      this.closed[current.index] = 1;

      for (const [dx, dz, cost] of dirs) {
        const nx = current.ix + dx;
        const nz = current.iz + dz;
        if (!this.isWalkableIndex(nx, nz)) continue;
        // 不允许斜着切过水面拐角
        if (dx !== 0 && dz !== 0) {
          if (!this.isWalkableIndex(current.ix + dx, current.iz) || !this.isWalkableIndex(current.ix, current.iz + dz)) continue;
        }
        const ni = nz * cols + nx;
        if (this.stamp[ni] !== visitId) {
          this.stamp[ni] = visitId;
          this.gScore[ni] = Infinity;
          this.closed[ni] = 0;
          this.cameFrom[ni] = -1;
        }
        if (this.closed[ni]) continue;
        const tentative = this.gScore[current.index] + cost;
        if (tentative < this.gScore[ni]) {
          this.gScore[ni] = tentative;
          this.cameFrom[ni] = current.index;
          this.fScore[ni] = tentative + heuristic(nx, nz);
          open.push({ index: ni, ix: nx, iz: nz, f: this.fScore[ni] });
        }
      }
    }

    if (!found) return null;

    const raw = [];
    let cursor = goalIndex;
    let guard = 0;
    while (cursor !== -1 && guard < 30000) {
      const ix = cursor % cols;
      const iz = Math.floor(cursor / cols);
      const p = this.indexToWorld(ix, iz);
      raw.push(p);
      if (cursor === startIndex) break;
      cursor = this.cameFrom[cursor];
      guard += 1;
    }
    raw.reverse();

    // 用原始终点替换网格化的终点。
    raw[raw.length - 1] = { x: target.x, z: target.z };

    const points = [];
    let anchor = { x: start.x, z: start.z };
    let i = 0;
    while (i < raw.length) {
      let furthest = i;
      for (let j = raw.length - 1; j > i; j -= 1) {
        if (this.canWalkLine(anchor.x, anchor.z, raw[j].x, raw[j].z)) {
          furthest = j;
          break;
        }
      }
      const p = raw[furthest];
      points.push(new THREE.Vector3(p.x, 0, p.z));
      anchor = p;
      if (furthest === raw.length - 1) break;
      i = furthest + 1;
    }

    if (!points.length) points.push(new THREE.Vector3(target.x, 0, target.z));
    return points;
  }

  /** 点击水面时，找最近的可站立点，给玩家一个友好的提示。 */
  nearestShore(x, z) {
    if (!isInPond(x, z, 0.4)) return null;
    const angle = Math.atan2(z / LAYOUT.pond.rz, x / LAYOUT.pond.rx);
    const rx = LAYOUT.pond.rx + LAYOUT.shoreMargin + 0.6;
    const rz = LAYOUT.pond.rz + LAYOUT.shoreMargin + 0.6;
    const sx = Math.cos(angle) * rx;
    const sz = Math.sin(angle) * rz;
    return this.isWalkable(sx, sz) ? { x: sx, z: sz } : null;
  }
}
