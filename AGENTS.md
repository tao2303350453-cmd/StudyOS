# StudyOS 维护约定

本项目服务高中阶段多次考试。用户给定考试资料，内容整理与程序维护分开。先核实学科、考试范围、原始编号、词形和可公开范围。缺少资料时保留空状态，未核对的释义保持 reviewed=false。不得在未经同意的情况下发布课件、原题、个人信息、私人备份、凭据或新增词表。公开仓库的提交历史也公开。

## 工作顺序

1. 读取 README.md、对应指南及当前 git status。先找已有代码路径。新增资料通常只改 content 下文件。不整体重写，不覆盖不相关改动，不强推，不改变仓库可见性。
2. 授权公开的资料使用 templates 复制模板并替换占位字段。私有资料在仓库外生成可导入的 JSON，交给本机导入，切勿提交。只使用有权限的内容，区分老师原题、参考解答和派生题。原题、单词和编号逐项比对，有疑问记录待确认。
3. 检查 schemas 下的输入规范。运行 npm run validate，再运行 npm run check。变更数据结构时增量迁移，执行 npx tsx scripts/schemas.ts，同步模板、文档、旧数据测试。不要清空 IndexedDB 或以覆盖旧记录解决错误。
4. 更新 CHANGELOG.md，写明范围、校验数量、测试结果和局限。仅提交审阅过的路径。按 docs/DEPLOYMENT.md 发布并实际验站。区分本地、CI、线上及实机结果。

## 目录与约束

- src/main.tsx 使用哈希导航与自适应外壳。Dashboard.tsx 负责首页、统计与推荐。Subject.tsx 服务语文 chinese、英语 english、电脑 computer、物联网 iot。Vocabulary.tsx 负责独立词库与考试配置。Quiz.tsx 统一作答、结果和人工核对。Rich.tsx 处理 Markdown、KaTeX、代码。Settings.tsx 与 store.ts 管理 Dexie、文件与恢复。model.ts 是数据规范，engine.ts 是评分与调度，import.ts 解析文本。
- 每次新考试在 content/english/vocabulary/sets 新建独立文件，用全新 id。词条 id 在库内唯一，no、en 保持原文，zh 是核心意思，aliases 是可接受的完整答案。不要把同形词跨库去重。进度、收藏和错词的键为 v:库ID:词ID，考试快照保存 deck。选项从当前库选取并排除重叠释义。任何推荐、错词或随机组卷都不能自动合并旧词库。归档保留数据。
- 各科在 content/学科/ 下新增 JSON。知识点用 materials 项，题目用 questions 项，题型见 model.ts 的 kinds。每题的 id、subject、kind、stem、answers 必填，其他字段见模板；选择答案存选项原文。模拟试卷以 questionIds 引用同包题目，不跨科。阅读子题按相同 passage 分开建题。静态附件放在 public/materials/学科/，链接用 ./materials/…。
- runs 记录 id、subject、可选 deck、exam、minutes、back、start/end 毫秒、seconds、index 和 items。每个 item 保存原题 q、可选 word、mode、input/picks、mark、result、level、at。考试前不写入评分，不允许提前显示参考答案。历史题序、选项、得分和原始内容应可复原。
- 桌面侧栏与右侧答题卡，手机底部导航与答题卡抽屉。固定 .studio 内只有 .question 滚动正文；.controls 是独立行，不能放入题干、解析或随图片变化。保留安全区、虚拟键盘适配、可触控面积、IME 和输入框保护。修改后实测六种尺寸按钮坐标与深色模式。
- 语境选词按词条提供 cloze.stem、distractors、analysis。模板在 templates/vocabulary-cloze.json。保证每个句子只有一个正确选项，干扰项属于同一词库。严禁将原卷照片作为网站资源提交。
- 测试样例仅在 tests 中构造。正式初始内容严格为 161–200。测试不得操作真实用户浏览器资料。敏感数据禁止放入日志、截图、CI 制品和 Git。