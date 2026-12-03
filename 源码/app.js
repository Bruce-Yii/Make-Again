// 应用启动。H5 构建下需要在这里把小程序录音管理器换成浏览器实现：
// 聊天页直接用 wx.getRecorderManager()，不会主动 require 录音模块，
// 所以必须由入口文件加载一次（模块内部只在 H5 时打补丁，小程序不受影响）。
require('./utils/recorder')

App({
  globalData: { mode: 'local', stage: 1, pendingLetterArrival: false, pendingChatGuide: false }
})
