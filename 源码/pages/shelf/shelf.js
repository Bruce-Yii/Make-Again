// 收藏 · 融合版
//
// 这是最新包里的「收藏-主界面」——透明文件夹 + 四类植物。
// 内容已经换成 3/4/5 三个包的真实数据：
//   信件 6 封（信箱的 5 封 + 主创的信）
//   物品 7 件（照片墙的票根和老物件）
//   照片 8 张（照片墙的 photo 类）
//   记忆 7 段（时光相册的 7 本书）
//
// 用 iframe 承载：它有独立的 document、canvas、动画循环，
// 直接注入项目的 DOM 会和渲染运行时打架。
const html = require('./page')

Page({
  data: {},

  onReady() { this.mount() },

  back() {
    wx.navigateBack({ fail: () => wx.reLaunch({ url: '/pages/chat/chat' }) })
  },

  mount() {
    if (typeof document === 'undefined') return
    const host = document.querySelector('[data-pkg="shelf"]')
    if (!host) return

    const frame = document.createElement('iframe')
    frame.setAttribute('title', '收藏')
    frame.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#EDF1F9'

    host.innerHTML = ''
    host.appendChild(frame)
    const doc = frame.contentWindow.document
    doc.open()
    doc.write(html)
    doc.close()
    this._frame = frame
  },

  onUnload() {
    const host = document.querySelector('[data-pkg="shelf"]')
    if (host) host.innerHTML = ''
    this._frame = null
  }
})
