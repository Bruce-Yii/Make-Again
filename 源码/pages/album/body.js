// 时光相册的结构。data URI 在 assets.js 里，运行时替换 %%b0%% 这类占位。
const assets = require('./assets')
const raw = [
"",
"<div id=\"app\">",
"  <div id=\"shelf\">",
"    <div class=\"sun\"></div>",
"    <div class=\"hdr\"><h1>时光相册</h1><div class=\"en\">MEMORY LANE</div><div class=\"tip\">每一本书，都是一个想留住的人或小家伙。<br>左右滑动 · 点一本书打开</div><div class=\"edbtn\" id=\"edBtn\">✎ 编辑</div></div><div class=\"coach\" id=\"coach\">名字、天数都能改<br>点「✎ 编辑」，再点一本书 <b>知道了</b></div>",
"    <div class=\"floor\"></div><div class=\"row row1\" id=\"row\"></div>",
"    <div class=\"entr\"><div id=\"goHall\">追思馆<small>纪念柜 · 点一支蜡烛</small></div><div id=\"goMail\">写给 TA<small>投进信箱</small></div><div id=\"goWall\">照片墙<small>挂起来</small></div></div>",
"  </div>",
"  <div id=\"fly\"></div>",
"  <div id=\"view\"><div id=\"stage\"></div>",
"    <div class=\"top\"><div class=\"pill\" id=\"back\">‹ 书架</div><div class=\"ttl\" id=\"vt\" title=\"点这里改名字\"></div><div class=\"pill\" id=\"formBtn\">换个方式看 ▾</div></div><div class=\"pill addm\" id=\"addM\">＋ 加一段回忆</div>",
"    <div id=\"forms\"></div>",
"  </div>",
"  <div id=\"det\"><div class=\"dim\"></div><div class=\"card\"></div></div>",
"  <div id=\"ext\"><div class=\"pill\" id=\"extBack\">‹ 相册</div></div>",
"  <div id=\"hall\"><div class=\"hscroll\" id=\"hsc\"><div class=\"hwall\" id=\"hwall\"></div></div>",
"    <div class=\"htop\"><div class=\"pill\" id=\"hBack\">‹ 书架</div><div class=\"htt\">追思馆</div><div style=\"width:64px\"></div></div>",
"    <div class=\"hfoot\" id=\"hfoot\">每一格，都住着一个被想念的人或小家伙</div>",
"    <div id=\"niche\"></div><div id=\"walk\"></div></div>",
"  <div id=\"door\"></div>",
"  <div id=\"tools\"><div class=\"thd\">LITTLE THINGS</div><div id=\"tg\"></div><div class=\"tsub\" id=\"tsub\"></div><div class=\"tdots\" id=\"tdots\"></div><div class=\"ctip2\">左右滑动 · 轻点打开</div></div>",
"  <div id=\"mach\"><div class=\"mtop\"><div class=\"pill\" id=\"mBack\">‹ 书架</div><div class=\"mtt\" id=\"mTitle\"></div><div id=\"mR\" style=\"min-width:64px;display:flex;justify-content:flex-end\"></div></div><div id=\"mst\"></div></div>",
"  <div id=\"ed\"><div class=\"dim\"></div><div class=\"sh\"></div></div>",
"</div>",
"",
""
].join('\n')
module.exports = raw.replace(/%%(b\d+)%%/g, (m, k) => assets[k] || m)
