const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true })
  await page.goto('file:///' + process.argv[3].replace(/\\/g,'/'), { waitUntil: 'load', timeout: 60000 })
  await sleep(6000)
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)

  const fr = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!fr) { console.log('no iframe'); await browser.close(); return }

  // 完整文案
  const full = await fr.evaluate(() => document.body.innerText)
  console.log('=== 收藏页完整文案 ===')
  console.log(full.slice(0, 800))

  // 结构
  const struct = await fr.evaluate(() => {
    const out = []
    document.querySelectorAll('[class]').forEach(el => {
      const c = el.className
      if (typeof c === 'string' && c && el.getBoundingClientRect().width > 20) {
        out.push(c + ' | ' + (el.innerText||'').replace(/\n/g,' ').slice(0,40))
      }
    })
    return [...new Set(out)].slice(0, 25)
  })
  console.log('\n=== 可见结构 ===')
  struct.forEach(s => console.log('  ' + s))
  await page.screenshot({ path: OUT + '/z4-full.png' })
  await browser.close()
})()
