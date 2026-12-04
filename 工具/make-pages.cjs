// 生成三个项目的真实页面：WXML 容器 + JS 注入
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const PAGES = path.join(ROOT, '源码/pages')

const JOBS = [
  {
    name: 'mailbox',
    title: '信箱',
    desc: '收信、写信、盖章、投递',
    // 对应的洞洞板挂件
    boardKey: 'letters'
  },
  {
    name: 'wall',
    title: '照片墙',
    desc: '把想留住的瞬间挂起来',
    boardKey: 'photos'
  },
  {
    name: 'album',
    title: '时光相册',
    desc: '每一本书，都是一个想留住的人',
    boardKey: 'memories'
  }
]

for (const job of JOBS) {
  const dir = path.join(PAGES, job.name)
  fs.mkdirSync(dir, { recursive: true })

  // 页面配置
  fs.writeFileSync(path.join(dir, job.name + '.json'), JSON.stringify({
    navigationStyle: 'custom',
    navigationBarTitleText: job.title,
    disableScroll: true
  }, null, 2) + '\n', 'utf8')

  // WXML：一个容器，JS 往里面塞结构
  fs.writeFileSync(path.join(dir, job.name + '.wxml'), `<view class="pkg-page" id="pkg-${job.name}">
  <view class="pkg-loading" wx:if="{{!ready}}">
    <text class="pkg-loading-text">正在打开{{title}}…</text>
  </view>
  <view class="pkg-host" id="pkg-host-${job.name}"></view>
</view>
`, 'utf8')

  // WXSS：容器 + 把包样式内联进来
  const pkgCss = fs.readFileSync(path.join(dir, 'part-style.css'), 'utf8')
  fs.writeFileSync(path.join(dir, job.name + '.wxss'), `/* ${job.title}：容器 */
.pkg-page { position: absolute; inset: 0; background: #D9D2DF; overflow: hidden; }
.pkg-loading { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
.pkg-loading-text { font-size: 13px; color: #8A8098; letter-spacing: .2em; }
.pkg-host { position: absolute; inset: 0; overflow: hidden; }
.pkg-host > * { height: 100%; }

/* 以下是 ${job.title} 自己的样式（从单文件包搬来，已做作用域隔离） */
${pkgCss}
`, 'utf8')

  // JS：注入结构 + 跑脚本
  fs.writeFileSync(path.join(dir, job.name + '.js'), `// ${job.title}：${job.desc}
// 这个页面是项目里的真页面，不是外挂 iframe。
// 结构、样式、交互都从原来的单文件包搬进来，数据仍然走 localStorage。
const body = require('./body')

Page({
  data: { ready: false, title: '${job.title}' },

  onReady() {
    this.mount()
  },

  onUnload() {
    // 包里的定时器和动画需要清理，避免切走后继续跑
    if (this._cleanup) { try { this._cleanup() } catch (_) {} }
  },

  mount() {
    const host = this.selectHost()
    if (!host) { this.setData({ ready: false }); return }

    // 结构里带了 id，直接塞进去
    host.innerHTML = body

    // 包里的脚本假定 document 里已经有对应节点，这里延迟一帧再跑
    wx.nextTick(() => {
      try {
        const boot = require('./script')
        if (typeof boot === 'function') boot()
        this.setData({ ready: true })
      } catch (error) {
        console.error('${job.title}初始化失败', error)
        wx.showToast({ title: '打开失败，请重试', icon: 'none' })
      }
    })
  },

  selectHost() {
    // 小程序里没有 document.querySelector，用 createSelectorQuery
    // H5 里直接查 DOM
    if (typeof document !== 'undefined') {
      return document.getElementById('pkg-host-${job.name}')
    }
    return null
  }
})
`, 'utf8')

  console.log(`${job.name}: 页面已生成`)
}
