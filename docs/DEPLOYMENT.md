# GitHub Pages 发布

[仓库](https://github.com/tao2303350453-cmd/StudyOS) · [Actions](https://github.com/tao2303350453-cmd/StudyOS/actions/workflows/pages.yml) · [正式站点](https://tao2303350453-cmd.github.io/StudyOS/)

仓库 Settings → Pages → Source 选 GitHub Actions。遵循 [官方工作流文档](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。仅 main 推送或在 main 手动运行可以发布，PR 运行检查。check 使用只读权限，构建后在 Chromium 测试。publish 只申请 Pages 写入与 OIDC，下载站点制品并发布。前端不放 API 密钥。公开仓库和发布文件均可被他人读取。

1. 本地 npm ci，npx playwright install chromium，npm run check。先 git status，再逐路径 git add，核对 git diff --cached --stat 与文件内容。不要提交个人备份、凭据、真实浏览器目录、未授权内容。
2. 记录变更并正常提交、推送。分支保护启用时走 PR。用 gh run list 与 gh run view 查看检查和发布，失败时读取失败日志，修复后重跑。回退使用 git revert 创建反向提交。
3. 打开正式地址和 #words，检查全部学科、选词、交卷、刷新和离线。可在独立测试浏览器设置 LIVE_URL 为正式网址（以 / 结尾）后 npm run e2e，不向站点提交数据。
4. 首次加载后等待离线就绪。旧页面仍在用老版本时先关闭所有该站标签页再重新进入。更新不能依靠清空用户数据库。