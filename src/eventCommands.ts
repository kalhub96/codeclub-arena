import { InlineKeyboard, type Bot } from 'grammy';
import type { Ctx } from './bot.js';
import { isAdmin } from './services/admins.js';
import {
  createEvent,
  currentEvent,
  endEvent,
  eventBoard,
  eventStats,
  formatDuration,
  gameStats,
  getPlayer,
  join,
  openAnswerWindow,
  puzzleText,
  revealTarget,
  setMeetNote,
  stageBar,
  startEvent,
  submitAnswer,
  takeHint,
  trackOf,
  type EventRow,
  type PlayerRow,
} from './services/events.js';
import { esc } from './util.js';
import { introFor } from './services/eventPuzzles.js';
import { MENU } from './menu.js';
import { db } from './db/client.js';
import { students } from './db/schema.js';
import { eq } from 'drizzle-orm';
import type { Student } from './db/schema.js';

const H = { parse_mode: 'HTML' as const };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const joinKb = (eventId: number) => new InlineKeyboard().text('🎮 Join and play now', `ev:j:${eventId}`);
const playKb = () => new InlineKeyboard().text('💡 Hint', 'ev:h').text('🏆 Board', 'ev:b').row().text('🔄 Show puzzle again', 'ev:p');

const joinPitch = (name: string) =>
  `🎯 <b>${esc(name)}</b> is LIVE\n\nA hidden person from the club is waiting for you. Solve 3 puzzles made for your course to reveal their name, then go and meet them.\n\n` +
  `You are only ever paired with someone of your own gender. If you join, the person who solves their puzzle will see your name and batch.`;

/** Admin side: works even for owners who never signed up as students. */
export function registerEventAdmin(bot: Bot<Ctx>) {
  const guard = async (ctx: Ctx) => !!ctx.from && (await isAdmin(ctx.from.id));

  bot.command('newevent', async (ctx) => {
    if (!(await guard(ctx))) return;
    const name = ctx.match.trim();
    if (name.length < 3) return ctx.reply('Usage: /newevent <name>\nExample: /newevent Friday Code Hunt');
    const r = await createEvent(name, ctx.from!.id);
    if ('error' in r) return ctx.reply(r.error);
    return ctx.reply(
      `🚀 "${r.event.name}" is LIVE right now. Players start the moment they join.\n\n• Set where and when to meet: /eventnote <text>\n• Send the invite to every active student: /eventannounce\n• Watch numbers: /eventstats\n• Finish it: /endevent`,
    );
  });

  bot.command('eventnote', async (ctx) => {
    if (!(await guard(ctx))) return;
    const note = ctx.match.trim();
    if (!note) return ctx.reply('Usage: /eventnote <where and when to meet>\nExample: /eventnote Cafeteria, 4:00 PM');
    const e = await setMeetNote(note);
    return ctx.reply(e ? `📍 Meet-up note saved: ${note}` : 'No event running. Create one with /newevent.');
  });

  // Kept for events created by the older two-step flow.
  bot.command('startevent', async (ctx) => {
    if (!(await guard(ctx))) return;
    const e = await currentEvent();
    if (!e) return ctx.reply('No event running. Create one with /newevent.');
    const r = await startEvent(e);
    return ctx.reply('error' in r ? 'Events go live as soon as you create them with /newevent. Nothing to start.' : `🚀 "${e.name}" is live.`);
  });

  bot.command('eventannounce', async (ctx) => {
    if (!(await guard(ctx))) return;
    const e = await currentEvent();
    if (!e) return ctx.reply('No event running. Create one with /newevent.');
    const people = await db.select({ telegramId: students.telegramId }).from(students).where(eq(students.status, 'active'));
    await ctx.reply(`📣 Sending the invite to ${people.length} active students…`);
    let sent = 0;
    for (const p of people) {
      try {
        await ctx.api.sendMessage(p.telegramId, joinPitch(e.name) + (e.meetNote ? `\n\n📍 ${esc(e.meetNote)}` : ''), { ...H, reply_markup: joinKb(e.id) });
        sent++;
      } catch {
        // blocked the bot or deleted the chat: skip
      }
      await sleep(60); // stays under Telegram's ~30 messages per second
    }
    return ctx.reply(`📣 Delivered to ${sent} of ${people.length}.`);
  });

  bot.command('endevent', async (ctx) => {
    if (!(await guard(ctx))) return;
    const e = await endEvent();
    return ctx.reply(e ? `🏁 "${e.name}" is finished.` : 'No event running.');
  });

  bot.command('eventstats', async (ctx) => {
    if (!(await guard(ctx))) return;
    const e = await currentEvent();
    if (!e) return ctx.reply('No event running.');
    const rows = await eventStats(e);
    const line = (g: 'male' | 'female', label: string) => {
      const r = rows.find((x) => x.gender === g);
      return `${label}: joined ${r?.joined ?? 0}, paired ${r?.paired ?? 0}, waiting for a partner ${r?.waiting ?? 0}, finished ${r?.finished ?? 0}`;
    };
    return ctx.reply(`Event "${e.name}" (${e.status})\n${line('male', 'Men')}\n${line('female', 'Women')}${e.meetNote ? `\n📍 ${e.meetNote}` : ''}`);
  });
}

const revealText = (name: string, batch: number, note: string) =>
  `Your person is <b>${esc(name)}</b> (batch ${batch} E.C.).\n${note ? `📍 ${esc(note)}\n` : ''}\nGo and find them. Say hi! 👋`;

/** Finish screen: stats, then the reveal (or a wait message if nobody of the same gender joined yet). */
async function showFinish(ctx: Ctx, me: Student, event: EventRow, p: PlayerRow) {
  const st = gameStats(p);
  const stats = `${stageBar(3)}\n⏱ ${formatDuration(st.seconds)} · ❌ ${st.wrong} wrong ${st.wrong === 1 ? 'try' : 'tries'} · 💡 ${st.hints} ${st.hints === 1 ? 'hint' : 'hints'}`;
  if (!p.targetId) {
    return ctx.reply(`🎉 <b>Vault open!</b>\n${stats}\n\nBut nobody else of your group has joined yet, so your hidden person is not here yet. I will message you the moment they join.`, H);
  }
  const t = await revealTarget(me, p);
  if (!t) return ctx.reply(`🎉 <b>You cracked it!</b>\n${stats}\n\nThat person is no longer available. Ask an admin.`, H);
  return ctx.reply(`🎉 <b>You cracked it!</b>\n${stats}\n\n${revealText(t.name, t.batchYear, event.meetNote)}`, { ...H, reply_markup: new InlineKeyboard().text('🏆 Board', 'ev:b') });
}

async function sendPuzzle(ctx: Ctx, event: EventRow, p: PlayerRow) {
  await openAnswerWindow(p.id);
  return ctx.reply(puzzleText(event, p), { ...H, reply_markup: playKb() });
}

/** Student side. Registered after the "must be an active student" gate. */
export function registerEventPlay(bot: Bot<Ctx>) {
  async function openEvent(ctx: Ctx) {
    const me = ctx.student!;
    const e = await currentEvent();
    if (!e) return ctx.reply('No event right now. Watch the club announcements!');
    const p = await getPlayer(e.id, me.id);
    if (!p) return ctx.reply(joinPitch(e.name), { ...H, reply_markup: joinKb(e.id) });
    if (p.finishedAt) return showFinish(ctx, me, e, p);
    return sendPuzzle(ctx, e, p);
  }

  bot.command('event', openEvent);
  bot.hears(MENU.event, openEvent);

  bot.callbackQuery(/^ev:j:(\d+)$/, async (ctx) => {
    const me = ctx.student!;
    const e = await currentEvent();
    if (!e || e.id !== Number(ctx.match[1])) return ctx.answerCallbackQuery({ text: 'This event is over.' });
    const r = await join(me, e);
    const msg: Record<string, string> = {
      joined: "You're in! Good luck 🍀",
      already: 'You are already playing. Send /event to see your puzzle.',
      closed: 'This event is over.',
      no_context: 'Choose your course first with /context, then tap Join again.',
      inactive: 'Your account is not active yet.',
    };
    await ctx.answerCallbackQuery({ text: msg[r.kind]! });
    if (r.kind !== 'joined') return;

    await ctx.editMessageText(`✅ You joined "${e.name}".`).catch(() => {});
    const track = await trackOf(me);
    await ctx.reply(introFor(track?.name ?? ''), H);
    await sendPuzzle(ctx, e, r.player);

    // Same-gender players who were already done but had nobody to find: now they do.
    for (const m of r.matched) {
      if (!m.player.finishedAt) continue;
      const t = await revealTarget(m.student, m.player);
      if (t) {
        void ctx.api
          .sendMessage(m.student.telegramId, `🎉 <b>Your hidden person has arrived!</b>\n\n${revealText(t.name, t.batchYear, e.meetNote)}`, H)
          .catch(() => {});
      }
    }
  });

  async function activePlayer(ctx: Ctx) {
    const e = await currentEvent();
    const p = e ? await getPlayer(e.id, ctx.student!.id) : null;
    return { e, p };
  }

  bot.callbackQuery('ev:h', async (ctx) => {
    const h = await takeHint(ctx.student!);
    if (!h) return ctx.answerCallbackQuery({ text: 'No hint available right now.' });
    await ctx.answerCallbackQuery();
    return ctx.reply(`💡 <b>Hint for stage ${h.stage}</b>\n${esc(h.text)}`, H);
  });

  bot.callbackQuery('ev:p', async (ctx) => {
    const { e, p } = await activePlayer(ctx);
    if (!e || !p || p.finishedAt) return ctx.answerCallbackQuery({ text: 'Nothing to show.' });
    await ctx.answerCallbackQuery();
    return sendPuzzle(ctx, e, p);
  });

  bot.callbackQuery('ev:b', async (ctx) => {
    const { e } = await activePlayer(ctx);
    if (!e) return ctx.answerCallbackQuery({ text: 'No event right now.' });
    const rows = await eventBoard(ctx.student!, e);
    await ctx.answerCallbackQuery();
    if (!rows.length) return ctx.reply('🏆 Nobody has finished yet. Be the first!');
    const lines = rows.map((r) => `${r.rank}. ${esc(r.name)}${r.mine ? ' (you)' : ''} · ${formatDuration(r.seconds)} · 💡${r.hints}`);
    return ctx.reply(`🏆 <b>Fastest solvers</b> (your group)\n${lines.join('\n')}`, H);
  });
}

/** Must be registered LAST so commands and menu buttons win over a plain-text answer. */
export function registerEventAnswers(bot: Bot<Ctx>) {
  bot.on('message:text', async (ctx, next) => {
    const me = ctx.student;
    if (!me || me.status !== 'active' || ctx.message.text.startsWith('/')) return next();
    const r = await submitAnswer(me, ctx.message.text);
    if (r.kind === 'none') return next();
    if (r.kind === 'expired') return ctx.reply('⏰ Your puzzle session timed out. Send /event to continue where you stopped.');
    if (r.kind === 'slow') return ctx.reply('Slow down a little, then try again.');
    if (r.kind === 'wrong') {
      return ctx.reply(`❌ Not yet (${r.tries} wrong ${r.tries === 1 ? 'try' : 'tries'} on this stage). Read it again and try once more.${r.tries >= 2 ? '\nStuck? Tap 💡 Hint on the puzzle message, or send /event.' : ''}`);
    }
    const e = (await currentEvent())!;
    if (r.kind === 'next') {
      await ctx.reply(`✅ Correct! ${stageBar(r.player.stage)}\nNext stage:`);
      return sendPuzzle(ctx, e, r.player);
    }
    await showFinish(ctx, me, e, r.player);
    // Tell the hidden person that someone is looking for them (never who).
    if (r.player.targetId) {
      const t = await revealTarget(me, r.player);
      if (t) {
        void ctx.api
          .sendMessage(t.telegramId, `👀 Someone from the club solved the puzzle and is looking for you${e.meetNote ? ` (${e.meetNote})` : ''}. Say hi when they find you!`)
          .catch(() => {});
      }
    }
  });
}
