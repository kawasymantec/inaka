import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:1280,height:768}})
page.on('pageerror',e=>console.log(e.stack));page.on('console',e=>console.log(e.text().slice(0,300)))
await page.goto(process.env.URL||'http://127.0.0.1:5173/',{waitUntil:'networkidle'})
await page.waitForTimeout(1200)
await page.setViewportSize({width:390,height:844})
await page.screenshot({path:'/tmp/game.jpg',quality:92,timeout:30000})
await browser.close()
