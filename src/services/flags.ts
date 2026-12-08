import { sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import { GATED_FROM, badgeForXp, badgeRank } from './badges.js';

/** One student's answer history, as numbers. */
export type Stats = {
  answered: number; // finished questions
  firstTry: number; // correct on the first attempt
  medianSec: number; // median seconds from first shown to answered
  stdevSec: number;
  hardAnswered: number; // difficulty >= 3
  hardFirstTry: number;
};

export type Flag = { level: 'high' | 'medium'; score: number; reasons: string[] };

export const MIN_ANSWERS = 10;

/**
 * A review signal, NOT proof. Strong students are accurate too; this only lists who is worth a quick in-person check.
 * Returns null when there is too little data or nothing stands out.
 */
export function scoreStats(s: Stats): Flag | null {
  if (s.answered < MIN_ANSWERS) return null;
  const reasons: string[] = [];
  let score = 0;
  const acc = s.firstTry / s.answered;
  if (acc >= 0.9) { score += 2; reasons.push(`${pct(acc)} right on the first try`); }
  else if (acc >= 0.8) { score += 1; reasons.push(`${pct(acc)} right on the first try`); }
  if (s.medianSec < 8) { score += 2; reasons.push(`median answer time ${Math.round(s.medianSec)} s`); }
  else if (s.medianSec < 15) { score += 1; reasons.push(`median answer time ${Math.round(s.medianSec)} s`); }
  if (s.answered >= 15 && s.medianSec > 0 && s.stdevSec / s.medianSec < 0.25) { score += 1; reasons.push('answer times almost identical'); }
  if (s.hardAnswered >= 5 && s.hardFirstTry / s.hardAnswered >= 0.85) { score += 1; reasons.push(`${pct(s.hardFirstTry / s.hardAnswered)} first try on hard questions`); }
  // Speed alone or accuracy alone is normal; it takes both to stand out.
  if (!(acc >= 0.8 && s.medianSec < 15)) return null;
  if (score >= 5) return { level: 'high', score, reasons };
  if (score >= 3) return { level: 'medium', score, reasons };
  return null;
}
const pct = (n: number) => `${Math.round(n * 100)}%`;

export type FlagRow = { id: number; telegramId: number; name: string; username: string | null; batchYear: number; badge: string; xp: number; verified: boolean; answered: number; flag: Flag };

export async function flaggedStudents(): Promise<FlagRow[]> {
  const rows = await db.execute<{
    id: number; telegram_id: string; full_name: string; username: string | null; batch_year: number; badge: string; xp: number; verified_at: Date | null;
    answered: number; first_try: number; median: number | null; stdev: number | null; hard_answered: number; hard_first_try: number;
  }>(sql`
    SELECT s.id, s.telegram_id, s.full_name, s.username, s.batch_year, s.badge, s.xp, s.verified_at,
      count(*)::int AS answered,
      count(*) FILTER (WHERE x.is_correct AND x.attempts = 1)::int AS first_try,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM (x.solved_at - x.started_at))) AS median,
      coalesce(stddev_pop(extract(epoch FROM (x.solved_at - x.started_at))), 0) AS stdev,
      count(*) FILTER (WHERE q.difficulty >= 3)::int AS hard_answered,
      count(*) FILTER (WHERE q.difficulty >= 3 AND x.is_correct AND x.attempts = 1)::int AS hard_first_try
    FROM submissions x
    JOIN students s ON s.id = x.student_id
    JOIN questions q ON q.id = x.question_id
    WHERE x.solved_at IS NOT NULL AND s.status = 'active'
    GROUP BY s.id
    HAVING count(*) >= ${MIN_ANSWERS}`);
  const out: FlagRow[] = [];
  for (const r of rows) {
    const flag = scoreStats({
      answered: r.answered, firstTry: r.first_try, medianSec: Number(r.median ?? 0), stdevSec: Number(r.stdev ?? 0),
      hardAnswered: r.hard_answered, hardFirstTry: r.hard_first_try,
    });
    if (flag) out.push({ id: r.id, telegramId: Number(r.telegram_id), name: r.full_name, username: r.username, batchYear: r.batch_year, badge: r.badge, xp: r.xp, verified: !!r.verified_at, answered: r.answered, flag });
  }
  return out.sort((a, b) => b.flag.score - a.flag.score || b.xp - a.xp).slice(0, 50);
}

/** Students whose XP already earned a gated badge that is waiting for an in-person check. */
export async function pendingVerification() {
  const rows = await db.execute<{ id: number; telegram_id: string; full_name: string; username: string | null; batch_year: number; xp: number; badge: string }>(sql`
    SELECT id, telegram_id, full_name, username, batch_year, xp, badge FROM students
    WHERE verified_at IS NULL AND status = 'active' ORDER BY xp DESC`);
  return [...rows]
    .filter((r) => badgeRank(badgeForXp(r.xp)) >= badgeRank(GATED_FROM))
    .map((r) => ({ id: r.id, telegramId: Number(r.telegram_id), name: r.full_name, username: r.username, batchYear: r.batch_year, xp: r.xp, earned: badgeForXp(r.xp) }));
}
