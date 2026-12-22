import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Vector3 } from 'three';
import { Focus, ScanEye, EyeOff, Undo2 } from 'lucide-react';
import type { MathSceneController } from '../engine/MathSceneController';
import { is2DPattern } from '../patterns/categories';
import { lessonGuide } from '../patterns/lessonMarkers';
import type { WalkId } from '../patterns/walkthroughs';

export interface LessonScene {
  analysisLinks?: import('../patterns/formulaLinks').AnalysisLinks;
  scene: MathSceneController | null;
  viewport: HTMLDivElement | null;
}

type Props = LessonScene & { id: WalkId; index: number; values: Record<string, number> };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function LessonMarkers({ scene, viewport, id, index, values }: Props) {
  const guide = useMemo(() => lessonGuide(id,index,values), [id,index,values]);
  const [visible, setVisible] = useState(true);
  const [zoom, setZoom] = useState(false);
  const focused = useRef(false);
  const svg = useRef<SVGSVGElement>(null);
  const target = useRef(new Vector3());

  useLayoutEffect(() => {
    setZoom(false);
    return () => {
      if (focused.current) scene?.resetCamera();
      focused.current = false;
    };
  }, [scene, index, visible]);

  useLayoutEffect(() => {
    const layer = svg.current;
    if (!scene || !layer || !viewport || !visible) return;
    let width = viewport.clientWidth, height = viewport.clientHeight;
    const observer = new ResizeObserver(() => {
      width = viewport.clientWidth;
      height = viewport.clientHeight;
      scene.requestRender();
    });
    observer.observe(viewport);
    const entries = guide.markers.map((marker,i) => {
      const row = layer.querySelectorAll<SVGGElement>('.lesson-mark')[i];
      const name = row.querySelector('text')!;
      row.style.visibility = 'hidden';
      row.style.display = '';
      const w = Math.ceil(name.getComputedTextLength()) + 26;
      row.style.display = 'none';
      row.style.visibility = '';
      row.querySelector('rect')!.setAttribute('width', String(w));
      return { marker, row, w, labelTop:0, point:new Vector3(), end:new Vector3(),
        tag:row.querySelector('g')!, leader:row.querySelector('path')!,
        span:row.querySelector('line')! };
    });
    const chord = layer.querySelector<SVGLineElement>('.lesson-chord')!;
    const showLine = (line: SVGLineElement, a: Vector3, b: Vector3) => {
      line.setAttribute('x1',String(a.x)); line.setAttribute('y1',String(a.y));
      line.setAttribute('x2',String(b.x)); line.setAttribute('y2',String(b.y));
    };
    const ghost = layer.querySelector<SVGLineElement>('.lesson-previous');
    const before = new Vector3();
    const usesHints = entries.some(e => e.marker.hint !== undefined);
    // Reuse the renderer's camera and world transform, including manual orbit and zoom.
    const stop = scene.trackLesson((model,camera) => {
      const hints = usesHints ? model.getLessonAnchors?.() ?? model.getCalloutAnchors?.() : undefined;
      const project = (point: Vector3) => {
        point.applyMatrix4(model.group.matrixWorld).project(camera);
        const inside = Math.abs(point.z) <= 1 && Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1;
        point.x = (1 + point.x) * width / 2;
        point.y = (1 - point.y) * height / 2;
        return inside;
      };
      let allVisible = true;
      for (let i=0; i<entries.length; i++) {
        const {marker,point,end,row,w,tag,leader,span} = entries[i];
        const live = marker.live === undefined ? undefined : model.lessonPoints?.[marker.live];
        const anchor = marker.hint === undefined ? marker.point : hints?.[marker.hint] ?? marker.point;
        if (live) point.copy(live);
        else if (anchor) point.fromArray(anchor);
        else { row.style.display = 'none'; allVisible = false; continue; }
        if (i === (id === 'timedilation' ? 0 : entries.length - 1)) target.current.copy(point);
        const inside = project(point);
        row.style.display = inside ? '' : 'none';
        allVisible &&= inside;
        if (!inside) continue;
        const {x,y} = point;
        row.setAttribute('transform', 'translate('+x+' '+y+')');
        const left = clamp(x + (i ? 36 : -w-36), 8, width-w-8);
        let top = clamp(y + (i ? -78 : 44), 8, height-88);
        if (i && Math.abs(top-entries[0].labelTop)<35) {
          top = top > height-126 ? top-38 : top+38;
        }
        const dx = left-x, dy = top-y;
        tag.setAttribute('transform','translate('+dx+' '+dy+')');
        leader.setAttribute('d','M0 0 L'+clamp(0,dx+8,dx+w-8)+' '+(dy+15));
        const other = marker.end === undefined ? undefined : model.lessonPoints?.[marker.end];
        if (other) {
          end.copy(other);
          span.style.display = project(end) ? '' : 'none';
          span.setAttribute('x2',String(end.x-x));
          span.setAttribute('y2',String(end.y-y));
        }
        entries[i].labelTop = top;
      }
      if (ghost && guide.previous) {
        before.fromArray(guide.previous);
        const shown = allVisible && project(before);
        ghost.style.display = shown ? '' : 'none';
        if (shown) showLine(ghost, entries[0].point, before);
      }
      chord.style.display = allVisible && guide.connect ? '' : 'none';
      if (allVisible && guide.connect) showLine(chord,entries[0].point,entries[1].point);
    });
    return () => { observer.disconnect(); stop(); };
  }, [guide,id,scene,viewport,visible]);

  if (!viewport || !scene || !guide.markers.length) return null;
  return createPortal(<>
    {visible && <svg key={index} ref={svg} className="lesson-projection" aria-hidden="true">
      {guide.previous && <line className="lesson-previous" stroke="white" strokeWidth="2" strokeDasharray="7 5"/>}
      <line className="lesson-chord" stroke="#fff1bc" strokeWidth="3" />
      {guide.markers.map(({label,end},i) =>
        <g key={i} className="lesson-mark" style={{color:i ? '#ffd18a' : '#79f2e0', display:'none'}}>
          <line stroke="currentColor" strokeWidth="2.5" strokeDasharray={end === undefined ? undefined : '6 4'}/>
          <path stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <circle r="10" stroke="currentColor" strokeWidth="2" fill="#06091266"/>
          <circle r="3" fill="currentColor"/>
          <g>
            <rect height="30" rx="9" stroke="currentColor" fill="#090e17f5"/>
            <text x="13" y="20" fill="currentColor">{label}</text>
          </g>
        </g>)}
    </svg>}
    <div className="lesson-tools" onPointerDown={e=>e.stopPropagation()}>
      <button type="button" aria-pressed={visible} onClick={()=>setVisible(v=>!v)}>
        {visible ? <EyeOff size={15}/> : <ScanEye size={15}/>} Markierungen
      </button>
      {visible && !is2DPattern(id) && <button type="button" onClick={()=>{
        if (zoom) scene.resetCamera();
        else scene.focusLocalPoint(target.current.toArray(), 4.8);
        focused.current = !zoom;
        setZoom(!zoom);
      }}>{zoom ? <Undo2 size={15}/> : <Focus size={15}/>} {zoom ? 'Übersicht' : 'Fokus'}</button>}
    </div>
  </>, viewport);
}

