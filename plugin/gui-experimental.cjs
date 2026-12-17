const { Style } = require("@opencode/plugin/gui")

const chat = ':is([data-slot="text-part-body"], [data-component="reasoning-part"], [data-slot="session-turn-assistant-content"]) [data-component="markdown"]'
const user = '[data-slot="user-message-text"], [data-slot="user-message-quote-text"]'
const blocks = chat + ' :is(p,h1,h2,h3,h4,h5,h6,li,blockquote,th,td), ' + user
const technical = 'pre,code,kbd,[data-component="markdown-code"],[data-component="markdown-mermaid"],.katex'
const css = `
[data-oc-chat-dir="rtl"] { direction: rtl !important; text-align: right !important; unicode-bidi: isolate !important; }
[data-oc-chat-dir="ltr"], ${chat} :is(${technical}), :is(${user}) :is(code,[data-slot="user-message-link"]) {
  direction: ltr !important; text-align: left !important; unicode-bidi: isolate !important;
}
[data-oc-chat-dir="lines"] { unicode-bidi: plaintext !important; text-align: start !important; }
[data-component="composer-editor"][dir="auto"] { text-align: start !important; }
`

function direction(el) {
  if (el.matches(user) && /\n/.test(el.textContent)) return "lines"
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  let score = 0, first = 0
  for (let node; (node = walker.nextNode());) {
    if (node.parentElement.closest(technical)) continue
    for (const letter of node.data.replace(/https?:\/\/\S+/gi, "")) {
      if (!/\p{Letter}/u.test(letter)) continue
      const vote = /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(letter) ? 1 : -1
      first ||= vote
      score += vote
    }
  }
  return (score || first) > 0 ? "rtl" : "ltr"
}

module.exports = {
  setup(ctx) {
    ctx.add(Style, css)
    const pending = new Set()
    let frame
    function scan(root) {
      if (root.matches(blocks)) pending.add(root)
      root.querySelectorAll(blocks).forEach(el => pending.add(el))
    }
    function flush() {
      frame = undefined
      for (const el of pending) {
        if (!el.isConnected || el.closest(technical)) continue
        const dir = direction(el)
        if (el.dataset.ocChatDir !== dir) el.dataset.ocChatDir = dir
      }
      pending.clear()
    }
    const observer = new MutationObserver(records => {
      for (const record of records) {
        const parent = record.target.nodeType === 1 ? record.target : record.target.parentElement
        const current = parent?.closest(blocks)
        if (current) pending.add(current)
        for (const node of record.addedNodes) if (node.nodeType === 1) scan(node)
      }
      if (pending.size && frame === undefined) frame = requestAnimationFrame(flush)
    })
    scan(document.documentElement)
    flush()
    observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      document.querySelectorAll("[data-oc-chat-dir]").forEach(el => delete el.dataset.ocChatDir)
    }
  },
}
