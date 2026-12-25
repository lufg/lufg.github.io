import { readFile, readdir, stat } from "node:fs/promises"
import { join, relative, sep } from "node:path"

const root = process.argv[2] || "public"
const host = "https://lufrank.com"
const files = new Set()
async function collect(path) {
  for (const e of await readdir(path, { withFileTypes: true })) {
    const f = join(path, e.name)
    if (e.isDirectory()) await collect(f)
    else if (e.isFile()) files.add("/" + relative(root, f).split(sep).join("/").normalize("NFC"))
  }
}
await collect(root)
for (const name of ["/index.html", "/posts/index.html", "/about.html", "/index.xml", "/CNAME"]) {
  if (!files.has(name) || !(await stat(join(root, name))).size)
    throw new Error("缺少构建结果 " + name)
}
let count = 0
const errors = new Set()
for (const name of files) {
  if (!name.endsWith(".html") || name === "/404.html") continue
  const page = await readFile(join(root, name), "utf8")
  const base = new URL(name.replace(/index\.html$/, ""), host)
  const html = page.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
  for (const match of html.matchAll(/<(?:a|img|source)\b[^>]*?\s(?:href|src)=["']([^"']+)["']/gi)) {
    const ref = match[1].replaceAll("&amp;", "&")
    if (ref.startsWith("#")) continue
    try {
      const url = new URL(ref, base)
      if (url.origin !== host) continue
      const path = decodeURIComponent(url.pathname).normalize("NFC")
      count++
      if ([path, path + ".html", path.replace(/\/?$/, "/index.html")].some((f) => files.has(f)))
        continue
    } catch {
      /* report malformed links below */
    }
    errors.add(name + " → " + ref)
  }
}
console.log("站内链接与图片检查", count, "处。无法解析", errors.size, "处。")
if (errors.size) {
  console.error([...errors].join("\n"))
  process.exitCode = 1
}
