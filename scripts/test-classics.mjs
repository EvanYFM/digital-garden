import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, access} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
let chromium;
try {
  ({chromium} = await import(process.argv[2] || 'playwright-core'));
} catch {
  console.error('✗ 缺少 playwright-core：这是本地手动测试（需要真实浏览器），不进 CI。');
  console.error('  安装后在站点根目录运行：npm i -D playwright-core && node scripts/test-classics.mjs');
  console.error('  也可传入已安装的 ESM 入口：node scripts/test-classics.mjs <path/to/playwright-core/index.mjs>');
  process.exit(1);
}

const root = resolve('.');
const chrome = process.env.CHROME_PATH;
if(chrome)await access(chrome);
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if(url.pathname==='/favicon.ico'){res.writeHead(204).end();return}
    const path = resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!path.startsWith(root + sep)) throw new Error('outside preview');
    const data = await readFile(path);
    res.writeHead(200, {'Content-Type':mime[extname(path)] || 'application/octet-stream'});
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolve,reject) => server.once('error',reject).listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser = await chromium.launch({executablePath:chrome,headless:true});
  const origin = 'http://127.0.0.1:' + server.address().port;

const page=await browser.newPage({viewport:{width:390,height:844}});
page.setDefaultTimeout(4000)
const errors=[]
page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
page.on('console',e=>{if(e.type()==='error') console.log(e.text().slice(0,120))})
const go=async f=>{await page.goto(origin+'/classics/'+f);await page.waitForTimeout(150)}
const click=async text=>page.getByText(text,{exact:true}).first().click()
const overflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url())
await go('index.html')
await overflow()
await click('问题对读');await click('为什么明知会后悔，还是照做？')
assert.equal(await page.locator('#library details[open] a').count(),3)
const links=await page.locator('#library details a').evaluateAll(as=>as.map(a=>a.href))
assert.equal(links.length,22)
const books=await page.evaluate(()=>Object.entries(window.classicIndex).map(([f,rs])=>{
 const rows=rs.filter(r=>r[3]==='原文')
 const [id,n,label,kind,text]=rows[Math.floor(rows.length/2)]
 return [f+'?p='+n+'&find='+encodeURIComponent(text.slice(0,8))+'#'+id,text.slice(0,8)]
}))
assert.equal(books.length,24)
for(const [url,t] of [...books,...links.map(url=>[url.split('/classics/')[1],new URL(url).searchParams.get('find')])]){
 await go(url);await overflow()
 const info=await page.evaluate(()=>{const r=CSS.highlights.get('lib-hit')?.values().next().value;return [[...(CSS.highlights.get('lib-hit')||[])].join('').replace(/\s/g,''),r?.getBoundingClientRect().top,document.querySelector('.toolbar')?.getBoundingClientRect().bottom||0]})
 assert(info[0]===t&&info[1]>=info[2]-1&&info[1]<=820,decodeURIComponent(url)+JSON.stringify(info))
}
console.log('checked',links.length,books.length)
await go('index.html')
await page.locator('#library input').fill('知行合一')
await page.locator('#library article a[href*="chuanxilu-full.html"]').first().waitFor()
await click('相关对读 · 为什么知道却做不到？')
await page.locator('#library details[open] a').first().waitFor()
await page.locator('details[open] a[href*="chuanxilu-full.html"]').click()
await page.waitForURL('**/chuanxilu-full.html*#entry-5')
await page.locator('.toolbar select').selectOption('entry-342')
await page.waitForURL('**/chuanxilu-full.html#entry-342')
await click('下一条')
await page.waitForURL('**/chuanxilu-full.html#pref-345')
await click('上一条')
await page.waitForURL('**/chuanxilu-full.html#entry-342')
await overflow()
await page.locator('.lib-bar a').click()
await page.locator('.lib-resume').click()
await page.waitForURL('**/chuanxilu-full.html*#entry-342')
await page.waitForFunction(()=>document.activeElement.closest('article')?.id==='entry-342')
await page.locator('.toolbar a').click()
await page.waitForURL('**/chuanxilu.html*')
await page.locator('.lib-bar a').click()
await page.locator('#library input').fill('井蛙不可以语于海')
await page.locator('#library article a').first().click()
await page.waitForTimeout(400)
await page.evaluate(()=>{const s=getSelection();s.removeAllRanges();s.addRange(CSS.highlights.get('lib-hit').values().next().value.cloneRange())})
await click('收藏 / 批注')
assert.equal(await page.locator('.lib-dialog blockquote').innerText(),'井蛙不可以语于海')
await page.locator('textarea').fill('读秋水 <b>比对</b>');await click('保存收藏')
await page.locator('.lib-bar a').click()
await click('我的收藏');await page.getByText('读秋水 <b>比对</b>').waitFor()
await click('编辑批注');await page.locator('textarea').fill('再读');await click('保存收藏')
await page.reload();await click('我的收藏');await page.getByText('再读',{exact:true}).waitFor()
await page.locator('#library article a').click();await page.waitForTimeout(550)
await page.locator('.lib-bar a').click()
assert.match(await page.locator('.lib-resume').innerText(),/秋水/)
await page.locator('.lib-resume').click();await page.waitForTimeout(400)
assert.match(await page.evaluate(()=>document.activeElement.textContent),/井蛙不可以语于海/)
await page.locator('#next').click()
await page.waitForFunction(()=>location.hash==='#18'&&!location.search)
await page.locator('.lib-bar a').click();await click('我的收藏')
page.once('dialog',d=>d.accept())
await click('取消收藏')
assert.equal(await page.locator('#library article').count(),0)
await click('书目')
await page.setViewportSize({width:1280,height:800})
await page.locator('#library input').fill('心')
await page.locator('#library article').first().waitFor()
await click('解读')
assert.equal(await page.locator('#library article').count(),20)
await click('继续显示')
assert.equal(await page.locator('#library article').count(),40)
await page.locator('#library select').selectOption('daodejing.html')
await page.waitForFunction(()=>document.querySelector('#library article')?.textContent.includes('道德经'))
await overflow()
await go('daodejing.html?view=interpretation#8')
assert(await page.evaluate(()=>document.activeElement.matches('.chapter.active .interpretation')))
assert.deepEqual(errors,[])
console.log('Search, notes, resume and existing interpretation entry passed')
} finally {await browser?.close();server.close()}
