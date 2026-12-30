import * as THREE from 'three';
import { mix, ramp, type FilmDef } from '../films/types';
import type { FilmPart, FilmView } from '../films/scenes/shared';
import { createBackdrop } from '../films/scenes/wire';

const DISTANCE = 12;
const MAX_TURN = 1.1;

/**
 * Spielt einen Film in der vorhandenen 3D-Ansicht. Das Bild folgt allein aus
 * `time`, nur die Drehung mit der Hand kommt dazu und klingt beim Weiterspielen ab.
 */
export class FilmStage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  onTime?: (time: number, playing: boolean) => void;
  private readonly world = new THREE.Group();
  private readonly tones: { from: number; color: THREE.Color }[];
  private readonly backdrop = createBackdrop();
  private readonly view: FilmView = { w: 1, h: 1 };
  private time = 0;
  private playing = false;
  rate = 1;
  reduced = false;
  pauseAt = Infinity;
  private readonly path = new THREE.CatmullRomCurve3([
    [0,0,0.65],[0.12,0.04,0.28],[0,0,0],[-0.14,0.06,0.28],[0,0,0],
    [0.14,-0.05,0.24],[0,0,0],[-0.1,0.08,0.18],[0,0,0]
  ].map(p => new THREE.Vector3(...p)));
  private readonly offset = new THREE.Vector3();
  private readonly target = new THREE.Vector3();
  /** Von Hand eingestelltes Wachstum. Der Film rückt es bis `until` selbst zurecht. */
  private hand: { growth: number; until: number } | null = null;
  private yaw = 0;
  private pitch = 0;

  constructor(readonly film: FilmDef, private readonly parts: FilmPart[]) {
    this.scene.background = new THREE.Color(0x05070c);
    this.tones = film.moods.map(m => ({ from: m.from, color: new THREE.Color(m.color) }));
    this.scene.add(this.backdrop, this.world);
    parts.forEach(part => this.world.add(part.group));
    this.camera.position.z = DISTANCE;
  }

  setTrial(value?:import('../films/thirdValues').PiTrial){for(const p of this.parts)p.trial=value}
  setGap(width:number){for(const p of this.parts)p.gap=width}
  resetView(){this.yaw=this.pitch=0}
  projectedLabels(){
    const part=this.parts.find(p=>p.labels?.length)
    if(!part)return []
    this.camera.updateMatrixWorld()
    part.group.updateWorldMatrix(true,false)
    return part.labels!.map(({point,text,color})=>{
      const p=point.clone().applyMatrix4(part.group.matrixWorld).project(this.camera)
      return {x:(1+p.x)*50,y:(1-p.y)*50,text,color:'#'+color.toString(16).padStart(6,'0')}
    })
  }
  get manualValue(): number | undefined { return this.hand?.growth; }

  get isPlaying(): boolean { return this.playing; }

  resize(width: number, height: number): void {
    this.view.pixels=Math.min(width,height)
    this.camera.aspect = width / height;
    this.backdrop.material.uniforms.uAspect.value = this.camera.aspect;
    this.view.h = 2 * DISTANCE * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.view.w = this.view.h * this.camera.aspect;
    this.camera.updateProjectionMatrix();
    // Unten steht der Text, das Bild rückt etwas nach oben. Im niedrigen
    // Querformat steht er links (siehe film.css), das Bild rückt nach rechts.
    const beside = height <= 480 && width > height;
    this.world.position.set(beside ? this.view.w * 0.2 : 0, this.view.h * (beside ? 0.12 : 0.09), 0);
    this.backdrop.material.uniforms.uCenter.value.set(beside ? 0.4 : 0, 0.18);
    if (beside) this.view.w *= 0.6;
  }

  play(playing: boolean): void {
    if (playing && this.time >= this.film.duration) this.time = 0;
    this.playing = playing;
  }

  seek(time: number): void {
    this.time = THREE.MathUtils.clamp(time, 0, this.film.duration);
  }

  hold(hand: FilmStage['hand']): void { this.hand = hand; }

  turn(dx: number, dy: number): void {
    this.yaw = THREE.MathUtils.clamp(this.yaw + dx, -MAX_TURN, MAX_TURN);
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy, -MAX_TURN, MAX_TURN);
  }

  /** Bild für den nächsten Moment vorbereiten. Meldet, ob es weitergeht. */
  update(delta: number): boolean {
    if (this.playing) {
      this.time = Math.min(this.film.duration,this.pauseAt, this.time + delta*this.rate);
      if(this.time>=this.pauseAt)this.playing=false;
      this.yaw = THREE.MathUtils.damp(this.yaw, 0, 2.5, delta);
      this.pitch = THREE.MathUtils.damp(this.pitch, 0, 2.5, delta);
      if (this.time >= this.film.duration) this.playing = false;
    }
    if (this.playing && this.hand && this.time >= this.hand.until) this.hand = null;
    const t=this.time;
    const track=2*ramp(t,0,8)+2*ramp(t,35,48)+2*ramp(t,59,68)+2*ramp(t,95,118);
    this.path.getPoint(track/8,this.offset);
    if(this.reduced||['bewegung','planeten','quanten'].includes(this.film.id))this.offset.set(0,0,0);
    this.camera.position.copy(this.offset);
    this.camera.position.z+=DISTANCE;
    this.camera.lookAt(this.target);
    this.world.rotation.set(this.pitch, this.yaw, 0);
    const tone = this.backdrop.material.uniforms.uTone.value as THREE.Color;
    tone.copy(this.tones[0].color);
    for (const mood of this.tones) tone.lerp(mood.color, ramp(this.time, mood.from, mood.from + 3));
    this.view.reduced=this.reduced;
    this.parts.forEach(part => part.update(this.time, this.view, this.hand?.growth));
    this.onTime?.(this.time, this.playing);
    return this.playing;
  }

  /** Leuchten der Linien, bei den Naturformen zurückgenommen */
  get glow(): number {
    return mix(0.34, 0.24, ramp(this.time, 19, 24));
  }

  dispose(): void {
    this.parts.forEach(part => part.dispose());
    this.backdrop.geometry.dispose();
    this.backdrop.material.dispose();
    this.scene.clear();
  }
}
