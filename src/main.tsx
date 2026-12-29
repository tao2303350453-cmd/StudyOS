import { useEffect, useState, useRef, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  ChartNoAxesCombined,
  House,
  BookCopy,
  Settings,
  Layers3,
  SunMoon,
  Database,
  Library,
} from "lucide-react";
import "@fontsource-variable/instrument-sans";
import "./style.css";
import { ids, subjects, type State, type Run, type Subject } from "./model";
import { load, save, expire, backup } from "./store";
import { events, memory } from "./engine";
import { ctx, go, Modal, saveJson } from "./ui";
import { Home, Stats, icons } from "./Dashboard";
import { Vocabulary } from "./Vocabulary";
import { SubjectPage } from "./Subject";
import { Result, Quiz } from "./Quiz";
import { Settings as Preferences } from "./Settings";
const root = createRoot(document.getElementById("root")!);
const route = () => {
  try {
    return decodeURIComponent(location.hash.slice(1)) || "home";
  } catch {
    return "home";
  }
};
function App({ initial }: { initial: State }) {
  const [s, set] = useState(initial),
    latest = useRef(s),
    [path, nav] = useState(route),
    [menu, open] = useState(false),
    [msg, message] = useState(""),
    [error, err] = useState(""),
    [width, size] = useState(innerWidth),
    [offline, ready] = useState(!!navigator.serviceWorker?.controller),
    clear = useRef(0);
  const [page, tab] = path.split("/"),
    d = s.decks.find((x) => x.id === s.current),
    r = page === "run" ? s.runs.find((x) => x.id === tab) : undefined;
  function edit(fn: (s: State) => void) {
    const next = structuredClone(latest.current);
    expire(next, Date.now());
    fn(next);
    next.revision++;
    latest.current = next;
    set(next);
    save(next, err);
  }
  const start = (run: Run) => {
    edit((v) => {
      v.runs.push(run);
    });
    go("run/" + run.id);
  };
  const toast = (t: string) => {
    message(t);
    clearTimeout(clear.current);
    clear.current = window.setTimeout(() => message(""), 4200);
  };
  useEffect(() => {
    const change = () => {
      nav(route());
      message("");
      open(false);
      window.scrollTo(0, 0);
    };
    const resize = () => {
      size(innerWidth);
      document.documentElement.style.setProperty(
        "--height",
        (visualViewport?.height || innerHeight) + "px",
      );
    };
    addEventListener("hashchange", change);
    addEventListener("resize", resize);
    visualViewport?.addEventListener("resize", resize);
    resize();
    const timer = setInterval(() => {
      if (
        latest.current.runs.some(
          (r) =>
            !r.end &&
            r.exam &&
            r.minutes &&
            Date.now() >= r.start + r.minutes * 60000,
        )
      )
        edit(() => {});
    }, 1000);
    if (import.meta.env.PROD && navigator.serviceWorker)
      navigator.serviceWorker
        .register("./sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => ready(true))
        .catch(() => toast("离线缓存失败，请联网刷新"));
    return () => {
      removeEventListener("hashchange", change);
      clearInterval(timer);
    };
  }, []);
  const mobile =
    s.layout === "手机" || width < 640 || (s.layout === "自动" && width < 760);
  const theme = () =>
    edit((s) => {
      s.theme = (
        s.theme === "自动"
          ? matchMedia("(prefers-color-scheme: dark)").matches
          : s.theme === "深色"
      )
        ? "浅色"
        : "深色";
    });
  const log = useMemo(() => events(s), [s]),
    mem = useMemo(() => memory(log), [log]);
  const links = [
    ["home", "学习首页", House],
    ["words", "英语词库", Layers3],
    ["stats", "学习统计", ChartNoAxesCombined],
    ["settings", "设置与数据", Settings],
  ] as const;
  const link = (p: string, label: string, Icon: typeof House) => (
    <button
      className={page === p ? "active" : ""}
      key={p}
      onClick={() => {
        open(false);
        go(p);
      }}
    >
      <Icon />
      {label}
    </button>
  );
  const subjectLinks = ids.map((id) => link(id, subjects[id], icons[id]));
  const logo = (
    <button className="logo" onClick={() => go("home")}>
      <img src="./mark.svg" alt="" />
      StudyOS
    </button>
  );
  const body = r ? (
    <Result r={r} />
  ) : page === "words" ? (
    <Vocabulary tab={tab} />
  ) : ids.includes(page as Subject) ? (
    <SubjectPage subject={page as Subject} tab={tab} />
  ) : page === "settings" ? (
    <Preferences />
  ) : page === "stats" ? (
    <Stats />
  ) : (
    <Home />
  );
  return (
    <ctx.Provider value={{ s, edit, log, mem, d, start, toast }}>
      <div
        className={"app " + (mobile ? "mobile" : "desktop")}
        data-theme={s.theme}
      >
        {error && (
          <div className="fatal">
            保存失败 · {error}
            <button
              onClick={async () => saveJson("StudyOS-rescue", await backup(s))}
            >
              导出当前备份
            </button>
          </div>
        )}
        {r && !r.end ? (
          <Quiz r={r} key={r.id} />
        ) : (
          <>
            {mobile ? (
              <>
                <header className="top">
                  {logo}
                  <button
                    className="icon"
                    aria-label="切换主题"
                    onClick={theme}
                  >
                    <SunMoon />
                  </button>
                </header>
                <nav className="bottom">
                  {link("home", "首页", House)}
                  <button onClick={() => open(true)}>
                    <Library />
                    学科
                  </button>
                  {link("words", "词库", BookCopy)}
                  {link("stats", "统计", ChartNoAxesCombined)}
                  {link("settings", "设置", Settings)}
                </nav>
                {menu && (
                  <Modal title="选择学科" close={() => open(false)}>
                    {subjectLinks}
                  </Modal>
                )}
              </>
            ) : (
              <aside className="sidebar">
                {logo}
                <nav>
                  {links.slice(0, 3).map(([p, l, I]) => link(p, l, I))}
                  <small>我的学科</small>
                  {subjectLinks}
                </nav>
                <nav className="lower">
                  <button onClick={theme}>
                    <SunMoon />
                    切换主题
                  </button>
                  {link("settings", "设置与数据", Settings)}
                  <small>
                    <Database /> {offline ? "本机存储 · 可离线" : "本机存储"}
                  </small>
                </nav>
              </aside>
            )}
            <main key={path}>{body}</main>
          </>
        )}
        {msg && (
          <div role="status" className="toast">
            {msg}
          </div>
        )}
      </div>
    </ctx.Provider>
  );
}
load()
  .then((initial) => root.render(<App initial={initial} />))
  .catch((e) =>
    root.render(
      <div role="alert">
        本机数据无法读取，请勿清除浏览器数据。{String(e)}
        <button onClick={() => location.reload()}>重试</button>
      </div>,
    ),
  );
