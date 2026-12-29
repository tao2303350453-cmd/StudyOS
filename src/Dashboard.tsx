import { useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  SlidersHorizontal,
  BookOpen,
  Languages,
  Monitor,
  Cpu,
  History,
  Plus,
} from "lucide-react";
import { ids, subjects, day, type Run, type Subject, levels } from "./model";
import { all } from "./store";
import {
  score,
  review,
  createRun,
  duration,
  questionItem,
  type Event,
} from "./engine";
import { Empty, Field, go, Modal, Select, Title, useApp } from "./ui";
import { startVocab } from "./Vocabulary";
export const icons = {
  chinese: BookOpen,
  english: Languages,
  computer: Monitor,
  iot: Cpu,
};
const names = ["Chinese", "English", "Computer Science", "IoT"];
const weekday = "日一二三四五六";
const dateText = (d: Date) =>
  d.getFullYear() +
  "年" +
  (d.getMonth() + 1) +
  "月" +
  d.getDate() +
  "日　星期" +
  weekday[d.getDay()];
function Calendar() {
  const { s, d } = useApp(),
    [offset, move] = useState(0),
    now = new Date(),
    first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const start = (first.getDay() + 6) % 7;
  const exams = all(s)
    .materials.filter((x) => x.date)
    .map((m) => ({
      date: m.date,
      name: m.title,
      path: m.subject + "/资料与章节",
    }));
  if (d?.date)
    exams.push({ name: d.exam || d.name, date: d.date, path: "words" });
  const next = exams
    .filter((e) => e.date >= day())
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  return (
    <section className="panel calendar">
      <header>
        <h2>
          {first.getFullYear()} 年 {first.getMonth() + 1} 月
        </h2>
        <div className="row">
          <button
            className="icon"
            aria-label="上月"
            onClick={() => move(offset - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            aria-label="下月"
            onClick={() => move(offset + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </header>
      <div className="month">
        {[..."一二三四五六日"].map((x) => (
          <small key={x}>{x}</small>
        ))}
        {Array.from({ length: start + days }, (_, i) => {
          const n = i - start + 1,
            date = day(
              new Date(first.getFullYear(), first.getMonth(), n).getTime(),
            ),
            e = exams.find((x) => x.date === date);
          return n < 1 ? (
            <span key={i} />
          ) : e ? (
            <button
              className="scheduled"
              key={i}
              title={e.name}
              onClick={() => go(e.path)}
            >
              {n}
            </button>
          ) : (
            <span className={date === day() ? "today" : ""} key={i}>
              {n}
            </span>
          );
        })}
      </div>
      <button
        className="plain datefoot"
        onClick={() => go(next?.path || "words")}
      >
        <CalendarDays />
        {next ? next.date + " " + next.name : "尚未设置考试日期"}
        <ChevronRight />
      </button>
    </section>
  );
}
export function Records({ runs }: { runs: Run[] }) {
  return !runs.length ? (
    <Empty>还没有学习记录，完成首次练习后会显示在这里。</Empty>
  ) : (
    <div>
      {runs
        .slice()
        .reverse()
        .map((r) => {
          const a = score(r.items);
          return (
            <button
              className="record plain"
              key={r.id}
              onClick={() => go("run/" + r.id)}
            >
              <span>
                {r.name}
                <small>
                  {day(r.start)} · {r.items.length} 题 · {duration(r.seconds)}
                </small>
              </span>
              <span>
                {r.end
                  ? a.pending
                    ? a.pending + " 待确认"
                    : a.earned + " / " + a.total + " 分"
                  : "继续"}
                <ChevronRight />
              </span>
            </button>
          );
        })}
    </div>
  );
}
function Cover({ no }: { no: number }) {
  return (
    <svg
      className="cover"
      aria-hidden="true"
      viewBox="0 0 214 154"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path
        fill="#bddbcf"
        stroke="none"
        d="M27 129q0-15 87-15t84 14q0 14-90 14t-81-13"
      />
      <g transform="rotate(-14 104 78)">
        <rect x="44" y="28" width="122" height="97" rx="10" fill="#297463" />
        <path d="M46 111q0 11 11 11h98q8 0 9-6v-8H46" fill="#fffdf6" />
        <path d="M53 117h87m5 0h17" strokeWidth="1" />
        <rect x="44" y="19" width="122" height="95" rx="10" fill="#519987" />
        <path d="M48 109l12 4m88-92 12 10" stroke="#87bdad" />
      </g>
      <g transform="rotate(7 110 82)">
        <rect x="50" y="35" width="129" height="91" rx="10" fill="#a6cfc2" />
        <rect x="50" y="30" width="129" height="91" rx="10" fill="#fffdf6" />
        <path d="M51 54h127" stroke="#b5ccbf" />
        <path d="M140 30v33l9-7 9 7V30" fill="#f5bf59" />
        <text x="66" y="48" fontSize="13" stroke="none" fill="#307463">
          {no}
        </text>
        <text
          x="78"
          y="94"
          fontWeight="600"
          fontSize="40"
          stroke="none"
          fill="#165c50"
        >
          Aa
        </text>
        <path d="M69 105h67m4 0h19" stroke="#b5ccbf" />
      </g>
      <path fill="#f5bf59" d="M143 127l7-19 41-53q5-3 10 6l-42 54z" />
      <path fill="#fffdf6" d="M143 127l7-19 9 7z" />
      <path d="M143 127l4-8 3 2zM154 110l39-50m-8 3 10 7" />
      <path
        d="M24 52h11m-5-6v12m153-41v14m-7-7h14M17 98l-4 5m-2-14h7"
        strokeWidth="2.6"
      />
    </svg>
  );
}
function Tasks() {
  const { s, mem, start, edit } = useApp(),
    bank = all(s),
    today = day();
  return (
    <>
      {ids.map((id) => {
        const exam = bank.materials
          .filter((m) => m.subject === id && m.date >= today)
          .sort((a, b) => a.date.localeCompare(b.date))[0];
        const qs = bank.questions.filter(
          (q) =>
            q.subject === id &&
            (!exam ||
              (exam.questionIds.length
                ? exam.questionIds.includes(q.id)
                : (!exam.scope || q.scope === exam.scope) &&
                  (!exam.chapter || q.chapter === exam.chapter))),
        );
        const rank = (q: (typeof qs)[number]) => {
          const m = mem[id + ":" + q.id];
          return m ? m.errors * 3 + (1 - m.correct / m.n) * 5 - m.streak : 1;
        };
        const chosen = qs
          .filter((q) => {
            const m = mem[id + ":" + q.id];
            return !m || m.level < 3 || m.due < Date.now();
          })
          .sort((a, b) => rank(b) - rank(a))
          .slice(0, s.daily);
        const key = id + today;
        if (!chosen.length || s.hidden.includes(key)) return null;
        return (
          <div key={id} className="panel full row">
            <b>
              {subjects[id]} · {exam?.title || "专项复习"}
            </b>
            <small>{exam?.date} 优先错答多、正确率低或尚未掌握的题目</small>
            <button
              onClick={() =>
                start(createRun(id, "今日复习", chosen.map(questionItem)))
              }
            >
              复习 {chosen.length} 题
            </button>
            <button
              onClick={() =>
                edit((s) => {
                  s.hidden.push(key);
                })
              }
            >
              今天忽略
            </button>
          </div>
        );
      })}
    </>
  );
}
export function Home() {
  const { d, s, edit, mem, start } = useApp(),
    now = new Date(),
    h = now.getHours(),
    [config, set] = useState(false);
  const words = d
      ? review(d, mem, "到期与新词").slice(0, d.daily || s.daily)
      : [],
    learned = d?.words.filter((w) => mem["v:" + d.id + ":" + w.id]).length || 0;
  const active = s.runs.filter((r) => !r.end && (!r.deck || r.deck === d?.id)),
    bank = all(s);
  const current = active.filter((r) => r.deck === d?.id).at(-1);
  return (
    <div className="stack home">
      <Title
        actions={
          <button onClick={() => go("words/import")}>
            <Plus />
            导入词库
          </button>
        }
      >
        {h < 6 ? "夜深了" : h < 12 ? "早上好" : h < 18 ? "下午好" : "晚上好"}
        ，今天复习什么？
      </Title>
      <small className="date">{dateText(now)}</small>
      <div className="grid">
        <section className="focus">
          <header>
            <h2>今日复习</h2>
            <button
              className="icon"
              aria-label="调整任务"
              onClick={() => set(true)}
            >
              <SlidersHorizontal />
            </button>
          </header>
          {d ? (
            <>
              <div className="heroBody">
                <div>
                  <small>
                    英语 · 当前词库
                    {d.words.some((w) => !w.reviewed) ? " · 释义待审核" : ""}
                  </small>
                  <h2>{d.name}</h2>
                  <p>
                    待复习 <strong>{words.length}</strong> 词　 已学 {learned} /{" "}
                    {d.words.length}
                  </p>
                </div>
                <Cover no={words[0]?.no || d.words[0].no} />
              </div>
              <div className="segments" aria-label="逐词掌握情况">
                {d.words.slice(0, 100).map((w) => {
                  const m = mem["v:" + d.id + ":" + w.id];
                  return (
                    <span
                      key={w.id}
                      title={w.en + " · " + (levels[m?.level] || "未学习")}
                      data-level={m?.level}
                    />
                  );
                })}
              </div>
              <div className="row">
                <button
                  className="primary"
                  onClick={() =>
                    current
                      ? go("run/" + current.id)
                      : start(
                          startVocab(
                            d,
                            "单词卡片",
                            words.length ? words : d.words,
                          ),
                        )
                  }
                >
                  {current
                    ? "继续上次学习"
                    : words.length
                      ? "开始复习"
                      : "再练一轮"}
                  <ArrowRight />
                </button>
                <button onClick={() => go("words/模拟考试")}>模拟考试</button>
                <button className="plain" onClick={() => go("words/快速复习")}>
                  快速浏览
                  <ChevronRight />
                </button>
              </div>
            </>
          ) : (
            <Empty>暂无活动词库，请导入或恢复归档。</Empty>
          )}
        </section>
        <Calendar />
        <Tasks />
        <header className="full">
          <h2>我的学科</h2>
          <button className="plain" onClick={() => go("stats")}>
            学习统计
            <ChevronRight />
          </button>
        </header>
        {ids.map((id, j) => {
          const Icon = icons[id],
            n = bank.questions.filter((q) => q.subject === id).length,
            count = bank.materials.filter((x) => x.subject === id).length;
          return (
            <button className="subject" key={id} onClick={() => go(id)}>
              <span>
                <Icon />
                {subjects[id]}
                <ChevronRight />
              </span>
              <small>{names[j]}</small>
              <div>
                {id === "english" && d
                  ? d.words.length + " 个单词 · 当前词库"
                  : n + " 道题 · " + count + " 份资料"}
              </div>
            </button>
          );
        })}
        <section className="panel full">
          <header>
            <h2>
              <History /> {active.length ? "未完成的学习" : "最近学习"}
            </h2>
            <button className="plain" onClick={() => go("stats")}>
              全部记录
              <ChevronRight />
            </button>
          </header>
          <Records
            runs={
              active.length
                ? active
                : s.runs.filter((r) => !r.deck || r.deck === d?.id).slice(-3)
            }
          />
        </section>
      </div>
      {config && (
        <Modal title="今日复习计划" close={() => set(false)}>
          <p>
            当前词库按错答次数与连续答对次数排序，从新词和到期词中选择。考前一天会提前安排复习，不混入归档词库。
          </p>
          <Field
            type="number"
            min={1}
            label="每科单次推荐上限"
            value={s.daily}
            set={(v) =>
              edit((s) => {
                s.daily = Math.min(10000, Math.max(1, Math.floor(+v)));
              })
            }
          />
          <button
            onClick={() =>
              edit((s) => {
                s.hidden = [];
              })
            }
          >
            恢复已忽略的任务
          </button>
          <button onClick={() => go("words")}>选择词库与考试日期</button>
        </Modal>
      )}
    </div>
  );
}
function summary(log: Event[]) {
  const marked = log.filter((x) => ["对", "错"].includes(x.i.result!)),
    ok = marked.filter((x) => x.i.result === "对").length;
  return {
    rate: marked.length ? Math.round((ok / marked.length) * 100) + "%" : "—",
    n: marked.length,
    wrong: new Set(marked.filter((x) => x.i.result === "错").map((x) => x.key))
      .size,
  };
}
export function Stats() {
  const { s, log, mem } = useApp(),
    [sub, set] = useState("全部"),
    [deck, select] = useState(""),
    [chapter, c] = useState("全部"),
    [from, f] = useState(""),
    [to, t] = useState("");
  const runs = s.runs.filter(
    (r) =>
      (sub === "全部" || r.subject === sub) &&
      (!deck || r.deck === deck) &&
      (!from || day(r.start) >= from) &&
      (!to || day(r.start) <= to) &&
      (chapter === "全部" || r.items.some((i) => i.q.chapter === chapter)),
  );
  const l = log.filter(
      (e) =>
        runs.includes(e.r) && (chapter === "全部" || e.i.q.chapter === chapter),
    ),
    a = summary(l);
  const chapters = [...new Set(l.map((e) => e.i.q.chapter).filter(Boolean))];
  const groups = [
    ...new Set(
      l.map((e) => e.i.q.topic || e.i.q.chapter || subjects[e.r.subject]),
    ),
  ]
    .map((g) => ({
      g,
      ...summary(
        l.filter(
          (e) => (e.i.q.topic || e.i.q.chapter || subjects[e.r.subject]) === g,
        ),
      ),
    }))
    .filter((g) => g.wrong)
    .sort((a, b) => parseFloat(a.rate) - parseFloat(b.rate));
  const dates = [...new Set(l.map((e) => day(e.at)))].reverse();
  return (
    <div className="stack">
      <Title>学习统计</Title>
      <section className="panel stack">
        <div className="filters">
          <label>
            学科
            <select
              value={sub}
              onChange={(e) => {
                set(e.target.value);
                select("");
                c("全部");
              }}
            >
              <option>全部</option>
              {ids.map((id) => (
                <option key={id} value={id}>
                  {subjects[id]}
                </option>
              ))}
            </select>
          </label>
          <label>
            独立词库
            <select
              value={deck}
              onChange={(e) => {
                select(e.target.value);
                if (e.target.value) set("english");
                c("全部");
              }}
            >
              <option value="">全部</option>
              {s.decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <Select
            label="章节"
            options={[
              "全部",
              ...new Set(log.map((x) => x.i.q.chapter).filter(Boolean)),
            ]}
            value={chapter}
            set={c}
          />
          <Field type="date" label="开始日期" value={from} set={f} />
          <Field type="date" label="截止日期" value={to} set={t} />
        </div>
        <div className="metrics">
          {[
            ["已评分", a.n],
            ["正确率", a.rate],
            ["错题数", a.wrong],
            ["会话用时", duration(runs.reduce((n, r) => n + r.seconds, 0))],
          ].map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
        <small>
          按会话开始日期筛选，正确率只统计判对或判错的作答，含卡片自评。考试含离开页面的计时。
        </small>
      </section>
      <section className="panel stack">
        <h2>掌握情况 · 累计</h2>
        {ids
          .filter((id) => !deck && (sub === "全部" || sub === id))
          .map((id) => {
            const q = all(s).questions.filter(
              (x) =>
                x.subject === id &&
                (chapter === "全部" || chapter === x.chapter),
            );
            return (
              <div key={id}>
                {subjects[id as Subject]}　
                {q.filter((x) => mem[id + ":" + x.id]?.level === 3).length} /{" "}
                {q.length} 题已掌握
              </div>
            );
          })}
        {s.decks
          .filter(
            (d) =>
              (!deck || deck === d.id) && ["全部", "english"].includes(sub),
          )
          .map((d) => (
            <div key={d.id}>
              {d.name} · 已学{" "}
              {d.words.filter((w) => mem["v:" + d.id + ":" + w.id]).length} /{" "}
              {d.words.length} · 未掌握 {review(d, mem, "未掌握").length}
            </div>
          ))}
      </section>
      <section className="panel stack">
        {chapters.length > 0 && (
          <>
            <h2>章节掌握情况</h2>
            {chapters.map((ch) => {
              const part = l.filter((x) => x.i.q.chapter === ch),
                keys = [...new Set(part.map((x) => x.key))];
              return (
                <div key={ch}>
                  {ch} · 已掌握 {keys.filter((k) => mem[k]?.level === 3).length}{" "}
                  / {keys.length} 道已练题 · 正确率 {summary(part).rate}
                </div>
              );
            })}
          </>
        )}
        <h2>薄弱知识点</h2>
        {groups.slice(0, 10).map((g) => (
          <div key={g.g}>
            {g.g} · {g.n} 次作答 · 正确率 {g.rate}
          </div>
        ))}
        {!groups.length && <Empty>当前范围没有已判错的知识点。</Empty>}
        <h2>历史趋势</h2>
        {dates.map((date) => {
          const v = summary(l.filter((e) => day(e.at) === date));
          return (
            <div className="trend" key={date}>
              {date}
              <progress max={100} value={parseInt(v.rate) || 0} />
              {v.rate} · {v.n} 题
            </div>
          );
        })}
        {!dates.length && <Empty>暂无已提交记录</Empty>}
      </section>
      <section className="panel">
        <h2>练习与考试记录</h2>
        <Records runs={runs} />
      </section>
    </div>
  );
}
