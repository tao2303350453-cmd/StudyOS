import { useState } from "react";
import {
  ArrowRight,
  Copy,
  Download,
  FilePlus2,
  Pencil,
  Printer,
  Shuffle,
  Star,
} from "lucide-react";
import {
  day,
  levels,
  modes,
  setSchema,
  supportsCloze,
  uid,
  type Deck,
  type Mode,
  type Word,
} from "./model";
import { createRun, review, shuffle, vocabItem, due } from "./engine";
import { checkRows, makeDeck, parseWords, type Row } from "./import";
import {
  Empty,
  Field,
  go,
  Modal,
  saveJson,
  Select,
  Title,
  Toggle,
  useApp,
} from "./ui";
export function startVocab(
  d: Deck,
  mode: Mode,
  words = d.words,
  exam = false,
  minutes = 0,
  back = true,
  points = 1,
  sensitive = false,
) {
  if (!words.length) throw Error("没有符合条件的单词");
  const items = words.map((w) => {
    const i = vocabItem(d, w, mode);
    i.q.points = points;
    return i;
  });
  return createRun(
    "english",
    d.name + " · " + (exam ? "模拟考试 · " + mode : mode),
    items,
    { exam, minutes, back, sensitive, deck: d.id },
  );
}
function ImportDeck({ close }: { close: () => void }) {
  const { edit } = useApp(),
    [input, set] = useState(""),
    [rows, preview] = useState<Row[]>([]),
    [name, nameSet] = useState(""),
    [date, dateSet] = useState(""),
    [exam, examSet] = useState(""),
    [error, fail] = useState("");
  function read(raw: string) {
    set(raw);
    fail("");
    preview([]);
    try {
      const r = parseWords(raw);
      if (!r.length) throw Error("没有找到词条");
      if (raw.trim().startsWith("{")) {
        const o = JSON.parse(raw);
        nameSet(o.name || "");
        dateSet(o.date || "");
        examSet(o.exam || "");
      }
      preview(r);
    } catch {
      fail("解析失败，请检查 JSON、列顺序与文件编码。");
    }
  }
  function submit() {
    try {
      const d = makeDeck(rows, name, exam, date);
      edit((s) => {
        s.decks.push(d);
        s.current = d.id;
      });
      close();
      go("words");
    } catch (e) {
      fail("请检查名称、日期或词条。" + String(e).slice(0, 160));
    }
  }
  const errors = checkRows(rows);
  return (
    <Modal title="新建独立词库" close={close}>
      <small>
        支持编号与英文同行或分行。Excel 可粘贴表格或另存 UTF-8
        CSV。列顺序为编号、英文、中文、同义词（分号分隔）、词性。
      </small>
      <textarea
        rows={4}
        placeholder={"161. although\n162. nonstop"}
        value={input}
        onChange={(e) => {
          set(e.target.value);
          preview([]);
        }}
      />
      <input
        type="file"
        accept=".txt,.csv,.tsv,.md,.json"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) read(await f.text());
        }}
      />
      <button onClick={() => read(input)}>解析预览</button>
      {rows.length > 0 && (
        <>
          <Field label="词库名称" value={name} set={nameSet} />
          <div className="pair">
            <Field label="考试名称" value={exam} set={examSet} />
            <Field type="date" label="考试日期" value={date} set={dateSet} />
          </div>
          <label>
            合并释义文件（按编号和英文匹配）
            <input
              type="file"
              accept=".txt,.csv,.tsv,.md,.json"
              onChange={async (e) => {
                try {
                  const list = parseWords(await e.target.files![0].text());
                  preview(
                    rows.map((w) => ({
                      ...w,
                      ...list.find((x) => x.no === w.no && x.en === w.en),
                    })),
                  );
                } catch {
                  fail("释义文件格式错误");
                }
              }}
            />
          </label>
          <b>预览 {rows.length} 词 · 每次导入新建 ID</b>
          {Math.max(...rows.map((w) => w.no || 0)) -
            Math.min(...rows.map((w) => w.no || 0)) +
            1 !==
            rows.length && <small>编号不连续，请核对是否漏行。</small>}
          <div className="stack preview">
            {rows.map((w, j) => {
              const change = (v: Row) =>
                preview(rows.map((x, k) => (k === j ? { ...x, ...v } : x)));
              return (
                <div className="importline" key={j}>
                  <input
                    aria-label="编号"
                    type="number"
                    value={w.no || ""}
                    onChange={(e) => change({ no: +e.target.value })}
                  />
                  <input
                    aria-label="英文"
                    value={w.en || ""}
                    onChange={(e) => change({ en: e.target.value })}
                  />
                  <input
                    aria-label="核心释义"
                    value={w.zh || ""}
                    onChange={(e) =>
                      change({ zh: e.target.value, reviewed: false })
                    }
                  />
                </div>
              );
            })}
          </div>
          {!!errors.length && (
            <small className="danger">{errors.slice(0, 4).join("，")}</small>
          )}
          <button
            disabled={!!errors.length || !name.trim()}
            className="primary"
            onClick={submit}
          >
            确认建立词库
          </button>
        </>
      )}
      {error && <p className="danger">{error}</p>}
    </Modal>
  );
}
function EditDeck({ d, close }: { d: Deck; close: () => void }) {
  const { edit } = useApp(),
    [copy, set] = useState(d);
  function update() {
    edit((s) => {
      s.decks[s.decks.findIndex((v) => v.id === d.id)] = setSchema.parse(copy);
    });
    close();
  }
  function remove(del: boolean) {
    if (
      del &&
      !confirm(
        "确认删除「" +
          d.name +
          "」？已有答题快照保留，无法继续用原库练习。建议先导出或归档。",
      )
    )
      return;
    edit((s) => {
      if (del) {
        s.removed.push(d.id);
        s.decks = s.decks.filter((x) => x.id !== d.id);
      } else s.decks.find((x) => x.id === d.id)!.archived = true;
      s.current = s.decks.find((x) => !x.archived)?.id || "";
    });
    close();
  }
  return (
    <Modal title="管理词库" close={close}>
      <Field
        label="词库名称"
        value={copy.name}
        set={(name) => set({ ...copy, name })}
      />
      <Field
        label="考试名称"
        value={copy.exam}
        set={(exam) => set({ ...copy, exam })}
      />
      <Field
        type="date"
        label="考试日期"
        value={copy.date}
        set={(date) => set({ ...copy, date })}
      />
      <Field
        type="number"
        min={1}
        label="本词库推荐上限（留空跟随全局）"
        value={copy.daily || ""}
        set={(v) =>
          set({ ...copy, daily: v ? Math.max(1, Math.floor(+v)) : undefined })
        }
      />
      <button className="primary" disabled={!copy.name.trim()} onClick={update}>
        保存修改
      </button>
      <div className="row">
        <button
          onClick={() => {
            edit((s) => {
              const id = uid();
              s.decks.push({
                ...d,
                name: d.name + " 副本",
                id,
                created: day(),
              });
              s.current = id;
            });
            close();
          }}
        >
          <Copy />
          复制为新库
        </button>
        <button onClick={() => remove(false)}>归档</button>
        <button className="danger" onClick={() => remove(true)}>
          删除词库
        </button>
      </div>
      <small>
        正在管理「{d.name}」 · 创建于 {d.created} · ID {d.id}
      </small>
    </Modal>
  );
}
function WordEdit({ w, d, close }: { w: Word; d: Deck; close: () => void }) {
  const { edit, log, mem } = useApp(),
    [zh, set] = useState(w.zh),
    [aliases, alias] = useState(w.aliases.join("；")),
    [approved, approve] = useState(w.reviewed);
  const k = "v:" + d.id + ":" + w.id,
    m = mem[k];
  return (
    <Modal title={w.no + " · " + w.en} close={close}>
      <Field
        label="核心释义"
        value={zh}
        set={(v) => {
          set(v);
          approve(false);
        }}
      />
      <Field
        label="可接受答案（分号分隔）"
        value={aliases}
        set={(v) => {
          alias(v);
          approve(false);
        }}
      />
      <Toggle label="已核对老师的释义" value={approved} set={approve} />
      <button
        className="primary"
        disabled={!zh.trim()}
        onClick={() => {
          edit((s) => {
            const x = s.decks
              .find((x) => x.id === d.id)!
              .words.find((x) => x.id === w.id)!;
            Object.assign(x, {
              zh: zh.trim(),
              aliases: aliases
                .split(/[;；、，,]/)
                .map((x) => x.trim())
                .filter(Boolean),
              reviewed: approved,
            });
          });
          close();
        }}
      >
        保存释义
      </button>
      <h3>历史错答</h3>
      <small>
        {m
          ? "下次复习 " + new Date(due(m, d.date)).toLocaleString()
          : "尚未学习"}
      </small>
      {log
        .filter((x) => x.key === k && ["错", "未答"].includes(x.i.result!))
        .reverse()
        .map(({ i, at, r }) => (
          <div key={r.id}>
            {day(at)}　{i.mode}　
            {i.input || i.picks.join("、") || levels[i.level!] || "未答"}
          </div>
        ))}
    </Modal>
  );
}
export function DeckSelect() {
  const { s, edit } = useApp();
  return (
    <select
      aria-label="当前词库"
      value={s.current}
      onChange={(e) =>
        edit((s) => {
          s.current = e.target.value;
        })
      }
    >
      {s.decks
        .filter((d) => !d.archived)
        .map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
            {s.decks.filter((x) => x.name === d.name).length > 1
              ? " · " + d.id.slice(0, 6)
              : ""}
          </option>
        ))}
    </select>
  );
}
export function WordList({
  d,
  initial = "全部",
}: {
  d: Deck;
  initial?: string;
}) {
  const { mem, s, edit } = useApp(),
    [search, set] = useState(""),
    [filter, f] = useState(initial),
    [hide, h] = useState(false),
    [shown, toggle] = useState<string[]>([]),
    [word, choose] = useState<Word>();
  const list = review(d, mem, filter).filter((w) =>
    [w.en, w.zh, String(w.no), ...w.aliases]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <section className="panel stack listprint">
      <header>
        <h2>
          {d.name} · {list.length} 词
        </h2>
        <button onClick={() => print()}>
          <Printer />
          打印词表
        </button>
      </header>
      <div className="row noprint">
        <input
          type="search"
          placeholder="搜索编号、英文或释义"
          value={search}
          onChange={(e) => set(e.target.value)}
        />
        <select
          aria-label="单词筛选"
          value={filter}
          onChange={(e) => f(e.target.value)}
        >
          {["全部", "未掌握", "错词", "不认识", "模糊记得"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <button
          onClick={() => {
            h(!hide);
            toggle([]);
          }}
        >
          {hide ? "显示全部中文" : "隐藏全部中文"}
        </button>
      </div>
      <small>
        点击释义可单独显隐，点击铅笔可修改释义、核对答案或查看错答记录。
      </small>
      <div>
        {list.map((w) => {
          const k = "v:" + d.id + ":" + w.id,
            m = mem[k],
            star = s.favorites.includes(k);
          return (
            <div className="wordrow" key={w.id}>
              <small>{w.no}</small>
              <strong>{w.en}</strong>
              <button
                className="plain"
                onClick={() =>
                  toggle(
                    shown.includes(w.id)
                      ? shown.filter((x) => x !== w.id)
                      : [...shown, w.id],
                  )
                }
              >
                {hide !== shown.includes(w.id) ? "查看释义" : w.zh}
              </button>
              <small>
                {levels[m?.level] || "未学习"}
                {m?.errors ? " · 错 " + m.errors : ""}
              </small>
              <button
                className="icon"
                aria-label={"收藏 " + w.en}
                onClick={() =>
                  edit((s) => {
                    s.favorites = star
                      ? s.favorites.filter((x) => x !== k)
                      : s.favorites.concat(k);
                  })
                }
              >
                <Star fill={star ? "currentColor" : "none"} />
              </button>
              <button
                className="icon"
                title="编辑释义与历史"
                aria-label={"编辑 " + w.en}
                onClick={() => choose(w)}
              >
                <Pencil />
              </button>
            </div>
          );
        })}
        {!list.length && <Empty>没有匹配的单词</Empty>}
      </div>
      {word && <WordEdit w={word} d={d} close={() => choose(undefined)} />}
    </section>
  );
}
function Practice({ d, tab }: { d: Deck; tab: string }) {
  const { mem, start, s, toast } = useApp(),
    exam = tab === "模拟考试";
  const hasCloze = supportsCloze(d);
  const [mode, m] = useState<Mode>(
      exam ? (hasCloze ? "语境选词" : "英文写中文") : "单词卡片",
    ),
    [filter, f] = useState(tab === "错词强化" ? "错词" : "全部"),
    [random, mix] = useState(false),
    [back, b] = useState(true),
    [sensitive, c] = useState(false),
    [minutes, t] = useState("0"),
    [points, p] = useState("1"),
    [count, n] = useState(""),
    [sample, subset] = useState(false);
  const words =
    filter === "收藏"
      ? d.words.filter((w) => s.favorites.includes("v:" + d.id + ":" + w.id))
      : review(d, mem, filter);
  function launch() {
    try {
      const chosen = sample ? shuffle(words).slice(0, +count) : words;
      const ordered =
        sample && !random
          ? words.filter((w) => chosen.includes(w))
          : random
            ? shuffle(chosen)
            : chosen;
      start(
        startVocab(d, mode, ordered, exam, +minutes, back, +points, sensitive),
      );
    } catch (e) {
      toast(String(e));
    }
  }
  return (
    <section className="panel stack">
      <header>
        <h2>{exam ? "单词模拟考试" : "选择练习方式"}</h2>
        <small>范围内 {words.length} 词</small>
      </header>
      <div className="modegrid">
        {modes
          .filter((x) => x !== "语境选词" || hasCloze)
          .filter((x) => (exam ? x !== "单词卡片" : x !== "混合考试"))
          .sort((a, b) => Number(b === "语境选词") - Number(a === "语境选词"))
          .sort((a, b) => Number(b === "单词卡片") - Number(a === "单词卡片"))
          .map((v) => (
            <button
              key={v}
              aria-pressed={v === mode}
              className={v === mode ? "selected" : ""}
              onClick={() => m(v)}
            >
              {v}
            </button>
          ))}
      </div>
      {mode === "语境选词" && (
        <div className="clozeInfo">
          <p>每题一个英文句子，从 A–D 中选出最适合填入空格的词。</p>
          {exam && words.length >= 25 && (
            <div className="row">
              <button
                onClick={() => {
                  subset(true);
                  n("25");
                  mix(true);
                  p("4");
                }}
              >
                仿卷 · 25 题 × 4 分
              </button>
              <button
                onClick={() => {
                  subset(false);
                  mix(false);
                  p("1");
                }}
              >
                全库 · {words.length} 题
              </button>
              <strong>
                共{" "}
                {Number(
                  (
                    (sample ? Number(count) : words.length) * Number(points)
                  ).toFixed(2),
                )}{" "}
                分
              </strong>
            </div>
          )}
        </div>
      )}
      {!exam && (
        <Select
          label="练习范围"
          value={filter}
          set={f}
          options={[
            "全部",
            "到期与新词",
            "错词",
            "不认识",
            "模糊记得",
            "未掌握",
            "收藏",
          ]}
        />
      )}
      <div className="row">
        <Toggle value={random} set={mix} label="乱序" />
        <Toggle value={sample} set={subset} label="随机抽取部分" />
        {exam && <Toggle value={back} set={b} label="允许返回" />}
        {(mode === "中文写英文" || mode === "混合考试") && (
          <Toggle label="区分大小写" value={sensitive} set={c} />
        )}
      </div>
      <div className="pair">
        {sample && (
          <Field
            label="抽取题量"
            type="number"
            value={count}
            set={n}
            min={1}
            max={words.length}
          />
        )}
        {exam && (
          <>
            <Field
              label="时限（分钟，0 不限时）"
              type="number"
              value={minutes}
              set={t}
              min={0}
            />
            <Field
              label="每题分值"
              type="number"
              value={points}
              set={p}
              min={0.1}
            />
          </>
        )}
      </div>
      {exam && (
        <small>
          交卷后统一评分。退出仍继续计时。
          {mode === "英文写中文" && "无法匹配的中文答案需自行核对。"}
        </small>
      )}
      <button
        className="primary"
        disabled={
          !words.length ||
          +points <= 0 ||
          +minutes < 0 ||
          (sample &&
            (!Number.isInteger(+count) || +count < 1 || +count > words.length))
        }
        onClick={launch}
      >
        {random && <Shuffle />}
        {exam ? "开始考试" : "开始练习"} ·{" "}
        {sample ? count || "—" : words.length} 题<ArrowRight />
      </button>
    </section>
  );
}
export function Vocabulary({ tab = "单词练习" }: { tab?: string }) {
  const { s, edit, d, mem } = useApp(),
    [modal, set] = useState(tab === "import" ? "new" : "");
  const tabs = ["单词练习", "模拟考试", "错词强化", "快速复习", "学习记录"];
  const done =
    d?.words.filter((w) => mem["v:" + d.id + ":" + w.id]).length || 0;
  const archived = s.decks.filter((x) => x.archived);
  return (
    <div className="stack">
      <Title
        actions={
          <button onClick={() => set("new")}>
            <FilePlus2 />
            导入词库
          </button>
        }
      >
        英语词库
      </Title>
      {d ? (
        <>
          <section className="panel stack">
            <header>
              <DeckSelect />
              <div className="row">
                <button onClick={() => set("edit")}>管理词库</button>
                <button onClick={() => saveJson(d.name, d)}>
                  <Download />
                  导出
                </button>
              </div>
            </header>
            <small>
              {d.exam || "考试未命名"} · {d.date || "未设置日期"}　编号{" "}
              {d.words[0].no}–{d.words.at(-1)?.no}　已学 {done}/{d.words.length}
              　已掌握 {d.words.length - review(d, mem, "未掌握").length}
              　待审核 {d.words.filter((w) => !w.reviewed).length}
            </small>
            <progress max={d.words.length} value={done} />
          </section>
          <nav className="tabs">
            {tabs.map((x) => (
              <button
                key={x}
                className={tab === x ? "active" : ""}
                onClick={() => go("words/" + x)}
              >
                {x}
              </button>
            ))}
          </nav>
          {tabs.slice(0, 3).includes(tab) && (
            <Practice key={d.id + tab} d={d} tab={tab} />
          )}
          {["快速复习", "错词强化"].includes(tab) && (
            <WordList
              key={d.id + tab}
              d={d}
              initial={tab === "错词强化" ? "错词" : "全部"}
            />
          )}
          {tab === "学习记录" && (
            <section className="panel stack">
              {s.runs
                .filter((r) => r.deck === d.id)
                .reverse()
                .map((r) => (
                  <button key={r.id} onClick={() => go("run/" + r.id)}>
                    {day(r.start)} · {r.name} · {r.end ? "查看结果" : "继续"}
                  </button>
                ))}
              {!s.runs.some((r) => r.deck === d.id) && (
                <Empty>此词库暂无练习记录</Empty>
              )}
            </section>
          )}
        </>
      ) : (
        <Empty>暂无使用中的词库，可导入新词表或恢复归档。</Empty>
      )}
      {archived.length > 0 && (
        <details>
          <summary>已归档词库 · {archived.length}</summary>
          {archived.map((x) => (
            <button
              key={x.id}
              onClick={() =>
                edit((s) => {
                  s.decks.find((v) => v.id === x.id)!.archived = false;
                  s.current = x.id;
                })
              }
            >
              恢复 {x.name}
            </button>
          ))}
        </details>
      )}
      {modal === "new" && (
        <ImportDeck
          close={() => {
            set("");
            if (tab === "import") go("words");
          }}
        />
      )}
      {modal === "edit" && d && <EditDeck close={() => set("")} d={d} />}
    </div>
  );
}
