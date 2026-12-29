import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  type Item,
  addMissingClozes,
  supportsCloze,
  setSchema,
  wordSchema,
  migrate,
  modes,
  stateSchema,
  qSchema,
  packSchema,
  kinds,
} from "../src/model";
import db from "../content/english/vocabulary/sets/161-200.json";
import { checkRows, makeDeck, parseWords } from "../src/import";
import {
  createRun,
  events,
  finish,
  grade,
  memory,
  norm,
  review,
  score,
  shuffle,
  vocabItem,
  due,
  questionItem,
} from "../src/engine";
const d = setSchema.parse(db),
  w = d.words[0],
  raw = readFileSync("tests/original.txt", "utf8");
const base = { version: 1, decks: [d], current: d.id, runs: [], favorites: [] };
describe("词库完整性", () => {
  it("保留原始词形及编号", () => {
    expect(d.words).toHaveLength(40);
    expect(d.words.map((x) => x.no)).toEqual(
      Array.from({ length: 40 }, (_, i) => 161 + i),
    );
    expect(d.words.map((x) => x.no + ". " + x.en).join("\n")).toBe(
      raw.trim().replaceAll("\r", ""),
    );
    expect(d.words[5].en).toBe("Atlantic Ocean");
    expect(d.words.every((x) => x.zh && !x.reviewed)).toBeTruthy();
  });
  for (const mode of modes)
    it(mode + " 全量覆盖", () => {
      const positions = new Set<number>();
      for (let j = 0; j < 5; j++) {
        const items = shuffle(d.words).map((x) => vocabItem(d, x, mode));
        expect(new Set(items.map((i) => i.q.id)).size).toBe(40);
        for (const i of items) {
          const q = i.q;
          if (q.options.length) {
            expect(new Set(q.options).size).toBe(4);
            expect(q.options.filter((o) => q.answers.includes(o))).toHaveLength(
              1,
            );
            const correct = [i.word!.zh, ...i.word!.aliases].map(norm);
            const chosen = d.words.filter((x) =>
              q.options.includes(i.mode === "英文选中文" ? x.zh : x.en),
            );
            expect(
              chosen.filter((x) =>
                [x.zh, ...x.aliases].some((y) => correct.includes(norm(y))),
              ),
            ).toHaveLength(1);
            positions.add(q.options.indexOf(q.answers[0]));
            i.picks = q.answers;
          } else i.input = q.answers[0];
          expect(grade(i)).toBe("对");
        }
      }
      if (mode.includes("选") || mode === "混合考试")
        expect(positions.size).toBe(4);
    });
  it("繁体同义、空格标点与未知答案", () => {
    const i = vocabItem(d, w, "英文写中文");
    for (const input of ["儘管", "雖 然！", "尽管。"])
      expect(grade({ ...i, input })).toBe("对");
    expect(grade({ ...i, input: "不是虽然" })).toBe("待确认");
    expect(grade(i)).toBe("未答");
  });
  it("旧词库只补配套题，不覆盖本机改动或跨库复制", () => {
    const old = setSchema.parse({
      ...d,
      words: d.words.map((w) => ({ ...w, cloze: undefined, zh: "本机释义" })),
    });
    expect(supportsCloze(old)).toBe(false);
    addMissingClozes(old, { ...d, id: "different" });
    expect(old.words[0].cloze).toBeUndefined();
    addMissingClozes(old, d);
    expect(supportsCloze(old)).toBe(true);
    expect(old.words[0].zh).toBe("本机释义");
    expect(
      setSchema.safeParse({ ...old, words: old.words.slice(0, 3) }).success,
    ).toBe(false);
  });
  it("语境句唯一，每个答案均为原形态，干扰项仅来自本库", () => {
    expect(new Set(d.words.map((w) => w.cloze!.stem)).size).toBe(40);
    for (const w of d.words) {
      const i = vocabItem(d, w, "语境选词");
      expect(i.q.answers).toEqual([w.en]);
      expect(i.q.stem.toLowerCase()).not.toContain(w.en.toLowerCase());
      for (const o of i.q.options) {
        expect(d.words.some((x) => x.en === o)).toBe(true);
        expect(grade({ ...i, picks: [o] })).toBe(o === w.en ? "对" : "错");
      }
    }
  });
  it("大小写和短语", () => {
    const i = {
      ...vocabItem(d, d.words[5], "中文写英文"),
      input: "atlantic   ocean",
    };
    expect(grade(i, true)).toBe("错");
    expect(grade(i)).toBe("对");
  });
  it("缺失重复和小词库", () => {
    expect(checkRows([w, w, {}]).length).toBeGreaterThan(3);
    expect(() => vocabItem({ ...d, words: [w] }, w, "英文选中文")).toThrow();
    expect(() => wordSchema.parse({ ...w, en: "161" })).toThrow();
  });
  it("分行、表格、Markdown、JSON", () => {
    expect(parseWords(raw.replaceAll(". ", ".\n")).map((x) => x.en)).toEqual(
      d.words.map((x) => x.en),
    );
    for (const text of [
      "|编号|英文|中文|\n|---|---|---|\n|166|Atlantic Ocean|大西洋|",
      "166,Atlantic Ocean,大西洋",
      "166\tAtlantic Ocean\t大西洋",
      "166. Atlantic Ocean 大西洋",
    ])
      expect(parseWords(text)[0]).toMatchObject({
        no: 166,
        en: "Atlantic Ocean",
        zh: "大西洋",
      });
    expect(makeDeck(parseWords(JSON.stringify(d)), d.name).words).toEqual(
      d.words,
    );
  });
  it("复习调度与跨库隔离", () => {
    const other = makeDeck(d.words, "复制");
    const runs = [0, 1, 2, 3].map((j) => {
      const i = vocabItem(d, w, "英文写中文");
      i.input = j ? "虽然" : "xx";
      i.result = j ? "对" : "错";
      i.at = j * 1000;
      return createRun("english", "复习", [i], { deck: d.id });
    });
    const state = stateSchema.parse({ ...base, decks: [d, other], runs });
    const mem = memory(events(state)),
      m = mem["v:" + d.id + ":" + w.id];
    expect(m).toMatchObject({ errors: 1, streak: 3, level: 3 });
    expect(m.interval).toBeGreaterThan(5);
    expect(review(other, mem, "错词")).toHaveLength(0);
    expect(review(d, mem, "错词")).toEqual([w]);
    expect(due(m, "1970-01-04", 10000)).toBeLessThan(m.due);
    state.decks.pop();
    expect(state.decks).toHaveLength(1);
  });
  it("版本迁移与不兼容拒绝", () => {
    expect(
      migrate({ version: 0, sets: [d], runs: [], favorites: [] }).current,
    ).toBe(d.id);
    expect(() => migrate({ ...base, version: 5 })).toThrow();
    expect(() => migrate({ ...base, decks: [d, d] })).toThrow();
  });
});
describe("考试与题库", () => {
  it("考试快照与计分幂等", () => {
    const items: Item[] = d.words.map((x) => vocabItem(d, x, "中文写英文"));
    const r = createRun("english", "考试", items, { exam: true, deck: d.id });
    items[0].input = w.en;
    items[1].input = "bad";
    expect(items.every((i) => !i.result)).toBe(true);
    finish(r, 100);
    finish(r, 200);
    expect(r.end).toBe(100);
    expect(score(items)).toMatchObject({
      earned: 1,
      correct: 1,
      wrong: 1,
      miss: 38,
      total: 40,
    });
  });
  it("12 种题型、主观题和多选集合", () => {
    for (const kind of kinds) {
      const opts = ["判断题", "单选题", "多选题", "代码选择题"].includes(kind);
      const q = qSchema.parse({
        subject: "iot",
        id: "x",
        kind,
        stem: "x",
        options: opts ? ["a", "b", "c"] : [],
        answers: kind === "多选题" ? ["a", "b"] : ["a"],
      });
      const i = questionItem(q);
      i.input = "a";
      i.picks = q.answers.slice().reverse();
      expect(grade(i)).toBe(
        ["简答题", "阅读理解题", "综合题"].includes(kind) ? "待确认" : "对",
      );
      if (kind === "多选题") expect(grade({ ...i, picks: ["a"] })).toBe("错");
      expect(
        packSchema.safeParse({ version: 1, questions: [q, q] }).success,
      ).toBe(false);
    }
  });
});
