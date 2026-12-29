import Papa from "papaparse";
import { wordSchema, setSchema, type Word, day, uid } from "./model";
export type Row = Partial<Word>;
function split(s = "") {
  return s
    .split(/[;；、|，,]/)
    .map((x) => x.trim())
    .filter(Boolean);
}
export function parseWords(raw: string): Row[] {
  const data = raw.trim();
  if (!data) return [];
  if (/^[{[]/.test(data)) {
    const obj = JSON.parse(data);
    if (obj.version !== undefined && obj.version !== 1)
      throw Error("不支持的词库版本");
    const rows = Array.isArray(obj) ? obj : obj.words;
    if (!Array.isArray(rows)) throw Error("JSON 需要 words 数组");
    return rows.map((w) => ({
      ...w,
      aliases: typeof w.aliases === "string" ? split(w.aliases) : w.aliases,
    }));
  }
  const clean = data.replace(
    /^(\s*\d+)[.．、)]?[ \t]*\r?\n(?=[ \t]*[a-z])/gim,
    "$1. ",
  );
  const md = /^\|/.test(clean);
  const tsv = clean.includes("\t");
  const csv = clean.includes(",") && !/^\d+[.．、)]\s/.test(clean) && !md;
  if (md || tsv || csv) {
    const table = md
      ? clean
          .split(/\r?\n/)
          .filter((x) => !/^\|?\s*:?-{2}/.test(x))
          .map((l) =>
            l
              .trim()
              .replace(/^\||\|$/g, "")
              .split("|"),
          )
      : Papa.parse<string[]>(clean, {
          delimiter: tsv ? "\t" : ",",
          skipEmptyLines: true,
        }).data;
    return table
      .filter((r) => !/^\s*(编号|序号|no\.?|id|number|#)\s*$/i.test(r[0]))
      .map(([n, en, zh, a, pos]) => ({
        no: Number(n?.replace(/[.．、)]$/, "")),
        en: en?.trim(),
        zh: zh?.trim(),
        aliases: split(a),
        pos: pos?.trim(),
      }));
  }
  return clean
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => {
      const match = l.trim().match(/^(\d+)[.．、):：\s]+\s*(.*)$/);
      const parts = (match?.[2] ?? l).split(/(?=[\u3400-\u9fff])/u);
      const [zh, ...aliases] = split(parts.slice(1).join(""));
      return {
        no: match ? Number(match[1]) : undefined,
        en: parts[0].replace(/[,，:：\s]+$/, "").trim(),
        zh: zh || "",
        aliases,
      };
    });
}
export function checkRows(rows: Row[]) {
  const errors: string[] = [];
  const seen = new Set<string>(),
    nums = new Set<number>();
  if (!rows.length) errors.push("请提供单词");
  rows.forEach((r, i) => {
    const msg = (s: string) => errors.push("第 " + (i + 1) + " 行" + s);
    if (!r.no || !Number.isInteger(r.no) || r.no < 1) msg("编号缺失或异常");
    else if (nums.has(r.no)) msg("编号重复");
    else nums.add(r.no);
    if (
      typeof r.en !== "string" ||
      !/[A-Za-z]/.test(r.en) ||
      /\d|[\u3400-\u9fff]/.test(r.en)
    )
      msg("英文异常");
    else if (seen.has(r.en.trim().toLowerCase())) msg("英文重复");
    else seen.add(r.en.trim().toLowerCase());
    if (!r.zh || typeof r.zh !== "string" || !/[\u3400-\u9fff]/.test(r.zh))
      msg("需填写中文释义");
  });
  return errors;
}
export function makeDeck(rows: Row[], name: string, exam = "", date = "") {
  const errors = checkRows(rows);
  if (errors.length) throw Error(errors[0]);
  return setSchema.parse({
    version: 1,
    id: uid(),
    name,
    exam,
    date,
    created: day(),
    words: rows.map((w) => wordSchema.parse({ ...w, id: w.id || uid() })),
  });
}
