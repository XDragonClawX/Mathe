/**
 * Übersetzt die Klartext-Formeln der Modelle (θₙ = n · α, √n, e^(k·θ), x²)
 * in TeX für KaTeX. Was nicht sicher übersetzbar ist, bleibt Klartext.
 */

import { ROLE_MARKS } from '../patterns/formulaRoles';

const SUB: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
  'ₙ': 'n', 'ₖ': 'k', 'ᵢ': 'i', 'ⱼ': 'j', 'ₓ': 'x', 'ₜ': 't', 'ₘ': 'm', 'ₐ': 'a', 'ₑ': 'e', 'ₚ': 'p', 'ₗ': 'l', 'ₛ': 's', 'ₕ': 'h', 'ᵣ': 'r', 'ᵤ': 'u', 'ᵥ': 'v', 'ₒ': 'o',
  '₊': '+', '₌': '=', '₋': '-',
};
const SUP: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  'ⁿ': 'n', 'ᴺ': 'N', '⁺': '+', '⁻': '-', 'ᵏ': 'k', 'ˣ': 'x', 'ᶻ': 'z',
};
const SYM: Record<string, string> = {
  '·': '\\cdot ', '×': '\\times ', '−': '-', '≤': '\\le ', '≥': '\\ge ', '≈': '\\approx ', '≠': '\\neq ',
  '∞': '\\infty ', '∑': '\\sum ', '∫': '\\int ', '∂': '\\partial ', '∇': '\\nabla ', '→': '\\to ',
  '±': '\\pm ', '°': '^{\\circ}', '…': '\\dots ', '∈': '\\in ', 'ℏ': '\\hbar ', '⟨': '\\langle ',
  '⟩': '\\rangle ', '′': "'", '∝': '\\propto ', '≡': '\\equiv ', '⋅': '\\cdot ', '*': '\\cdot ',
  'α': '\\alpha ', 'β': '\\beta ', 'γ': '\\gamma ', 'δ': '\\delta ', 'ε': '\\varepsilon ', 'ζ': '\\zeta ',
  'η': '\\eta ', 'θ': '\\theta ', 'ϑ': '\\vartheta ', 'κ': '\\kappa ', 'λ': '\\lambda ', 'μ': '\\mu ',
  'ν': '\\nu ', 'ξ': '\\xi ', 'π': '\\pi ', 'ρ': '\\rho ', 'σ': '\\sigma ', 'τ': '\\tau ', 'φ': '\\varphi ',
  'ϕ': '\\phi ', 'χ': '\\chi ', 'ψ': '\\psi ', 'ω': '\\omega ', 'Γ': '\\Gamma ', 'Δ': '\\Delta ',
  'Θ': '\\Theta ', 'Λ': '\\Lambda ', 'Π': '\\Pi ', 'Σ': '\\Sigma ', 'Φ': '\\Phi ', 'Ψ': '\\Psi ',
  'Ω': '\\Omega ', '{': '\\{', '}': '\\}', '#': '\\#', '%': '\\%', '&': '\\&', '~': '\\sim ',
  '$': '\\$', '\\': '\\backslash ',
};

/** Liest eine geklammerte Gruppe ab Position i (s[i] === '('), gibt Inhalt und Ende zurück. */
function group(s: string, i: number): [string, number] | null {
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '(') depth++;
    else if (s[j] === ')' && --depth === 0) return [s.slice(i + 1, j), j + 1];
  }
  return null;
}

/** Ein Basis-Token für Hochzahl/Wurzel ohne Klammer: Zahl, Name oder ein Zeichen. */
function token(s: string, i: number): [string, number] {
  if (s[i] === ROLE_MARKS.in || s[i] === ROLE_MARKS.out) {
    const end = s.indexOf(ROLE_MARKS.end, i) + 1;
    return [s.slice(i, end), end];
  }
  const m = /^(-?[0-9]+(?:[.,][0-9]+)?|[A-Za-z]+|.)/u.exec(s.slice(i));
  const t = m ? m[0] : s[i];
  return [t, i + t.length];
}

function convert(s: string): string {
  let out = '';
  let i = 0;
  let bar = false;
  while (i < s.length) {
    const c = s[i];
    if (c === ROLE_MARKS.in || c === ROLE_MARKS.out) {
      const end = s.indexOf(ROLE_MARKS.end, i);
      out += `\\htmlClass{math-${c === ROLE_MARKS.in ? 'in' : 'out'}}{${convert(s.slice(i + 1, end))}}`;
      i = end + 1;
      continue;
    }
    if (c === '|') {
      out += bar ? '\\rvert ' : '\\lvert ';
      bar = !bar;
      i++;
      continue;
    }
    if (c === '_') {
      const [t, end] = s[i + 1] === '(' ? (() => { const g = group(s, i + 1); if (!g) throw new Error('Klammer'); return g; })() : token(s, i + 1);
      out += `_{${convert(t)}}`;
      i = end;
      continue;
    }
    // Dezimalkomma ohne Abstand
    if (c === ',' && /[0-9]/.test(s[i - 1] ?? '') && /[0-9]/.test(s[i + 1] ?? '')) {
      out += '{,}';
      i++;
      continue;
    }
    if (c === '^') {
      if (s[i + 1] === '(') {
        const g = group(s, i + 1);
        if (!g) throw new Error('Klammer');
        out += `^{${convert(g[0])}}`;
        i = g[1];
      } else {
        const [t, end] = token(s, i + 1);
        out += `^{${convert(t)}}`;
        i = end;
      }
      continue;
    }
    if (c === '√') {
      if (s[i + 1] === '(') {
        const g = group(s, i + 1);
        if (!g) throw new Error('Klammer');
        out += `\\sqrt{${convert(g[0])}}`;
        i = g[1];
      } else {
        const [t, end] = token(s, i + 1);
        out += `\\sqrt{${convert(t)}}`;
        i = end;
      }
      continue;
    }
    if (SUB[c] !== undefined) {
      let run = '';
      while (i < s.length && SUB[s[i]] !== undefined) run += SUB[s[i++]];
      out += `_{${run}}`;
      continue;
    }
    if (SUP[c] !== undefined) {
      let run = '';
      while (i < s.length && SUP[s[i]] !== undefined) run += SUP[s[i++]];
      out += `^{${run}}`;
      continue;
    }
    if (SYM[c] !== undefined) {
      out += SYM[c];
      i++;
      continue;
    }
    // Funktionsnamen aufrecht setzen
    const fn = /^(sin|cos|tan|exp|log|ln|max|min|mod|arctan|sinh|cosh|tanh|sgn)(?![A-Za-z])/.exec(s.slice(i));
    if (fn && !/[A-Za-z]/.test(s[i - 1] ?? '')) {
      out += `\\${fn[1] === 'mod' || fn[1] === 'sgn' ? 'operatorname{' + fn[1] + '}' : fn[1]} `;
      i += fn[1].length;
      continue;
    }
    // Ganze Wörter (≥ 3 Buchstaben, z. B. „Schichten“) als Text
    const word = /^[A-Za-zÄÖÜäöüß]{3,}/.exec(s.slice(i));
    if (word && !/[A-Za-z]/.test(s[i - 1] ?? '')) {
      out += `${s[i - 1] === ' ' ? '\\ ' : ''}\\text{${word[0]}}${s[i + word[0].length] === ' ' ? '\\ ' : ''}`;
      i += word[0].length;
      continue;
    }
    if (c === ' ') { out += ' '; i++; continue; }
    if (/[äöüÄÖÜß]/.test(c)) { out += `\\text{${c}}`; i++; continue; }
    out += c;
    i++;
  }
  return out;
}

export interface FormulaPart { tex: string | null; text: string }

/** Zerlegt eine Formelzeile an breiten Lücken (≥ 2 Leerzeichen) in einzelne Formeln. */
export function formulaParts(formula: string): FormulaPart[] {
  return formula
    .split(/\s{2,}/)
    .map(part => part.trim())
    .filter(Boolean)
    .map(text => {
      try {
        return { tex: convert(text), text };
      } catch {
        return { tex: null, text };
      }
    });
}
