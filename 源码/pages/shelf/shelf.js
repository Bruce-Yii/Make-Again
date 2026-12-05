// 收藏 · 做成纪念
//
// 内容是最新包的「收藏-主界面」——透明文件夹 + 四类植物。
// 用 iframe 承载：它有独立的 document、canvas、动画循环，
// 直接注入项目 DOM 会和渲染运行时打架。
//
// 注意：点开卡片会去找 pkg-mailbox.html / pkg-wall.html / pkg-album.html。
// 这三个包合计 10MB，超出 QMuse 的发布预算，目前没打进线上版，
// 需要时单独放在同目录下。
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
