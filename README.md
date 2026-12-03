# Make Again

陪伴人走过离别的 AI 伙伴。失恋、宠物离世、亲人离世——先接住情绪，再陪他把这段关系安放好，最后带着回忆继续生活。

> 「我们不帮助你忘记谁，而是陪你慢慢学会，在失去之后继续生活。」

参赛作品：支付宝「智能体涌现奖」第一期 · 生活好帮手赛道

## 线上地址

https://b1sdclst20lx.app.qmuse.pub

无需密码。接的是和小程序同一套后端，回复由真模型生成。

## 仓库结构

| 目录 | 内容 |
|---|---|
| `源码/` | 小程序原生前端 + 后端（FastAPI）+ 构建脚本 |
| `h5-qmuse/` | QMuse 托管用的 React 壳工程，承载单文件 H5 |
| `提交材料/` | 16:9 封面、6 张截图、配文 |
| `提交包/` | ZIP 兜底提交物 |
| `调研/` | 比赛规则、群聊上下文、项目说明 |
| `开发记录/` | 问题修复记录 |
| `截图实测/` | 各阶段验证截图 |

## 快速开始

```bash
cd 源码
npm install
npm run build:h5        # 产出单文件 H5（约 790KB，零外链）
npm run serve:h5        # http://127.0.0.1:5173
```

指向本地后端：

```
http://127.0.0.1:5173/?api=http://127.0.0.1:8000/api
```

后端（mock 模式，无需任何密钥）：

```bash
cd 源码/backend
pip install -r requirements.txt
export DATABASE_URL=sqlite:///$(pwd)/.local/b07.sqlite3
export MOCK_LLM=true MOCK_WECHAT=true MOCK_SPEECH=true MOCK_VISION=true MOCK_STORAGE=true
export ENVIRONMENT=test MEDIA_SIGNING_KEY=local-dev-key-0123456789abcdef
python admin_cli.py migrate
uvicorn main:app --host 127.0.0.1 --port 8000
```

## 部署到 QMuse

```bash
cd h5-qmuse
npm run build           # 同步单文件 H5 并构建
qmuse import .          # 首次创建，之后更新同一个应用
qmuse deploy --version <版本号> --app-id 6448004852720787
```

## 产品链路

```
主创的第一封信
→ 建档：称呼 / 想念谁 / TA 的名字 / 三个约定 / 呼吸三次
→ 7 轮陪伴访谈（进度 4% → 100%）
→ 系统整理出一封信
→ 日常聊天（真模型，记得你说过的事）
→ 告别仪式：回顾 → 安放方式 → 寄信 → 归档
→ 档案库（免费保存 30 天）
```

## 技术要点

- **前端**：微信原生小程序（WXML/WXSS/JS）+ TDesign，通过自研 runtime 在浏览器里运行
- **H5 构建**：`scripts/build-h5.cjs` 把样式、脚本、图片全部内联成单个 HTML
- **通信层**：`scripts/h5-bootstrap.js` 把 `wx.request` / `wx.uploadFile` / `wx.makePhoneCall` / `wx.createInnerAudioContext` / `wx.getRecorderManager` 换成浏览器实现
- **录音**：`getUserMedia` 采 PCM → 降采样 16k → 手写 WAV 头 → `/speech/recognize`。不用 `MediaRecorder`，因为安卓输出 webm/opus，后端只认 WAV/MP3
- **后端**：Python FastAPI + SQLite，模型走 DeepSeek / GLM 兼容接口

## 测试

```bash
cd 源码
npm run check    # 项目结构、页面跳转、语法
npm test         # 38 个前端测试
```

## 已知限制

- AI 回复为文字，未接语音合成（TTS）
- 历史语音刷新后无法回放（blob URL 只在当前会话有效）
- 部分小众浏览器（如 Via）可能禁用 `getUserMedia`

## 文档

- [项目介绍](调研/项目介绍.md)
- [比赛研究](调研/比赛研究.md)
- [群上下文](调研/群上下文-支付宝智能体涌现奖.md)
- [修复记录](开发记录/修复记录-20261202.md)
