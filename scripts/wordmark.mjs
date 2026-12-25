import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync } from 'node:fs'

// Export the exact live header lockup against transparency at two scales.
const font=readFileSync('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2').toString('base64')
const mark=readFileSync('public/mark.svg').toString('base64')
const html=readFileSync('public/index.html','utf8')
const lockup=html.match(/<a href="\/" class="brand".+?<\/a>/)[0].replace('/mark.svg?v=3','data:image/svg+xml;base64,'+mark)
const css=readFileSync('public/style.css','utf8').replace('/dm.woff2','data:font/woff2;base64,'+font)
mkdirSync('docs/brand',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 for(const scale of [2,10]){
  const page=await browser.newPage({viewport:{width:1440,height:100},deviceScaleFactor:scale})
  await page.setContent('<!doctype html><style>'+css+'body{background:transparent}.brand{width:max-content;padding:4px 7px}</style>'+lockup)
  await page.evaluate(()=>document.fonts.ready)
  await page.locator('.brand').screenshot({omitBackground:true,path:'docs/brand/'+(scale===2?'preview':'education-x')+'.png'})
  await page.close()
 }
}finally{await browser.close()}
