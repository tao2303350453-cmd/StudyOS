# StudyOS

[打开学习工作台](https://tao2303350453-cmd.github.io/StudyOS/) · [直接进入英语词库](https://tao2303350453-cmd.github.io/StudyOS/#words) · [维护入口](AGENTS.md)

面向高中复习的本地优先 Web 应用。随站内容只有 Vocabulary 161–200 的 40 个单词，原编号和词形保留。中文释义为待审核的学习参考。语文、电脑、物联网和英语其他模块等待导入。

## 开始使用

- [英语模拟考试](https://tao2303350453-cmd.github.io/StudyOS/#words/模拟考试) 默认使用当前首份词库的语境选词题。每题一句英文、一个空格和四个英文选项。支持 25 题百分制仿卷或全库 40 题，交卷后点答题卡查看解析。语境题为配套原创练习。
- 首页点「开始复习」翻卡，或在「英语词库」里选英译中、反向拼写、双向选择、错词强化和模拟考试。快速复习可隐藏中文、编辑和打印。
- 各科「资料与章节」管理本机笔记、附件和考试日期。「设置与数据」预览导入题库 JSON，支持 Markdown、表格、公式、代码、图片和按题 ID 组卷。
- 离开答题页后可从首页或统计页继续。考试离开仍计时。考试提交前不反馈答案，主观题与未匹配的中文释义交由自己确认。
- 首次使用先联网，等离线缓存就绪。缓存新版本后关闭该站全部标签页再打开。浏览器隐私模式、清理存储和更换设备可能导致本机数据不可用。

**备份**　设置与数据 → 完整备份 JSON。在另一浏览器选择恢复完整备份，核对数量后确认替换。备份含本机资料与个人记录，请自行妥善保存。没有账号、服务器同步或必需的 AI 密钥。公开仓库和站点中的文件对访客可见。

## 开发

使用 Node.js 24 和 npm。首次运行依次执行以下命令。

```sh
npm ci
npx playwright install chromium
npm run check
npm run dev
```

仅生产构建注册 Service Worker。用 npm run build 和 npm run preview 检查离线行为。发布流程只上传 dist。第三方组件声明随构建输出到 [THIRD_PARTY_NOTICES.txt](https://tao2303350453-cmd.github.io/StudyOS/THIRD_PARTY_NOTICES.txt)。

## 文档

[调研](docs/RESEARCH.md) · [架构](docs/ARCHITECTURE.md) · [内容规范](docs/CONTENT_GUIDE.md) · [词库操作](docs/VOCABULARY_GUIDE.md) · [测试](docs/TESTING.md) · [发布](docs/DEPLOYMENT.md) · [变更记录](CHANGELOG.md)