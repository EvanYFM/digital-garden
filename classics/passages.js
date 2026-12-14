// One traversal for the offline index and the live reader. Keys are scoped to a chapter or entry.
window.classicPassages = function (doc) {
  const pages = [...doc.querySelectorAll('main.sheet,section.chapter')];
  const counts = new Map();
  const clean = node => node?.textContent.trim().replace(/\s+/g, '') || '';
  const rows = [];
  const selector = 'p.original,div.original>p,.annotated-line,.interpretation p,.reading,.commentary,.part-guide,.annotation,.terms li,.glosses li,.source-note,.intro';
  for (const node of doc.querySelectorAll(selector)) {
    if (node.parentElement.closest(selector)) continue;
    const page = node.closest('main.sheet,section.chapter');
    const entry = node.closest('article[id],details[id]');
    const id = page ? String(pages.indexOf(page)+1) : entry?.id || '';
    const title = clean(page?.querySelector('h1') || entry?.querySelector('h3,summary')) || '导言';
    const label = (id.startsWith('front-') ? '前集' : id.startsWith('back-') ? '后集' : '') + title;
    const add = (kind, value, el) => {
      if (!value) return;
      const n = counts.get(id) || 0;
      counts.set(id,n+1);
      rows.push({id, n, label, kind, text:value, el});
    };
    if (node.matches('.annotated-line')) {
      add('原文',[...node.querySelectorAll('.classic-run')].map(clean).join(''),node);
      for (const note of node.querySelectorAll('.annotation')) add('注解',clean(note),note);
    } else if (node.matches('p.original') && node.querySelector('.commentary,.annotation')) {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('.commentary,.annotation').forEach(el=>el.remove());
      add('原文',clean(copy),node);
      node.querySelectorAll('.commentary,.annotation').forEach(el=>add('注解',clean(el),el));
    } else {
      const kind = node.closest('.original') ? '原文' :
        node.closest('.interpretation,.reading,.part-guide,.intro') ? '解读' : '注解';
      add(kind,clean(node),node);
    }
  }
  return rows;
};
