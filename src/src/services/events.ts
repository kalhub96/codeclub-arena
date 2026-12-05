import { and, desc, eq, ne, sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import { eventPlayers, events, languages, students, tracks, type EventPuzzle, type Student } from '../db/schema.js';
import { visiblePeers } from '../db/visibility.js';
import { isCorrect, promptBlocks, puzzlesFor, ring, STAGES, type PromptBlock } from './eventPuzzles.js';

export const ANSWER_WINDOW_MS = 30 * 60_000;
export const TRY_COOLDOWN_MS = 2000;

export type EventRow = typeof events.$inferSelect;
export type PlayerRow = typeof eventPlayers.$inferSelect;

/** The one event that is not finished yet (open for joining, or live). */
export async function currentEvent(): Promise<EventRow | null> {
  const [e] = await db.select().from(events).where(ne(events.status, 'ended')).orderBy(desc(events.id)).limit(1);
  return e ?? null;
}

export async function createEvent(name: string, by: number): Promise<{ event: EventRow } | { error: string }> {
  if (await currentEvent()) return { error: 'There is already an event running. Finish it with /endevent first.' };
  const [event] = await db.insert(events).values({ name: name.trim().slice(0, 80), createdBy: by }).returning();
  return { event: event! };
}

export async function setMeetNote(note: string): Promise<EventRow | null> {
  const e = await currentEvent();
  if (!e) return null;
  const [u] = await db.update(events).set({ meetNote: note.trim().slice(0, 300) }).where(eq(events.id, e.id)).returning();
  return u ?? null;
}

export async function trackOf(s: Student): Promise<{ id: number; name: string } | null> {
  if (!s.activeLanguageId) return null;
  const [t] = await db
    .select({ id: tracks.id, name: tracks.name })
    .from(languages)
    .innerJoin(tracks, eq(tracks.id, languages.trackId))
    .where(eq(languages.id, s.activeLanguageId));
  return t ?? null;
}

export async function getPlayer(eventId: number, studentId: number): Promise<PlayerRow | null> {
  const [p] = await db.select().from(eventPlayers).where(and(eq(eventPlayers.eventId, eventId), eq(eventPlayers.studentId, studentId)));
  return p ?? null;
}

export type JoinResult = 'joined' | 'already' | 'closed' | 'no_context' | 'inactive';

export async function join(me: Student, event: EventRow): Promise<JoinResult> {
  if (me.status !== 'active') return 'inactive';
  if (event.status !== 'open') return 'closed';
  const track = await trackOf(me);
  if (!track) return 'no_context';
  const r = await db
    .insert(eventPlayers)
    .values({ eventId: event.id, studentId: me.id, trackId: track.id })
    .onConflictDoNothing()
    .returning({ id: eventPlayers.id });
  return r.length ? 'joined' : 'already';
}

export type StartResult =
  | { error: string }
  | { ok: true; matched: { male: number; female: number }; alone: number };

/**
 * Pairs players and creates their puzzles. THE GENDER RULE: pairing happens separately inside each gender,
 * so a person's target is always of their own gender. A person alone in their group gets no target.
 */
export async function startEvent(event: EventRow): Promise<StartResult> {
  if (event.status !== 'open') return { error: 'This event is already live or finished.' };
  const rows = await db
    .select({ p: eventPlayers, gender: students.gender, track: tracks.name })
    .from(eventPlayers)
    .innerJoin(students, eq(students.id, eventPlayers.studentId))
    .innerJoin(tracks, eq(tracks.id, eventPlayers.trackId))
    .where(and(eq(eventPlayers.eventId, event.id), eq(students.status, 'active')));

  const matched = { male: 0, female: 0 };
  const plan: { id: number; targetId: number; puzzles: EventPuzzle[] }[] = [];
  for (const g of ['male', 'female'] as const) {
    const group = rows.filter((r) => r.gender === g);
    const pairs = ring(group.map((r) => r.p.studentId));
    for (const r of group) {
      const target = pairs.get(r.p.studentId);
      if (target === undefined) continue;
      plan.push({ id: r.p.id, targetId: target, puzzles: puzzlesFor(r.track, event.id * 1_000_003 + r.p.studentId) });
      matched[g]++;
    }
  }
  if (!plan.length) return { error: 'Not enough players yet. Each gender needs at least 2 players.' };

  await db.transaction(async (tx) => {
    for (const x of plan) await tx.update(eventPlayers).set({ targetId: x.targetId, puzzles: x.puzzles }).where(eq(eventPlayers.id, x.id));
    await tx.update(events).set({ status: 'live', startedAt: new Date() }).where(eq(events.id, event.id));
  });
  return { ok: true, matched, alone: rows.length - plan.length };
}

export async function endEvent(): Promise<EventRow | null> {
  const e = await currentEvent();
  if (!e) return null;
  const [u] = await db.update(events).set({ status: 'ended' }).where(eq(events.id, e.id)).returning();
  return u ?? null;
}

/** Aggregate counts only (no names): safe for admins. */
export async function eventStats(event: EventRow) {
  const rows = await db
    .select({
      gender: students.gender,
      joined: sql<number>`count(*)::int`,
      paired: sql<number>`count(${eventPlayers.targetId})::int`,
      finished: sql<number>`count(${eventPlayers.finishedAt})::int`,
    })
    .from(eventPlayers)
    .innerJoin(students, eq(students.id, eventPlayers.studentId))
    .where(eq(eventPlayers.eventId, event.id))
    .groupBy(students.gender);
  return rows;
}

export function puzzleText(event: EventRow, p: PlayerRow): string {
  const z = p.puzzles[p.stage]!;
  return (
    `<b>${esc(event.name)}</b>\nStage ${p.stage + 1} of ${p.puzzles.length} · ${z.title}\n\n${z.prompt}\n\n` +
    `Send your answer as a message. You can try as many times as you like.`
  );
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Marks that the player's next plain message is an answer (stored in the database, so it works on serverless hosting). */
export async function openAnswerWindow(playerId: number) {
  await db.update(eventPlayers).set({ awaitingUntil: new Date(Date.now() + ANSWER_WINDOW_MS) }).where(eq(eventPlayers.id, playerId));
}

/** The hidden person. Only returned when they are a visible peer, so the gender rule is checked again here. */
export async function revealTarget(me: Student, p: PlayerRow): Promise<{ name: string; batchYear: number; telegramId: number } | null> {
  if (!p.targetId) return null;
  const [t] = await db
    .select({ name: students.fullName, batchYear: students.batchYear, telegramId: students.telegramId })
    .from(students)
    .where(and(eq(students.id, p.targetId), visiblePeers(me)));
  return t ?? null;
}

export type SubmitResult =
  | { kind: 'none' }
  | { kind: 'slow' }
  | { kind: 'wrong' }
  | { kind: 'next'; player: PlayerRow }
  | { kind: 'done'; player: PlayerRow };

/** `open: true` = the Mini App is on screen, so no separate "open the puzzle" step is needed. */
export async function submitAnswer(me: Student, text: string, opts: { open?: boolean } = {}): Promise<SubmitResult> {
  const event = await currentEvent();
  if (!event || event.status !== 'live') return { kind: 'none' };
  const p = await getPlayer(event.id, me.id);
  const now = Date.now();
  if (!p || !p.targetId || p.finishedAt) return { kind: 'none' };
  if (!opts.open && (!p.awaitingUntil || p.awaitingUntil.getTime() < now)) return { kind: 'none' };
  if (p.lastTryAt && now - p.lastTryAt.getTime() < TRY_COOLDOWN_MS) return { kind: 'slow' };

  await db.update(eventPlayers).set({ lastTryAt: new Date(now) }).where(eq(eventPlayers.id, p.id));
  const z = p.puzzles[p.stage];
  if (!z || !isCorrect(text, z.answer)) return { kind: 'wrong' };

  const stage = p.stage + 1;
  const done = stage >= p.puzzles.length; // a game can have any number of stages
  const [u] = await db
    .update(eventPlayers)
    .set(done ? { stage, finishedAt: new Date(), awaitingUntil: null } : { stage, awaitingUntil: new Date(now + ANSWER_WINDOW_MS) })
    .where(and(eq(eventPlayers.id, p.id), eq(eventPlayers.stage, p.stage))) // a double tap cannot skip a stage
    .returning();
  if (!u) return { kind: 'wrong' };
  return done ? { kind: 'done', player: u } : { kind: 'next', player: u };
}

export const foundText = (e: EventRow) =>
  `👀 Someone from the club solved the puzzle and is looking for you${e.meetNote ? ` (${e.meetNote})` : ''}. Say hi when they find you!`;

export type EventView = {
  event: { id: number; name: string; status: 'open' | 'live' | 'ended'; meetNote: string };
  total: number;
  state: 'join' | 'waiting' | 'closed' | 'no_partner' | 'play' | 'done';
  stage?: number;
  title?: string;
  blocks?: PromptBlock[];
  reveal?: { name: string; batchYear: number } | null;
};

/** Everything the Mini App needs to draw the event screen. The puzzle answer is never included. */
export async function eventView(me: Student, opts: { openWindow?: boolean } = {}): Promise<EventView | null> {
  const e = await currentEvent();
  if (!e) return null;
  const base = { event: { id: e.id, name: e.name, status: e.status, meetNote: e.meetNote }, total: STAGES };
  const p = await getPlayer(e.id, me.id);
  if (e.status === 'open') return { ...base, state: p ? 'waiting' : 'join' };
  if (!p) return { ...base, state: 'closed' };
  if (!p.targetId) return { ...base, state: 'no_partner' };
  if (p.finishedAt) {
    const t = await revealTarget(me, p);
    return { ...base, state: 'done', reveal: t ? { name: t.name, batchYear: t.batchYear } : null };
  }
  if (opts.openWindow) await openAnswerWindow(p.id);
  const z = p.puzzles[p.stage]!;
  return { ...base, total: p.puzzles.length, state: 'play', stage: p.stage + 1, title: z.title, blocks: promptBlocks(z.prompt) };
}

/** Small summary for the home banner. */
export async function eventBrief(me: Student) {
  const e = await currentEvent();
  if (!e) return null;
  const p = await getPlayer(e.id, me.id);
  return { name: e.name, status: e.status, joined: !!p, finished: !!p?.finishedAt };
}
