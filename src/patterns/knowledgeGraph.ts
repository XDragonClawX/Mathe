import { PATTERN_ORDER } from './categories';
import { RELATED_PATTERNS, type RelatedPattern } from './related';
import { MODEL_CATALOG } from './catalog';
import { LESSONS } from './lessons';
import type { GuidedTour } from './tours';
import type { PatternId } from './schema';

// Keep the author's preferred order and explanation in each direction.
// Add the missing return links only after all outgoing links are known.
const links = new Map(PATTERN_ORDER.map(id => [id, [...RELATED_PATTERNS[id]]]));
for (const from of PATTERN_ORDER) {
  for (const { id, reason } of RELATED_PATTERNS[from]) {
    const back = links.get(id)!;
    if (!back.some(link => link.id === from)) back.push({ id: from, reason });
  }
}

export function connections(id: PatternId): readonly RelatedPattern[] {
  return links.get(id)!;
}

export const connectionCount = PATTERN_ORDER.reduce((n, id) => n + connections(id).length, 0) / 2;

export function knowledgePath(start: PatternId, target: PatternId): PatternId[] {
  const parent = new Map<PatternId, PatternId>([[start, start]]);
  const queue = [start];
  for (const current of queue) {
    if (current === target) {
      const result = [current];
      while (result[0] !== start) result.unshift(parent.get(result[0])!);
      return result;
    }
    for (const { id } of connections(current)) {
      if (parent.has(id)) continue;
      parent.set(id, current);
      queue.push(id);
    }
  }
  return [];
}

export function bridge(from: PatternId, to: PatternId) {
  return connections(from).find(link => link.id === to)?.reason;
}

export function routeTour(path: PatternId[]): GuidedTour {
  const title = MODEL_CATALOG[path[0]].pattern.shortLabel + ' → ' + MODEL_CATALOG[path[path.length - 1]].pattern.shortLabel;
  return {
    id: 'map-' + path.join('-'),
    title, subtitle: 'Eine Reise durch die Wissenskarte',
    level: 'Eigene Reise · ' + path.length + ' Stationen',
    stops: path.map((patternId, i) => ({
      patternId,
      headline: i === 0 ? 'Start' : bridge(path[i - 1], patternId)!,
      story: MODEL_CATALOG[patternId].question,
      highlightParam: LESSONS[patternId][1],
    })),
  };
}
