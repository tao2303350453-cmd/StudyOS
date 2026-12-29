import { useState } from "react";
import { BookOpen, FilePlus2, Star } from "lucide-react";
import {
  areas,
  day,
  subjects,
  types,
  uid,
  materialSchema,
  type Material,
  type Subject,
  type Question,
} from "./model";
import { createRun, questionItem, shuffle } from "./engine";
import { getFile, putFile, all, published } from "./store";
import { Empty, Field, go, Modal, Select, Title, Toggle, useApp } from "./ui";
import { Prompt, Rich } from "./Rich";
const options = (a: string[]) => ["全部", ...new Set(a.filter(Boolean))];
function Editor({
  subject,
  initial,
  close,
}: {
  subject: Subject;
  initial?: Material;
  close: () => void;
}) {
  const { edit } = useApp(),
    [item, set] = useState<Material>(
      initial ||
        materialSchema.parse({
          subject,
          id: uid(),
          type: "章节",
          title: "新章节",
        }),
    ),
    [file, attach] = useState<File>(),
    [error, err] = useState("");
  const change = (x: Partial<Material>) => set({ ...item, ...x });
  async function save() {
    try {
      const next = materialSchema.parse({
        ...item,
        url: file ? "local" : item.url,
      });
      if (file) await putFile(file, next.id);
      edit((s) => {
        s.materials = s.materials
          .filter((m) => m.id !== next.id || m.subject !== subject)
          .concat(next);
      });
      close();
    } catch {
      err("无法保存，请检查内容与浏览器剩余空间。");
    }
  }
  return (
    <Modal title="管理学习资料" close={close}>
      <Select
        label="类型"
        value={item.type}
        options={types}
        set={(v) => change({ type: v as Material["type"] })}
      />
      <Field
        label="标题"
        value={item.title}
        set={(title) => change({ title })}
      />
      <div className="pair">
        <Field
          label="章节"
          value={item.chapter}
          set={(chapter) => change({ chapter })}
        />
        <Field
          label="知识点"
          value={item.topic}
          set={(topic) => change({ topic })}
        />
        <Field
          label="考试范围"
          value={item.scope}
          set={(scope) => change({ scope })}
        />
        <Field
          label="考试日期"
          type="date"
          value={item.date}
          set={(date) => change({ date })}
        />
      </div>
      <label>
        正文 · Markdown
        <textarea
          rows={5}
          value={item.body}
          onChange={(e) => change({ body: e.target.value })}
        />
      </label>
      <label>
        本地附件（PPT、PDF、图片或笔记）
        <input
          type="file"
          accept=".ppt,.pptx,.pdf,.md,.txt,image/*"
          onChange={(e) => attach(e.target.files?.[0])}
        />
      </label>
      {item.url !== "local" && (
        <Field
          label="或填写资料链接"
          value={item.url}
          set={(url) => change({ url })}
        />
      )}
      {error && <p>{error}</p>}
      <button className="primary" disabled={!item.title.trim()} onClick={save}>
        保存到本机
      </button>
    </Modal>
  );
}
export function SubjectPage({
  subject,
  tab = "专项训练",
}: {
  subject: Subject;
  tab?: string;
}) {
  const { s, edit, mem, start, toast } = useApp(),
    [editor, setEditor] = useState<Material | true>(),
    [filter, set] = useState<Record<string, string>>({}),
    [style, styleSet] = useState("顺序练习"),
    [minutes, t] = useState("30"),
    [show, toggle] = useState(false),
    [type, typeSet] = useState("全部");
  const { materials, questions } = all(s),
    mats = materials.filter((m) => m.subject === subject),
    bank = questions.filter((q) => q.subject === subject);
  const chapters = options([
    ...mats.map((m) => (m.type === "章节" ? m.title : m.chapter)),
    ...bank.map((q) => q.chapter),
  ]);
  const fields = [
    ["chapter", "章节", chapters],
    [
      "topic",
      "知识点",
      options([...areas[subject], ...bank.map((q) => q.topic)]),
    ],
    ["kind", "题型", options(bank.map((q) => q.kind))],
    ["difficulty", "难度", options(bank.map((q) => q.difficulty))],
    [
      "scope",
      "考试范围",
      options([...bank.map((q) => q.scope), ...mats.map((m) => m.scope)]),
    ],
    ["source", "来源", options(bank.map((q) => q.source))],
  ] as const;
  const key = (q: Question) => subject + ":" + q.id;
  const list = bank.filter(
    (q) =>
      fields.every(
        ([k]) => !filter[k] || filter[k] === "全部" || filter[k] === q[k],
      ) &&
      (tab !== "错题本" || mem[key(q)]?.errors) &&
      (tab !== "收藏夹" || s.favorites.includes(key(q))),
  );
  function launch(qs: Question[], mode = style, title = "", limit = +minutes) {
    if (!qs.length) return toast("当前范围暂无题目");
    const exam = mode.includes("考试");
    start(
      createRun(
        subject,
        title || subjects[subject] + " · " + mode,
        (mode === "随机刷题" ? shuffle(qs) : qs).map(questionItem),
        { exam, reveal: mode === "背题模式", minutes: exam ? limit : 0 },
      ),
    );
  }
  const english = subject === "english";
  const tabs = [
    "专项训练",
    "资料与章节",
    "模拟试卷",
    "错题本",
    "收藏夹",
    "快速复习",
  ];
  const materialTab = ["资料与章节", "模拟试卷"].includes(tab);
  const shown = mats.filter((x) =>
    tab === "模拟试卷"
      ? x.type === "模拟试卷"
      : type === "全部" || x.type === type,
  );
  async function download(m: Material) {
    try {
      const f = await getFile(m.id);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(f);
      a.download = f.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      toast("本机附件无法读取");
    }
  }
  return (
    <div className="stack">
      <Title
        actions={
          <button onClick={() => setEditor(true)}>
            <FilePlus2 />
            添加资料
          </button>
        }
      >
        {subjects[subject]}
      </Title>
      {english && (
        <div className="row">
          <button className="primary" onClick={() => go("words")}>
            单词背诵
          </button>
          <button onClick={() => go("words/模拟考试")}>单词考试</button>
          <button onClick={() => go("words/错词强化")}>独立错词本</button>
        </div>
      )}
      <nav className="tabs">
        {tabs.map((x) => (
          <button
            key={x}
            onClick={() => go(subject + "/" + x)}
            className={tab === x ? "active" : ""}
          >
            {x}
          </button>
        ))}
      </nav>
      {materialTab ? (
        <section className="panel stack">
          {tab !== "模拟试卷" && (
            <Select
              label="资料类型"
              options={["全部", ...types]}
              value={type}
              set={typeSet}
            />
          )}
          {shown.map((m) => (
            <article key={m.id} className="stack entry">
              <small>
                {m.type}　{m.chapter}　{m.topic}　{m.date}　{m.scope}
              </small>
              <h3>{m.title}</h3>
              <Rich text={m.body} />
              <div className="row">
                {m.url === "local" ? (
                  <button onClick={() => download(m)}>下载附件</button>
                ) : (
                  /^(https?:\/\/|\.\/)/.test(m.url) && (
                    <a href={m.url} rel="noreferrer" target="_blank">
                      打开资料
                    </a>
                  )
                )}
                {!published.materials.includes(m) && (
                  <button onClick={() => setEditor(m)}>编辑</button>
                )}
                {m.questionIds.length > 0 ? (
                  <button
                    className="primary"
                    onClick={() =>
                      launch(
                        m.questionIds.map((id) =>
                          bank.find((q) => q.id === id)!,
                        ),
                        "全真模拟考试",
                        m.title,
                        m.minutes,
                      )
                    }
                  >
                    开始试卷 · {m.questionIds.length} 题
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      set({
                        chapter: m.type === "章节" ? m.title : m.chapter,
                        scope: m.scope,
                      });
                      go(subject);
                    }}
                  >
                    按范围练习
                  </button>
                )}
              </div>
            </article>
          ))}
          {!shown.length && (
            <Empty>
              暂无{tab === "模拟试卷" ? "模拟试卷" : "资料"}
              ，可添加本机资料或在数据管理导入题库。
            </Empty>
          )}
        </section>
      ) : (
        <>
          <section className="panel stack">
            <header>
              <h2>
                {tab} · {list.length} 题
              </h2>
              <button onClick={() => set({})}>重置筛选</button>
            </header>
            <div className="filters">
              {fields.map(([k, title, opts]) => (
                <Select
                  key={k}
                  label={title}
                  value={filter[k] || "全部"}
                  options={opts}
                  set={(v) => set({ ...filter, [k]: v })}
                />
              ))}
            </div>
            {tab === "快速复习" ? (
              <Toggle value={show} set={toggle} label="全部显示答案" />
            ) : (
              <div className="row">
                <Select
                  label="作答模式"
                  value={style}
                  set={styleSet}
                  options={[
                    "顺序练习",
                    "随机刷题",
                    "背题模式",
                    "限时考试",
                    "全真模拟考试",
                  ]}
                />
                {style.includes("考试") && (
                  <Field
                    type="number"
                    min={0}
                    label="时限（分钟）"
                    value={minutes}
                    set={t}
                  />
                )}
                <button
                  className="primary"
                  disabled={!list.length || +minutes < 0}
                  onClick={() => launch(list)}
                >
                  开始答题
                </button>
              </div>
            )}
            {!list.length && (
              <Empty>
                <BookOpen /> 当前范围暂无题目{" "}
                <button onClick={() => go("settings")}>导入题库</button>
              </Empty>
            )}
          </section>
          {list.map((q) => (
            <section className="panel stack" key={q.id}>
              <header>
                <small>
                  {q.chapter} · {q.topic} · {q.kind}　{q.source}
                </small>
                <button
                  aria-label="收藏"
                  className="icon"
                  onClick={() =>
                    edit((s) => {
                      const k = key(q);
                      s.favorites = s.favorites.includes(k)
                        ? s.favorites.filter((x) => x !== k)
                        : [...s.favorites, k];
                    })
                  }
                >
                  <Star
                    fill={
                      s.favorites.includes(key(q)) ? "currentColor" : "none"
                    }
                  />
                </button>
              </header>
              <Prompt q={q} />
              {q.options.map((o) => (
                <Rich key={o} text={o} />
              ))}
              <details open={show && tab === "快速复习"}>
                <summary>答案与解析</summary>
                <Rich text={q.answers.join(" / ") + "\n\n" + q.analysis} />
              </details>
            </section>
          ))}
        </>
      )}
      <section className="panel stack">
        <h2>学科分类</h2>
        <div className="row">
          {areas[subject].map((x) => (
            <button
              key={x}
              onClick={() => {
                set({ topic: x });
                go(subject);
                window.scrollTo(0, 0);
              }}
            >
              {x}
            </button>
          ))}
        </div>
        <small>
          已掌握 {bank.filter((q) => mem[key(q)]?.level === 3).length} /{" "}
          {bank.length} 题 · {day()}
        </small>
      </section>
      {editor && (
        <Editor
          initial={editor === true ? undefined : editor}
          subject={subject}
          close={() => setEditor(undefined)}
        />
      )}
    </div>
  );
}
