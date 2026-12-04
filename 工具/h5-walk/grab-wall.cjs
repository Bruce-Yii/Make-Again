const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto('file:///' + process.argv[2].replace(/\\/g,'/'), { waitUntil: 'load', timeout: 60000 })
  await sleep(5000)
  // 抓 localStorage 里的墙面数据
  const data = await page.evaluate(() => {
    const raw = localStorage.getItem('maWall9')
    return raw ? JSON.parse(raw) : null
  })
  if (data && data.items) {
    console.log('items 数量: ' + data.items.length)
    data.items.slice(0, 12).forEach((it, i) => {
      console.log(`  ${i}: k=${it.k} ${it.title ? '标题=' + it.title : ''} ${it.name ? '名=' + it.name : ''} ${it.desc ? '描述=' + String(it.desc).slice(0,30) : ''}`)
    })
  } else {
    console.log('没有 maWall9，看 DOM')
    const t = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,400))
    console.log(t)
  }
  await browser.close()
})()
