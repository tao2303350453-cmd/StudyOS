import { readdirSync, readFileSync } from "node:fs";
import { packSchema, setSchema, unique, ids } from "../src/model";
import { vocabItem } from "../src/engine";
const files = readdirSync("content", { recursive: true, encoding: "utf8" })
  .filter((p) => p.endsWith(".json"))
  .map((p) => p.replaceAll("\\", "/"));
const read = (p: string) => JSON.parse(readFileSync("content/" + p, "utf8"));
const sets = files
  .filter((p) => p.startsWith("english/vocabulary/sets/"))
  .map((p) => setSchema.parse(read(p)));
if (!unique(sets.map((s) => s.id))) throw Error("重复词库 ID");
const packs = files
  .filter((p) => !p.startsWith("english/vocabulary/sets/"))
  .map((p) => {
    const pack = packSchema.parse(read(p));
    if (
      !ids.includes(p.split("/")[0] as (typeof ids)[number]) ||
      [...pack.questions, ...pack.materials].some(
        (m) => !p.startsWith(m.subject + "/"),
      )
    )
      throw Error("路径学科不匹配 " + p);
    return pack;
  });
const result = packSchema.parse({
  version: 1,
  questions: packs.flatMap((p) => p.questions),
  materials: packs.flatMap((p) => p.materials),
});
for (const s of sets) {
  console.log(
    s.id,
    s.words.length,
    "语境题",
    s.words.filter((w) => w.cloze).length,
  );
  for (const w of s.words) if (w.cloze) vocabItem(s, w, "语境选词");
  if (s.words.length >= 4)
    for (const w of s.words) vocabItem(s, w, "英文选中文");
}
console.log(
  "通过",
  sets.length,
  "词库",
  result.questions.length,
  "通用题",
  result.materials.length,
  "资料",
);
