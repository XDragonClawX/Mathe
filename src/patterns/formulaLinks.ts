import { Vector3 } from 'three';
import { visualLessons } from './visualLessons';
import { PATTERN_CALLOUTS, type CalloutSpec } from './callouts';
import type { ActivePatternObject } from '../engine/builderShared';
import type { PatternId } from './types';
import { clockRate, clockRadius } from './clockRates';

export type Trace = { points: readonly Vector3[]; fill?: boolean; closed?: boolean };
export interface Term {
  symbol: string;
  name: string;
  explanation: string;
  traces: (model: ActivePatternObject) => Trace[];
}
const f = (n: number) => Number(n.toFixed(3)).toLocaleString('de-DE');
const point = (x=0,y=0,z=0) => new Vector3(x,y,z);
const line = (...points: Vector3[]): Trace => ({points});
const area = (points: readonly Vector3[]): Trace => ({points,closed:true,fill:true});
const curve = (fn:(a:number)=>Vector3, angle=2*Math.PI, n=64) =>
  Array.from({length:n+1},(_,i)=>fn(i*angle/n));
function term(symbol:string,name:string,explanation:string,draw:Trace[] | Term['traces']):Term {
  return {symbol,name,explanation,traces:typeof draw==='function' ? draw : ()=>draw};
}
const live = (...ids:number[]) => (model:ActivePatternObject) => {
  const p = model.lessonPoints;
  if (!p) return [];
  if (ids.length===2 && p[ids[0]].equals(p[ids[1]])) return [line(p[ids[0]])];
  return [line(...ids.map(i=>p[i]))];
};

// Resolve the same local landmarks as the lesson overlay. Static callout anchors
// indicate a region, not an exact measurement or a tracked particle.
function landmarkTerms(id: PatternId, v: Record<string,number>) {
  const visual = visualLessons[id];
  if (!visual) return [];
  return visual.symbols.map((symbol,i) => {
    const hint: CalloutSpec = PATTERN_CALLOUTS[id][i];
    const fallback = hint.anchor(v);
    const target = new Vector3();
    const trace = [line(target)];
    return term(symbol, hint.label, hint.value(v) + ' · ' + hint.detail(v), model => {
      const anchors = model.getLessonAnchors?.() ?? model.getCalloutAnchors?.();
      target.fromArray(anchors?.[i] ?? fallback);
      return trace;
    });
  });
}

export interface AnalysisLinks { tangent: boolean; integral: boolean }
export function formulaLinks(id: PatternId,v:Record<string,number>,analysis?:AnalysisLinks):(Term|string)[] {
  switch(id) {
    case 'linear2d': case 'exponential2d': case 'parabola2d': case 'plotter2d': {
      const row:(Term|string)[]=[];
      const slope=(a:number,b:number)=>(m:ActivePatternObject)=>{
        if(m.getEquation2DStats?.().tangentSlope === undefined) return [];
        const p=m.lessonPoints!;
        return [p[a].equals(p[b]) ? line(p[a]) : line(p[a],p[b])];
      };
      if(id==='plotter2d' && v.secantH > 0) row.push(
        term('h','Abstand der x-Werte','Der erste Punkt liegt bei x = 0, der zweite bei x = h. Beide Funktionswerte müssen im Bild liegen.',m=>{
          const p=m.getLessonAnchors?.();
          return p?.length ? [line(point(...p[0]),point(p[1][0],p[0][1],0)),line(point(...p[1]))] : [];
        }),
        term('Δy/h','Sekantensteigung','Der Quotient beschreibt die Steigung zwischen den beiden markierten Kurvenpunkten.',m=>{
          const p=m.getLessonAnchors?.();
          return p?.length ? [line(point(...p[0]),point(...p[1])),line(point(...p[0])),line(point(...p[1]))] : [];
        }));
      if(analysis?.tangent) row.push(
        term('f′(x₀)','Tangente','Die Ableitung gibt die Steigung der Tangente an. An einem Knick gibt es keine eindeutige Tangente.',slope(3,4)),
        '=', term('Δy','Höhenänderung','Die senkrechte Seite zeigt, wie weit die Tangente steigt oder fällt.',slope(1,2)),
        '/', term('Δx','Horizontaler Schritt','Die waagerechte Seite misst die Änderung von x im Steigungsdreieck.',slope(0,1)));
      if(analysis?.integral) {
        if(row.length) row.push('Integral');
        row.push(term('∫','Integrationsintervall','Zwischen den Grenzen zählen Flächen oberhalb der x-Achse positiv und unterhalb negativ. Vertauschen der Grenzen kehrt das Vorzeichen um.',live(5,7)),
          'von',term('a','Startgrenze','Hier beginnt die Integration.',live(5,6)),
          'bis',term('b','Endgrenze','Hier endet die Integration.',live(7,8)),'f(x) dx');
      }
      return row;
    }
    case 'piArea': {
      if(v.mode >= .5) {
        const q=3.85, x=-q/2, y=x+.1;
        const sector=area([point(x,y),...curve(a=>point(x+q*Math.cos(a),y+q*Math.sin(a)), Math.PI/2)]);
        const square=area([point(x,y),point(x+q,y),point(x+q,y+q),point(x,y+q)]);
        return [term('π','Kreiszahl','Der Anteil der Treffer nähert sich π/4. Viermal dieser Anteil schätzt π.',[sector]),
          '≈ 4 ×',term('Treffer','Im Viertelkreis','Zähle nur die Punkte innerhalb der gebogenen Grenze.',[sector]),'/',
          term('Gesamt','Alle Punkte','Auch die Punkte außerhalb des Viertelkreises zählen hier mit.',[square])];
      }
      const r=1.95;
      return [term('A','Kreisfläche','Alle '+v.slices+' Stücke zusammen haben dieselbe Fläche wie der ursprüngliche Kreis.',m=>
        (m.lessonContours??[]).map(area)), '=',
        term('π','Kreiszahl','Die gebogenen Außenkanten bilden zusammen den ursprünglichen Umfang 2πr.',m=>
          (m.lessonContours??[]).map(points=>({points:points.slice(1,-1)}))), '·',
        term('r','Radius','Jede gerade Seitenkante eines Sektors ist genau einen Radius lang.',m=>{
          const p=m.lessonContours?.[0];return p?[line(p[0],p[1])]:[];
        }),
        term('²','Quadrat des Radius','Das Vergleichsquadrat hat die Seitenlänge r. Seine Fläche r² passt π-mal in die Kreisfläche.',[
          area([point(-r/2,-r/2),point(r/2,-r/2),point(r/2,r/2),point(-r/2,r/2)])])];
    }
    case 'piRoll':
      return [term('U','Umfang','Nach einer ganzen Umdrehung ist die Strecke U ≈ '+f(Math.PI*v.diameter)+'.',live(0,4)), '=',
        term('π','Verhältnis','Die Linie zeigt die bisher abgerollte Strecke. Nach einer vollen Runde ist sie π Durchmesser lang.',live(0,1)), '·',
        term('D','Durchmesser','Die Strecke durch den Mittelpunkt ist zweimal der Radius. D = '+f(v.diameter)+'.',live(1,2))];
    case 'pi': {
      const n=v.polygon,a=Math.PI/n;
      const polygon=(r:number,start:number):Trace=>({closed:true,points:curve(t=>point(Math.cos(t+start)*r,.62+r*Math.sin(t+start)),Math.PI*2,n)});
      return [term((n*Math.sin(a)).toFixed(4).replace('.',','),'Innerer Umfang / D','Die Sehnen kürzen den Kreisbogen ab.',[polygon(2.05,Math.PI/2-a)]),'<',
        term('π','Umfang / D','Der Kreis liegt zwischen den beiden '+n+'-Ecken.',[{points:curve(t=>point(2.05*Math.cos(t),.62+2.05*Math.sin(t)),2*Math.PI,192)}]),'<',
        term((n*Math.tan(a)).toFixed(4).replace('.',','),'Äußerer Umfang / D','Die Seiten des äußeren Vielecks berühren den Kreis von außen.',[polygon(2.05/Math.cos(a),Math.PI/2)])];
    }
    case 'timedilation':
      return [term('dτ','Eigenzeit','Für 10 s in der Ferne vergehen innen '+f(10*clockRate(v.mass,0))+' s und außen '+f(10*clockRate(v.mass,1))+' s.',m=>m.lessonPoints?[line(m.lessonPoints[0]),line(m.lessonPoints[1])]:[]),
        '= dt · √(1 −',term('rₛ','Schwarzschildradius','Die zentrale Masse bestimmt rₛ = '+f(v.mass)+'. Die gezeichnete Kugel ist schematisch.',live(2)),'/',
        term('r','Radius der inneren Uhr','Die innere Uhr sitzt im festen Abstand r = '+f(clockRadius(0))+' von der Achse.',m=>{
          const p=m.lessonPoints?.[0];return p?[line(point(0,p.y),p)]:[];
        }),')'];
    case 'kepler': {
      const a=v.semiMajor,e=Math.min(.84,v.eccentricity),i=v.inclination*Math.PI/180;
      const along=(x:number)=>point(x*Math.cos(i),x*Math.sin(i));
      return [term('r(ν)','Abstand zum Stern',e===0?'Auf der Kreisbahn bleibt der Abstand konstant bei '+f(a)+'.':'Die Strecke folgt dem Planeten. Ihre Länge liegt zwischen '+f(a*(1-e))+' und '+f(a*(1+e))+'.',live(0,1)),'=',
        term('a','Große Halbachse','Vom Mittelpunkt der Bahn bis zum nächsten Scheitel sind es '+f(a)+' Einheiten.',[line(along(-a*e),along(a*(1-e)))]),'· (1 −',
        term('e','Exzentrizität','Der Stern liegt um a · e = '+f(a*e)+' Einheiten neben der Bahnmitte. Bei e = 0 fallen beide zusammen.',[e===0?line(point()):line(along(-a*e),point())]),'²) / (1 + e · cos ν)'];
    }
    case 'hyperboloid': {
      const r=v.waist,h=v.height/2,a=v.twist*Math.PI/180;
      return [term('a','Taillenradius','In der Mitte beträgt der Radius '+f(r*Math.abs(Math.cos(a/2)))+'.',[
        {points:curve(t=>point(Math.cos(t),0,Math.sin(t)).multiplyScalar(r*Math.abs(Math.cos(a/2))))}]),'=',
        term('R','Ringradius','Am oberen Ring ist der Radius R = '+f(r)+'.',[line(point(0,h),point(r,h))]),'· cos(',
        term('Δφ','Verdrehung','Der obere Endpunkt ist um '+f(v.twist)+'° versetzt. Der Stab bleibt gerade.',[
          {points:curve(t=>point(r*Math.cos(t),h,r*Math.sin(t)),a)},line(point(r,-h),point(r*Math.cos(a),h,r*Math.sin(a)))]),'/ 2)'];
    }
    case 'gravwaves':
      return [term('h₊','Wechselnde Dehnung','Die Abstände gegenüberliegender Teilchen ändern sich in entgegengesetzter Richtung.',m=>[...live(0,2)(m),...live(1,3)(m)]),'∝',
        term('h₀','Amplitude','Beobachte einen Durchmesser. Eine größere Amplitude verstärkt seine Längenänderung.',live(0,2)),'· cos(2φ − ωt) / r'];
    case 'lsystem':
      return [term('L₁','Erster Ast','Der erste Ast wächst aus der Gabel am Stammende.',live(0,1)),'=',
        term('q','Längenverhältnis','Jede vollständig gewachsene Generation erreicht '+f(v.ratio*100)+' % der vorherigen Länge.',m=>m.lessonPoints?[line(point(0,-2.35),m.lessonPoints[0],m.lessonPoints[1])]:[]),'·',
        term('L₀','Stamm','Der Stamm gibt die Ausgangslänge vor.',m=>m.lessonPoints?[line(point(0,-2.35),m.lessonPoints[0])]:[])];
    case 'fibonacci':
      return [term('Δθ','Winkelschritt','Zwei aufeinanderfolgende Kerne liegen um '+f(v.angle)+'° versetzt. Die Linien zeigen ihre Richtungen von der Achse aus.',m=>{
        const pair=m.seedPair?.();if(!pair?.length)return [];
        const [a,b]=pair;return [line(a,point(0,a.y),point(b.x,a.y,b.z)),line(b)];
      }),'= '+f(v.angle)+'°', 'und',
        term('rₙ','Radialer Abstand','Der Abstand zur Achse wächst ungefähr mit der Quadratwurzel der Kernnummer.',m=>{
          const p=m.seedPair?.()[1];return p?[line(point(0,p.y),p)]:[];
        })];
    case 'bloch':
      return [
        term('θ','Polarwinkel','Vom Nordpol aus gemessen. Bei der z-Messung gilt P(0) = (1 + cos θ)/2.',m=>{
          const p=m.getLessonAnchors?.();
          if(!p) return [];
          return [line(point(...p[1]),point(),point(...p[0])),line(point(...p[0]))];
        }),
        term('φ','Relative Phase','Die Phase ist der Winkel der Projektion auf die Äquatorebene. Am Pol gibt es keine ausgezeichnete Richtung.',m=>{
          const p=m.getLessonAnchors?.();
          if(!p) return [];
          const [x,,z]=p[0];
          return [line(point(),point(x,0,z),point(...p[0])),line(point(x,0,z))];
        }),
        term('P(0)','Höhe auf der Messachse','Die Mitte entspricht 50 %, der Nordpol 100 % und der Südpol 0 %.',m=>{
          const p=m.getLessonAnchors?.();
          return p ? [line(point(...p[0]),point(...p[3])),line(point(...p[3]))] : [];
        }),
      ];
    case 'doubleslit':
      return [
        term('d','Spaltabstand','Die Strecke verbindet die beiden Spaltmitten. Größeres d verkleinert den Winkelabstand der hellen Streifen.',m=>{
          const p=m.getLessonAnchors?.();
          return p ? [line(point(...p[0]),point(...p[2])),line(point(...p[0])),line(point(...p[2]))] : [];
        }),
        term('λ','Wellenlänge','Beide Wege zur Schirmmitte sind gleich lang. Seitlich entscheidet der Wegunterschied in Einheiten von λ über die Interferenz.',m=>{
          const p=m.getLessonAnchors?.();
          return p ? [line(point(...p[0]),point(...p[1]),point(...p[2])),line(point(...p[1]))] : [];
        }),
      ];
    default:return landmarkTerms(id,v);
  }
}

