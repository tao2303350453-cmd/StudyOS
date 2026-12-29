# StudyOS 选型记录
先用 GitHub API 核对默认分支、树、许可证和归档状态，再按提交读取源码。下列日期为仓库 pushed_at 的 UTC 日期，十项在取样时均未归档。推送可能来自机器人，不等同于质量或安全保证。只阅读所列源码与部分测试，未执行上游测试套件，未复制代码、素材或题库。

## [Anki](https://github.com/ankitects/anki)
Rust、Python、Qt · AGPL-3.0-or-later，部分 BSD-3 · 2026-12-24 · fd8bcb46c

卡片调度。review.rs 区分过期天数、遗忘和各评分的下一状态。采用四档回忆、自评后安排下一次；桌面集合和同步服务太重，不搬运实现。

[LICENSE](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/LICENSE) / [review.rs](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/scheduler/states/review.rs)

## [AnkiDroid](https://github.com/ankidroid/Anki-Android)
Android、Kotlin、Compose · GPL-3.0 · 2026-12-28 · 123506485

移动复习。setupAnswerButtons 单独订阅下次时间，仪器测试区分答案锚点与保持滚动。采用独立操作区，切题才滚回顶部，DOM 坐标断言代替原生控件。

[ReviewerFragment.kt](https://github.com/ankidroid/Anki-Android/blob/123506485baea46992e1a8cdb143fc7dd7942254/AnkiDroid/src/main/java/com/ichi2/anki/ui/windows/reviewer/ReviewerFragment.kt) / [ReviewerFragmentScrollTest.kt](https://github.com/ankidroid/Anki-Android/blob/123506485baea46992e1a8cdb143fc7dd7942254/AnkiDroid/src/androidTest/java/com/ichi2/anki/ReviewerFragmentScrollTest.kt)

## [Moodle](https://github.com/moodle/moodle)
PHP、SQL · GPL-3.0 · 2026-12-15 · a8cfae9d7

在线测评。start_attempt / apply_attempt_state 保存选项映射，grade_response 多选可累计并限制分数。保留试卷快照，简化为集合全对，不采用依赖后端的部分得分体系。

[question.php](https://github.com/moodle/moodle/blob/a8cfae9d7aa3eab9c4771e5f667eef0f60c92b2c/public/question/type/multichoice/question.php)

## [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)
TypeScript · MIT · 2026-12-29 · 2215abe1c

调度库。Card、ReviewLog 分离，SchedulerCore 把时间和打分抽象出去。采用可注入时钟和事件记录。小词表、短考期需要明确截止日，暂不做长期参数拟合。

[models.ts](https://github.com/open-spaced-repetition/ts-fsrs/blob/2215abe1c08edb92fe05fa6553106e7d8056d830/packages/fsrs/src/legacy/models.ts) / [scheduler.ts](https://github.com/open-spaced-repetition/ts-fsrs/blob/2215abe1c08edb92fe05fa6553106e7d8056d830/packages/srs-kit/src/scheduler/scheduler.ts)

## [Py-FSRS](https://github.com/open-spaced-repetition/py-fsrs)
Python · MIT · 2026-12-28 · cd2136747

记忆建模。scheduler 分离稳定度、难度和学习步骤；测试用连续正确和近似值校验。借鉴重复回放测试，不在前端引入 Python 运行环境。

[scheduler.py](https://github.com/open-spaced-repetition/py-fsrs/blob/cd21367473dc237e2e001f8b29cda8658d97a4fd/fsrs/scheduler.py) / [test_basic.py](https://github.com/open-spaced-repetition/py-fsrs/blob/cd21367473dc237e2e001f8b29cda8658d97a4fd/tests/test_basic.py)

## [Qwerty Learner](https://github.com/RealKai42/qwerty-learner)
TypeScript、React · GPL-3.0 · 2026-12-29 · 91804490b

拼写训练。WordRecord 同时保留 dict、chapter、timing 和 wrongCount，听写端到端测试验证设置保留。借鉴词库作用域，增加稳定词 ID，中文输入不能逐键评分。

[record.ts](https://github.com/RealKai42/qwerty-learner/blob/91804490b6adbfcf8601fa90970810e8f8ae297e/src/utils/db/record.ts) / [dictation-sound.spec.ts](https://github.com/RealKai42/qwerty-learner/blob/91804490b6adbfcf8601fa90970810e8f8ae297e/tests/e2e/dictation-sound.spec.ts)

## [Logseq](https://github.com/logseq/logseq)
ClojureScript · AGPL-3.0 · 2026-12-29 · da145f0ab

笔记转卡片。属性和调度状态双向转换，测试覆盖多层标签继承。采用可移植 JSON 和知识点标签，暂不维护图数据库及继承关系。

[fsrs.cljs](https://github.com/logseq/logseq/blob/da145f0ab6bd1383577f0e9474da1ac92de892b1/src/main/frontend/extensions/fsrs.cljs) / [fsrs_test.cljs](https://github.com/logseq/logseq/blob/da145f0ab6bd1383577f0e9474da1ac92de892b1/src/test/frontend/extensions/fsrs_test.cljs)

## [Kolibri](https://github.com/learningequality/kolibri)
Django、Vue · MIT · 2026-12-27 · 1c2bddeb2

离线教学。AbstractExam 管理题源与固定顺序，归档时间有模型测试。采用显式试卷范围和归档，单人学习无需班级权限系统。

[models.py](https://github.com/learningequality/kolibri/blob/1c2bddeb26bfd1ee476a94d10642320f0eca924c/kolibri/core/exams/models.py) / [test_models.py](https://github.com/learningequality/kolibri/blob/1c2bddeb26bfd1ee476a94d10642320f0eca924c/kolibri/core/exams/test/test_models.py)

## [H5P Question Set](https://github.com/H5P/h5p-question-set)
JavaScript、H5P · MIT（library.json） · 2026-12-03 · a961bacde

连续作答。randomizeQuestionOrdering 产生顺序，getCurrentState 聚合各子题。采用快照与进度卡，去掉内容宿主依赖，以底部固定行代替随内容重排的导航。

[questionset.js](https://github.com/H5P/h5p-question-set/blob/a961bacde0afcd4711abc8afaf68cdaf1bfc7177/js/questionset.js) / [library.json](https://github.com/H5P/h5p-question-set/blob/a961bacde0afcd4711abc8afaf68cdaf1bfc7177/library.json)

## [deploy-pages](https://github.com/actions/deploy-pages)
JavaScript、Actions · MIT · 2026-09-07 · 368f82528

静态发布。Deployment 解析制品、查询状态，Jest 模拟 OIDC 和错误。直接使用官方发布动作，限制部署作业权限，不用长效令牌。依赖 Pages 启用与账号权限。

[deployment.js](https://github.com/actions/deploy-pages/blob/368f82528645a54fb793d4d04e342629a3f51346/src/internal/deployment.js) / [deployment.test.js](https://github.com/actions/deploy-pages/blob/368f82528645a54fb793d4d04e342629a3f51346/src/__tests__/internal/deployment.test.js)

## 联合决策
练习按词库内的词 ID 或学科内的题 ID 聚合，计时、错答、收藏、答题卡共用范围。桌面保留侧栏和答题卡，手机用底栏和抽屉。输入框与 IME 独占字母键。导入走预览、校验和新 ID，整库恢复单独处理。GitHub 工作流仅构建版本化资料，AI 修改也必须通过验证脚本。

参考 [SM-2 原算法](https://super-memory.com/english/ol/sm2.htm) 与 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。具体差异见 ARCHITECTURE.md。