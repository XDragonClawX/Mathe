import { parseMathFormula } from './formulaParser';

type Fn = (x: number) => number;
type Poly = number[];
export const num = (v: number) => !Number.isFinite(v) ? '–' :
  (Math.abs(v) < 1e-10 ? '0' : Number(v.toPrecision(5)).toString().replace('.', ','));

// Ascending coefficients. The parser supplies the same precedence as the plot.
function polynomial(trace: (string | number)[]): Poly | undefined {
  const stack: Poly[] = [];
  function multiply(a: Poly, b: Poly) {
    const c = Array(a.length + b.length - 1).fill(0);
    a.forEach((v,i) => b.forEach((w,j) => c[i+j] += v*w));
    return c;
  }
  for (const t of trace) {
    if (typeof t === 'number') { stack.push([t]); continue; }
    if (t === 'x') { stack.push([0,1]); continue; }
    if (t === 'fn') return;
    const b = stack.pop()!;
    if (t === 'neg') { stack.push(b.map(v => -v)); continue; }
    const a = stack.pop()!;
    let c: Poly;
    if (t === '+' || t === '-') {
      c = Array.from({length:Math.max(a.length,b.length)},(_,i) =>
        (a[i] ?? 0) + (t === '+' ? 1 : -1)*(b[i] ?? 0));
    } else if (t === '*') c = multiply(a,b);
    else if (t === '/' && b.length === 1 && Math.abs(b[0]) >= 1e-12) c = a.map(v => v/b[0]);
    else if (t === '^' && b.length === 1 && Number.isInteger(b[0]) && b[0] >= 0 && b[0] <= 6) {
      c = [1];
      for (let i=0;i<b[0];i++) c = multiply(c,a);
    } else return;
    while (c.length > 1 && c[c.length-1] === 0) c.pop();
    if (c.length > 7 || !c.every(Number.isFinite)) return;
    stack.push(c);
  }
  return stack[0];
}

const derive = (a: Poly) => a.length === 1 ? [0] : a.slice(1).map((v,i) => v*(i+1));
const evaluate = (a: Poly): Fn => x => a.reduceRight((s,c) => s*x+c,0);
export function expression(a: Poly) {
  return a.map((v,i) => !v ? '' : (v < 0 ? ' − ' : ' + ') +
    (i && Math.abs(v) === 1 ? '' : num(Math.abs(v))) + (i ? 'x' + '  ²³⁴⁵⁶⁷'[i].trim() : ''))
    .reverse().join('').trim().replace(/^\+ /,'') || '0';
}

function roots(f: Fn, grid: number[], strict: boolean) {
  const found: number[] = [];
  const add = (n: number) => {
    if (!found.length || Math.abs(n-found[found.length-1]) > 1e-6) found.push(n);
  };
  let a = grid[0], fa = f(a);
  for (const b of grid.slice(1)) {
    const fb = f(b);
    if (Number.isFinite(fa) && Number.isFinite(fb)) {
      if (fa === 0 && fb !== 0) add(a);
      if (fa*fb < 0) {
        let l=a, r=b;
        for (let i=0;i<50;i++) {
          const m=(l+r)/2;
          const y=f(m);
          if (y === 0) { l=r=m; break; }
          if (!Number.isFinite(y)) { l=r=m; break; }
          if (y*fa > 0) l=m; else r=m;
        }
        const x=(l+r)/2;
        // A sign change across a pole or jump is not a root.
        if (Math.abs(f(x)) < (strict ? 1e-8 : 1e-5)*Math.max(1,Math.min(Math.abs(fa),Math.abs(fb)))) add(x);
      }
      if (fb === 0 && fa !== 0) add(b);
    }
    a=b; fa=fb;
  }
  return found;
}

// Between consecutive stationary points a polynomial is monotone.
// Test the partition points too, to retain even-multiplicity zeros.
function polyRoots(a: Poly, r: number): number[] {
  if (a.length < 2) return [];
  if (a.length === 2) {
    const x = -a[0]/a[1];
    return Math.abs(x) <= r ? [x || 0] : [];
  }
  const grid = [-r,...polyRoots(derive(a),r).filter(x=>Math.abs(x)<r),r];
  const f = evaluate(a);
  return roots(x => {
    const scale = a.reduceRight((s,c) => s*Math.abs(x)+Math.abs(c),0);
    return Math.abs(f(x)) <= 1e-13*scale ? 0 : f(x);
  },grid,true);
}

export function formulaParts(raw: string) {
  const trace: (string | number)[] = [];
  const parsed = parseMathFormula(raw, t => trace.push(t));
  if (!parsed.ok) return { error: parsed.error } as const;
  const f = parsed.fn;
  const p = polynomial(trace);
  const dp = p && derive(p), ddp = dp && derive(dp);
  return { f, p, dp, ddp };
}

export function primitive(a: Poly) {
  // Write each coefficient as a quotient to show the reverse power rule.
  return a.map((v,i) => {
    if (!v) return '';
    const n=i+1;
    const power='x'+'  ²³⁴⁵⁶⁷'[n].trim();
    return (v<0?' − ':' + ') + (Math.abs(v)===1?'':num(Math.abs(v))) + power + (n===1?'':'/'+n);
  }).reverse().join('').trim().replace(/^\+ /,'') || '0';
}

export function analyse(raw: string, r: number) {
  const parts = formulaParts(raw);
  if ('error' in parts) return { error: parts.error };
  const {f,p,dp,ddp} = parts;
  const h = r/10000;
  const d: Fn = dp ? evaluate(dp) : x => {
    const left = (f(x)-f(x-h))/h, right = (f(x+h)-f(x))/h;
    if (Math.abs(left-right) > .02*(1+Math.abs(left)+Math.abs(right))) return NaN;
    return (left+right)/2;
  };
  const dd: Fn = ddp ? evaluate(ddp) : x => {
    if (!Number.isFinite(d(x))) return NaN;
    const a=f(x-h), b=f(x), c=f(x+h);
    const diff = (c-b)-(b-a);
    const noise = 64*Number.EPSILON*(Math.abs(a)+2*Math.abs(b)+Math.abs(c));
    return Math.abs(diff) <= noise ? 0 : diff/(h*h);
  };
  const grid = Array.from({length:401},(_,i) => r*(i-200)/200);
  const zeros = p ? polyRoots(p,r) : roots(f,grid,true);
  const stationary = dp ? polyRoots(dp,r) : roots(d,grid,false);
  const inflections = ddp ? polyRoots(ddp,r) : roots(dd,grid,false);
  const points: {x:number; y:number; label:string}[] = [];
  const inner = (x:number) => Math.abs(x) < r-1e-8;
  const turns = stationary.filter(inner);
  for (const x of turns) {
    const left=d(x-h), right=d(x+h), y=f(x);
    if (!Number.isFinite(y)) continue;
    if (!p && Math.abs(y)<1e-10 && !zeros.some(z=>Math.abs(z-x)<1e-6)) zeros.push(x);
    if (left*right < 0) points.push({x,y,label:left>0?'Hochpunkt':'Tiefpunkt'});
  }
  // A corner can be an extremum without a derivative.
  if (!p) for (const x of grid.slice(1,-1)) {
    if (Number.isFinite(d(x))) continue;
    const y=f(x), a=f(x-h), b=f(x+h);
    if (![a,b,y].every(Number.isFinite) || (a-y)*(b-y)<=0) continue;
    if (Math.abs(f(x-h/2)-y) >= .9*Math.abs(a-y) || Math.abs(f(x+h/2)-y) >= .9*Math.abs(b-y)) continue;
    points.push({x,y,label:a>y?'Tiefpunkt':'Hochpunkt'});
  }
  for (const x of inflections.filter(inner)) {
    if (Number.isFinite(f(x)) && Number.isFinite(d(x)) && dd(x-h)*dd(x+h)<0)
      points.push({x,y:f(x),label:'Wendepunkt'});
  }
  const intervals = (cuts:number[],fn:Fn,up:string,down:string) => {
    const edges = [-r,...cuts.filter(inner),r];
    return edges.slice(1).map((b,i) => {
      const a=edges[i], v=fn((a+b)/2);
      return '('+num(a)+' | '+num(b)+') · '+(v>0?up:v<0?down:'konstant');
    });
  };
  return { f,d,dd,p,dp,ddp,grid,zeros:zeros.sort((a,b)=>a-b),points,
    rising:dp ? intervals(turns,d,'steigend','fallend') : [],
    bending:ddp && ddp.some(Boolean) ? intervals(inflections,dd,'linksgekrümmt','rechtsgekrümmt') : [],
  };
}
