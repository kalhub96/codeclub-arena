import { InlineKeyboard, type Bot } from 'grammy';
import type { Ctx } from './bot.js';
import { isAdmin } from './services/admins.js';
import {
  createEvent,
  currentEvent,
  endEvent,
  foundText,
  eventStats,
  getPlayer,
  join,
  openAnswerWindow,
  puzzleText,
  revealTarget,
  setMeetNote,
  startEvent,
  submitAnswer,
  type EventRow,
  type PlayerRow,
} from './services/events.js';
import { MENU } from './menu.js';
import { esc } from './util.js';
import type { Student } from './db/schema.js';

const H = { parse_mode: 'HTML' as const };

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
      `✅ Event "${r.event.name}" is open for joining.\n\n• Set where and when to meet: /eventnote <text>\n• Tell the club to send /event to this bot and tap Join\n• When enough people joined: /startevent\n• Check numbers any time: /eventstats`,
    );
  });

  bot.command('eventnote', async (ctx) => {
    if (!(await guard(ctx))) return;
    const note = ctx.match.trim();
    if (!note) return ctx.reply('Usage: /eventnote <where and when to meet>\nExample: /eventnote Cafeteria, 4:00 PM');
    const e = await setMeetNote(note);
    return ctx.reply(e ? `📍 Meet-up note saved: ${note}` : 'No event running. Create one with /newevent.');
  });

  bot.command('startevent', async (ctx) => {
    if (!(await guard(ctx))) return;
    const e = await currentEvent();
    if (!e) return ctx.reply('No event running. Create one with /newevent.');
    const r = await startEvent(e);
    if ('error' in r) return ctx.reply(r.error);
    return ctx.reply(
      `🚀 "${e.name}" is live.\nPaired: ${r.matched.male} men, ${r.matched.female} women (each only with their own gender).\nAlone in their group, no partner: ${r.alone}.\n\nTell the club to send /event to the bot to start their puzzle. Joining is now closed.`,
    );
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
      return `${label}: joined ${r?.joined ?? 0}, paired ${r?.paired ?? 0}, finished ${r?.finished ?? 0}`;
    };
    return ctx.reply(`Event "${e.name}" (${e.status})\n${line('male', 'Men')}\n${line('female', 'Women')}${e.meetNote ? `\n📍 ${e.meetNote}` : ''}`);
  });
}

const revealText = (name: string, batch: number, note: string) =>
  `🎉 <b>You cracked it!</b>\n\nYour person is <b>${esc(name)}</b> (batch ${batch} E.C.).\n${note ? `📍 ${esc(note)}\n` : ''}\nGo and find them. Say hi! 👋`;

async function showReveal(ctx: Ctx, me: Student, event: EventRow, p: PlayerRow) {
  const t = await revealTarget(me, p);
  if (!t) return ctx.reply('That person is no longer available. Ask an admin.');
  return ctx.reply(revealText(t.name, t.batchYear, event.meetNote), H);
}

/** Student side. Registered after the "must be an active student" gate. */
export function registerEventPlay(bot: Bot<Ctx>) {
  async function openEvent(ctx: Ctx) {
    const me = ctx.student!;
    const e = await currentEvent();
    if (!e) return ctx.reply('No event right now. Watch the club announcements!');
    const p = await getPlayer(e.id, me.id);

    if (e.status === 'open') {
      if (p) return ctx.reply(`✅ You are in "${e.name}". Wait for the admin to start it, then send /event again.`);
      return ctx.reply(
        `🎯 <b>${esc(e.name)}</b>\n\nA hidden person from the club is waiting for you. Solve the puzzles for your course to learn who they are, then go and meet them.\n\n` +
          `You will only be paired with someone of your own gender. If you join, the person who solves their puzzle will see your name and batch.`,
        { ...H, reply_markup: new InlineKeyboard().text('Join the event', `ev:j:${e.id}`) },
      );
    }
    // live
    if (!p) return ctx.reply(`"${e.name}" has already started. Joining is closed. Next time!`);
    if (!p.targetId) return ctx.reply('Sorry, nobody else of your group joined, so there is no partner for you this time.');
    if (p.finishedAt) return showReveal(ctx, me, e, p);
    await openAnswerWindow(p.id);
    return ctx.reply(puzzleText(e, p), H);
  }

  bot.command('event', openEvent);
  bot.hears(MENU.event, openEvent); // the "🎯 Event game" button under the chat box

  bot.callbackQuery(/^ev:j:(\d+)$/, async (ctx) => {
    const me = ctx.student!;
    const e = await currentEvent();
    if (!e || e.id !== Number(ctx.match[1])) return ctx.answerCallbackQuery({ text: 'This event is over.' });
    const r = await join(me, e);
    const msg: Record<string, string> = {
      joined: "You're in! Wait for the admin to start, then send /event.",
      already: "You've already joined.",
      closed: 'Joining is closed.',
      no_context: 'Choose your course first with /context, then tap Join again.',
      inactive: 'Your account is not active yet.',
    };
    await ctx.answerCallbackQuery({ text: msg[r]! });
    if (r === 'joined') await ctx.editMessageText(`✅ You joined "${e.name}". Wait for the admin to start it, then send /event.`).catch(() => {});
  });
}

/** Must be registered LAST so commands and menu buttons win over a plain-text answer. */
export function registerEventAnswers(bot: Bot<Ctx>) {
  bot.on('message:text', async (ctx, next) => {
    const me = ctx.student;
    if (!me || me.status !== 'active' || ctx.message.text.startsWith('/')) return next();
    const r = await submitAnswer(me, ctx.message.text);
    if (r.kind === 'none') return next();
    if (r.kind === 'slow') return ctx.reply('Slow down a little, then try again.');
    if (r.kind === 'wrong') return ctx.reply('❌ Not yet. Read it again and try once more.');
    const e = (await currentEvent())!;
    if (r.kind === 'next') {
      await ctx.reply('✅ Correct! Next stage:');
      return ctx.reply(puzzleText(e, r.player), H);
    }
    await showReveal(ctx, me, e, r.player);
    // Tell the hidden person that someone is looking for them (never who).
    const t = await revealTarget(me, r.player);
    if (t) {
      void ctx.api
        .sendMessage(t.telegramId, foundText(e))
        .catch(() => {});
    }
  });
}
