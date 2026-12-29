import { Converter } from "opencc-js/t2cn";
import {
  type Deck,
  type Item,
  type Mode,
  type Run,
  type State,
  type Word,
  answer,
  levels,
  modes,
  qSchema,
  keyOf,
  uid,
  type Question,
  type Subject,
} from "./model";
const simplify = Converter({ from: "tw", to: "cn" });
export const norm = (s: string) =>
  simplify(s.normalize("NFKC").replace(/[\p{P}\s]/gu, "")).toLowerCase();
export const shuffle = <T>(a: T[]) => {
  const b = a.slice();
  for (let n = b.length - 1; n > 0; n--) {
    const i = Math.floor(Math.random() * (n + 1));
    [b[n], b[i]] = [b[i], b[n]];
  }
  return b;
};
const meanings = (w: Word) => [w.zh, ...w.aliases];
const overlap = (w: Word, x: Word) =>
  meanings(w).some((a) => meanings(x).some((b) => norm(a) === norm(b))) ||
  w.en.toLowerCase() === x.en.toLowerCase();
export function vocabItem(deck: Deck, w: Word, mode: Mode): Item {
  if (mode === "混合考试") mode = shuffle(modes.slice(0, 4))[0];
  if (mode === "语境选词") {
    const entry = w.cloze;
    if (
      !entry ||
      !entry.distractors.every((x) => deck.words.some((y) => y.en === x))
    )
      throw Error("请先为当前词库补齐语境题。");
    const q = qSchema.parse({
      id: w.id,
      subject: "english",
      kind: "单选题",
      stem: entry.stem,
      options: shuffle([w.en, ...entry.distractors]),
      answers: [w.en],
      topic: w.en,
      analysis: entry.analysis,
      source: "词库配套语境练习",
    });
    return { ...questionItem(q), word: w, mode };
  }
  const reverse = mode.startsWith("中文");
  const value = (x: Word) => (reverse ? x.en : x.zh);
  const options: string[] = [];
  if (mode.includes("选")) {
    const variants = [w];
    for (const x of shuffle(deck.words)) {
      if (!variants.some((y) => overlap(y, x))) variants.push(x);
      if (variants.length === 4) break;
    }
    if (variants.length < 4)
      throw Error("当前词库中可区分的释义不足四组，请改用填写或卡片模式。");
    options.push(...shuffle(variants.map(value)));
  }
  return {
    word: w,
    mode,
    input: "",
    picks: [],
    mark: false,
    flipped: false,
    q: qSchema.parse({
      id: w.id,
      subject: "english",
      stem: reverse ? w.zh : w.en,
      kind: options.length ? "单选题" : "填空题",
      answers: reverse ? [w.en] : options.length ? [w.zh] : meanings(w),
      analysis: [w.pos, w.example, w.hint].filter(Boolean).join(" · "),
      options,
      source: w.source,
      topic: w.en,
    }),
  };
}
export function questionItem(q: Question): Item {
  return { q, picks: [], input: "", mark: false, flipped: false };
}
export function createRun(
  subject: Subject,
  name: string,
  items: Item[],
  options: Partial<Run> = {},
): Run {
  return {
    subject,
    name,
    items,
    index: 0,
    id: uid(),
    start: Date.now(),
    seconds: 0,
    minutes: 0,
    exam: false,
    reveal: false,
    sensitive: false,
    back: true,
    ...options,
  };
}
export function grade(i: Item, sensitive = false): Item["result"] {
  const { q, input, picks, mode } = i;
  if (!answer(i).trim()) return "未答";
  if (
    q.manual ||
    (!q.options.length && ["简答题", "综合题", "阅读理解题"].includes(q.kind))
  )
    return "待确认";
  if (q.options.length)
    return picks.length === q.answers.length &&
      q.answers.every((a) => picks.includes(a))
      ? "对"
      : "错";
  if (mode === "英文写中文")
    return norm(input) && q.answers.some((a) => norm(a) === norm(input))
      ? "对"
      : "待确认";
  const clean = (s: string) =>
    mode === "中文写英文"
      ? (sensitive ? s : s.toLowerCase()).trim().replace(/\s+/g, " ")
      : s.trim();
  return q.answers.some((a) => clean(a) === clean(input)) ? "对" : "错";
}
export function finish(r: Run, now = Date.now()) {
  if (r.end) return;
  r.end = now;
  for (const i of r.items) {
    if (!i.result) {
      i.result = i.mode === "单词卡片" ? "未答" : grade(i, r.sensitive);
      i.at = now;
    }
  }
}
export const events = (s: State) =>
  s.runs
    .flatMap((r) =>
      r.items
        .filter((i) => i.result)
        .map((i) => ({ i, r, key: keyOf(r, i), at: i.at ?? r.end ?? r.start })),
    )
    .sort((a, b) => a.at - b.at);
export type Event = ReturnType<typeof events>[number];
export const blank = () => ({
  n: 0,
  correct: 0,
  errors: 0,
  streak: 0,
  level: -1,
  due: 0,
  interval: 0,
  ease: 2.5,
  last: 0,
});
const dayMs = 86400000;
export function memory(log: Event[]) {
  const map: Record<string, ReturnType<typeof blank>> = {};
  for (const { key, i, at, r } of log) {
    if (!i.result || i.result === "待确认" || (i.result === "未答" && !r.exam))
      continue;
    const m = (map[key] ??= blank());
    const ok = i.result === "对";
    m.n++;
    m.correct += Number(ok);
    m.errors += Number(!ok);
    m.streak = ok ? m.streak + 1 : 0;
    m.last = at;
    m.level = i.level ?? (ok ? (m.streak >= 3 ? 3 : 2) : 0);
    const quality = [1, 2, 4, 5][m.level];
    m.ease = Math.max(
      1.3,
      m.ease + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02),
    );
    const base = m.streak === 1 ? 1 : m.streak === 2 ? 6 : m.interval * m.ease;
    m.interval = ok
      ? Math.max(
          1,
          Math.round(
            base * (0.5 + (0.5 * m.correct) / m.n) * (m.level === 3 ? 1.2 : 1),
          ),
        )
      : 0;
    m.due = at + (ok ? m.interval * dayMs : m.level === 1 ? 3600000 : 600000);
  }
  return map;
}
export type Memory = ReturnType<typeof memory>;
export function due(
  m: ReturnType<typeof blank> | undefined,
  date: string,
  now = Date.now(),
) {
  if (!m) return 0;
  const cutoff = Date.parse(date + "T20:00:00");
  return cutoff >= now && m.last < cutoff - dayMs
    ? Math.min(m.due, cutoff - dayMs)
    : m.due;
}
export function review(
  deck: Deck,
  mem: Memory,
  filter: string,
  now = Date.now(),
) {
  const get = (w: Word) => mem["v:" + deck.id + ":" + w.id] || blank();
  const rank = (w: Word) => {
    const m = get(w);
    return m.errors * 4 - m.streak + Number(m.n > 0) * 2;
  };
  return deck.words
    .filter((w) => {
      const m = get(w);
      switch (filter) {
        case "错词":
          return m.errors > 0;
        case "到期与新词":
          return due(m, deck.date, now) <= now;
        case "未掌握":
          return m.level < 3;
        case "不认识":
        case "模糊记得":
          return m.level === levels.indexOf(filter);
        default:
          return true;
      }
    })
    .sort((a, b) => (filter === "全部" ? 0 : rank(b) - rank(a)));
}
export const duration = (t: number) =>
  [Math.floor(t / 60), Math.floor(t % 60)]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
export function score(items: Item[]) {
  const count = (s: string) => items.filter((i) => i.result === s).length;
  const total = items.reduce((n, i) => n + i.q.points, 0);
  const earned = items.reduce(
    (n, i) => n + (i.result === "对" ? i.q.points : 0),
    0,
  );
  return {
    total: +total.toFixed(2),
    earned: +earned.toFixed(2),
    correct: count("对"),
    wrong: count("错"),
    pending: count("待确认"),
    miss: count("未答"),
    rate: items.length
      ? Math.round((count("对") / items.length) * 100) + "%"
      : "—",
  };
}
