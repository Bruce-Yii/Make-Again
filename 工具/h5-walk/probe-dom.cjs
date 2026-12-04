const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox', '--use-fake-ui-for-media-stream'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!frame) { console.log('没有 iframe'); await browser.close(); return }

  const clickT = (w) => frame.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
    if (all.length) { all[all.length - 1].click(); return true } return false
  }, w)

  await frame.evaluate(() => { const b = [...document.querySelectorAll('button')].find(e => (e.innerText || '').includes('开始')); if (b) b.click() })
  await sleep(5000)

  // 1) 欢迎页：抓所有文本节点
  const dump = async (tag) => {
    const nodes = await frame.evaluate(() => {
      const out = []
      const walk = (node, depth) => {
        if (node.nodeType === 3) {
          const t = node.textContent
          if (t.trim()) {
            const parent = node.parentElement
            const cls = parent ? (parent.className || parent.tagName) : '?'
            out.push({ text: JSON.stringify(t), cls: String(cls).slice(0, 40) })
          }
          return
        }
        if (node.nodeType !== 1) return
        for (const child of node.childNodes) walk(child, depth + 1)
      }
      const root = document.querySelector('.ma-native-page') || document.body
      walk(root, 0)
      return out
    })
    fs.appendFileSync(path.join(OUT, 'dom.log'), `\n===== ${tag} =====\n` + nodes.map(n => `${n.cls}  →  ${n.text}`).join('\n') + '\n')
    return nodes
  }
  fs.writeFileSync(path.join(OUT, 'dom.log'), '')
  await dump('欢迎页')
  await page.screenshot({ path: path.join(OUT, 'd1-欢迎页.png') })

  // 2) 走到 resume 屏：完成昵称后离开再回来
  await clickT('嗯，我在'); await sleep(2500)
  await clickT('M'); await sleep(3000)
  await clickT('我准备好了'); await sleep(3000)
  await frame.evaluate(() => { const el = [...document.querySelectorAll('input')].find(e => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(300)
  await clickT('好了'); await sleep(4000)
  await dump('建档后（想念谁）')

  // 触发 resume：调用 wx.reLaunch 回 onboarding
  await frame.evaluate(() => { window.maNative.wx.reLaunch({ url: '/pages/onboarding/onboarding' }) })
  await sleep(5000)
  const resumeNodes = await dump('重新进入 onboarding（应为 resume 屏）')
  await page.screenshot({ path: path.join(OUT, 'd2-resume.png') })
  console.log('resume 屏节点数: ' + resumeNodes.length)
  console.log(resumeNodes.slice(0, 12).map(n => `${n.cls} → ${n.text}`).join('\n'))
  await browser.close()
})().catch(e => { console.error('FAILED', e.message); process.exit(1) })
