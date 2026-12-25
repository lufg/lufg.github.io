# 微光

[lufrank.com](https://lufrank.com) 的文章和 Quartz 站点源码。正文在 `content/posts/`，首页及关于页在 `content/`，站点配置见 `quartz.config.ts` 和 `quartz.layout.ts`。

## 同步文章

使用 Node.js 22 和 npm 10.9.2 或更高版本。在新检出的仓库里运行 `npm ci` 安装锁定依赖。

```sh
npm run sync -- "/path/to/posts"
npm run sync -- "/path/to/posts" --apply
git diff -- content/posts
git status --short content/posts
```

第一条只预览，第二条才会新增和更新文件。可以用环境变量 `POSTS_DIR` 指定来源，默认读取用户主目录下的 `ob/Joy/04archive/posts`。仅指定准备公开的文章目录。同步跳过隐藏文件、private、templates 和不支持的类型，遇到符号链接会停止。仅存在于目标的文件会保留，改名或下架需另行核对。

## 验证和发布

- 在全新检出中运行 `npm run verify`，依次检查类型和代码格式、执行测试、构建站点、检查站内链接及图片。
- 如果已有 `public` 目录且其中有文件，构建会停止。指定一个新目录即可继续，例如 `npx quartz build --output backups/preview-01`，再运行 `npm run check:links -- backups/preview-01`。本地预览可加 `--serve`。
- 针对 `v4` 的拉取请求仅做验证。推送至 `v4` 时使用相同验证，全部通过后才部署到 GitHub Pages。

基于 [Quartz v4](https://quartz.jzhao.xyz/) 构建，保留原项目的 [MIT 许可](LICENSE.txt)。
