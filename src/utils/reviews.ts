import { sessionMemory } from './sessionMemory';
import type { learningPlan } from '../patterns/learningEntry';

export const REVIEW_KEY = 'phiraum.review.v1';
const intervals = [1, 3, 7, 14, 30];
type State = { stage: number; due: number };
type History = Record<string, State>;
type Task = NonNullable<ReturnType<typeof learningPlan>['next']>;

// Local calendar days keep tomorrow stable across daylight saving changes.
export function calendarDay(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
}

export function readReviews(): History {
  try {
    const data = JSON.parse(sessionMemory.getItem(REVIEW_KEY) ?? '{}');
    return Object.fromEntries(Object.entries(data).filter(([key, value]) => {
      const row = value as State;
      return /^(quiz|lab)\//.test(key) && row && Number.isInteger(row.stage)
        && row.stage >= 0 && row.stage <= intervals.length && Number.isSafeInteger(row.due);
    })) as History;
  } catch { return {}; }
}

export function recordReview(key: string, correct: boolean, day = calendarDay()) {
  const history = readReviews();
  const prior = history[key];
  // Replaying a solved task early must not advance the schedule.
  if (correct && prior?.stage && prior.due > day) return history;
  const stage = correct ? Math.min((prior?.stage ?? 0) + 1, intervals.length) : 0;
  history[key] = { stage, due: day + (intervals[stage - 1] ?? 0) };
  try { sessionMemory.setItem(REVIEW_KEY, JSON.stringify(history)); }
  catch { /* The main learning path remains usable without storage. */ }
  return history;
}

export function reviewRound(tasks: Task[], history: History, day = calendarDay()) {
  const cards = tasks.map(task => {
    const key = task.question ? 'quiz/' + task.question.id : 'lab/' + task.id;
    const state = history[key];
    const priority = !state ? (task.done ? 3 : 2) : !state.stage ? 0 : state.due <= day ? 1 : 4;
    return { task, key, priority, due: state?.due ?? day };
  }).sort((a,b) => a.priority - b.priority || a.due - b.due);
  return {
    ready: cards.filter(c => c.priority < 2).length,
    nextDue: cards.find(c => c.priority === 4)?.due,
    cards: cards.filter(c => c.priority < 4).slice(0,3),
  };
}
