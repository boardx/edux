import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const base='docs/brand/'
const svg=readFileSync('public/mark.svg','utf8')
const solid=color=>svg.replace(/fill="#[^"]+"/g,'fill="'+color+'"')
copyFileSync('public/mark.svg',base+'butterfly-x.svg')
copyFileSync('dist/site/dm-license.txt',base+'DM-Sans-license.txt')
writeFileSync(base+'ink.svg',solid('#101e40'))
writeFileSync(base+'white.svg',solid('#ffffff'))
const url=s=>'data:image/svg+xml;base64,'+Buffer.from(s).toString('base64')
const font=readFileSync('dist/site/dm.woff2').toString('base64')
const logo=`<span class="brand">Education<img alt="X" src="${url(svg)}"></span>`
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1140,height:710},deviceScaleFactor:1})
 await page.setContent(`<!doctype html><style>
 @font-face{font-family:DM;src:url(data:font/woff2;base64,${font});font-weight:100 1000}
 *{box-sizing:border-box}body{margin:0;font:600 16px DM,sans-serif;color:#101e40}
 main{height:710px;padding:38px 48px;border:1px solid #e1e4ef}
 header,footer{display:flex;align-items:center;justify-content:space-between}
 header{font-size:14px;letter-spacing:.14em}
 .word{display:flex;height:305px;align-items:center;justify-content:center}
 .brand{display:inline-flex;align-items:center;font-size:99px;font-weight:740;letter-spacing:-.052em;gap:.14em;line-height:1.12}
 .brand img{width:1.28em;transform:translateY(-.035em)}
 .icons{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
 .icons>div{display:grid;height:208px;place-items:center;border-radius:15px}
 .icons img{width:120px}
 footer{padding-top:34px;letter-spacing:.025em}
 footer span{display:flex;gap:12px;align-items:center}
 i{display:block;width:25px;height:25px;border-radius:50%}
 </style><main><header><span>EDUCATION X</span><span>EDUX.US</span></header><div class="word">${logo}</div>
 <div class="icons"><div style="background:#fff3e6"><img src="${url(svg)}"></div><div style="background:#101e40"><img src="${url(solid('#fff'))}"></div><div style="background:#ecf2ff"><img src="${url(solid('#101e40'))}"></div></div>
 <footer>${[['Ink','#101E40'],['Cobalt','#214DDB'],['Flame','#FD6439'],['Apricot','#FF9B49']].map(([name,col])=>`<span><i style="background:${col}"></i>${name} &nbsp; ${col}</span>`).join('')}</footer></main>`)
 await page.evaluate(()=>document.fonts.ready)
 await page.screenshot({path:base+'identity.png'})
}finally{await browser.close()}
execFileSync('zip',['-q','-X','Education-X-brand.zip','butterfly-x.svg','ink.svg','white.svg','education-x.png','preview.png','identity.png','DM-Sans-license.txt'],{cwd:base})
