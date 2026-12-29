# 学习内容维护

## 本机私有内容

进入对应学科，选择「添加资料」，选择章节、考试范围、知识点笔记、学习资料、课堂 PPT、老师原题或模拟试卷。设置日期、章节和范围，输入 Markdown 或添加附件。在「资料与章节」查看和编辑。附件保存在浏览器，可下载后用本地程序打开。导入可作答试卷时在「设置与数据」选择学科包 JSON，核对预览。格式错误、同科 ID 重复或找不到子题将阻止导入。

## 已授权公开的内容

复制 [资料模板](../templates/subject.json) 到 content/chinese、english、computer 或 iot 下的独立 JSON 文件。文件夹必须和 subject 一致。模板与测试不参与生产内容扫描。附件放 public/materials/对应学科/，url 或 image 写 ./materials/… 。Markdown 笔记使用 body，支持 GFM 表格、图片和美元符号公式，笔记模板在 templates/note.md。禁止提交未授权资料或把私人资料作为构建样例。

- version 为 1。questions 和 materials 是数组。id 只用英文、数字、下划线、短横线。学科内不可重复或重用已有 ID。chapter、scope、topic、source 分别用于章节、考试范围、知识点、来源筛选。
- 题型为单选题、多选题、判断题、填空题、程序填空题、代码选择题、简答题、计算题、阅读理解题、完形填空题、默写题、综合题。options 放选项原文，answers 放正确选项原文数组或可接受的完整答案，多选不计顺序。判断也必须填两个选项。手动核对设 manual 为 true。主观阅读、简答、综合默认人工确认。多空和阅读按独立题 ID 分开，用相同 passage 关联共用材料。
- stem、analysis 可写 Markdown。formula 只填 TeX 公式主体。code 保留原缩进与换行，language 可填 python、cpp、javascript。difficulty、points、tags 支持难度、正分值和标签。不要执行导入代码。
- 试卷用 materials 中一项，type 设为模拟试卷，questionIds 按顺序引用同文件同科题目，minutes 为分钟，0 不限时。date 为 YYYY-MM-DD，未知留空。发布前核对题数、范围、答案、来源、所有题目 ID、总分与引用。

完整输入约束见 [Schema](../schemas/subject.schema.json)。新增内容后按 [测试流程](TESTING.md) 验收和提交。