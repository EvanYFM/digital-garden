// Run from the site root. Pass the Playwright Core ESM entry URL if installed outside this repo.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
let chromium;
try {
  ({chromium} = await import(process.argv.slice(2).find(arg => arg !== '--check') || 'playwright-core'));
} catch {
  console.error('✗ 缺少 playwright-core：重建典籍索引需要真实浏览器，属本地手动步骤。');
  console.error('  npm i -D playwright-core && node scripts/build-classics.mjs [--check]');
  console.error('  --check 只比对不写入；CI 已用 scripts/syntax-check.js 做无依赖的一致性检查。');
  process.exit(1);
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try {
  const tab=await browser.newPage();
  const books={};
  for(const file of (await readdir('classics')).sort()){
    if(!file.endsWith('.html')||file==='index.html') continue;
    const markup=await readFile(resolve('classics',file),'utf8');
    await tab.goto('about:blank');
    await tab.addScriptTag({path:resolve('classics/passages.js')});
    const rows=await tab.evaluate(source=>{
      const doc=new DOMParser().parseFromString(source,'text/html');
      return window.classicPassages(doc).map(({id,n,label,kind,text})=>[id,n,label,kind,text]);
    },markup);
    assert(rows.some(r=>r[3]==='原文') && rows.some(r=>r[3]==='解读'),file);
    books[file]=rows;
    console.log(file,rows.length);
  }
  const data='window.classicIndex='+JSON.stringify(books)+';\n';
  const dest='classics/library-index.js';
  if(process.argv.includes('--check')) assert((await readFile(dest,'utf8'))===data,'stale classics index');
  else await writeFile(dest,data);
} finally {await browser.close()}
