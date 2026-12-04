// 照片墙的结构。data URI 在 assets.js 里，运行时替换 %%b0%% 这类占位。
const assets = require('./assets')
const raw = [
"",
"<div id=\"app\">",
"  <div class=\"hd\"><div class=\"lamp\" id=\"lampBtn\">💡 <span>开灯</span></div><div class=\"t\">收藏</div><div class=\"cap\"><i class=\"d\"></i><i class=\"o\"></i></div></div>",
"  <div id=\"wallWrap\">",
"    <div id=\"frame\"><div id=\"board\"><canvas id=\"felt\"></canvas></div><div id=\"items\"><div id=\"light\"></div><div id=\"light2\"></div></div></div>",
"    <svg id=\"garland\"></svg>",
"    <svg id=\"lampEl\" viewBox=\"0 0 74 60\"><defs><linearGradient id=\"lg\" x1=\"0\" x2=\"1\" y1=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#4a3f38\"/><stop offset=\".55\" stop-color=\"#2a2420\"/><stop offset=\"1\" stop-color=\"#15110f\"/></linearGradient></defs>",
"      <rect x=\"6\" y=\"9\" width=\"16\" height=\"11\" rx=\"3\" fill=\"url(#lg)\"/><rect x=\"8\" y=\"18\" width=\"12\" height=\"4\" rx=\"1.5\" fill=\"#1b1714\"/>",
"      <path d=\"M14 10 C 16 2, 28 2, 32 12\" stroke=\"#2b2522\" stroke-width=\"2.6\" fill=\"none\" stroke-linecap=\"round\"/>",
"      <g transform=\"rotate(32 36 22)\"><path d=\"M28 14 h14 l7 16 h-28 z\" fill=\"url(#lg)\"/><ellipse cx=\"35\" cy=\"30\" rx=\"14\" ry=\"3.2\" fill=\"#2e2622\"/><circle class=\"bulb\" cx=\"35\" cy=\"29.5\" r=\"5.2\"/></g></svg>",
"  </div>",
"  <div id=\"hint\"></div>",
"  <div id=\"fab\"><svg class=\"cam\" viewBox=\"0 0 64 56\"><defs><linearGradient id=\"cb\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#e6dbf2\"/><stop offset=\"1\" stop-color=\"#bfaedb\"/></linearGradient><radialGradient id=\"ln\" cx=\".4\" cy=\".35\" r=\".7\"><stop offset=\"0\" stop-color=\"#8a7fa8\"/><stop offset=\".5\" stop-color=\"#2f2840\"/><stop offset=\"1\" stop-color=\"#17121f\"/></radialGradient></defs>",
"<rect x=\"4\" y=\"10\" width=\"56\" height=\"42\" rx=\"11\" fill=\"url(#cb)\" stroke=\"#a594c4\" stroke-width=\"1\"/><rect x=\"4\" y=\"34\" width=\"56\" height=\"18\" rx=\"0\" fill=\"#fff\" opacity=\".22\"/><rect x=\"10\" y=\"4\" width=\"16\" height=\"9\" rx=\"3\" fill=\"#cdbfe3\"/>",
"<circle cx=\"34\" cy=\"31\" r=\"14\" fill=\"#f6f1fa\"/><circle cx=\"34\" cy=\"31\" r=\"10.5\" fill=\"url(#ln)\"/><circle cx=\"30.5\" cy=\"27.5\" r=\"3\" fill=\"#fff\" opacity=\".75\"/><circle cx=\"37\" cy=\"34\" r=\"1.3\" fill=\"#fff\" opacity=\".4\"/>",
"<rect x=\"45\" y=\"15\" width=\"10\" height=\"6\" rx=\"2\" fill=\"#2f2840\" opacity=\".75\"/><circle cx=\"12\" cy=\"18\" r=\"2.6\" fill=\"#f2b6c6\"/><rect x=\"12\" y=\"46\" width=\"40\" height=\"3\" rx=\"1.5\" fill=\"#8f7fb0\" opacity=\".5\"/></svg><i class=\"plus\">+</i></div>",
"  <div id=\"dropZone\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"><path d=\"M3 8h18l-2 12H5L3 8zM8 8V5h8v3\"/></svg>放进收纳盒</div>",
"  <div class=\"tb\"><div><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"><path d=\"M4 5h16v11H9l-5 4z\"/><path d=\"M8 10h.01M12 10h.01M16 10h.01\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg>聊天</div><div class=\"on\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"3\" fill=\"rgba(125,104,163,.15)\"/><path d=\"M8 9h8M8 13h5\"/></svg>收藏</div><div><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c1-4 4.5-6 8-6s7 2 8 6\"/></svg>我的</div></div>",
"",
"  <div id=\"menu\"></div>",
"  <div id=\"detail\"><div class=\"dim\"></div><div id=\"stage\"></div><div id=\"dClose\"><svg width=\"14\" height=\"14\" viewBox=\"0 0 14 14\" stroke=\"#5a4a60\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M2 2l10 10M12 2L2 12\"/></svg></div><div id=\"tools\"></div></div>",
"  <div id=\"sheetDim\"></div>",
"  <div id=\"sheet\"><div class=\"grab\"></div><div class=\"seg\" id=\"seg\"><div data-p=\"photo\" class=\"on\">贴照片</div><div data-p=\"obj\">挂物件</div><div data-p=\"paper\">纸片票根</div><div data-p=\"box\">收纳盒</div></div><div class=\"pane\" id=\"pane\"></div></div>",
"  <div id=\"veil\"></div><div id=\"envFly\"></div>",
"  <div id=\"mail\"><div id=\"mailBack\"><svg width=\"16\" height=\"16\" viewBox=\"0 0 16 16\" fill=\"none\" stroke=\"#5a4a60\" stroke-width=\"1.8\" stroke-linecap=\"round\"><path d=\"M10 3L5 8l5 5\"/></svg>照片墙</div></div>",
"  <input type=\"file\" id=\"file\" accept=\"image/*\" multiple hidden>",
"</div>",
"",
""
].join('\n')
module.exports = raw.replace(/%%(b\d+)%%/g, (m, k) => assets[k] || m)
