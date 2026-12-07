import {burnDefs} from "./views/icons.mjs"
export function mountShell(){
  const shell=document.createElement("template")
  shell.innerHTML=`${burnDefs}
<header><div class="navwrap"><div class="brand"><span class="brandmark"><img id="logo" alt=""></span><div><strong>咔滋炸鸡社</strong><small>GOLDIE'S FRY CLUB</small></div></div>
<nav aria-label="店铺导航"><button data-view="play" class="nav active"></button><button data-view="menu" class="nav"></button><button data-view="tools" class="nav"></button><button id="shop-rank" data-view="shopLevel" class="nav" hidden></button></nav>
<div class="settings"><button id="sound" class="icon" aria-label="声音设置" title="声音设置"></button><button id="manual" class="icon" aria-label="营业指南"></button></div></div></header>
<main><section class="pageheading"><div><div class="day" id="day"></div><h1>营业工作台</h1></div><div id="status"></div></section>
<div class="metricrow" id="metrics"></div>
<div class="topgrid"><section class="windowpanel"><div class="panelbar"><b id="windowname"></b><span id="windowstate"></span></div><canvas id="window" width="1296" height="465" aria-label="街角炸鸡店的取餐窗与等候顾客" role="img"></canvas></section>
<div class="ticket-column"><section class="ticket" aria-label="点单小票"><div class="tickettop"><span>ORDER TICKET</span><span class="barcode" aria-hidden="true"></span></div><div id="ticket"></div></section></div>
<section class="linepanel" aria-label="交互厨房"><div class="linehead"><h2 id="kitchentitle"></h2><button id="alltools" class="textbutton">工具升级 ↗</button></div><div id="worktop"><div id="equipment"></div><button id="piece" hidden type="button"></button></div><div id="linestatus" aria-live="polite"></div><div id="timing"></div></section></div>
<footer><div class="checker"></div><span>GOLDIE'S FRY CLUB</span><div class="checker"></div></footer></main>
<dialog id="dialog"><div id="dialogbody"></div></dialog><div id="toast" role="status" aria-live="polite"></div>
`
  const nodes=[...shell.content.childNodes]
  document.body.prepend(shell.content)
  return ()=>nodes.forEach(node=>node.remove())
}
