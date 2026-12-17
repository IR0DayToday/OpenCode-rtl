const fs = require("node:fs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { execFileSync } = require("node:child_process")
const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "rtl-test-"))
const run = action => execFileSync(process.execPath, [path.join(__dirname, "manage.cjs"), action],
  { env: { ...process.env, XDG_CONFIG_HOME: dir } })
const file = path.join(dir, "opencode", "opencode.json")
const read = () => JSON.parse(fs.readFileSync(file, "utf8"))
run("install")
run("install")
assert.deepEqual(read().plugins, [path.join(__dirname, "plugin").replaceAll("\\", "/")])
run("remove")
assert.deepEqual(read(), {})
const baseline = { plugins: ["another-plugin"], model: "test" }
fs.writeFileSync(file, JSON.stringify(baseline))
run("install")
run("remove")
assert.deepEqual(read(), baseline)
const source = fs.readFileSync(path.join(__dirname, "plugin/gui-experimental.cjs"), "utf8")
fs.writeFileSync(path.join(dir, "test.html"), `<!doctype html><meta charset="utf-8">
<div data-slot="text-part-body"><div data-component="markdown" dir="auto">
<p id="mixed">OpenCode برای آزمایش متن فارسی</p>
<p id="en">English example containing سلام</p>
<p id="fa">آزمایش <code id="inline">veryLongIdentifier()</code></p>
<pre><code id="code">var a = 1</code></pre></div></div>
<div data-slot="user-message-text" id="user" dir="auto">سلام دنیا</div>
<div data-component="markdown" id="outside">File preview</div>
<script>
const module = {}, require = () => ({ Style: "style" })
${source}
const cleanup = module.exports.setup({add(key,value){
  document.head.appendChild(document.createElement(key)).textContent = value
}})
const el = id => document.getElementById(id)
const check = (id, dir, align) => {
  const s = getComputedStyle(el(id))
  if (s.direction !== dir || s.textAlign !== align) throw Error(id + s.direction + s.textAlign)
}
window.onerror = msg => {document.title = msg}
check("mixed","rtl","right")
check("en","ltr","left")
check("fa","rtl","right")
check("inline","ltr","left")
check("code","ltr","left")
check("user","rtl","right")
check("outside","ltr","start")
el("en").firstChild.data = "پاسخ جدید"
el("en").insertAdjacentHTML("afterend",'<p id="new">New paragraph</p>')
setTimeout(() => {
  check("en","rtl","right")
  check("new","ltr","left")
  cleanup()
  if(document.querySelector("[data-oc-chat-dir]")) throw Error("cleanup")
  document.title = "PASS"
}, 300)
</script>`)
console.log(path.join(dir, "test.html"))
