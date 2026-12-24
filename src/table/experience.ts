/**
 * Runs the war room table: scene, camera, physics, dragging, and the change from
 * map to project world. No React in here. The page talks to it through `select`,
 * and it talks back through the `Events` callbacks.
 *
 * `morph` is the one number that matters: 0 is the map, 1 is the open world.
 * Tiles, camera, props and fog all follow it, which is what keeps it seamless.
 * Going from one world to another passes back through the map (see `tick`).
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type RAPIER_NS from "@dimforge/rapier3d-compat";
import { intro, work, type WorkId } from "@/data/work";
import { DX, DZ, MAP_HALF_X, MAP_HALF_Z, tiles } from "./grid";
import { TileField } from "./tiles";
import { buildWorld, prepareWorlds, worlds } from "./worlds";
import { looseProps, room, tanpura, threads, type Prop } from "./props";
import { Fog } from "./fog";
import { TanpuraSound } from "./tanpura-sound";

export type Events = {
  onReady: () => void;
  onSelect: (id: WorkId | null) => void;
  onHover: (h: { id: WorkId; x: number; y: number } | null) => void;
};

type Body = { prop: Prop; body: RAPIER_NS.RigidBody; lastVy: number; lostFor: number };

const MAP_VIEW = { pos: new THREE.Vector3(-3.6, 17.2, 25), at: new THREE.Vector3(0.3, -1.3, 0.9) };
const OPEN_SECONDS = 3;
const CARRY_HEIGHT = 1.5; // how high a held object floats above the map
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export class Experience {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
  private field: TileField;
  private fog = new Fog();
  private lines = threads();
  private instrument = tanpura();
  private sound = new TanpuraSound();
  private world!: RAPIER_NS.World;
  private bodies: Body[] = [];
  private ray = new THREE.Raycaster();
  private pointer = new THREE.Vector2(9, 9);
  private onTable = new THREE.Vector3(99, 0, 99);
  private held: Body | null = null;
  private press: { x: number; y: number; id: WorkId | null; moved: boolean } | null = null;
  private orbit = { x: 0, y: 0, tx: 0, ty: 0, zoom: 1, tzoom: 1 };
  private selected: WorkId | null = null;
  private time = 0;
  private morph = 0;
  private loaded: WorkId | null = null; // whose world the tiles currently hold
  private worldView = { pos: new THREE.Vector3(), at: new THREE.Vector3() };
  private introT = 0;
  private plucked = -9;
  private acc = 0;
  private last = 0;
  private slow = 0;
  private frame = 0;
  private prep = prepareWorlds();
  private prepDone = false;
  private gone = false;
  private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private cleanups: (() => void)[] = [];

  constructor(private host: HTMLElement, private events: Events, displayFont: string) {
    // Debug switches for measuring speed, e.g. /table?gfx=noshadow,dpr1,nomsaa
    const gfx = new URLSearchParams(location.search).get("gfx")?.split(",") ?? [];
    const dpr = Number(gfx.find((g) => g.startsWith("dpr"))?.slice(3)) || Math.min(devicePixelRatio, 1.5);
    // Sharp screens hide jagged edges by themselves, so skip the costly smoothing there.
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: !gfx.includes("nomsaa") && dpr < 1.5, powerPreference: "high-performance" }));
    r.setPixelRatio(dpr);
    r.shadowMap.enabled = !gfx.includes("noshadow");
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    host.append(r.domElement);
    r.domElement.style.touchAction = "none";

    const s = this.scene;
    s.background = new THREE.Color("#14251e");
    s.fog = new THREE.Fog("#14251e", 30, 80);
    const pmrem = new THREE.PMREMGenerator(r);
    s.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    s.environmentIntensity = 0.3;
    // One warm lamp over the table. Everything outside its pool falls into the dark.
    const key = new THREE.SpotLight("#ffd29a", 5.2, 0, 0.72, 0.8, 0);
    key.position.set(-7, 21, 8);
    key.target.position.set(0.4, 0, 0.4);
    s.add(key.target);
    key.castShadow = true;
    const size = host.clientWidth < 700 ? 2048 : 4096;
    key.shadow.mapSize.set(size, size);
    Object.assign(key.shadow.camera, { near: 6, far: 44 });
    key.shadow.radius = 2.5;
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.02;
    const fill = new THREE.DirectionalLight("#a9c6d8", 0.5);
    fill.position.set(9, 6, 12);
    s.add(key, fill);

    this.field = new TileField();
    this.instrument.group.position.set(8.4, -4.08, 7.6);
    this.instrument.group.rotation.set(-0.27, -0.2, -0.06);
    this.instrument.group.scale.setScalar(1.22);
    s.add(room(intro.name, displayFont), this.field.mesh, this.fog.mesh, this.fog.smog, this.lines.group, this.instrument.group);
    if (this.calm) this.introT = 1;
    this.listen();
    this.resize();
  }

  async start() {
    const RAPIER = (await import("@dimforge/rapier3d-compat")).default;
    await RAPIER.init();
    if (this.gone) return;
    const w = (this.world = new RAPIER.World({ x: 0, y: -15, z: 0 }));
    const fixed = w.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    for (const t of tiles) if (t.land) w.createCollider(RAPIER.ColliderDesc.cuboid(DX / 2, t.height / 2 + 0.1, DZ / 2).setTranslation(t.x, t.height / 2 - 0.1, t.z).setFriction(0.9), fixed);
    w.createCollider(RAPIER.ColliderDesc.cuboid(MAP_HALF_X + 1.3, 0.25, MAP_HALF_Z + 1.2).setTranslation(0, -0.23, 0).setFriction(0.7), fixed);
    w.createCollider(RAPIER.ColliderDesc.cuboid(30, 0.5, 30).setTranslation(0, -4.6, 0).setFriction(0.9), fixed);

    for (const prop of looseProps()) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...prop.turn));
      const body = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...prop.home).setRotation(q).setCcdEnabled(true).setLinearDamping(0.25).setAngularDamping(0.9));
      for (const sh of prop.shapes) {
        const d = sh.kind === "box" ? RAPIER.ColliderDesc.cuboid(...sh.half) : sh.kind === "disc" ? RAPIER.ColliderDesc.cylinder(sh.half, sh.r) : RAPIER.ColliderDesc.ball(sh.r);
        if (sh.at) d.setTranslation(...sh.at);
        w.createCollider(d.setDensity(prop.weight).setFriction(0.75).setRestitution(0.18), body);
      }
      prop.mesh.traverse((o) => { o.userData.work = prop.id; });
      this.scene.add(prop.mesh);
      this.bodies.push({ prop, body, lastVy: 0, lostFor: 0 });
    }
    this.instrument.group.traverse((o) => { o.userData.work = "tanpura"; });
    this.last = performance.now();

    this.renderer.setAnimationLoop(this.tick);
    this.events.onReady();
  }

  select(id: WorkId | null) {
    if (id === this.selected) return;
    this.selected = id;
    this.drop();
    if (id === "tanpura") this.pluck();
    this.orbit.tx = this.orbit.ty = 0;
    this.orbit.tzoom = 1;
    this.events.onSelect(id);
  }

  dispose() {
    this.gone = true;
    this.renderer.setAnimationLoop(null);
    this.cleanups.forEach((f) => f());
    this.sound.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.world?.free();
  }

  private get opening() { return Boolean(this.selected && worlds[this.selected] && work.some((w) => w.id === this.selected && w.world)); }

  private pluck() {
    this.plucked = this.time;
    [0, 1, 2, 3].forEach((s) => this.sound.pluck(s, s * 0.75));
  }

  private listen() {
    const el = this.renderer.domElement;
    const on = <K extends keyof HTMLElementEventMap>(t: HTMLElement, k: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => {
      t.addEventListener(k, f, o);
      this.cleanups.push(() => t.removeEventListener(k, f, o));
    };
    const place = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      this.pointer.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
    };
    on(el, "pointerdown", (e) => {
      place(e);
      el.setPointerCapture(e.pointerId);
      const hit = this.pick();
      this.press = { x: e.clientX, y: e.clientY, id: hit?.id ?? null, moved: false };
      if (hit?.body) { this.held = hit.body; hit.body.lostFor = 0; }
    });
    on(el, "pointermove", (e) => {
      const p = this.press;
      if (p) {
        if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) p.moved = true;
        if (p.moved && !this.held) {
          this.orbit.tx = THREE.MathUtils.clamp(this.orbit.tx - e.movementX * 0.004, -0.75, 0.75);
          this.orbit.ty = THREE.MathUtils.clamp(this.orbit.ty + e.movementY * 0.003, -0.35, 0.3);
        }
      }
      place(e);
      const hit = p ? null : this.pick();
      el.style.cursor = this.held ? "grabbing" : hit ? "grab" : "default";
      this.events.onHover(hit ? { id: hit.id, x: e.clientX, y: e.clientY } : null);
    });
    const up = () => {
      const p = this.press;
      this.press = null;
      this.drop();
      if (p && !p.moved) {
        if (p.id === "tanpura" && this.selected === "tanpura") this.pluck();
        else if (p.id) this.select(p.id);
        else if (this.selected && !this.opening) this.select(null);
      }
    };
    on(el, "pointerup", up);
    on(el, "pointercancel", () => { this.press = null; this.drop(); });
    on(el, "pointerleave", () => { if (!this.press) { this.pointer.set(9, 9); this.events.onHover(null); } });
    on(el, "wheel", (e) => {
      e.preventDefault();
      this.orbit.tzoom = THREE.MathUtils.clamp(this.orbit.tzoom * Math.exp(e.deltaY * 0.0008), 0.4, 1.15);
    }, { passive: false });
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(this.host);
    this.cleanups.push(() => ro.disconnect());
  }

  private pick(): { id: WorkId; body: Body | null } | null {
    if (this.morph > 0.02) return null;
    this.ray.setFromCamera(this.pointer, this.camera);
    const hit = this.ray.intersectObjects([...this.bodies.map((b) => b.prop.mesh), this.instrument.group, ...this.lines.pins, this.fog.smog], true)[0];
    if (!hit) return null;
    const body = this.bodies.find((b) => b.prop.mesh === hit.object.parent) ?? null;
    return { id: hit.object.userData.work as WorkId, body };
  }

  private drop() {
    if (!this.held) return;
    // Keep the speed of the hand, up to a limit, so letting go is a throw.
    const v = this.held.body.linvel(), speed = Math.hypot(v.x, v.y, v.z), k = Math.min(1, 11 / (speed || 1));
    this.held.body.setLinvel({ x: v.x * k, y: v.y * k, z: v.z * k }, true);
    this.held = null;
  }

  private resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private tick = (now: number) => {
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(raw, 0.05);
    this.time += dt;
    this.frame++;
    // Work out the worlds' layouts a few milliseconds per frame, so opening one never stalls.
    if (!this.prepDone && this.introT >= 1) this.prepDone = this.prep.step(4);
    // If the machine really can't keep up, draw fewer pixels rather than dropping frames.
    // Only judged once everything is loaded, and one-off stalls are ignored.
    if (this.prepDone && raw < 0.1) {
      this.slow = raw > 0.024 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
      if (this.slow > 90 && this.renderer.getPixelRatio() > 1) { this.renderer.setPixelRatio(Math.max(1, this.renderer.getPixelRatio() - 0.25)); this.slow = 0; }
    }

    const speed = this.calm ? 20 : 1;
    const want = this.opening ? this.selected : null;
    if (want && this.morph === 0 && this.loaded !== want) {
      const w = buildWorld(want);
      this.field.setWorld(w.targets, w.floor);
      this.worldView.pos.set(...w.view.pos);
      this.worldView.at.set(...w.view.at);
      this.loaded = want;
    }
    const up = want !== null && this.loaded === want;
    this.morph = clamp01(this.morph + ((up ? 1 : -1) * dt * speed) / OPEN_SECONDS);
    this.introT = Math.min(1, this.introT + dt / 3.2);
    this.ray.setFromCamera(this.pointer, this.camera);
    const surface = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.2);
    const over = this.ray.ray.intersectPlane(surface, this.onTable) && Math.abs(this.onTable.x) < MAP_HALF_X && Math.abs(this.onTable.z) < MAP_HALF_Z;

    this.simulate(dt);
    this.field.set(this.time, this.morph, this.introT);
    this.field.pointer(this.onTable.x, this.onTable.z, over && !this.held ? 1 : 0);
    const away = clamp01(this.morph * 2.2);
    this.fog.update(dt, this.time, this.onTable.x, this.onTable.z, Boolean(over), smooth(clamp01(this.introT * 2 - 1)) * (1 - smooth(away)));
    this.lines.draw(smooth(clamp01(this.introT * 2.5 - 1.5)) * (1 - smooth(away)));
    this.lines.group.visible = this.introT > 0.6 && away < 1;
    this.placeProps(away);

    const since = this.time - this.plucked;
    this.instrument.strings.forEach((m, i) => {
      const t = since - i * 0.75;
      m.scale.x = t > 0 ? 1 + 7 * Math.exp(-t * 1.6) * Math.abs(Math.sin(t * 60)) : 1;
    });
    this.moveCamera(dt);
    // Shadows are a second full render of every tile, so redraw them only when
    // something that casts one is moving. Otherwise every sixth frame is enough
    // for the slow shimmer of the sea.
    const moving = this.introT < 1 || (this.morph > 0 && this.morph < 1) || this.held !== null || this.field.rippling || this.bodies.some((b) => !b.body.isSleeping());
    const every = this.morph >= 1 ? 2 : 6;
    this.renderer.shadowMap.needsUpdate = moving || this.frame % every === 0;
    this.renderer.render(this.scene, this.camera);
  };

  private simulate(dt: number) {
    if (this.morph > 0 || this.introT < 0.45) return; // objects wait for the map to rise
    if (this.held) {
      const b = this.held.body, p = b.translation(), to = new THREE.Vector3();
      if (this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -CARRY_HEIGHT), to)) {
        to.clamp(new THREE.Vector3(-MAP_HALF_X - 4, 0, -MAP_HALF_Z - 3), new THREE.Vector3(MAP_HALF_X + 4, 9, MAP_HALF_Z + 4));
        b.setLinvel({ x: (to.x - p.x) * 13, y: (to.y - p.y) * 13, z: (to.z - p.z) * 13 }, true);
        const a = b.angvel();
        b.setAngvel({ x: a.x * 0.9, y: a.y * 0.9, z: a.z * 0.9 }, true);
      }
    }
    this.acc += dt;
    while (this.acc > 1 / 60) { this.world.step(); this.acc -= 1 / 60; }
    for (const b of this.bodies) {
      const p = b.body.translation(), v = b.body.linvel();
      // A sudden stop while falling means it landed: send a wave through the tiles.
      if (b.lastVy < -1.8 && v.y > b.lastVy + 1.4 && p.y > -0.5) this.field.splash(p.x, p.z, this.time, -b.lastVy * 0.02 * (0.6 + b.prop.weight * 0.5));
      b.lastVy = v.y;
      // Thrown off the table? It comes back from above a moment later.
      if (p.y < -1 && b !== this.held) b.lostFor += dt;
      if (b.lostFor > 2.2 || p.y < -9) {
        b.lostFor = 0;
        b.body.setTranslation({ x: b.prop.home[0], y: 6, z: b.prop.home[2] }, true);
        b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        b.body.setAngvel({ x: 0.4, y: 1, z: 0.2 }, true);
      }
    }
  }

  private placeProps(away: number) {
    const arrived = this.introT >= 0.45;
    this.bodies.forEach((b, i) => {
      const p = b.body.translation(), r = b.body.rotation();
      const t = clamp01(away * 1.6 - (i / this.bodies.length) * 0.6);
      b.prop.mesh.visible = arrived && t < 1;
      b.prop.mesh.position.set(p.x, p.y + t * t * t * 13, p.z);
      b.prop.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    });
  }

  private moveCamera(dt: number) {
    const o = this.orbit, ease = 1 - Math.exp(-dt * 5);
    o.x += (o.tx - o.x) * ease; o.y += (o.ty - o.y) * ease; o.zoom += (o.tzoom - o.zoom) * ease;
    const m = smooth(clamp01(this.morph * 1.15 - 0.05));
    const tall = this.camera.aspect < 1.2;
    // Tall screens can't fit the whole world, so they start over India and Africa.
    const mapAt = tall ? new THREE.Vector3(2.4, -0.6, 0.4) : MAP_VIEW.at;
    const at = mapAt.clone().lerp(this.worldView.at, m), pos = MAP_VIEW.pos.clone().sub(MAP_VIEW.at).add(mapAt).lerp(this.worldView.pos, m);
    if (tall) { at.x = THREE.MathUtils.lerp(at.x, 0, m); at.y -= m * 0.6; }
    const s = new THREE.Spherical().setFromVector3(pos.sub(at));
    const sway = this.calm || Math.abs(this.pointer.x) > 1 ? 0 : this.pointer.x * 0.035;
    s.theta += o.x + sway;
    s.phi = THREE.MathUtils.clamp(s.phi - o.y, 0.15, 1.45);
    // Narrow screens step back so the whole table still fits.
    s.radius *= o.zoom * (tall ? THREE.MathUtils.lerp(Math.min(1.5, 0.75 / this.camera.aspect), Math.min(2.2, 1.2 / this.camera.aspect), m) : 1);
    this.camera.position.setFromSpherical(s).add(at);
    this.camera.lookAt(at);
    const f = this.scene.fog as THREE.Fog;
    f.near = s.radius + 6; f.far = s.radius + 48;
  }
}
