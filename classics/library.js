(() => {
'use strict';
const css=document.createElement('link');
css.rel='stylesheet';
css.href='library.css';
document.head.append(css);
const root=document.querySelector('#library');
const key='garden.classics.v1.';
const file=location.pathname.split('/').pop();
const names={
 'daodejing':'道德经','daodejing-wangbi':'道德经 · 王弼全注','zhouyi':'周易','zhuangzi':'庄子','liezi':'列子','huainanzi':'淮南子',
 'xinjing':'心经','jingangjing':'金刚经','liuzutanjing':'六祖坛经','qingjingjing':'太上清静经','ganyingpian':'太上感应篇','huangtingjing':'黄庭经','durenjing':'度人经',
 'caigentan-full':'菜根谭','caigentan':'菜根谭 · 夹注','weiluyehua-full':'围炉夜话','weiluyehua':'围炉夜话 · 夹注','youmengying-full':'幽梦影','youmengying':'幽梦影 · 夹注','james-habit':'心理学原理','aristotle-akrasia':'尼各马可伦理学','chuanxilu-full':'传习录','chuanxilu':'传习录 · 首条夹注','zuigutangjiansao':'醉古堂剑扫 / 小窗幽记'
};
const title=f=>names[f.replace(/\.html$/,'')];
const make=(tag,text,cls)=>{
  const e=document.createElement(tag);
  if(text!=null)e.textContent=text;
  if(cls)e.className=cls;
  return e;
};
const button=(label,action)=>{
  const b=make('button',label);
  b.type='button'; b.onclick=action; return b;
};
function read(k){
  try{return JSON.parse(localStorage.getItem(key+k))}catch{return null}
}
function write(k,data){
  try{
    if(data)localStorage.setItem(key+k,JSON.stringify(data));
    else localStorage.removeItem(key+k);
    return true;
  }catch{return false}
}
function list(prefix){
  try{return Object.keys(localStorage).filter(k=>k.startsWith(key+prefix))
    .map(k=>read(k.slice(key.length))).filter(r=>r && typeof r.file==='string' && Object.hasOwn(names,r.file.replace(/\.html$/,'')) && r.file.endsWith('.html'))
    .sort((a,b)=>b.time-a.time)}
  catch{return []}
}
function link(row,label,q=''){
  const a=make('a',label);
  const url=new URL(row.file,location.href);
  url.searchParams.set('p',row.n);
  if(q)url.searchParams.set('find',q);
  if(row.offset)url.searchParams.set('offset',row.offset);
  url.hash=row.id;
  a.href=url.href;
  return a;
}
function caption(r){return title(r.file)+' · '+r.label}
function excerpt(text,q){
  const at=Math.max(0,text.indexOf(q));
  const start=Math.max(0,at-28);
  const end=Math.min(text.length,at+q.length+56);
  return (start?'…':'')+text.slice(start,end)+(end<text.length?'…':'');
}
function saveDialog(row,done){
  const dialog=make('dialog',null,'lib-dialog');
  const field=make('textarea');
  field.rows=4;field.placeholder='写下你的理解（可选）';field.value=row.note||'';
  field.setAttribute('aria-label','个人批注');
  dialog.setAttribute('aria-label','收藏与批注');
  const status=make('small','仅保存在此浏览器，清除网站数据后会丢失。');
  const actions=make('div',null,'lib-actions');
  const save=button('保存收藏',()=>{
    const item={...row,note:field.value.trim(),time:Date.now()};
    if(!write('mark.'+item.uid,item)){status.textContent='保存失败，请检查浏览器存储权限和可用空间。';return}
    dialog.close(); done();
  });
  save.className='lib-primary';
  actions.append(button('取消',()=>dialog.close()),save);
  dialog.append(make('small',caption(row)),make('blockquote',row.text),field,status,actions);
  document.body.append(dialog);
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.onclose=()=>dialog.remove();
  dialog.showModal();
}
const subjects=[
 ['为什么明知会后悔，还是照做？','睡前又点开手机时，你还记得早睡的理由吗？徐爱问能说出道理算不算知，詹姆斯让你找到最早可以改变的动作，亚里士多德追问哪条判断当时在起作用。回忆最近一次破例，写下动手前那一秒你注意到的东西。',['chuanxilu-full','知而不行，只是未知'],['james-habit','抓住最早能行动的机会'],['aristotle-akrasia','眼前这个是甜的']],
 ['如何面对不确定性？','九三写一天之内的戒惕，塞上失马的故事却把判断拉长到几年。哪些风险今天就要应对，哪些结果可以暂缓定性？',['zhouyi','君子终日乾乾'],['huainanzi','近塞上之人'],['liezi','杞国有人忧']],
 ['如何减少对自我的执著？','庄子把“我”与功名并列。《金刚经》把问题放在帮助他人的当下。做完一件好事，还需要谁来证明自己是好人？',['zhuangzi','至人无己'],['jingangjing','若菩萨有我相'],['xinjing','以无所得故']],
 ['为什么知道却做不到？','老子用听道后的行动区分听者，《菜根谭》追问讲学者自己的实践。徐爱用能讲孝道却做不到的人质疑知行合一。读阳明的回应，再选一条常说的道理，今天有什么行为能让人看出你信它？',['daodejing','勤而行之'],['caigentan-full','讲学不尚躬行'],['chuanxilu-full','知而不行，只是未知']],
 ['如何处理得失与成败？','祸福可能互相转化，宠辱也会牵动心绪。把结果可能怎样变化，和自己当下如何回应，分开来看。',['daodejing','祸兮福之所倚'],['huainanzi','马无故亡而入胡'],['caigentan-full','宠辱不惊']],
 ['如何发现先入之见？','庄子说人容易拿成见作老师。徐爱质疑“亲民”的读法，王阳明又逐字回应。读两段时，试着替自己不赞同的读法找一条依据。',['zhuangzi','随其成心'],['chuanxilu','在亲民']],
 ['怎样面对别人的过失？','《围炉夜话》谈给人改过的机会，《菜根谭》谈自己退一步的分寸。面对反复失信的人，哪一句能帮你把握边界？',['weiluyehua-full','圣人不责人无过'],['caigentan-full','人情反复']],
 ['如何体验生活本身？','张潮按季节分配读物，庄子追问有用的尺度，集醒题辞写名利如何让人沉醉。想想最近一次没有预定用途的闲暇。',['youmengying-full','读经宜冬'],['zhuangzi','无用之用'],['zuigutangjiansao','趋名者醉于朝']]
];
let loading;
function index(){
  if(window.classicIndex)return Promise.resolve(window.classicIndex);
  if(!loading)loading=new Promise((resolve,reject)=>{
    const s=make('script'); s.src='library-index.js';
    s.onload=()=>window.classicIndex?resolve(window.classicIndex):reject();
    s.onerror=reject;document.head.append(s);
  }).catch(e=>{loading=null;throw e});
  return loading;
}
function catalogue(){
  root.innerHTML='<form class="lib-search" role="search"><input aria-label="全文搜索" type="search" placeholder="搜原文、注解、解读" maxlength="100"><select aria-label="搜索范围"><option value="">全部典籍</option></select><button>搜索</button></form><div class="lib-tabs"></div><div class="lib-panel"></div>';
  const input=root.querySelector('input'),scope=root.querySelector('select');
  const panel=root.querySelector('.lib-panel'),tabs=root.querySelector('.lib-tabs');
  for(const a of document.querySelectorAll('a.book-title,a.edition')){
    const f=a.getAttribute('href');scope.add(new Option(title(f),f));
  }
  let view='',ticket=0,timer;
  const meta=t=>make('div',t,'lib-meta');
  const controls=['书目','问题对读','阅读记录','我的收藏'].map(v=>button(v,()=>{
    input.value='';scope.value='';render(v);
  }));
  tabs.append(...controls);
  function saved(marks){
    const rows=list(marks?'mark.':'progress.');
    panel.append(meta(rows.length?'仅保存在当前浏览器。':marks?'阅读时选中文字，点击「收藏 / 批注」即可保存。':'读过的篇章会出现在这里。'));
    for(const row of rows){
      const item=make('article'),a=link(row,null,marks?row.text.slice(0,32):'');
      a.append(meta(caption(row)+' · '+new Date(row.time).toLocaleDateString()),make('p',excerpt(row.text,'')));
      item.append(a);
      if(row.note)item.append(make('div',row.note,'lib-note'));
      const actions=make('div',null,'lib-actions');
      if(marks)actions.append(button('编辑批注',()=>saveDialog(row,()=>render(view))));
      actions.append(button(marks?'取消收藏':'移除记录',()=>{
        if(marks && row.note && !confirm('取消收藏会同时删除这条批注，继续吗？'))return;
        if(write(marks?'mark.'+row.uid:'progress.'+row.file,null))render(view);
        else alert('无法修改本机记录。');
      }));
      item.append(actions);panel.append(item);
    }
  }
  function topics(books){
    for(const [question,guide,...sources] of subjects){
      const d=make('details');
      d.append(make('summary',question),meta(guide));
      for(const [slug,quote] of sources){
        const file=slug+'.html';
        const hit=books[file].find(r=>r[3]===(['james-habit','aristotle-akrasia'].includes(slug)?'注解':'原文')&&r[4].includes(quote));
        if(!hit)throw Error(quote);
        const [id,n,label,,text]=hit;
        const row={file,id,n,label};
        d.append(make('p',excerpt(text,quote)),link(row,caption(row)+' ↗',quote));
      }
      panel.append(d);
    }
  }
  function search(books,q){
    const results=[];
    const files=scope.value?[scope.value]:[...scope.options].slice(1).map(o=>o.value);
    for(const file of files){
      for(const [id,n,label,kind,text] of books[file]){
        if(text.includes(q))results.push({file,id,n,label,kind,text});
      }
    }
    const count=meta(results.length?results.length+' 处匹配 · '+new Set(results.map(r=>r.file)).size+' 份读本':'没有找到匹配段落，试试缩短关键词。');
    count.setAttribute('role','status');panel.append(count);
    if(!scope.value && ['知行','知行合一'].includes(q)){
      const related=subjects.find(([question])=>question==='为什么知道却做不到？');
      if(related)panel.append(button('相关对读 · '+related[0],async()=>{
        input.value='';
        await render('问题对读');
        const topic=panel.querySelectorAll('details')[subjects.indexOf(related)];
        if(topic){topic.open=true;topic.scrollIntoView({block:'start'})}
      }));
    }
    const filter=make('div',null,'lib-actions');
    const output=make('div');
    panel.append(filter,output);
    function show(kind){
      const rows=results.filter(r=>kind==='全部'||r.kind===kind);
      output.replaceChildren();
      for(const b of filter.children)b.setAttribute('aria-pressed',b.textContent===kind);
      if(!rows.length)output.append(meta('此分类下没有匹配。'));
      let i=0;
      const more=button('继续显示',next);more.className='lib-more';
      function next(){
        more.remove();
        for(const r of rows.slice(i,i+20)){
          const item=make('article'),a=link(r,null,q),p=make('p');
          excerpt(r.text,q).split(q).forEach((s,j)=>{if(j)p.append(make('mark',q));p.append(s)});
          a.append(meta(caption(r)+' · '+r.kind),p);item.append(a);output.append(item);
        }
        i+=20;
        if(i<rows.length)output.append(more);
      }
      next();
    }
    if(results.length){
      for(const k of ['全部','原文','注解','解读'])filter.append(button(k,()=>show(k)));
      show('全部');
    }
  }
  async function render(mode){
    clearTimeout(timer);
    const token=++ticket;view=mode;
    panel.replaceChildren();
    controls.forEach(b=>b.setAttribute('aria-pressed',b.textContent===mode));
    for(const s of document.querySelectorAll('main>section'))s.hidden=mode!=='书目';
    if(mode==='书目'){
      const last=list('progress.')[0];
      if(last){const a=link(last,'续读　'+caption(last)+' →');a.className='lib-resume';panel.append(a)}
      return;
    }
    if(mode==='我的收藏'||mode==='阅读记录')return saved(mode==='我的收藏');
    panel.append(meta('正在读取典籍…'));
    try{
      const books=await index();
      if(token!==ticket)return;
      panel.replaceChildren();
      if(mode==='问题对读')topics(books);else search(books,input.value.trim());
    }catch(e){
      if(token===ticket)panel.replaceChildren(meta('未能读取典籍，请刷新后重试。'));
      console.error(e);
    }
  }
  const run=()=>render(input.value.trim()?'搜索':'书目');
  root.querySelector('form').onsubmit=e=>{e.preventDefault();run()};
  input.oninput=e=>{clearTimeout(timer);if(!e.isComposing)timer=setTimeout(run,180)};
  input.oncompositionend=run;
  scope.onchange=run;
  addEventListener('pageshow',()=>input.value.trim()?run():render(view||'书目'));
  addEventListener('storage',()=>{if(view!=='搜索'&&view!=='问题对读')render(view)});
  run();
}
function reader(){
  const rows=window.classicPassages(document);
  if(!rows.length)return;
  const params=new URLSearchParams(location.search);
  const bar=make('div',null,'lib-bar');
  const home=make('a','典籍汇总');home.href='index.html';
  const mark=button('收藏 / 批注',bookmark);
  const status=make('span');status.setAttribute('role','status');status.hidden=true;
  bar.append(home,mark,status);document.body.append(bar);
  let timer,ready=false,selected=null,tapped=null;
  const top=()=>Math.max(0,document.querySelector('.toolbar')?.getBoundingClientRect().bottom||0)+18;
  function current(){
    const line=top()+36;
    const active=document.querySelector('main.sheet.active,section.chapter.active');
    const id=active?String([...document.querySelectorAll('main.sheet,section.chapter')].indexOf(active)+1):null;
    let best,dist=Infinity;
    for(const r of rows){
      if(id && r.id!==id)continue;
      const box=r.el.getBoundingClientRect();
      if(!box.height||!box.width)continue;
      const d=Math.max(0,box.top-line,line-box.bottom);
      if(d<dist){best=r;dist=d}
      if(!d||box.top>line+innerHeight)break;
    }
    return best;
  }
  function record(row){
    const {n,id,label,kind,text}=row;
    const rect=row.el.getBoundingClientRect();
    return {file,n,id,label,kind,text:text.slice(0,120),time:Date.now(),
      offset:Math.max(0,Math.min(1,(top()-rect.top)/Math.max(1,rect.height)))};
  }
  function progress(){
    if(!ready||document.querySelector('.lib-dialog'))return;
    const row=current();
    if(row&&!write('progress.'+file,record(row))){
      status.hidden=false;status.textContent='未能保存进度';
    }
  }
  function pending(){
    if(target && location.hash.slice(1)!==target.id){
      const url=new URL(location.href);
      for(const k of ['p','offset','find'])url.searchParams.delete(k);
      if(url.href!==location.href)history.replaceState(history.state,'',url);
      CSS.highlights?.delete('lib-hit');
      tapped=null;
    }
    clearTimeout(timer);
    timer=setTimeout(progress,300);
  }
  function picked(){
    const s=getSelection();
    if(!s?.rangeCount||s.isCollapsed)return null;
    const range=s.getRangeAt(0);
    const r=rows.findLast(x=>x.el.contains(range.startContainer)&&x.el.contains(range.endContainer));
    if(!r)return {invalid:true};
    const fragment=range.cloneContents();
    if(r.kind==='原文')fragment.querySelectorAll('.annotation,.commentary').forEach(node=>node.remove());
    const text=fragment.textContent.replace(/\s+/g,'');
    return text && r.text.includes(text)?{r,text}:{invalid:true};
  }
  mark.addEventListener('pointerdown',()=>{selected=picked()});
  function bookmark(){
    const choice=picked()||selected;
    selected=null;
    if(choice?.invalid){alert('请在同一段原文或解读中选取文字。');return}
    const r=choice?.r||tapped||current();
    if(!r){alert('请先展开要收藏的段落。');return}
    const text=choice?.text||r.text;
    const uid=file+':'+r.id+':'+r.n+':'+encodeURIComponent(text);
    const old=read('mark.'+uid);
    saveDialog(old||{...record(r),uid,text,offset:0},()=>{
      mark.textContent='已收藏';
      setTimeout(()=>{mark.textContent='收藏 / 批注'},1500);
    });
  }
  function locate(row){
    const el=row.el;
    for(let node=el;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
    const word=params.get('find');
    const box=el.getBoundingClientRect();
    let y=box.top+box.height*Math.min(1,Math.max(0,+params.get('offset')||0));
    if(word){
      const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      const chars=[];
      let node;
      while((node=walker.nextNode())){
        if(row.kind==='原文'&&node.parentElement.closest('.annotation,.commentary'))continue;
        for(let i=0;i<node.length;i++)if(!/\s/.test(node.data[i]))chars.push([node,i]);
      }
      const pos=chars.map(([node,i])=>node.data[i]).join('').indexOf(word);
      if(pos>=0){
        const ranges=[];
        for(const [text,i] of chars.slice(pos,pos+word.length)){
          let range=ranges.at(-1);
          if(!range||range.endContainer!==text){
            range=new Range();
            range.setStart(text,i);
            ranges.push(range);
          }
          range.setEnd(text,i+1);
        }
        y=ranges[0].getBoundingClientRect().top-50;
        if(CSS.highlights)CSS.highlights.set('lib-hit',new Highlight(...ranges));
      }
    }
    el.tabIndex=-1;
    el.classList.add('lib-location');
    el.focus({preventScroll:true});
    scrollBy({top:y-top(),behavior:'instant'});
    if(!word||!CSS.highlights?.has('lib-hit')){
      el.classList.add('lib-target');setTimeout(()=>el.classList.remove('lib-target'),3000);
    }

  }
  const target=params.has('p')&&rows.find(r=>r.id===location.hash.slice(1)&&r.n===Number(params.get('p')));
  function start(){
    if(target)locate(target);
    ready=true;
    pending();
  }
  if(document.readyState==='complete')start();
  else addEventListener('load',()=>requestAnimationFrame(start),{once:true});
  addEventListener('scroll',()=>{tapped=null;pending()},{passive:true});
  addEventListener('hashchange',()=>{tapped=null;pending()});
  document.addEventListener('toggle',pending,true);
  document.addEventListener('click',e=>{
    if(!bar.contains(e.target))tapped=rows.findLast(r=>r.el.contains(e.target));
    pending();
  });
  document.addEventListener('change',pending);
  document.addEventListener('keyup',pending);
  addEventListener('pagehide',progress);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)progress()});
}
if(root)catalogue();else reader();
})();
