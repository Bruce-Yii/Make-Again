// 收藏面板：透明文件夹 + 四类内容（信件 / 物品 / 照片 / 记忆）
//
// 内容来自最新包的 folder-app.html——它是纯收藏界面，
// 没有小程序外壳（没有首页/聊天/我的 tab，没有状态栏）。
// 用 iframe 承载：它有独立的 canvas、动画循环。
const html = require('./page')

Component({
  lifetimes: {
    attached() { this.mount() },
    detached() { this.unmount() }
  },

  methods: {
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

    unmount() {
      const host = document.querySelector('[data-pkg="shelf"]')
      if (host) host.innerHTML = ''
      this._frame = null
    }
  }
})
