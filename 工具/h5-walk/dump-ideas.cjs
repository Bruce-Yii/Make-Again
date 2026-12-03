const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  let token = null
  page.on('request', req => { const h = req.headers(); if (h.authorization && h.authorization.startsWith('Bearer ')) token = h.authorization.slice(7) })
  await page.goto('https://emerge.alipay.com/', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(5000)

  const result = await page.evaluate(async (t) => {
    const H = { accept: 'application/json', authorization: 'Bearer ' + t }
    // 1) 试探 works 系列
    const probes = ['/open/contest/works?page=1&pageSize=5', '/open/contest/works?page=1&pageSize=5&sort=hot', '/open/contest/work?page=1&pageSize=5']
    const probeOut = []
    for (const p of probes) {
      try { const r = await fetch('https://appio.alipay.com' + p, { headers: H }); probeOut.push({ p, status: r.status, body: (await r.text()).slice(0, 120) }) } catch (e) { probeOut.push({ p, status: -1 }) }
    }
    // 2) 全量拉许愿池
    const all = []
    for (let pageNo = 1; pageNo <= 20; pageNo++) {
      const r = await fetch(`https://appio.alipay.com/open/contest/ideas?page=${pageNo}&pageSize=50&sort=hot`, { headers: H })
      const j = await r.json()
      const items = (j.data && j.data.items) || []
      all.push(...items)
      if (items.length < 50) break
    }
    return { probeOut, ideas: all }
  }, token)

  fs.writeFileSync(OUT + '/ideas-all.json', JSON.stringify(result.ideas, null, 1), 'utf8')
  console.log('works 探测: ' + JSON.stringify(result.probeOut))
  console.log('愿望总数: ' + result.ideas.length)
  const keys = result.ideas[0] ? Object.keys(result.ideas[0]) : []
  console.log('字段: ' + keys.join(', '))
  await browser.close()
})()
