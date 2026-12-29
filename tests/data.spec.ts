import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
const btn = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
test("并发标签页产生冲突后停止写入", async ({ page: p, context }) => {
  const other = await context.newPage();
  for (const x of [p, other]) {
    await x.goto("./#settings");
    await expect(x.locator("h1")).toBeVisible();
  }
  await p.getByLabel("主题").selectOption("深色");
  await p.reload();
  await expect(p.getByLabel("主题")).toHaveValue("深色");
  await other.getByLabel("主题").selectOption("浅色");
  await expect(other.locator(".fatal")).toBeVisible();
  await other.getByLabel("主题").selectOption("自动");
  await p.reload();
  await expect(p.getByLabel("主题")).toHaveValue("深色");
});
test("独立浏览器恢复笔记和附件，保留文件内容与名称", async ({
  page: p,
  browser,
}, info) => {
  await p.goto("./#iot");
  await btn(p, "添加资料").click();
  await p.getByLabel("标题").fill("本地笔记");
  await p.locator("dialog select").selectOption("知识点笔记");
  await p.locator("dialog textarea").fill("|A|B|\n|---|---|\n|1|2|");
  await p
    .locator("dialog input[type=file]")
    .setInputFiles({
      name: "note.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("local only"),
    });
  await btn(p, "保存到本机").click();
  await btn(p, "资料与章节").click();
  await expect(p.locator("table td")).toHaveCount(2);
  await btn(p, "设置与数据").click();
  const event = p.waitForEvent("download");
  await btn(p, "完整备份 JSON").click();
  const next = await browser.newPage({ baseURL: info.project.use.baseURL });
  await next.goto("./#settings");
  await next
    .locator("input[type=file]")
    .first()
    .setInputFiles(await (await event).path());
  await btn(next, "确认导入").click();
  await expect(next.locator("dialog")).toHaveCount(0);
  await btn(next, "物联网").click();
  await btn(next, "资料与章节").click();
  const wait = next.waitForEvent("download");
  await btn(next, "下载附件").click();
  const file = await wait;
  expect(file.suggestedFilename()).toBe("note.txt");
  expect(readFileSync(await file.path(), "utf8")).toBe("local only");
  await next.close();
});
test("带子题的试卷、收藏、错题与范围筛选", async ({ page: p }) => {
  const questions = ["r1", "r2"].map((id) => ({
    id,
    subject: "chinese",
    chapter: "章节甲",
    scope: "范围甲",
    topic: "专题甲",
    kind: "阅读理解题",
    passage: "共同材料",
    stem: id,
    options: ["一", "二"],
    answers: ["一"],
  }));
  const materials = [
    {
      id: "paper",
      subject: "chinese",
      type: "模拟试卷",
      title: "试卷甲",
      questionIds: ["r2", "r1"],
      minutes: 20,
    },
  ];
  await p.goto("./#settings");
  await p
    .locator("input[type=file]")
    .last()
    .setInputFiles({
      name: "pack.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ version: 1, questions, materials })),
    });
  await btn(p, "确认导入").click();
  await btn(p, "语文").click();
  await p.getByLabel("考试范围").selectOption("范围甲");
  await expect(p.locator("main .rich").first()).toHaveText("共同材料");
  await btn(p, "模拟试卷").click();
  await p.getByText("开始试卷").click();
  await expect(p.locator(".paper")).toContainText("r2");
  await btn(p, "收藏").click();
  await p.locator(".choices button").last().click();
  await btn(p, "下一题").click();
  await p.locator(".choices button").first().click();
  p.once("dialog", (x) => x.accept());
  await p.locator(".controls button").nth(1).click();
  await expect(p.locator("main h2").first()).toContainText("1 / 2");
  await btn(p, "语文").click();
  for (const t of ["错题本", "收藏夹"]) {
    await btn(p, t).click();
    await expect(p.locator("main h2").first()).toContainText("1 题");
  }
});
