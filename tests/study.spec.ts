import { test, expect, chromium, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import seed from "../content/english/vocabulary/sets/161-200.json" with { type: "json" };
const btn = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const visit = async (p: Page, path: string) => {
  await p.goto("./#" + path);
  await expect(p.locator("main")).toBeVisible();
};
async function fresh(p: Page) {
  await visit(p, "words");
  await expect(p.locator("main")).toContainText("已学 0/40");
}
const start = async (p: Page, mode: string) => {
  await btn(p, mode).click();
  await p.getByText("开始练习").click();
  await expect(p.locator(".word")).toBeVisible();
};
const dl = async (p: Page, name: string) => {
  const wait = p.waitForEvent("download");
  await btn(p, name).click();
  return readFileSync(await (await wait).path());
};
const file = (buffer: Buffer) => ({
  name: "data.json",
  mimeType: "application/json",
  buffer,
});
test("四科导航、翻卡、收藏、答题状态与离线刷新", async ({
  page: p,
  context,
}) => {
  await visit(p, "home");
  for (const [i, x] of ["语文", "英语", "电脑", "物联网"].entries()) {
    await p.locator(".subject").nth(i).click();
    await expect(p.locator("h1")).toHaveText(x);
    await btn(p, "学习首页").click();
  }
  await btn(p, "开始复习").click();
  await expect(p.locator(".word")).not.toContainText("虽然");
  await p.keyboard.press("Space");
  await expect(p.locator(".word")).toContainText("虽然");
  await p.keyboard.press("s");
  await btn(p, "不认识").click();
  await expect(p.locator(".word")).toContainText("nonstop");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await p.reload();
  await expect(p.locator(".word")).toContainText("nonstop");
  await btn(p, "保存退出").click();
  await btn(p, "英语词库").click();
  await expect(p.locator("main")).toContainText("已学 1/40");
  await btn(p, "错词强化").click();
  await expect(p.locator(".wordrow")).toHaveCount(1);
  await expect(p.locator(".wordrow")).toContainText("although");
});
test("英译中 40 题、考试隐藏答案、待确认、错题与重练", async ({ page: p }) => {
  p.on("dialog", (x) => x.accept());
  await visit(p, "words/模拟考试");
  await btn(p, "英文写中文").click();
  await p.getByText("开始考试").click();
  for (const [j, w] of seed.words.entries()) {
    await expect(p.locator(".word h2")).toHaveText(w.en);
    if (j !== 3)
      await p
        .locator("textarea")
        .fill(j === 1 ? "错误答案" : j === 0 ? "儘管" : w.zh);
    await expect(p.locator(".feedback")).toHaveCount(0);
    if (j === 4) {
      await p.reload();
      await expect(p.locator("textarea")).toHaveValue(w.zh);
    }
    if (j < 39) await btn(p, "下一题").click();
  }
  await p.locator(".controls button").nth(1).click();
  await expect(p.locator("main h2").first()).toContainText("38 / 40");
  await btn(p, "计为错误").click();
  await expect(p.locator("main h2").first()).toContainText("95%");
  await expect(p.locator("main .panel").first()).toContainText(
    "错误 1　未答 1",
  );
  await btn(p, "重练错题与未答").click();
  await expect(p.locator(".paper header")).toContainText("1 / 2");
});
test("随机抽取、禁止回退、拼写与超时", async ({ page: p }) => {
  await visit(p, "words/模拟考试");
  await btn(p, "中文写英文").click();
  await p.getByLabel("随机抽取部分").check();
  await p.getByLabel("抽取题量").fill("5");
  await p.getByLabel("允许返回").uncheck();
  await p.getByLabel("时限").fill("0.05");
  await p.getByText("开始考试").click();
  await expect(p.locator(".questionside .sheet button")).toHaveCount(5);
  await p.locator("textarea").pressSequentially("abcdf");
  await expect(p.locator("textarea")).toHaveValue("abcdf");
  await btn(p, "下一题").click();
  await expect(btn(p, "上一题")).toBeDisabled();
  await expect(p.locator("main h2").first()).toContainText("0 / 5", {
    timeout: 10000,
  });
});
test("单词导入导出、复制与隔离、归档恢复、删除", async ({ page: p }) => {
  await fresh(p);
  const saved = await dl(p, "导出");
  expect(JSON.parse(saved.toString()).words).toHaveLength(40);
  await start(p, "单词卡片");
  await p.locator(".word").click();
  await btn(p, "不认识").click();
  await btn(p, "保存退出").click();
  await visit(p, "words");
  await btn(p, "导入词库").click();
  await p.locator("dialog input[type=file]").first().setInputFiles(file(saved));
  await p.getByLabel("词库名称").fill("临时集合");
  await btn(p, "确认建立词库").click();
  await expect(p.locator("main")).toContainText("已学 0/40");
  await btn(p, "错词强化").click();
  await expect(p.locator(".wordrow")).toHaveCount(0);
  await btn(p, "管理词库").click();
  await btn(p, "复制为新库").click();
  await btn(p, "管理词库").click();
  await btn(p, "归档").click();
  await p.locator("summary").click();
  await p.getByText("恢复 临时集合 副本").click();
  p.on("dialog", (x) => x.accept());
  for (const name of ["临时集合 副本", "临时集合"]) {
    await p.getByLabel("当前词库").selectOption({ label: name });
    await btn(p, "管理词库").click();
    await btn(p, "删除词库").click();
  }
  await expect(p.locator(".wordrow")).toHaveCount(1);
  await expect(p.getByLabel("当前词库").locator("option")).toHaveCount(1);
});
test("释义编辑、同义评分、隐藏中文和备份恢复", async ({ page: p }) => {
  await visit(p, "words/快速复习");
  await btn(p, "隐藏全部中文").click();
  await expect(p.getByText("查看释义")).toHaveCount(40);
  await btn(p, "编辑 although").click();
  await p.getByLabel("可接受答案").fill("虽说；尽管");
  await btn(p, "保存释义").click();
  await btn(p, "单词练习").click();
  await start(p, "英文写中文");
  await p.locator("textarea").fill("雖 說。");
  await btn(p, "提交答案").click();
  await expect(p.locator(".feedback")).toContainText("回答正确");
  await btn(p, "保存退出").click();
  await visit(p, "settings");
  const backup = await dl(p, "完整备份 JSON");
  await p
    .locator("input[type=file]")
    .first()
    .setInputFiles(file(Buffer.from('{"version":55}')));
  await expect(p.getByRole("alert")).toBeVisible();
  await p.locator("input[type=file]").first().setInputFiles(file(backup));
  await btn(p, "确认导入").click();
  await p.reload();
  await visit(p, "words");
  await expect(p.locator("main")).toContainText("已学 1/40");
});
test("键盘选择、双向选择及答对自动前进", async ({ page: p }) => {
  for (const [mode, x] of [
    ["英文选中文", "虽然"],
    ["中文选英文", "although"],
  ]) {
    await visit(p, "words");
    await start(p, mode);
    await btn(p, "练习设置").click();
    await p.getByLabel("答对自动下一题").check();
    await btn(p, "关闭").click();
    const opts = await p.locator(".choices p").allTextContents();
    expect(opts).toContain(x);
    await p.keyboard.press("abcd"[opts.indexOf(x)]);
    await p.keyboard.press("Enter");
    await expect(p.locator(".paper header")).toContainText("第 2 /");
    await p.keyboard.press("ArrowLeft");
    await expect(p.locator(".feedback")).toContainText("回答正确");
    await btn(p, "保存退出").click();
  }
});
test("语境选词仿卷，25 题百分制、刷新续答、答题卡与重练", async ({
  page: p,
}) => {
  await visit(p, "words/模拟考试");
  await expect(btn(p, "语境选词")).toHaveAttribute("aria-pressed", "true");
  await btn(p, "仿卷 · 25 题 × 4 分").click();
  await expect(p.getByText("共 100 分")).toBeVisible();
  await p.getByText("开始考试").click();
  const seen = new Set<string>();
  for (let j = 0; j < 25; j++) {
    const sentence = await p.locator(".sentence").innerText();
    const w = seed.words.find((w) => sentence.includes(w.cloze.stem))!;
    expect(w).toBeDefined();
    seen.add(w.en);
    const choices = await p.locator(".choices span").allTextContents();
    const index = choices.indexOf(w.en);
    expect(index).toBeGreaterThan(-1);
    await p.keyboard.press("abcd"[(index + Number(j === 0)) % 4]);
    await expect(p.locator(".feedback,.right,.pronounce,.word")).toHaveCount(0);
    if (j === 0) {
      await p.reload();
      await expect(p.locator(".choices span")).toHaveText(choices);
      await expect(p.locator(".choices .selected span")).toHaveText(
        choices[(index + 1) % 4],
      );
    }
    if (j < 24) await btn(p, "下一题").click();
  }
  expect(seen.size).toBe(25);
  p.once("dialog", (d) => d.accept());
  await p.locator(".controls button").nth(1).click();
  await expect(p.locator("main h2").first()).toContainText("96 / 100");
  await expect(p.locator(".answerMap .incorrect")).toHaveCount(1);
  await expect(p.locator(".answerMap .correct")).toHaveCount(24);
  await expect(p.locator(".feedback")).toHaveCount(25);
  await btn(p, "重练错题与未答").click();
  await expect(p.locator(".paper header")).toContainText("1 / 1");
  await expect(p.locator(".sentence")).toBeVisible();
});
test("连点选项后立即断网刷新保留最后一次改选", async ({ page: p, context }) => {
  await visit(p, "words/模拟考试");
  await btn(p, "仿卷 · 25 题 × 4 分").click();
  await p.getByText("开始考试").click();
  await expect(p.locator(".sentence")).toBeVisible();
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  for (const k of [0, 3, 1]) {
    await p.locator(".choices button").nth(k).click();
    await p.reload();
    await expect(p.locator(".choices button").nth(k)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
});
test("浏览器关闭重开保留进度", async ({}, info) => {
  const dir = info.outputPath("profile");
  const launch = () =>
    chromium.launchPersistentContext(dir, {
      headless: true,
      baseURL: info.project.use.baseURL,
    });
  let c = await launch();
  let p = await c.newPage();
  await fresh(p);
  await start(p, "中文写英文");
  await p.locator("textarea").fill("although");
  await btn(p, "提交答案").click();
  await expect(p.locator(".feedback")).toContainText("回答正确");
  await btn(p, "保存退出").click();
  await expect(p.locator("main")).toBeVisible();
  await c.close();
  c = await launch();
  p = await c.newPage();
  await visit(p, "words");
  await expect(p.locator("main")).toContainText("已学 1/40");
  await c.close();
});
