import { z } from "zod";
export const subjects = {
  chinese: "语文",
  english: "英语",
  computer: "电脑",
  iot: "物联网",
};
export type Subject = keyof typeof subjects;
export const ids = Object.keys(subjects) as Subject[];
export const areas = {
  chinese:
    "现代文阅读 古诗词 文言文 文学常识 戏剧 文言实词 文言虚词 词类活用 古今异义 特殊句式 背诵默写".split(
      " ",
    ),
  english: [
    "Word Formation",
    "Grammar",
    "Reading Comprehension",
    "Cloze Test",
    "Writing",
  ],
  computer:
    "Python C/C++ 数据结构 算法 机器学习 深度学习 人工智能 程序阅读 程序填空 代码选择题 计算题 理论知识".split(
      " ",
    ),
  iot: "按章节复习 理论知识 传感器 通信技术 程序阅读 程序填空 代码选择题".split(
    " ",
  ),
};
export const kinds = [
  "单选题",
  "多选题",
  "判断题",
  "填空题",
  "程序填空题",
  "代码选择题",
  "简答题",
  "计算题",
  "阅读理解题",
  "完形填空题",
  "默写题",
  "综合题",
] as const;
export const modes = [
  "英文写中文",
  "英文选中文",
  "中文选英文",
  "中文写英文",
  "单词卡片",
  "混合考试",
  "语境选词",
] as const;
export type Mode = (typeof modes)[number];
export const levels = ["不认识", "模糊记得", "认识", "已掌握"];
export const types = [
  "章节",
  "考试范围",
  "知识点笔记",
  "学习资料",
  "课堂 PPT",
  "老师原题",
  "模拟试卷",
] as const;
const str = z.string(),
  text = str.trim().min(1),
  id = text
    .regex(/^[a-zA-Z0-9_-]+$/)
    .refine((i) => !Object.hasOwn(Object.prototype, i)),
  strings = z.array(text).default([]),
  date = z.union([z.iso.date(), z.literal("")]).default("");
const base = { id, source: str.default("") };
export const wordSchema = z.object({
  ...base,
  no: z.number().int().positive(),
  en: text.regex(/[a-z]/i),
  zh: text,
  aliases: strings,
  pos: str.default(""),
  ipa: str.default(""),
  audio: str.default(""),
  other: strings,
  example: str.default(""),
  cloze: z
    .object({
      stem: text.refine(
        (s) => s.split("_____").length === 2 && !/_{6}/.test(s),
        "请用五个下划线标记唯一空格",
      ),
      distractors: z.array(text).length(3),
      analysis: text,
    })
    .optional(),
  hint: str.default(""),
  forms: strings,
  lemma: str.default(""),
  reviewed: z.boolean().default(false),
});
export type Word = z.infer<typeof wordSchema>;
export function unique<T>(a: T[]) {
  return new Set(a).size === a.length;
}
export const setSchema = z
  .object({
    version: z.literal(1),
    id,
    name: text,
    daily: z.number().int().positive().optional(),
    exam: str.default(""),
    date,
    created: z.iso.date(),
    archived: z.boolean().default(false),
    words: z.array(wordSchema).min(1),
    revision: z.number().int().positive().default(1),
  })
  .refine(
    (s) =>
      unique(s.words.map((w) => w.id)) &&
      unique(s.words.map((w) => w.no)) &&
      unique(s.words.map((w) => w.en.toLowerCase())),
    { message: "词条 ID、编号或英文重复" },
  )
  .superRefine((d, ctx) => {
    const pool = new Set(d.words.map((w) => w.en));
    d.words.forEach((w, i) => {
      if (
        w.cloze &&
        (!unique([w.en, ...w.cloze.distractors]) ||
          w.cloze.distractors.some((x) => !pool.has(x)))
      )
        ctx.addIssue({
          code: "custom",
          path: ["words", i, "cloze"],
          message: "干扰项必须为同库的三个不同英文词条，且不能包含答案",
        });
    });
  });
export type Deck = z.infer<typeof setSchema>;
export function supportsCloze(d: Deck) {
  return d.words.length > 0 && d.words.every((w) => !!w.cloze);
}
export function addMissingClozes(local: Deck, incoming: Deck) {
  if (local.id !== incoming.id) return;
  const additions = new Map(incoming.words.map((w) => [w.id, w]));
  const available = new Set(local.words.map((w) => w.en));
  for (const w of local.words) {
    const match = additions.get(w.id);
    if (
      !w.cloze &&
      match?.no === w.no &&
      match.en === w.en &&
      match.cloze?.distractors.every((o) => available.has(o))
    )
      w.cloze = match.cloze;
  }
}
const common = {
  ...base,
  subject: z.enum(ids),
  chapter: str.default(""),
  topic: str.default(""),
  tags: strings,
  scope: str.default(""),
};
export const qSchema = z
  .object({
    ...common,
    kind: z.enum(kinds),
    stem: text,
    options: strings,
    answers: z.array(text).min(1),
    analysis: str.default(""),
    difficulty: str.default("基础"),
    points: z.number().positive().default(1),
    image: str.default(""),
    formula: str.default(""),
    code: str.default(""),
    language: str.default("python"),
    passage: str.default(""),
    manual: z.boolean().default(false),
  })
  .superRefine((q, c) => {
    if (
      (["判断题", "单选题", "多选题", "代码选择题"].includes(q.kind) &&
        q.options.length < 2) ||
      !unique(q.options) ||
      !unique(q.answers) ||
      (q.options.length && q.answers.some((a) => !q.options.includes(a))) ||
      (q.options.length && q.kind !== "多选题" && q.answers.length !== 1)
    )
      c.addIssue({
        code: "custom",
        message: "题目 " + q.id + " 的选项或答案不合法",
      });
  });
export type Question = z.infer<typeof qSchema>;
export const materialSchema = z.object({
  ...common,
  type: z.enum(types),
  title: text,
  date,
  body: str.default(""),
  url: str.default(""),
  questionIds: strings,
  minutes: z.number().nonnegative().default(0),
});
export type Material = z.infer<typeof materialSchema>;
export const packSchema = z
  .object({
    version: z.literal(1),
    questions: z.array(qSchema).default([]),
    materials: z.array(materialSchema).default([]),
  })
  .refine(
    (p) =>
      unique(
        [...p.questions, ...p.materials].map((x) => x.subject + ":" + x.id),
      ) &&
      p.materials.every(
        (m) =>
          unique(m.questionIds) &&
          m.questionIds.every((i) =>
            p.questions.some((q) => q.subject === m.subject && q.id === i),
          ),
      ),
    { message: "同科 ID 冲突或试卷引用了不存在的题目" },
  );
const item = z.object({
  q: qSchema,
  word: wordSchema.optional(),
  mode: z.enum(modes).optional(),
  input: str.default(""),
  picks: strings,
  mark: z.boolean().default(false),
  flipped: z.boolean().default(false),
  result: z.enum(["对", "错", "待确认", "未答"]).optional(),
  level: z.number().int().min(0).max(3).optional(),
  at: z.number().optional(),
});
export type Item = z.infer<typeof item>;
export const runSchema = z
  .object({
    id,
    name: text,
    subject: z.enum(ids),
    deck: id.optional(),
    items: z.array(item).min(1),
    index: z.number().int().nonnegative(),
    start: z.number(),
    end: z.number().optional(),
    seconds: z.number().nonnegative(),
    exam: z.boolean(),
    reveal: z.boolean(),
    back: z.boolean(),
    minutes: z.number().nonnegative(),
    sensitive: z.boolean(),
  })
  .refine(
    (r) =>
      r.index < r.items.length &&
      unique(r.items.map((i) => i.q.id)) &&
      r.items.every(
        (i) =>
          i.q.subject === r.subject &&
          !!i.word === !!r.deck &&
          (!r.exam || r.end || !i.result),
      ),
  );
export type Run = z.infer<typeof runSchema>;
export const config = z.object({
  auto: z.boolean().default(false),
  delay: z.number().min(0.2).max(15).default(1),
  explain: z.boolean().default(true),
  hint: z.boolean().default(false),
});
export const stateSchema = z
  .object({
    version: z.literal(1),
    decks: z.array(setSchema),
    current: str,
    runs: z.array(runSchema),
    favorites: strings,
    removed: strings,
    materials: z.array(materialSchema).default([]),
    questions: z.array(qSchema).default([]),
    theme: z.enum(["自动", "浅色", "深色"]).default("自动"),
    layout: z.enum(["自动", "桌面", "手机"]).default("自动"),
    settings: z.record(str, config).default({}),
    daily: z.number().int().positive().default(40),
    hidden: strings,
    revision: z.number().int().default(0),
  })
  .refine(
    (s) =>
      unique(s.decks.map((d) => d.id)) &&
      unique(s.runs.map((r) => r.id)) &&
      (!s.current || s.decks.some((d) => d.id === s.current && !d.archived)) &&
      packSchema.safeParse(s).success,
    { message: "重复记录、无效词库或试卷引用" },
  );
export type State = z.infer<typeof stateSchema>;
export const uid = () => crypto.randomUUID();
export const day = (t = Date.now()) => {
  const d = new Date(t);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
export const scopeOf = (r: Run) => (r.deck ? "v:" + r.deck : r.subject);
export const keyOf = (r: Run, i: Item) => scopeOf(r) + ":" + i.q.id;
export const answer = (i: Item) =>
  i.q.options.length ? i.picks.join("、") : i.input;
export function migrate(data: unknown) {
  const old = z
    .object({
      version: z.literal(0),
      sets: z.array(setSchema),
      runs: z.array(runSchema),
      favorites: strings,
    })
    .passthrough()
    .safeParse(data);
  if (old.success)
    return stateSchema.parse({
      ...old.data,
      version: 1,
      decks: old.data.sets,
      current: old.data.sets.find((d) => !d.archived)?.id || "",
    });
  return stateSchema.parse(data);
}
