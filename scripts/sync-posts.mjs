import { readFile, lstat, mkdir, readdir, realpath, copyFile } from "node:fs/promises"
import { dirname, join, resolve, relative, isAbsolute, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { homedir } from "node:os"

const root = fileURLToPath(new URL("../", import.meta.url))
const dest = join(root, "content", "posts")
const args = process.argv.slice(2)
const apply = args.includes("--apply")
const paths = args.filter((s) => s !== "--apply")
if (paths.length > 1 || paths.some((p) => !p.trim() || p.startsWith("-"))) {
  throw new Error("用法：npm run sync -- [文章目录] [--apply]")
}
const source = await realpath(
  resolve(paths[0] || process.env.POSTS_DIR || join(homedir(), "ob/Joy/04archive/posts")),
)
const ignored = new Set(["private", "templates", "node_modules", "desktop.ini", "thumbs.db"])
const missing = (err) => {
  if (err.code !== "ENOENT") throw err
}
const stat = (file) => lstat(file).catch(missing)
const within = (a, b) => {
  const d = relative(a, b)
  return !isAbsolute(d) && d !== ".." && !d.startsWith(".." + sep)
}

async function plan(folder = "") {
  const dir = join(dest, folder)
  const target = await stat(dir)
  if (target && (!target.isDirectory() || target.isSymbolicLink()))
    throw new Error("目标目录无效 " + dir)
  const jobs = []
  for (const e of await readdir(join(source, folder), { withFileTypes: true })) {
    if (e.name.startsWith(".") || ignored.has(e.name.toLowerCase())) continue
    const name = join(folder, e.name)
    if (e.isSymbolicLink()) throw new Error("请先检查符号链接 " + name)
    if (e.isDirectory()) {
      jobs.push(...(await plan(name)))
    } else if (
      e.isFile() &&
      /\.(md|png|jpe?g|gif|webp|svg|avif|pdf|mp[34]|webm|wav|ogg)$/i.test(name)
    ) {
      const from = join(source, name)
      const to = join(dest, name)
      const previous = await stat(to)
      if (previous && (!previous.isFile() || previous.nlink > 1))
        throw new Error("目标文件无效 " + name)
      if (previous && (await readFile(from)).equals(await readFile(to))) continue
      jobs.push({ from, to, name, action: previous ? "更新" : "新增" })
    }
  }
  return jobs
}

if (
  (await lstat(join(root, "content"))).isSymbolicLink() ||
  within(dest, source) ||
  within(source, dest)
) {
  throw new Error("请使用独立的来源和目标目录")
}
const jobs = await plan()
for (const job of jobs) console.log(job.action, job.name)
if (apply) {
  for (const { from, to } of jobs) {
    await mkdir(dirname(to), { recursive: true })
    await copyFile(from, to)
  }
}
console.log(
  (apply ? "已同步" : "仅预览") + " " + jobs.length + " 个文件。目标中独有的文件全部保留。",
)
