import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  Flag,
  Grid2X2,
  Settings2,
  Star,
  Volume2,
} from "lucide-react";
import {
  config,
  type Item,
  type Run,
  levels,
  answer,
  keyOf,
  day,
} from "./model";
import { grade, finish, score, createRun, duration } from "./engine";
import { go, Modal, Toggle, Field, useApp, Title } from "./ui";
import { Prompt, Rich } from "./Rich";
function letter(i: Item, pick?: string) {
  const n = pick ? i.q.options.indexOf(pick) : -1;
  return n < 0 ? "—" : String.fromCharCode(65 + n);
}
function Sentence({ item, number }: { item: Item; number: number }) {
  const [start, end] = item.q.stem.split("_____");
  return (
    <p className="sentence" lang="en">
      <strong>{number}.</strong> {start}
      <span className="gap" aria-label="空格">
        _____
      </span>
      {end}
    </p>
  );
}
export function solution(i: Item) {
  if (i.mode === "语境选词")
    return (
      letter(i, i.q.answers[0]) + ". " + i.q.answers[0] + " · " + i.word?.zh
    );
  return i.word && i.mode !== "中文写英文" && i.mode !== "中文选英文"
    ? [i.word.zh, ...i.word.aliases].join(" / ")
    : i.q.answers.join(" / ");
}
export function Feedback({
  i,
  explain = true,
  decide,
}: {
  i: Item;
  explain?: boolean;
  decide?: (ok: boolean) => void;
}) {
  return (
    <div className={"feedback " + (i.result === "错" ? "bad" : "")}>
      <b>
        {i.result === "待确认"
          ? "请核对答案"
          : i.result === "对"
            ? "回答正确"
            : i.result === "错"
              ? "回答错误"
              : i.result || "参考答案"}
      </b>
      {i.word ? <p>{solution(i)}</p> : <Rich text={solution(i)} />}
      {i.word && !i.word.reviewed && <small>参考释义 · 待审核</small>}
      {explain && i.q.analysis && <Rich text={i.q.analysis} />}
      {decide && i.result === "待确认" && (
        <div className="row">
          <button onClick={() => decide(false)}>计为错误</button>
          <button onClick={() => decide(true)}>确认正确</button>
        </div>
      )}
    </div>
  );
}
export function Quiz({ r }: { r: Run }) {
  const { s, edit, toast } = useApp(),
    idx = r.index,
    i = r.items[idx],
    q = i.q,
    card = i.mode === "单词卡片",
    last = idx === r.items.length - 1,
    setting = i.mode || "学科练习";
  const cfg = s.settings[setting] || config.parse({}),
    k = keyOf(r, i),
    star = s.favorites.includes(k);
  const [panel, panelSet] = useState(""),
    [time, tick] = useState(Date.now());
  const scroll = useRef<HTMLDivElement>(null),
    timer = useRef<number>(0),
    since = useRef(Date.now());
  const mutate = (fn: (r: Run, i: Item) => void) =>
    edit((s) => {
      const run = s.runs.find((a) => a.id === r.id)!;
      if (!run.end) fn(run, run.items[idx]);
    });
  const cancel = () => clearTimeout(timer.current);
  function accrue() {
    const now = Date.now(),
      dt = Math.floor((now - since.current) / 1000);
    since.current += dt * 1000;
    if (dt && !r.exam && !r.end)
      mutate((a) => {
        a.seconds += Math.min(dt, 15);
      });
  }
  useEffect(() => {
    since.current = Date.now();
    const int = setInterval(() => {
      tick(Date.now());
      if (Date.now() - since.current >= 10000 && !document.hidden) accrue();
    }, 1000);
    function visibility() {
      if (document.hidden) accrue();
      since.current = Date.now();
    }
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearInterval(int);
      cancel();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [r.id]);
  useEffect(() => {
    scroll.current?.scrollTo(0, 0);
    cancel();
    if (
      !q.options.length &&
      !card &&
      !i.result &&
      matchMedia("(pointer:fine)").matches
    )
      scroll.current?.querySelector("textarea")?.focus({ preventScroll: true });
  }, [idx]);
  function change(n: number) {
    cancel();
    if (n < 0 || n >= r.items.length || (!r.back && n < idx)) return;
    if (
      r.exam &&
      !r.back &&
      n > idx &&
      r.items.slice(idx, n).some((t) => !answer(t).trim()) &&
      !confirm("有题目未作答，前进后无法返回。继续吗？")
    )
      return;
    mutate((a) => {
      a.index = n;
    });
    panelSet("");
  }
  function close() {
    cancel();
    const blank = r.items.filter((t) => !answer(t).trim() && !t.result).length;
    if (
      (r.exam || blank) &&
      !confirm(
        "还有 " +
          blank +
          " 题未作答，确定" +
          (r.exam ? "交卷" : "结束练习") +
          "吗？",
      )
    )
      return;
    accrue();
    mutate((a) => finish(a));
  }
  const next = () => (last ? close() : change(idx + 1));
  const choose = (x: string) => {
    if (i.result) return;
    mutate((_, t) => {
      t.picks =
        q.kind === "多选题"
          ? t.picks.includes(x)
            ? t.picks.filter((y) => y !== x)
            : [...t.picks, x]
          : [x];
    });
  };
  function mark(result: Item["result"], level?: number) {
    if (!card)
      requestAnimationFrame(() =>
        scroll.current
          ?.querySelector(".feedback")
          ?.scrollIntoView({ block: "nearest" }),
      );
    mutate((_, t) => {
      t.result = result;
      t.at = Date.now();
      t.level = level;
    });
    if (card && !last) change(idx + 1);
    else if (result === "对" && cfg.auto && !last && !i.result) {
      cancel();
      timer.current = window.setTimeout(
        () => change(idx + 1),
        cfg.delay * 1000,
      );
    }
  }
  function submit() {
    if (r.exam) return close();
    if (i.result) return next();
    if (card || (r.reveal && !i.flipped)) {
      mutate((_, t) => {
        t.flipped = true;
      });
      return;
    }
    if (!answer(i).trim()) {
      toast("请先作答");
      return;
    }
    mark(grade(i, r.sensitive));
  }
  function favorite() {
    edit((s) => {
      s.favorites = star
        ? s.favorites.filter((x) => x !== k)
        : s.favorites.concat(k);
    });
  }
  function flag() {
    mutate((_, t) => {
      t.mark = !t.mark;
    });
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        panel ||
        e.isComposing ||
        e.keyCode === 229 ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.repeat
      )
        return;
      const el = e.target as HTMLElement;
      if (el.matches("textarea,input,select,[contenteditable]")) {
        if (
          el.matches("textarea") &&
          e.key === "Enter" &&
          i.word &&
          !e.shiftKey
        ) {
          e.preventDefault();
          if (r.exam) next();
          else submit();
        }
        return;
      }
      const c = e.key.toLowerCase();
      if (c === "arrowleft") change(idx - 1);
      else if (c === "arrowright" && !last) change(idx + 1);
      else if (c === "enter") {
        if (r.exam) next();
        else submit();
      } else if (c === " " && !r.exam && (card || r.reveal))
        mutate((_, t) => {
          t.flipped = !t.flipped;
        });
      else if (/^[a-d]$/.test(c) && q.options[c.charCodeAt(0) - 97])
        choose(q.options[c.charCodeAt(0) - 97]);
      else if (c === "s") favorite();
      else if (c === "f") flag();
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const done = r.items.filter((t) => t.result || answer(t).trim()).length;
  const sheet = (
    <div className="stack">
      <header>
        <h2>答题卡</h2>
        <span>
          {done} / {r.items.length}
        </span>
      </header>
      <progress value={done} max={r.items.length} />
      <div className="sheet">
        {r.items.map((t, j) => (
          <button
            key={j}
            disabled={!r.back && j < idx}
            className={
              (j === idx ? "current " : "") +
              (t.result === "错"
                ? "wrong"
                : answer(t).trim() || t.result
                  ? "filled"
                  : "")
            }
            onClick={() => change(j)}
          >
            {j + 1}
            {t.mode === "语境选词" && t.picks.length > 0 && (
              <strong>{letter(t, t.picks[0])}</strong>
            )}
            {t.mark ? "*" : ""}
          </button>
        ))}
      </div>
      <small>填色为已作答，* 为已标记</small>
      <small>
        方向键切题 · A–D 选择
        <br />
        Enter 确认 · S 收藏 · F 标记
      </small>
    </div>
  );
  const pref = (v: Partial<typeof cfg>) =>
    edit((s) => {
      s.settings[setting] = { ...cfg, ...v };
    });
  const elapsed = r.exam
    ? Math.floor((time - r.start) / 1000)
    : r.seconds + Math.max(0, Math.floor((time - since.current) / 1000));
  const show = !r.exam && (!!i.result || i.flipped);
  const open = (x: string) => {
    cancel();
    panelSet(x);
  };
  return (
    <section className="studio">
      <header className="quizhead">
        <button
          className="icon"
          aria-label="保存退出"
          onClick={() => {
            accrue();
            go("home");
          }}
        >
          <ChevronLeft />
        </button>
        <strong>{r.name}</strong>
        <span>
          {r.minutes ? "剩余 " : ""}
          {duration(
            Math.max(0, r.minutes ? r.minutes * 60 - elapsed : elapsed),
          )}
        </span>
        <button
          className="icon"
          title="收藏"
          aria-label="收藏"
          onClick={favorite}
        >
          <Star fill={star ? "currentColor" : "none"} />
        </button>
        <button className="icon" title="标记" onClick={flag}>
          <Flag fill={i.mark ? "currentColor" : "none"} />
        </button>
        {!r.exam && (
          <button
            className="icon"
            aria-label="练习设置"
            onClick={() => open("练习设置")}
          >
            <Settings2 />
          </button>
        )}
        <button
          className="icon compact"
          aria-label="打开答题卡"
          onClick={() => open("题号导航")}
        >
          <Grid2X2 />
        </button>
      </header>
      <div className="question" ref={scroll}>
        <div
          className={
            "paper stack" + (i.mode === "语境选词" ? " clozePaper" : "")
          }
        >
          <header>
            <small>
              第 {idx + 1} / {r.items.length} 题　·　{i.mode || q.kind}
            </small>
            <small>
              {i.word && i.mode !== "语境选词"
                ? "原编号 " + i.word.no
                : q.points + " 分"}
            </small>
          </header>
          {i.mode === "语境选词" ? (
            <>
              <p className="instruction" lang="en">
                Choose the best answer to complete the sentence.
              </p>
              <Sentence item={i} number={idx + 1} />
            </>
          ) : i.word ? (
            <div
              className={"word " + (card ? "flip" : "")}
              onClick={() => {
                if (card && !i.result)
                  mutate((_, t) => {
                    t.flipped = !t.flipped;
                  });
              }}
            >
              <h2>{q.stem}</h2>
              {!r.exam && i.mode?.startsWith("中文") !== true && (
                <button
                  className="icon pronounce"
                  aria-label="朗读"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!window.speechSynthesis) return toast("设备不支持语音");
                    const u = new SpeechSynthesisUtterance(i.word!.en);
                    u.lang = "en-US";
                    speechSynthesis.cancel();
                    speechSynthesis.speak(u);
                  }}
                >
                  <Volume2 />
                </button>
              )}
              {card &&
                (!show ? (
                  <p>点击卡片或按空格查看释义</p>
                ) : (
                  <>
                    <p>
                      {i.word.ipa} {i.word.pos}
                    </p>
                    <h3>{solution(i)}</h3>
                    <small>
                      {i.word.reviewed ? "已审核" : "参考释义 · 待审核"}
                    </small>
                    <p>
                      {i.word.example} {i.word.hint}
                    </p>
                  </>
                ))}
            </div>
          ) : (
            <Prompt q={q} />
          )}
          {card ? (
            show &&
            !i.result && (
              <div className="ratings">
                {levels.map((l, j) => (
                  <button key={l} onClick={() => mark(j >= 2 ? "对" : "错", j)}>
                    {l}
                  </button>
                ))}
              </div>
            )
          ) : q.options.length ? (
            <div className="choices">
              {q.options.map((o, j) => (
                <button
                  key={o}
                  aria-pressed={i.picks.includes(o)}
                  disabled={!!i.result}
                  className={
                    (show && q.answers.includes(o) ? "right " : "") +
                    (i.picks.includes(o) ? "selected" : "")
                  }
                  onClick={() => choose(o)}
                >
                  <b>{String.fromCharCode(j + 65)}</b>
                  {i.mode === "语境选词" ? (
                    <span lang="en">{o}</span>
                  ) : (
                    <Rich text={o} />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <>
              {!r.exam && cfg.hint && i.word && (
                <small>
                  提示　{q.answers[0].length} 个字符 · {i.word.pos}{" "}
                  {i.word.hint}
                </small>
              )}
              <textarea
                className="response"
                autoCapitalize="off"
                autoComplete="off"
                spellCheck={false}
                rows={i.word ? 2 : 5}
                aria-label="我的答案"
                readOnly={!!i.result}
                value={i.input}
                placeholder={
                  i.word
                    ? i.mode === "英文写中文"
                      ? "输入中文释义"
                      : "输入英文单词或词组"
                    : "在此输入答案"
                }
                onChange={(e) =>
                  mutate((_, t) => {
                    t.input = e.target.value;
                  })
                }
                onFocus={(e) => {
                  const el = e.target;
                  setTimeout(
                    () => el.scrollIntoView({ block: "nearest" }),
                    300,
                  );
                }}
              />
            </>
          )}
          {show && !card && (
            <Feedback
              i={i}
              explain={cfg.explain}
              decide={(ok) => mark(ok ? "对" : "错")}
            />
          )}
          {card && i.result && <p>本次自评　{levels[i.level!]}</p>}
        </div>
      </div>
      <aside className="questionside">{sheet}</aside>
      <footer className="controls">
        <button disabled={!idx || !r.back} onClick={() => change(idx - 1)}>
          <ArrowLeft />
          上一题
        </button>
        <button
          className="primary"
          onClick={submit}
          disabled={card && i.flipped && !i.result}
        >
          {r.exam
            ? "交卷"
            : i.result
              ? last
                ? "完成"
                : "继续"
              : card || (r.reveal && !i.flipped)
                ? "显示答案"
                : "提交答案"}
        </button>
        <button onClick={next}>
          {last ? (r.exam ? "交卷" : "结束练习") : "下一题"}
          <ArrowRight />
        </button>
      </footer>
      {panel && (
        <Modal title={panel} close={() => open("")}>
          {panel === "题号导航" ? (
            sheet
          ) : (
            <>
              <b>{setting}</b>
              <Toggle
                label="答对自动下一题"
                value={cfg.auto}
                set={(auto) => pref({ auto })}
              />
              <Field
                label="等待秒数"
                type="number"
                min={0.2}
                max={15}
                step={0.2}
                value={cfg.delay}
                set={(v) =>
                  pref({ delay: Math.max(0.2, Math.min(15, Number(v))) })
                }
              />
              <Toggle
                label="显示解析"
                value={cfg.explain}
                set={(explain) => pref({ explain })}
              />
              <Toggle
                label="填写时显示提示"
                value={cfg.hint}
                set={(hint) => pref({ hint })}
              />
              <small>答错或待确认时停留。考试始终隐藏答案与提示。</small>
            </>
          )}
        </Modal>
      )}
    </section>
  );
}
export function Result({ r }: { r: Run }) {
  const { edit, start } = useApp(),
    a = score(r.items);
  const [only, set] = useState(false);
  const weak = r.items.filter((i) => i.result === "错" || i.result === "未答");
  return (
    <div className="stack">
      <Title actions={<button onClick={() => go("stats")}>学习记录</button>}>
        {r.name}
      </Title>
      <section className="panel stack">
        <small>
          {day(r.end)} · 用时 {duration(r.seconds)}
        </small>
        <h2>
          {a.pending ? "暂计 " : ""}
          {a.earned} / {a.total} 分　
          {a.pending ? "正确率待确认" : "正确率 " + a.rate}
        </h2>
        <div>
          正确 {a.correct}　错误 {a.wrong}　未答 {a.miss}　待确认 {a.pending}
        </div>
        {weak.length > 0 && (
          <>
            <p>
              本次薄弱项　
              {weak.map((i) => i.word?.en || i.q.topic || i.q.id).join("、")}
            </p>
            <div className="row">
              <button
                className="primary"
                onClick={() =>
                  start(
                    createRun(
                      r.subject,
                      "错题重练",
                      weak.map(({ word, mode, q }) => ({
                        word,
                        mode,
                        q,
                        input: "",
                        picks: [],
                        mark: false,
                        flipped: false,
                      })),
                      { deck: r.deck, sensitive: r.sensitive },
                    ),
                  )
                }
              >
                重练错题与未答
              </button>
              <Toggle label="只看薄弱项" value={only} set={set} />
            </div>
          </>
        )}
      </section>
      {r.items.every((t) => t.mode === "语境选词") && (
        <section className="panel stack">
          <header>
            <h2>答题卡</h2>
            <small>勾为正确，叉为错误，横线为未答</small>
          </header>
          <div className="answerMap">
            {r.items.map((t, n) => (
              <button
                key={n}
                className={
                  t.result === "对"
                    ? "correct"
                    : t.result === "错"
                      ? "incorrect"
                      : ""
                }
                onClick={() => {
                  set(false);
                  requestAnimationFrame(() =>
                    document
                      .getElementById("review-" + n)
                      ?.scrollIntoView({ block: "start" }),
                  );
                }}
              >
                {n + 1} <b>{letter(t, t.picks[0])}</b>
                {t.result === "对" ? "✓" : t.result === "错" ? "×" : ""}
              </button>
            ))}
          </div>
        </section>
      )}
      {r.items.map((i, j) =>
        only && !weak.includes(i) ? null : (
          <section id={"review-" + j} className="panel stack" key={j}>
            <small>
              第 {j + 1} 题 · {i.q.points} 分
            </small>
            {i.mode === "语境选词" ? (
              <>
                <Sentence item={i} number={j + 1} />
                <div className="reviewOptions">
                  {i.q.options.map((o, k) => (
                    <span
                      className={
                        i.q.answers.includes(o)
                          ? "correct"
                          : i.picks.includes(o)
                            ? "incorrect"
                            : ""
                      }
                      key={o}
                    >
                      {String.fromCharCode(65 + k)}. {o}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <Prompt q={i.q} />
            )}
            <div>我的答案　{answer(i) || levels[i.level!] || "未作答"}</div>
            <Feedback
              i={i}
              decide={(ok) =>
                edit((s) => {
                  s.runs.find((a) => a.id === r.id)!.items[j].result = ok
                    ? "对"
                    : "错";
                })
              }
            />
          </section>
        ),
      )}
    </div>
  );
}
