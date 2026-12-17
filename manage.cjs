const fs = require("node:fs")
const path = require("node:path")
const os = require("node:os")
const action = process.argv[2]
const config = path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "opencode")
const file = path.join(config, "opencode.json")
const plugin = path.join(__dirname, "plugin").replaceAll("\\", "/")

if (!["install", "remove"].includes(action)) throw Error("Use node manage.cjs install or remove")
const exists = fs.existsSync(file)
if (!exists && ["opencode.jsonc", "config.json"].some(name => fs.existsSync(path.join(config, name)))) {
  throw Error("Existing alternative config detected. Edit its plugins list manually. Path: " + plugin)
}
const original = exists ? fs.readFileSync(file, "utf8") : "{}"
const data = JSON.parse(original.replace(/^\uFEFF/, ""))
if (!data || typeof data !== "object" || Array.isArray(data) ||
    ("plugins" in data && !Array.isArray(data.plugins))) throw Error("Unsupported config. No changes made.")
const entries = data.plugins || []
if (action === "install") {
  fs.accessSync(path.join(plugin, "gui-experimental.cjs"))
  if (entries.includes(plugin)) process.exit(0)
  data.plugins = [...entries, plugin]
} else {
  if (!entries.includes(plugin)) process.exit(0)
  data.plugins = entries.filter(entry => entry !== plugin)
  if (!data.plugins.length) delete data.plugins
}
fs.mkdirSync(config, { recursive: true })
if (exists) fs.copyFileSync(file, file + "." + Date.now() + ".bak", fs.constants.COPYFILE_EXCL)
const tmp = file + "." + process.pid + ".tmp"
fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n", { flag: "wx" })
fs.renameSync(tmp, file)
console.log("Updated", file, "Restart OpenCode Desktop.")
