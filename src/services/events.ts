import { and, asc, desc, eq, isNotNull, ne, sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import { eventPlayers, events, languages, students, tracks, type EventPuzzle, type Student } from '../db/schema.js';
import { visibleGroup, visiblePeers } from '../db/visibility.js';
import { isCorrect, pickTarget, puzzlesFor, STAGES } from './eventPuzzles.js';

export const ANSWER_WINDOW_MS = 60 * 60_000;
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
  // The game is live from the first second: players join and start playing right away.
  const [event] = await db
    .insert(events)
    .values({ name: name.trim().slice(0, 80), createdBy: by, status: 'live', startedAt: new Date() })
    .returning();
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

export type JoinResult =
  | { kind: 'closed' | 'no_context' | 'inactive' | 'already' }
  | {
      kind: 'joined';
      player: PlayerRow;
      /** Waiting players of the same gender who just got their hidden person (the new player). */
      matched: { student: Student; player: PlayerRow }[];
    };

/**
 * Joining starts the game at once. THE GENDER RULE: the hidden person is always picked among players of the
 * SAME gender. The first player of a gender has nobody to look for yet; they get the next same-gender joiner.
 * An advisory lock keeps two simultaneous joins from picking the same slot.
 */
export async function join(me: Student, event: EventRow): Promise<JoinResult> {
  if (me.status !== 'active') return { kind: 'inactive' };
  if (event.status === 'ended') return { kind: 'closed' };
  const track = await trackOf(me);
  if (!track) return { kind: 'no_context' };

  return db.transaction(async (tx): Promise<JoinResult> => {
    await tx.execute(sql`select pg_advisory_xact_lock(${event.id})`);
    if (event.status === 'open') await tx.update(events).set({ status: 'live', startedAt: new Date() }).where(eq(events.id, event.id));

    const [mine] = await tx.select({ id: eventPlayers.id }).from(eventPlayers).where(and(eq(eventPlayers.eventId, event.id), eq(eventPlayers.studentId, me.id)));
    if (mine) return { kind: 'already' };

    // Same-gender, active players already in the game (gender filter via the shared visibility helper).
    const others = await tx
      .select({ p: eventPlayers, student: students })
      .from(eventPlayers)
      .innerJoin(students, eq(students.id, eventPlayers.studentId))
      .where(and(eq(eventPlayers.eventId, event.id), visiblePeers(me)));
    const lookedFor = new Map<number, number>();
    for (const o of others) if (o.p.targetId) lookedFor.set(o.p.targetId, (lookedFor.get(o.p.targetId) ?? 0) + 1);
    const target = pickTarget(others.map((o) => ({ studentId: o.p.studentId, lookedForBy: lookedFor.get(o.p.studentId) ?? 0 })));

    const [player] = await tx
      .insert(eventPlayers)
      .values({
        eventId: event.id,
        studentId: me.id,
        trackId: track.id,
        targetId: target?.studentId ?? null,
        puzzles: puzzlesFor(track.name, event.id * 1_000_003 + me.id),
        awaitingUntil: new Date(Date.now() + ANSWER_WINDOW_MS),
      })
      .returning();

    // Players who were waiting for a partner now look for the newcomer.
    const matched: { student: Student; player: PlayerRow }[] = [];
    for (const o of others.filter((x) => !x.p.targetId)) {
      const [u] = await tx.update(eventPlayers).set({ targetId: me.id }).where(eq(eventPlayers.id, o.p.id)).returning();
      if (u) matched.push({ student: o.student, player: u });
    }
    return { kind: 'joined', player: player!, matched };
  });
}

/** Old two-step events (created before the game went live-on-create) can still be opened with /startevent. */
export async function startEvent(event: EventRow): Promise<{ ok: true } | { error: string }> {
  if (event.status !== 'open') return { error: 'This event is already live.' };
  await db.update(events).set({ status: 'live', startedAt: new Date() }).where(eq(events.id, event.id));
  return { ok: true };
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
      waiting: sql<number>`count(*) filter (where ${eventPlayers.targetId} is null)::int`,
    })
    .from(eventPlayers)
    .innerJoin(students, eq(students.id, eventPlayers.studentId))
    .where(eq(eventPlayers.eventId, event.id))
    .groupBy(students.gender);
  return rows;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const stageBar = (done: number) => '🟩'.repeat(done) + '⬜'.repeat(Math.max(0, STAGES - done));

export function puzzleText(event: EventRow, p: PlayerRow): string {
  const z = p.puzzles[p.stage]!;
  const tries = z.tries ?? 0;
  return (
    `<b>${esc(event.name)}</b>\n${stageBar(p.stage)}  Stage ${p.stage + 1} of ${STAGES} · ${z.title}\n` +
    `Wrong tries on this stage: ${tries}${z.hinted ? ' · 💡 hint used' : ''}\n\n${z.prompt}\n\n` +
    `Send your answer as a message. You can try as many times as you like.`
  );
}

/** Gives the hint for the current stage (free, but it is counted and shown at the end). */
export async function takeHint(me: Student): Promise<{ text: string; stage: number } | null> {
  const event = await currentEvent();
  if (!event) return null;
  const p = await getPlayer(event.id, me.id);
  if (!p || p.finishedAt) return null;
  const z = p.puzzles[p.stage];
  if (!z?.hint) return null;
  if (!z.hinted) {
    const puzzles = p.puzzles.map((x, i) => (i === p.stage ? { ...x, hinted: true } : x));
    await db.update(eventPlayers).set({ puzzles }).where(eq(eventPlayers.id, p.id));
  }
  return { text: z.hint, stage: p.stage + 1 };
}

/** Totals for the finish screen. */
export function gameStats(p: PlayerRow) {
  return {
    seconds: Math.max(0, Math.round(((p.finishedAt ?? new Date()).getTime() - p.joinedAt.getTime()) / 1000)),
    wrong: p.puzzles.reduce((n, z) => n + (z.tries ?? 0), 0),
    hints: p.puzzles.filter((z) => z.hinted).length,
  };
}

export const formatDuration = (sec: number) => (sec >= 3600 ? `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m` : `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, '0')}s`);

/** Fastest finishers. THE GENDER RULE: only players of the viewer's own gender are listed. */
export async function eventBoard(me: Student, event: EventRow, limit = 10) {
  const rows = await db
    .select({ name: students.fullName, studentId: students.id, p: eventPlayers })
    .from(eventPlayers)
    .innerJoin(students, eq(students.id, eventPlayers.studentId))
    .where(and(eq(eventPlayers.eventId, event.id), isNotNull(eventPlayers.finishedAt), visibleGroup(me)))
    .orderBy(asc(sql`${eventPlayers.finishedAt} - ${eventPlayers.joinedAt}`))
    .limit(limit);
  return rows.map((r, i) => ({ rank: i + 1, name: r.name, mine: r.studentId === me.id, ...gameStats(r.p) }));
}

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
  | { kind: 'expired' }
  | { kind: 'slow' }
  | { kind: 'wrong'; tries: number }
  | { kind: 'next'; player: PlayerRow }
  | { kind: 'done'; player: PlayerRow };

export async function submitAnswer(me: Student, text: string): Promise<SubmitResult> {
  const event = await currentEvent();
  if (!event || event.status !== 'live') return { kind: 'none' };
  const p = await getPlayer(event.id, me.id);
  const now = Date.now();
  if (!p || p.finishedAt) return { kind: 'none' };
  if (!p.awaitingUntil || p.awaitingUntil.getTime() < now) return { kind: 'expired' };
  if (p.lastTryAt && now - p.lastTryAt.getTime() < TRY_COOLDOWN_MS) return { kind: 'slow' };

  const z = p.puzzles[p.stage];
  if (!z) return { kind: 'none' };
  if (!isCorrect(text, z.answer)) {
    const tries = (z.tries ?? 0) + 1;
    const puzzles = p.puzzles.map((x, i) => (i === p.stage ? { ...x, tries } : x));
    await db
      .update(eventPlayers)
      .set({ lastTryAt: new Date(now), puzzles, awaitingUntil: new Date(now + ANSWER_WINDOW_MS) })
      .where(eq(eventPlayers.id, p.id));
    return { kind: 'wrong', tries };
  }

  const stage = p.stage + 1;
  const done = stage >= STAGES;
  const [u] = await db
    .update(eventPlayers)
    .set(done ? { stage, lastTryAt: new Date(now), finishedAt: new Date(now), awaitingUntil: null } : { stage, lastTryAt: new Date(now), awaitingUntil: new Date(now + ANSWER_WINDOW_MS) })
    .where(and(eq(eventPlayers.id, p.id), eq(eventPlayers.stage, p.stage))) // a double tap cannot skip a stage
    .returning();
  if (!u) return { kind: 'slow' };
  return done ? { kind: 'done', player: u } : { kind: 'next', player: u };
}
