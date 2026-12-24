/** Fog you can push around: a bank over the unfinished paper in the North Pacific, and smog over Mumbai. */
import * as THREE from "three";
import { seeded, surfaceAt, toTable } from "./grid";

type Puff = { home: THREE.Vector3; pos: THREE.Vector3; vel: THREE.Vector3; size: number; phase: number };

export class Fog {
  mesh: THREE.InstancedMesh;
  /** Invisible click target around Mumbai's smog, which stands for the air quality paper. */
  smog: THREE.Mesh;
  private puffs: Puff[] = [];
  private dummy = new THREE.Object3D();

  constructor() {
    const rnd = seeded(17), tint: THREE.Color[] = [];
    const add = (x: number, y: number, z: number, size: number, color: string) => {
      const home = new THREE.Vector3(x, y, z);
      this.puffs.push({ home, pos: home.clone(), vel: new THREE.Vector3(), size, phase: rnd() * 6.28 });
      tint.push(new THREE.Color(color));
    };
    const [fx, fz] = toTable(-163, 24);
    for (let i = 0; i < 95; i++) {
      const a = rnd() * 6.28, d = Math.sqrt(rnd());
      add(fx + Math.cos(a) * d * 1.5, 0.62 + rnd() * 0.5 * (1.15 - d), fz + Math.sin(a) * d * 0.95, 0.17 + (1 - d) * 0.2 + rnd() * 0.1, "#f3efe6");
    }
    const [mx, my, mz] = surfaceAt(72.9, 19.1);
    this.smog = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
    this.smog.position.set(mx - 0.1, my + 0.38, mz);
    this.smog.userData.work = "air";
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.34;
      add(mx - 0.1 + Math.cos(a) * d, my + 0.3 + rnd() * 0.16, mz + Math.sin(a) * d * 0.8, 0.06 + rnd() * 0.06, "#b9a68c");
    }
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ roughness: 1 }), this.puffs.length);
    tint.forEach((c, i) => this.mesh.setColorAt(i, c));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }

  update(dt: number, time: number, px: number, pz: number, active: boolean, show: number) {
    this.puffs.forEach((p, i) => {
      if (active) {
        const dx = p.pos.x - px, dz = p.pos.z - pz, d = Math.hypot(dx, dz) + 0.001;
        if (d < 1) { const push = (1 - d) * 16 * dt; p.vel.x += (dx / d) * push; p.vel.z += (dz / d) * push; p.vel.y += push * 0.12; }
      }
      p.vel.addScaledVector(p.pos.clone().sub(p.home), -1.5 * dt).multiplyScalar(Math.exp(-2 * dt));
      p.pos.addScaledVector(p.vel, dt);
      this.dummy.position.copy(p.pos);
      this.dummy.position.y += Math.sin(time * 0.7 + p.phase) * 0.025;
      this.dummy.scale.setScalar(Math.max(0.0001, p.size * show * (1 + Math.sin(time * 0.5 + p.phase) * 0.05)));
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
