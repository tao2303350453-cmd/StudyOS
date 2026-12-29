import { useState } from "react";
import { day, migrate, packSchema, type State } from "./model";
import { backup, restoreFiles, published, includePublished } from "./store";
import { Modal, saveJson, Select, Title, useApp } from "./ui";
export function Settings() {
  const { s, edit, log, toast } = useApp(),
    [error, fail] = useState(""),
    [data, set] = useState<{ label: string; apply: () => Promise<void> }>();
  async function read(file: File, restore: boolean) {
    try {
      fail("");
      const raw = JSON.parse(await file.text());
      if (restore) {
        const next = includePublished(migrate(raw));
        set({
          label:
            "备份版本 " +
            raw.version +
            " · " +
            next.decks.length +
            " 个词库 · " +
            next.runs.length +
            " 条记录 · " +
            next.materials.length +
            " 份资料。恢复将替换本机数据，建议先导出备份。",
          apply: async () => {
            await restoreFiles(next, raw.attachments, raw.filenames);
            edit((prev) =>
              Object.assign(prev, next, { revision: prev.revision }),
            );
          },
        });
      } else {
        const p = packSchema.parse(raw);
        if (p.materials.some((m) => m.url === "local"))
          throw Error("附件请通过完整备份恢复");
        if (!p.materials.length && !p.questions.length)
          throw Error("没有题目或资料");
        packSchema.parse({
          version: 1,
          questions: [...published.questions, ...s.questions, ...p.questions],
          materials: [...published.materials, ...s.materials, ...p.materials],
        });
        set({
          label:
            "新增 " +
            p.questions.length +
            " 题、" +
            p.materials.length +
            " 份资料 · " +
            (p.materials[0]?.title || p.questions[0]?.stem || "").slice(0, 100),
          apply: async () =>
            edit((s) => {
              s.questions.push(...p.questions);
              s.materials.push(...p.materials);
            }),
        });
      }
    } catch (e) {
      fail("导入失败，请检查版本、重复 ID 和格式。" + String(e).slice(0, 220));
    }
  }
  async function exportAll() {
    try {
      saveJson("StudyOS-backup-" + day(), await backup(s));
    } catch (e) {
      fail(String(e));
    }
  }
  return (
    <div className="stack">
      <Title>设置与数据</Title>
      <section className="panel stack">
        <h2>学习偏好</h2>
        <div className="pair">
          <Select
            label="主题"
            options={["自动", "浅色", "深色"]}
            value={s.theme}
            set={(x) =>
              edit((s) => {
                s.theme = x as State["theme"];
              })
            }
          />
          <Select
            label="布局"
            options={["自动", "桌面", "手机"]}
            value={s.layout}
            set={(x) =>
              edit((s) => {
                s.layout = x as State["layout"];
              })
            }
          />
        </div>
        <small>
          自动主题跟随系统。刷题时可在右上角设置自动切题、提示和解析。
        </small>
      </section>
      <section className="panel stack">
        <h2>数据管理</h2>
        <p>
          网站随版本提供公开资料。你导入的内容、附件、收藏和学习记录仅保存在此浏览器，不自动跨设备同步。清除站点数据前请备份。
        </p>
        <div className="row">
          <button className="primary" onClick={exportAll}>
            完整备份 JSON
          </button>
          <button
            onClick={() =>
              saveJson("mistakes", {
                version: 1,
                items: log
                  .filter(
                    (x) =>
                      x.i.result === "错" ||
                      (x.r.exam && x.i.result === "未答"),
                  )
                  .map(({ key, i, at }) => ({ key, i, at })),
              })
            }
          >
            导出错题本
          </button>
          <button
            onClick={() =>
              saveJson("exams", {
                version: 1,
                runs: s.runs.filter((r) => r.exam && r.end),
              })
            }
          >
            导出考试记录
          </button>
        </div>
        {["恢复完整备份", "导入学科题库或资料包"].map((title, j) => (
          <label key={title}>
            {title}
            <input
              type="file"
              accept=".json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void read(f, !j);
                e.target.value = "";
              }}
            />
          </label>
        ))}
        {error && (
          <p role="alert" className="danger">
            {error}
          </p>
        )}
        <small>
          同科同 ID
          的题目或资料不会覆盖。恢复前核对版本和记录数。词库请在英语词库页导入，每次新建独立副本。
        </small>
      </section>
      {data && (
        <Modal title="导入预览" close={() => set(undefined)}>
          <p>{data.label}</p>
          <button onClick={exportAll}>先备份当前数据</button>
          <button
            className="primary"
            onClick={async () => {
              try {
                await data.apply();
                toast("已导入本机");
              } catch (e) {
                fail(String(e));
              }
              set(undefined);
            }}
          >
            确认导入
          </button>
        </Modal>
      )}
    </div>
  );
}
