import { test, expect, type Page } from "@playwright/test";
const goto = async (p: Page, x: string) => {
  await p.goto("./#" + x);
  await expect(p.locator("main")).toBeVisible();
};
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const fixture = {
  version: 1,
  questions: [
    "短",
    "长".repeat(900),
    "阅读",
    "插图",
    "代码",
    "公式与表格",
    "简答",
  ].map((stem, j) => ({
    subject: "computer",
    id: "t" + j,
    stem,
    kind:
      j === 1
        ? "单选题"
        : j === 2
          ? "阅读理解题"
          : j === 6
            ? "简答题"
            : "填空题",
    answers: ["A"],
    options: j === 1 ? ["A", "B", "C", "D"] : [],
    passage: j === 2 ? "文章。".repeat(1500) : "",
    image: j === 3 ? "./mark.svg" : "",
    code: j === 4 ? "if True:\n    print(42)\n".repeat(50) : "",
    formula: j === 5 ? "x^2+y^2" : "",
    analysis: "解析很长。".repeat(900),
  })),
};
for (const [width, height] of [
  [375, 812],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1366, 768],
  [1920, 1080],
]) {
  test("坐标与触控 " + width, async ({ browser }, info) => {
    const touch = width < 1000,
      ctx = await browser.newContext({
        viewport: { width, height },
        isMobile: touch,
        hasTouch: touch,
        baseURL: info.project.use.baseURL,
      });
    const p = await ctx.newPage();
    const errors: string[] = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const fit = async () => {
      expect(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    };
    await goto(p, "home");
    await fit();
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: "output/playwright/home-" + width + ".png" });
    if (width < 700) {
      await button(p, "学科").tap();
      await button(p, "电脑").tap();
      await expect(p.locator("h1")).toHaveText("电脑");
    }
    await goto(p, "settings");
    await p
      .locator("input[type=file]")
      .last()
      .setInputFiles({
        name: "test.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(fixture)),
      });
    await button(p, "确认导入").click();
    await goto(p, "computer");
    await button(p, "开始答题").click();
    const controls = p.locator(".controls button");
    await expect(controls).toHaveCount(3);
    const boxes = () =>
      controls.evaluateAll((bs) =>
        bs.map((b) => b.getBoundingClientRect().toJSON()),
      );
    const original = await boxes();
    expect(original[0].bottom).toBeLessThanOrEqual(height);
    expect(original[0].right).toBeLessThan(original[1].left);
    expect(original[1].right).toBeLessThan(original[2].left);
    for (let j = 0; j < 7; j++) {
      await expect(p.locator(".paper header")).toContainText(
        "第 " + (j + 1) + " /",
      );
      await fit();
      expect(await boxes()).toEqual(original);
      if (j === 3)
        await p
          .locator(".paper img")
          .evaluate((img: HTMLImageElement) => img.decode());
      if (j === 4) await expect(p.locator(".lineNum")).toHaveCount(101);
      if (j === 5) await expect(p.locator(".katex")).toBeVisible();
      if (j === 1) await p.locator(".choices button").first().click();
      else await p.locator("textarea").fill("A");
      await controls.nth(1).click();
      await expect(p.locator(".feedback")).toBeVisible();
      await p
        .locator(".question")
        .evaluate((x) => (x.scrollTop = x.scrollHeight));
      expect(await boxes()).toEqual(original);
      if (j === 2) await button(p, "确认正确").click();
      if (j !== 6) await controls.last().click();
    }
    await button(p, "确认正确").click();
    await controls.last().click();
    await expect(p.locator("main h2").first()).toContainText("7 / 7 分");
    await goto(p, "words");
    await button(p, "英文选中文").click();
    await p.getByText("开始练习").click();
    await expect(p.locator(".word")).toContainText("although");
    expect(await boxes()).toEqual(original);
    await p.screenshot({ path: "output/playwright/quiz-" + width + ".png" });
    if (width < 700) {
      await button(p, "打开答题卡").tap();
      await p.locator("dialog .sheet button").nth(1).tap();
      await expect(p.locator(".word")).toContainText("nonstop");
    }
    await p.emulateMedia({ colorScheme: "dark" });
    await fit();
    await p.screenshot({ path: "output/playwright/dark-" + width + ".png" });
    await goto(p, "words/模拟考试");
    await p.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await p.getByText("开始考试").click();
    await expect(p.locator(".sentence")).toContainText("Mia kept running");
    await expect(p.locator(".choices button")).toHaveCount(4);
    expect(await boxes()).toEqual(original);
    await fit();
    await p.screenshot({
      path: "output/playwright/sentence-" + width + ".png",
      animations: "disabled",
    });
    await p.locator(".choices button").first().click();
    await controls.last().click();
    await expect(p.locator(".sentence")).toContainText("Shanghai");
    expect(await boxes()).toEqual(original);
    await goto(p, "words/模拟考试");
    await button(p, "英文写中文").click();
    await p.getByText("开始考试").click();
    await p.locator("textarea").focus();
    if (touch) {
      await p.setViewportSize({ width, height: height - 320 });
      await expect(p.locator("textarea")).toBeInViewport();
      await expect(controls.last()).toBeInViewport();
      await fit();
    }
    expect(errors).toEqual([]);
    await ctx.close();
  });
}
