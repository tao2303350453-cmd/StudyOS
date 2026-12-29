import Dexie from "dexie";
import {
  migrate,
  addMissingClozes,
  packSchema,
  setSchema,
  stateSchema,
  type State,
} from "./model";
import { finish } from "./engine";
const decks = Object.values(
  import.meta.glob("../content/english/vocabulary/sets/*.json", {
    eager: true,
    import: "default",
  }),
).map((v) => setSchema.parse(v));
const packs = Object.values(
  import.meta.glob(
    ["../content/**/*.json", "!../content/english/vocabulary/sets/*.json"],
    { eager: true, import: "default" },
  ),
).map((v) => packSchema.parse(v));
export const published = packSchema.parse({
  version: 1,
  questions: packs.flatMap((p) => p.questions),
  materials: packs.flatMap((p) => p.materials),
});
export const all = (s: State) => ({
  questions: [...published.questions, ...s.questions],
  materials: [...published.materials, ...s.materials],
});
const db = new Dexie("studyos:" + new URL(".", location.href).pathname);
db.version(1).stores({ local: "", files: "" });
const table = db.table("local"),
  files = db.table("files");
export async function putFile(file: File, id: string) {
  await files.put(file, id);
}
export async function getFile(id: string) {
  return (await files.get(id)) as File;
}
export async function backup(state: State) {
  const attachments: Record<string, string> = {};
  const filenames: Record<string, string> = {};
  for (const m of state.materials.filter((m) => m.url === "local")) {
    const file = await getFile(m.id);
    if (!file) throw Error("缺少附件 " + m.title);
    filenames[m.id] = file.name;
    attachments[m.id] = await new Promise<string>((resolve, reject) => {
      const f = new FileReader();
      f.onload = () => resolve(String(f.result));
      f.onerror = reject;
      f.readAsDataURL(file);
    });
  }
  return { ...state, attachments, filenames };
}
export async function restoreFiles(
  state: State,
  attachments: Record<string, string>,
  filenames: Record<string, string> = {},
) {
  const pairs = await Promise.all(
    state.materials
      .filter((m) => m.url === "local")
      .map(async (m) => {
        const url = attachments?.[m.id];
        if (!url?.startsWith("data:")) throw Error("备份缺少附件");
        const blob = await (await fetch(url)).blob();
        const name = filenames[m.id] || m.title;
        if (await files.get(m.id)) m.id = crypto.randomUUID();
        return [new File([blob], name, { type: blob.type }), m.id] as const;
      }),
  );
  for (const [file, id] of pairs) await putFile(file, id);
}
// IndexedDB can abort an in-flight transaction when a tab reloads.
// Journal only pending changes on pagehide. Never replay over another tab.
const journalKey = db.name + ":unflushed";
const writer = crypto.randomUUID();
let committed = 0;
let pending: State | undefined;
addEventListener("pagehide", () => {
  if (!pending || blocked || pending.revision <= committed) return;
  try {
    sessionStorage.setItem(
      journalKey,
      JSON.stringify({ writer, committed, state: pending }),
    );
  } catch {
    /* Storage may be full or unavailable. IndexedDB remains primary. */
  }
});
async function readState() {
  let raw = await table.get("state");
  let text: string | null;
  try {
    text = sessionStorage.getItem(journalKey);
  } catch {
    return raw;
  }
  if (!text) return raw;
  const draft = JSON.parse(text);
  const restored = stateSchema.parse(draft.state);
  raw = await db.transaction("rw", table, async () => {
    const current = await table.get("state");
    const revision = current?.revision ?? 0;
    if (
      restored.revision <= revision ||
      (revision !== draft.committed && current?.writer !== draft.writer)
    )
      return current;
    await table.put({ ...restored, writer }, "state");
    return restored;
  });
  sessionStorage.removeItem(journalKey);
  return raw;
}
export async function load() {
  const raw = await readState();
  committed = raw?.revision ?? 0;
  const s = raw
    ? migrate(raw)
    : stateSchema.parse({
        version: 1,
        decks: [],
        runs: [],
        current: "",
        favorites: [],
      });
  return includePublished(s);
}
export function includePublished(s: State) {
  for (const d of decks) {
    const local = s.decks.find((x) => x.id === d.id);
    if (local) addMissingClozes(local, d);
    if (!local && !s.removed.includes(d.id)) s.decks.push(d);
    else if (local && local.revision < d.revision && !local.archived) {
      const extra = d.words.filter(
        (w) => !local.words.some((x) => x.id === w.id),
      );
      if (
        setSchema.safeParse({ ...local, words: local.words.concat(extra) })
          .success
      ) {
        local.words.push(...extra);
        local.revision = d.revision;
      }
    }
  }
  s.current ||= s.decks.find((d) => !d.archived)?.id || "";
  return s;
}
let queue = Promise.resolve();
let blocked = false;
export function save(s: State, onerror: (msg: string) => void) {
  const revision = s.revision;
  pending = s;
  queue = queue
    .then(() =>
      db.transaction("rw", table, async () => {
        if (blocked) return;
        if (((await table.get("state"))?.revision ?? 0) !== revision - 1)
          throw Error("其他标签页已保存新进度。请先导出当前备份，再刷新此页。");
        await table.put({ ...s, writer }, "state");
      }),
    )
    .then(() => {
      if (!blocked) committed = revision;
    })
    .catch((e) => {
      blocked = true;
      onerror(String(e));
    });
}
export function expire(s: State, now: number) {
  for (const r of s.runs)
    if (!r.end && r.exam) {
      const limit = r.minutes * 60;
      r.seconds = Math.max(0, Math.floor((now - r.start) / 1000));
      if (limit && r.seconds >= limit) {
        r.seconds = limit;
        finish(r, r.start + limit * 1000);
      }
    }
}
