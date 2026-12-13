/* ============================================================
   garden-data.js · 数字花园数据层
   原则：本地优先（localStorage 永远可用），GitHub 私有仓库作跨设备同步。
   未设置 Token 时，一切退化为纯本地——不报错、不阻塞。
   数据仓库：EvanYFM/digital-garden-data（私有，仅本人 Token 可读写）
   ============================================================ */
var GD=(function(){
  var OWNER='EvanYFM',REPO='digital-garden-data',TKEY='gd_token';

  function token(){try{return localStorage.getItem(TKEY)||'';}catch(e){return '';}}
  function setToken(t){try{t?localStorage.setItem(TKEY,t):localStorage.removeItem(TKEY);}catch(e){}}
  function hasToken(){return !!token();}

  /* UTF-8 安全的 base64 */
  function b64e(s){return btoa(unescape(encodeURIComponent(s)));}
  function b64d(s){return decodeURIComponent(escape(atob(s.replace(/\n/g,''))));}

  /* 附件：二进制文件 → 公开仓 attachments/ 目录。
     上传即公开（无草稿期）；正文用 ![说明](./attachments/…) 引用，
     ./ 前缀在 md.js safeUrl 白名单内。返回可直接插入正文的相对路径。 */
  function uploadAttachment(file){
    if(!hasToken())return Promise.reject(new Error('未设置同步 Token'));
    return new Promise(function(res,rej){
      var rd=new FileReader();
      rd.onload=function(){
        try{
          var bytes=new Uint8Array(rd.result),bin='',CH=32768;
          for(var i=0;i<bytes.length;i+=CH)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+CH));
          var path='attachments/'+Date.now()+'-'+sanitizeFileName(file.name);
          apiRepo('digital-garden','PUT',path,{
            message:'attach '+path,content:btoa(bin)
          }).then(function(){res('./'+path);}).catch(rej);
        }catch(e){rej(e);}
      };
      rd.onerror=function(){rej(new Error('读取文件失败'));};
      rd.readAsArrayBuffer(file);
    });
  }
  function sanitizeFileName(n){
    /* 扩展名白名单：图片（插图内联）+ 文档（链接附件卡） */
    var mExt=(String(n||'').match(/\.(png|jpe?g|webp|docx?|xlsx?|pdf)$/i)||[])[0];
    var s=String(n||'').replace(/\.(png|jpe?g|webp|docx?|xlsx?|pdf)$/i,'').replace(/[\\/:*?"<>|\s]+/g,'-')
      .replace(/[^\u4e00-\u9fff\w.-]/g,'').replace(/^-+|-+$/g,'').slice(0,40);
    var ext=(mExt||'.bin').toLowerCase();
    return (s||'附件')+ext;
  }

  function api(method,path,body){
    return apiRepo(REPO,method,path,body);
  }
  function apiRepo(repo,method,path,body){
    return fetch('https://api.github.com/repos/'+OWNER+'/'+repo+'/contents/'+path,{
      method:method,
      headers:{
        'Accept':'application/vnd.github+json',
        'Authorization':'Bearer '+token(),
        'Content-Type':'application/json',
        'X-GitHub-Api-Version':'2022-11-28'
      },
      body:body?JSON.stringify(body):undefined
    }).then(function(r){
      if(r.status===404&&method==='GET')return null;              /* 文件尚不存在 */
      if(r.status===401)throw new Error('Token 无效或已过期');
      if(!r.ok)throw new Error('GitHub '+r.status);
      return r.json().then(function(j){
        if(method==='PUT'&&(!j || !j.commit || typeof j.commit.sha !== 'string' || !j.commit.sha.trim() ||
            !j.content || typeof j.content.sha !== 'string' || !j.content.sha.trim()))throw new Error('GitHub 未确认写入');
        return j;
      });
    });
  }

  /* 拉取：返回 {data, sha} 或 null（404） */
  function pull(path){
    if(!hasToken())return Promise.resolve(null);
    return api('GET',path).then(function(j){
      return j?{data:JSON.parse(b64d(j.content)),sha:j.sha}:null;
    });
  }

  /* 推送：无 sha=创建，有 sha=更新 */
  function push(path,obj,sha){
    var body={message:'sync '+path+' · '+new Date().toISOString().slice(0,16),
      content:b64e(JSON.stringify(obj,null,1))};
    if(sha)body.sha=sha;
    return api('PUT',path,body);
  }

  /* 同步：拉取 → merge(本地, 远端) → 推送；409 冲突自动重试一次 */
  var syncQueues={};
  function sync(path,localObj,merge){
    if(!hasToken())return Promise.resolve({data:localObj,local:true});
    localObj=JSON.parse(JSON.stringify(localObj));
    function attempt(retry){
      return pull(path).then(function(r){
        var sha=r?r.sha:null;
        var merged=merge(localObj,r?r.data:{});
        return push(path,merged,sha).then(function(){
          return {data:merged,ok:true};
        });
      }).catch(function(e){
        if(retry&&/409/.test(e.message))return attempt(false);
        throw e;
      });
    }
    var work=(syncQueues[path]||Promise.resolve()).catch(function(){}).then(function(){return attempt(true);});
    syncQueues[path]=work;return work;
  }

  /* 合并规则：now 按日期为键。远端为基准；本地独有日期保留；
     preferKey（通常为今天）本地优先——刚写的编辑不被云端旧值覆盖 */
  function mergeNow(local,remote){
    var out={};
    Object.keys(remote||{}).concat(Object.keys(local||{})).forEach(function(k){
      var l=local&&local[k],r=remote&&remote[k];
      if(!l||!r){out[k]=l||r;return;}
      var winner=Number(l.updated||0)>Number(r.updated||0)?l:r;
      var loser=winner===l?r:l;
      var copy=JSON.parse(JSON.stringify(winner));
      var conflicts=(l._conflicts||[]).concat(r._conflicts||[]);
      function plain(x){var y=Object.assign({},x);delete y._conflicts;delete y._baseUpdated;return y;}
      if(JSON.stringify(plain(l))!==JSON.stringify(plain(r))&&
          Number(winner._baseUpdated||0)!==Number(loser.updated||0))conflicts.push(plain(loser));
      // Legacy values have no version: retain the alternative instead of losing it.
      if(!l.updated&&!r.updated&&JSON.stringify(plain(l))!==JSON.stringify(plain(r)))conflicts.push(plain(l));
      var seen={};copy._conflicts=conflicts.filter(function(x){var key=JSON.stringify(x);if(seen[key])return false;seen[key]=1;return true;});
      out[k]=copy;
    });
    return out;
  }
  /* 随记合并 v2：支持墓碑（删除跨设备生效）。
     remote 可为旧版数组或 {items:[],del:[]}；本地墓碑存 localStorage('fragDel')；
     墓碑并集后从条目剔除，返回 v2 对象，调用方取 .items / .del 落盘 */
  function fragParts(x){
    if(Array.isArray(x))return{items:x,del:[]};
    return{items:(x&&x.items)||[],del:(x&&x.del)||[]};
  }
  function mergeFragments(local,remote){
    var L=fragParts(local),R=fragParts(remote),del={},map={},i;
    L.del.forEach(function(t){del[t]=1;});
    R.del.forEach(function(t){del[t]=1;});
    for(i=0;i<R.items.length;i++)if(!del[R.items[i].t])map[R.items[i].t]=R.items[i];
    for(i=0;i<L.items.length;i++)if(!del[L.items[i].t]&&!map[L.items[i].t])map[L.items[i].t]=L.items[i];
    var items=Object.keys(map).map(function(t){return map[t];});
    items.sort(function(a,b){return a.t-b.t;});
    return{items:items,del:Object.keys(del).map(Number).sort(function(a,b){return a-b;})};
  }

  /* 发布到公开仓库（数字花园本体，EvanYFM/digital-garden）：
     把已发布文章写入 user-articles.json，Pages 约 1 分钟后全站可见 */
  function publicationSnapshot(x){
    return {id:x.id,title:x.title,cat:x.cat,state:x.state,created:x.created,
      updated:x.updated,rev:x.rev,body:x.body,seeds:x.seeds||[],src:x.src||null};
  }
  function publicationFile(all){
    var articles=[],deletions=[];
    Object.keys(all).forEach(function(k){var x=all[k];
      if(x.deleted){deletions.push({id:x.id,updated:x.updated});return;}
      if(x.pub)articles.push(publicationSnapshot(Object.assign({id:x.id,created:x.created},x.pub)));
    });
    return {articles:articles,deletions:deletions};
  }
  function mergePublic(local,remote){
    var map={},del={};
    [remote||{},local||{}].forEach(function(f){
      (f.deletions||[]).forEach(function(x){del[x.id]=Math.max(del[x.id]||0,Number(x.updated||0));});
      (f.articles||[]).forEach(function(x){if(!map[x.id]||Number(x.updated||0)>Number(map[x.id].updated||0))map[x.id]=x;});
    });
    return {generated:Date.now(),articles:Object.keys(map).sort().filter(function(k){return !(k in del);}).map(function(k){return map[k];}),
      deletions:Object.keys(del).sort().map(function(k){return {id:k,updated:del[k]};})};
  }
  function pushPublic(path,obj,merge){
    if(!hasToken())return Promise.reject(new Error('未设置同步 Token'));
    function attempt(retry){
      return apiRepo('digital-garden','GET',path).then(function(j){
        var remote=j?JSON.parse(b64d(j.content)):{};
        var merged=(merge||mergePublic)(obj,remote);
        var body={message:'publish '+path,content:b64e(JSON.stringify(merged))};
        if(j)body.sha=j.sha;
        return apiRepo('digital-garden','PUT',path,body).then(function(){return merged;});
      }).catch(function(e){if(retry&&/409/.test(e.message))return attempt(false);throw e;});
    }
    return attempt(true);
  }
  /* 用户文章合并：按 id，updated 较新者胜 */
  function mergeArticles(local,remote){
    var out={},k;
    for(k in remote)out[k]=remote[k];
    for(k in local){
      if(!out[k]||Number(local[k].updated||0)>=Number(out[k].updated||0))out[k]=local[k];
    }
    return out;
  }

  /* 复盘条目合并（review.html / review-edit.html 共用）：
     v2 {items,del}，按 id 新者胜，墓碑防跨设备复活（fragments 同模式） */
  function mergeReviews(local,remote){
    var map={},del={},k;
    (local&&local.items||[]).forEach(function(x){map[x.id]=x;});
    (remote&&remote.items||[]).forEach(function(x){
      if(map[x.id]&&Number(map[x.id].updated||0)>=Number(x.updated||0))return;
      map[x.id]=x;
    });
    (local&&local.del||[]).forEach(function(t){del[t]=1;});
    (remote&&remote.del||[]).forEach(function(t){del[t]=1;});
    var items=Object.keys(map).filter(function(id){return !del[id];})
      .map(function(id){return map[id];});
    items.sort(function(a,b){return (a.date<b.date?-1:1)*-1;});
    return {items:items,del:Object.keys(del).sort()};
  }

  /* ============================================================
     概念层（Phase 1）：concepts.json
     本地 localStorage['concepts']（全量，含 deleted 墓碑）
     私有仓 concepts.json：全量同步（sync）
     公开仓 concepts.json：发布快照（过滤 deleted，读者端 fetch）
     概念结构：{id, name, aliases:[], def, updated, deleted?}
     ============================================================ */
  var CKEY='concepts';
  function loadConceptsLocal(){
    try{
      var d=JSON.parse(localStorage.getItem(CKEY))||{};
      /* 污染自愈：sync 曾误存 {data:…, ok:true} 包装——解包并把顶层概念并入 */
      if(d&&typeof d.data==='object'&&d.data!==null&&!Array.isArray(d.data)){
        for(var k in d){
          if(k!=='data'&&d[k]&&typeof d[k]==='object'&&d[k].name)d.data[k]=d[k];
        }
        return d.data;
      }
      return d;
    }catch(e){return {};}
  }
  function saveConceptsLocal(all){try{localStorage.setItem(CKEY,JSON.stringify(all));}catch(e){}}
  function okConcept(v){
    return v&&typeof v==='object'&&!Array.isArray(v)&&typeof v.name==='string'&&!!v.name;
  }
  function mergeConcepts(local,remote){
    /* 远端污染自愈：曾写入 {data:…, ok:true} 包装——解包 */
    if(remote&&typeof remote.data==='object'&&remote.data!==null&&!Array.isArray(remote.data)){
      for(var pk in remote)if(pk!=='data'&&okConcept(remote[pk]))remote.data[pk]=remote[pk];
      remote=remote.data;
    }
    var out={},k;
    for(k in remote)if(okConcept(remote[k]))out[k]=remote[k];
    for(k in local){
      if(okConcept(local[k])&&(!out[k]||Number(local[k].updated||0)>=Number(out[k].updated||0)))out[k]=local[k];
    }
    return dedupeConcepts(out);
  }
  /* 同名去重：名字是概念的主键——同名只留 updated 最新的一条，其余置墓碑（防重复建卡） */
  function dedupeConcepts(all){
    var best={},k;
    for(k in all){
      if(!okConcept(all[k])||all[k].deleted)continue;
      var key=String(all[k].name).trim();
      if(!best[key]||Number(all[k].updated||0)>Number(best[key].updated||0))best[key]=all[k];
    }
    var out={};
    for(k in all){
      var c=all[k];
      if(!okConcept(c)){continue;}
      if(c.deleted||best[String(c.name).trim()]===c){out[k]=c;}
      else out[k]=Object.assign({},c,{deleted:true});
    }
    return out;
  }
  /* 读者端发布快照：过滤墓碑，只留有效概念 */
  function conceptsSnapshot(all){
    var out={},k;
    for(k in all)if(!all[k].deleted&&all[k].name)out[k]={id:all[k].id,name:all[k].name,
      aliases:all[k].aliases||[],def:all[k].def||'',updated:all[k].updated||0};
    return out;
  }
  function conceptsArray(all){
    return Object.keys(all||{}).map(function(k){return all[k];}).filter(function(c){return c&&!c.deleted;});
  }
  /* 加载概念（本地 + 公开发布快照合并），cb(dict) */
  function loadConcepts(cb){
    var local=loadConceptsLocal();
    fetch('concepts.json?t='+Date.now()).then(function(r){
      return r.ok?r.json():null;
    }).catch(function(){return null;}).then(function(pub){
      var merged=mergeConcepts(local,pub||{});
      saveConceptsLocal(merged);
      cb(merged);
    });
  }
  /* 同步到私有仓（全量含墓碑） */
  function syncConcepts(all){
    return sync('concepts.json',all,mergeConcepts);
  }
  /* 发布到公开仓（过滤墓碑快照） */
  function publishConcepts(all){
    return pushPublic('concepts.json',conceptsSnapshot(all),mergeConcepts);
  }

  /* ============================================================
     关系层（Phase 2）：relations.json
     本地 localStorage['relations']（全量，含 deleted 墓碑）
     私有仓 relations.json：全量同步；公开仓：发布快照
     边结构：{id, from, to, why, src:{u?,q?}, updated, deleted?}
     from/to 存概念 id；每边强制 why（这条关系为什么成立）
     ============================================================ */
  var RKEY='relations';
  function loadRelationsLocal(){
    try{
      var d=JSON.parse(localStorage.getItem(RKEY))||{};
      if(d&&typeof d.data==='object'&&d.data!==null&&!Array.isArray(d.data)){
        for(var k in d){
          if(k!=='data'&&d[k]&&typeof d[k]==='object'&&d[k].from)d.data[k]=d[k];
        }
        return d.data;
      }
      return d;
    }catch(e){return {};}
  }
  function saveRelationsLocal(all){try{localStorage.setItem(RKEY,JSON.stringify(all));}catch(e){}}
  function okRelation(v){
    return v&&typeof v==='object'&&!Array.isArray(v)&&typeof v.why==='string'&&!!v.why
      &&typeof v.from==='string'&&typeof v.to==='string'&&!!v.from&&!!v.to;
  }
  function mergeRelations(local,remote){
    if(remote&&typeof remote.data==='object'&&remote.data!==null&&!Array.isArray(remote.data)){
      for(var pk in remote)if(pk!=='data'&&okRelation(remote[pk]))remote.data[pk]=remote[pk];
      remote=remote.data;
    }
    var out={},k;
    for(k in remote)if(okRelation(remote[k]))out[k]=remote[k];
    for(k in local){
      if(okRelation(local[k])&&(!out[k]||Number(local[k].updated||0)>=Number(out[k].updated||0)))out[k]=local[k];
    }
    return out;
  }
  /* 公开快照：过滤墓碑 + 过滤 why 为空 + 双方概念仍是公开有效概念 */
  function relationsSnapshot(rels,concepts){
    var out={},k,e;
    for(k in rels){
      e=rels[k];
      if(e.deleted||!e.why||!e.from||!e.to)continue;
      var a=concepts[e.from],b=concepts[e.to];
      if(!a||a.deleted||!b||b.deleted)continue;
      out[k]={id:e.id,from:e.from,to:e.to,why:e.why,
        src:e.src||{},updated:e.updated||0};
    }
    return out;
  }
  /* 加载关系（本地 + 公开快照合并），cb({rels:dict, concepts:dict}) */
  /* ============================================================
     候选层（Phase 3）：candidates.json —— agent 站外抽取的候选概念/关系
     只走本地 + 私有仓（候选不进公开站）；30 天过期自动归档防积压
     条目：{ id:'cd'+ts, kind:'concept'|'relation',
             concept: name/def/aliases[]   relation: from/to
             why（agent 依据，必填）, src:{u,q,t}, created, updated,
             by:'agent', deleted, accepted, expired }
     ============================================================ */
  var CDKEY='candidates',CAND_TTL=30*86400*1000;
  function okCand(v){
    if(!(v&&typeof v==='object'&&!Array.isArray(v)))return false;
    if(v.kind==='concept')return typeof v.name==='string'&&!!v.name&&typeof v.why==='string'&&!!v.why;
    if(v.kind==='relation')return typeof v.from==='string'&&!!v.from&&typeof v.to==='string'&&!!v.to&&typeof v.why==='string'&&!!v.why;
    /* rewrite：指向已有关系的描述改写建议 */
    if(v.kind==='rewrite')return typeof v.target==='string'&&!!v.target&&typeof v.why==='string'&&!!v.why;
    return false;
  }
  function loadCandidatesLocal(){
    try{
      var d=JSON.parse(localStorage.getItem(CDKEY))||{};
      if(d&&typeof d.data==='object'&&d.data!==null&&!Array.isArray(d.data)){
        for(var k in d){if(k!=='data'&&d[k]&&typeof d[k]==='object'&&d[k].kind)d.data[k]=d[k];}
        return d.data;
      }
      return d;
    }catch(e){return {};}
  }
  function saveCandidatesLocal(d){try{localStorage.setItem(CDKEY,JSON.stringify(d));}catch(e){}}
  function mergeCandidates(local,remote){
    var out={},k,now=Date.now();
    /* 结构级保留：合法条目 + 未知类型透传（前向兼容——旧客户端的合并不得清除新类型的候选） */
    function keep(v){return v&&typeof v==='object'&&!Array.isArray(v)&&(okCand(v)||(typeof v.id==='string'&&!!v.id));}
    for(k in remote)if(keep(remote[k]))out[k]=remote[k];
    for(k in local){
      if(keep(local[k])&&(!out[k]||Number(local[k].updated||0)>=Number(out[k].updated||0)))out[k]=local[k];
    }
    for(k in out){
      var c=out[k];
      if(!c.deleted&&now-Number(c.created||0)>CAND_TTL)out[k]=Object.assign({},c,{deleted:true,expired:true});
    }
    return out;
  }
  function candidatesSnapshot(cs){
    var out={},k;
    for(k in cs){
      var c=cs[k];
      if(c&&!c.deleted&&okCand(c))out[k]={id:c.id,kind:c.kind,name:c.name||'',def:c.def||'',aliases:c.aliases||[],
        from:c.from||'',to:c.to||'',why:c.why,src:c.src||{},created:c.created||0,updated:c.updated||0,by:c.by||'agent'};
    }
    return out;
  }
  function loadCandidates(cb){
    var local=loadCandidatesLocal();
    local=mergeCandidates(local,{});
    saveCandidatesLocal(local);
    cb(local);
  }
  function syncCandidates(cs){return sync('candidates.json',cs,mergeCandidates);}

  function loadRelations(cb){
    loadConcepts(function(concepts){
      var local=loadRelationsLocal();
      fetch('relations.json?t='+Date.now()).then(function(r){
        return r.ok?r.json():null;
      }).catch(function(){return null;}).then(function(pub){
        var merged=mergeRelations(local,pub||{});
        saveRelationsLocal(merged);
        cb({rels:merged,concepts:concepts});
      });
    });
  }
  function syncRelations(rels){
    return sync('relations.json',rels,mergeRelations);
  }
  function publishRelations(rels,concepts){
    return pushPublic('relations.json',relationsSnapshot(rels,concepts),mergeRelations);
  }

  /* 加载用户文章（本地草稿 + 公开发布合并），cb(all) */
  function loadUserArticles(cb){
    var local={};
    try{local=JSON.parse(localStorage.getItem('userArticles'))||{};}catch(e){}
    fetch('user-articles.json?t='+Date.now()).then(function(r){
      return r.ok?r.json():null;
    }).catch(function(){return null;}).then(function(pub){
      if(pub&&pub.articles)local=mergeArticles(local,
        pub.articles.reduce(function(m,a){m[a.id]=Object.assign({},a,{pub:publicationSnapshot(a)});return m;},{}));
      cb(local);
    });
  }

  return {token:token,setToken:setToken,hasToken:hasToken,
    uploadAttachment:uploadAttachment,
    pull:pull,sync:sync,mergeNow:mergeNow,mergeFragments:mergeFragments,
    pushPublic:pushPublic,publicationFile:publicationFile,publicationSnapshot:publicationSnapshot,mergePublic:mergePublic,mergeArticles:mergeArticles,mergeReviews:mergeReviews,
    loadUserArticles:loadUserArticles,
    loadConceptsLocal:loadConceptsLocal,saveConceptsLocal:saveConceptsLocal,mergeConcepts:mergeConcepts,
    conceptsSnapshot:conceptsSnapshot,conceptsArray:conceptsArray,loadConcepts:loadConcepts,dedupeConcepts:dedupeConcepts,
    syncConcepts:syncConcepts,publishConcepts:publishConcepts,
    loadRelationsLocal:loadRelationsLocal,saveRelationsLocal:saveRelationsLocal,
    mergeRelations:mergeRelations,relationsSnapshot:relationsSnapshot,
    loadRelations:loadRelations,syncRelations:syncRelations,publishRelations:publishRelations,
    loadCandidatesLocal:loadCandidatesLocal,saveCandidatesLocal:saveCandidatesLocal,
    mergeCandidates:mergeCandidates,candidatesSnapshot:candidatesSnapshot,
    loadCandidates:loadCandidates,syncCandidates:syncCandidates};
})();
