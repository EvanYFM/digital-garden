/* ============================================================
   base.js · 数字花园共享脚本：日夜切换 + 入场动效
   页面默认观察 .rv；如需扩展，在 <body> 上加 data-rv=".rv,.sec-head"
   ============================================================ */
(function(){
  var saved=localStorage.getItem('theme');
  if(saved)document.documentElement.setAttribute('data-theme',saved);
  var tt=document.getElementById('themeToggle');
  if(tt)tt.addEventListener('click',function(){
    var cur=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';
    document.documentElement.setAttribute('data-theme',cur);
    localStorage.setItem('theme',cur);
    document.dispatchEvent(new CustomEvent('themechange'));
  });
})();
(function(){
  var sel=document.body.getAttribute('data-rv')||'.rv';
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});
  },{threshold:.12});
  document.querySelectorAll(sel).forEach(function(el){io.observe(el);});
})();

/* 导航下拉：aria-expanded 状态 + Esc 关闭
   显隐仍由 CSS 负责（:hover / :focus-within），这里只补状态语义与键盘出口。
   Esc 后焦点回到触发器；下次 focusin / mouseenter 自动复位。 */
(function(){
  var secs=[].slice.call(document.querySelectorAll('header nav .nav-sec'));
  secs.forEach(function(sec){
    var trig=null, drop=sec.querySelector('.nav-drop');
    for(var i=0;i<sec.children.length;i++){
      if(sec.children[i].tagName==='A'){trig=sec.children[i];break;}
    }
    if(!trig||!drop)return;
    trig.setAttribute('aria-haspopup','true');
    trig.setAttribute('aria-expanded','false');
    function mark(open){trig.setAttribute('aria-expanded',open?'true':'false');}
    function reset(){mark(true);sec.classList.remove('esc');}
    sec.addEventListener('focusin',reset);
    sec.addEventListener('mouseenter',reset);
    sec.addEventListener('focusout',function(e){
      if(!sec.contains(e.relatedTarget)){mark(false);sec.classList.remove('esc');}
    });
    sec.addEventListener('mouseleave',function(){mark(false);sec.classList.remove('esc');});
    sec.addEventListener('keydown',function(e){
      if(e.key!=='Escape')return;
      if(!sec.contains(document.activeElement))return;
      sec.classList.add('esc');
      mark(false);
      trig.focus();
    });
  });
})();
