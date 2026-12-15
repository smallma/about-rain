import entries from './projects.json';
import stories from './cases.json';

const mediaPool = Object.fromEntries(
  entries.filter((x) => x.detail.photo).map((x) => [x.key, './portfolio/' + x.key + '.webp']),
);
const forms = ['./portfolio/form1.webp', './portfolio/form2.webp'];
const motionPref = window.motionPref;

const $ = (x) => document.getElementById(x),
  pad = (i) => String(i).padStart(2, '0');
const media = $('motion'),
  dlg = document.querySelector('dialog');
let sceneID = 0,
  active = 0;
function setMode(still) {
  window.still = still;
  document.documentElement.classList.toggle('still', still);
  let t = still ? '開啟動態' : '暫停動態';
  media.setAttribute('aria-label', t);
  media.title = t;
  if (still) document.getAnimations().forEach((a) => a.cancel());
  dispatchEvent(new Event('mode'));
}
setMode(window.still);
media.onclick = () => setMode(!window.still);
motionPref.addEventListener('change', (e) => setMode(e.matches));
window.swapScene = (dir) => {
  sceneID = (sceneID + dir + 3) % 3;
  $('fig').textContent = 'FIG. ' + pad(sceneID + 1);
  document.querySelector('.poster').src = sceneID ? forms[sceneID - 1] : './portfolio/form0.webp';
  const cap = $('caption');
  cap.querySelector('small').textContent = pad(sceneID + 1) + ' / 03';
  cap.querySelector('span').textContent = stories[sceneID].name;
  if (!window.still)
    cap.animate(
      [
        { opacity: 0.1, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 370 },
    );
  dispatchEvent(new CustomEvent('model', { detail: sceneID }));
};
$('prev').onclick = () => swapScene(-1);
$('next').onclick = () => swapScene(1);
document.querySelector('.poster').onclick = () => swapScene(1);
$('caption').onclick = () => openCase(sceneID);
document.addEventListener('pointermove', (e) => {
  if (!window.still && e.pointerType === 'mouse')
    $('cursor').style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
});
const values = [2170.177, 1727.588, 1785.218, 1717.56];
function openCase(i) {
  let c = stories[i];
  $('case-id').textContent = 'CASE ' + pad(i + 1) + '　/　' + c.category;
  $('detail').innerHTML =
    '<h2 id="case-title">' +
    c.title +
    '</h2>' +
    c.body.map(([key, txt]) => '<h3>' + key + '</h3><p>' + txt + '</p>').join('') +
    (i === 1
      ? values
          .map(
            (v, k) =>
              '<div class="track">' +
              ['基準', '第一輪', '第二輪', '第三輪'][k] +
              '<div><i style="width:' +
              (v / values[0]) * 100 +
              '%;background:' +
              (k ? '#2548e8' : '#797d88') +
              '"></i></div>' +
              pad(Math.floor(Math.round(v) / 60)) +
              '′' +
              pad(Math.round(v) % 60) +
              '″</div>',
          )
          .join('')
      : '') +
    '<aside>' +
    c.note +
    '</aside>' +
    '<button class="caseMore" data-detail="' +
    ['aem', 'qa', 'bundle'][i] +
    '">開啟專案技術詳情 <svg aria-hidden="true"><use href="#arrow"/></svg></button>';
  dlg.showModal();
  dlg.scrollTop = 0;
  $('close').focus({ preventScroll: true });
}
document.querySelectorAll('[data-case]').forEach((el) => {
  el.onclick = () => openCase(Number(el.dataset.case));
});
$('close').onclick = () => dlg.close();
dlg.addEventListener('click', (e) => {
  if (e.target === dlg) {
    let r = dlg.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)
      dlg.close();
  }
});
const input = $('query'),
  cat = $('category'),
  section = $('rows');
const scopeFor = (hash) =>
  hash === '#code' ? 'github' : hash === '#links' || hash === '#vercel' ? 'linked' : 'full';
let scope = scopeFor(location.hash);
const scopes = { full: '#catalog', linked: '#links', github: '#code' };
const details = {
  overlay: '使用桌面版 Chrome 開啟商店即可安裝',
  flow: '模擬任務，不連接 GPU',
  draw: '線上為原版，手機版調整僅在本機',
  pet: '桌寵動作與素材製作說明',
  web: '參照 Yarik 與 Igloo Inc. 的互動研究',
  matter: '場景來源為 K（geor）的 SHPO1',
};
function renderLinks(x) {
  if (!x.links.length) return '';
  const items = x.links
    .map(
      (l) =>
        '<a class="launch' +
        (l.url.startsWith('https://github.com/') ? ' repo' : '') +
        '" href="' +
        l.url +
        '" target="_blank" rel="noopener noreferrer" aria-label="' +
        x.title +
        '，' +
        l.label +
        '，另開分頁">' +
        l.label +
        '<svg class="up" aria-hidden="true"><use href="#arrow"/></svg></a>',
    )
    .join('');
  return (
    '<div class="links">' +
    items +
    '</div>' +
    (details[x.key] ? '<span class="context">' + details[x.key] + '</span>' : '')
  );
}
function chooseScope(value, resetFilters = false, updateHash = true) {
  scope = value;
  if (resetFilters) input.value = cat.value = '';
  if (updateHash) history.replaceState(null, '', scopes[scope]);
  listing(true);
}
for (const id of Object.keys(scopes)) $(id).onclick = () => chooseScope(id);
document
  .querySelectorAll('a[href="#links"],a[href="#catalog"]')
  .forEach((a) => a.addEventListener('click', () => chooseScope(scopeFor(a.hash), true, false)));
addEventListener('hashchange', () => {
  if (Object.values(scopes).includes(location.hash) || location.hash === '#vercel')
    chooseScope(scopeFor(location.hash), true, false);
});
function listing(reset = false, move = false) {
  if (reset) active = 0;
  const query = input.value.trim().toLowerCase(),
    filter = cat.value;
  const filtered = scope !== 'full' || !!filter || !!query;
  const pageSize = filtered ? entries.length : 7;
  for (const id of Object.keys(scopes)) $(id).setAttribute('aria-pressed', String(scope === id));
  const words = query.split(/\s+/);
  const matches = entries.filter(
    (x) =>
      (scope === 'full' || (scope === 'github' ? x.github : x.links.length)) &&
      (!filter || x.cat === filter) &&
      words.every((w) =>
        [
          x.title,
          x.content,
          x.tech,
          x.state,
          x.cat,
          pad(x.num),
          ...x.detail.stack,
          ...x.links.flatMap((l) => [l.label, l.url]),
        ]
          .join(' ')
          .toLowerCase()
          .includes(w),
      ),
  );
  const highlights = matches.filter((x) => x.featured),
    list = matches.filter((x) => !x.featured);
  matchedProjects = matches;
  const shortcuts = $('featured-matches');
  shortcuts.hidden = !filtered || !highlights.length;
  shortcuts.innerHTML = shortcuts.hidden
    ? ''
    : '<span>精選作品</span>' +
      highlights
        .map(
          (x) =>
            '<button data-detail="' +
            x.key +
            '" aria-haspopup="dialog">' +
            x.title +
            '<svg aria-hidden="true"><use href="#arrow"/></svg></button>',
        )
        .join('');
  const pages = Math.ceil(list.length / pageSize);
  const range = active * pageSize + 1 + '–' + Math.min((active + 1) * pageSize, list.length);
  $('counter').textContent = !matches.length
    ? '找不到符合條件的專案'
    : filtered
      ? '符合 ' +
        matches.length +
        ' 項' +
        (highlights.length ? '，含 ' + highlights.length + ' 項精選作品' : '')
      : '上方精選 ' + highlights.length + ' 項，其餘 ' + list.length + ' 項中顯示第 ' + range + ' 項';
  $('page').textContent = pad(active + 1) + ' / ' + pad(pages);
  $('paging').hidden = pages < 2;
  $('paging').style.display = pages < 2 ? 'none' : 'flex';
  $('back').disabled = active === 0;
  $('forward').disabled = active >= pages - 1;
  section.innerHTML =
    list
      .slice(active * pageSize, (active + 1) * pageSize)
      .map((x) => {
        const ref = 'data-detail="' + x.key + '" aria-haspopup="dialog"';
        const photo = x.detail.photo
          ? '<button class="thumb' +
            (x.portrait ? ' portrait' : '') +
            '" ' +
            ref +
            ' aria-label="查看' +
            x.title +
            '的畫面與專案詳情"><img loading="lazy" decoding="async" alt="' +
            x.detail.photo +
            '" src="' +
            mediaPool[x.key] +
            '"></button>'
          : '';
        return (
          '<article class="row" data-key="' +
          x.key +
          '"><span class="seq" title="作品冊編號">#' +
          pad(x.num) +
          '</span><div class="projectintro"><h3><button ' +
          ref +
          '>' +
          x.title +
          '</button></h3><small>' +
          x.tech +
          '</small>' +
          photo +
          '</div><div class="summary"><p>' +
          x.content +
          '</p><div class="entryactions"><button class="readmore" ' +
          ref +
          ' aria-label="查看' +
          x.title +
          '的專案詳情">專案詳情<svg aria-hidden="true"><use href="#arrow"/></svg></button>' +
          renderLinks(x) +
          '</div></div><span class="state">' +
          x.state +
          '</span></article>'
        );
      })
      .join('') || (matches.length ? '' : '<p class="none">可以縮短關鍵字，或清除條件重新瀏覽。</p>');
  if (!window.still && section.getBoundingClientRect().top < innerHeight * 1.3)
    [...section.children].forEach((e, i) =>
      e.animate(
        [
          { opacity: 0, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 330, delay: i * 23, fill: 'backwards' },
      ),
    );
  if (move) {
    $('counter').setAttribute('tabindex', '-1');
    $('counter').focus({ preventScroll: true });
    document.querySelector('.filters').scrollIntoView({ behavior: 'instant' });
  }
}
input.oninput = cat.onchange = () => listing(true);
$('clear').onclick = () => {
  chooseScope('full', true, scopeFor(location.hash) !== 'full');
  input.focus({ preventScroll: true });
};
$('back').onclick = () => {
  active--;
  listing(false, true);
};
$('forward').onclick = () => {
  active++;
  listing(false, true);
};
// The archive opens a project without changing the current search, page or category.
const project = $('project'),
  frame = $('projectshot'),
  zoom = $('zoom'),
  navPrev = $('projectprev'),
  navNext = $('projectnext');
let matchedProjects = [],
  visibleProjects = [],
  curProject = 0;
function jumpToProject(index) {
  const x = visibleProjects[index];
  if (!x) return;
  curProject = index;
  const d = x.detail;
  $('project-title').textContent = x.title;
  $('project-meta').textContent = '#' + pad(x.num) + '　/　' + x.cat;
  $('project-state').textContent = x.state;
  $('problem').textContent = d.problem;
  $('approach').textContent = d.approach;
  $('proof').textContent = d.proof;
  $('stack').replaceChildren(
    ...d.stack.map((t) => {
      const el = document.createElement('li');
      el.textContent = t;
      return el;
    }),
  );
  $('credit').innerHTML = credits[x.key] || '';
  $('projectlinks').innerHTML = renderLinks(x);
  $('projectlinks').hidden = !x.links.length;
  $('projectfigure').hidden = !d.photo;
  $('process').hidden = !!d.photo;
  project.classList.remove('large');
  zoom.setAttribute('aria-expanded', 'false');
  $('zoomlabel').textContent = '放大';
  if (d.photo) {
    frame.src = mediaPool[x.key];
    frame.alt = x.title + '，' + d.photo;
    $('photo-caption').textContent = d.photo;
  } else {
    frame.removeAttribute('src');
    $('steps').replaceChildren(
      ...d.steps.map((text, i) => {
        const el = document.createElement('li'),
          n = document.createElement('span');
        n.textContent = pad(i + 1);
        el.append(n, text);
        return el;
      }),
    );
  }
  $('projectcount').textContent = pad(index + 1) + ' / ' + pad(visibleProjects.length);
  navPrev.disabled = index === 0;
  navNext.disabled = index === visibleProjects.length - 1;
  if (!project.open) {
    project.showModal();
    $('project-close').focus({ preventScroll: true });
  }
  project.scrollTop = 0;
  if (
    !(document.activeElement === navPrev || document.activeElement === navNext) ||
    document.activeElement.disabled
  )
    $('project-close').focus({ preventScroll: true });
}
const credits = {
  matter:
    '場景改作自 <a href="https://superspl.at/scene/32dd9d7e" target="_blank" rel="noopener noreferrer">K（geor）／SHPO1</a>，已轉換格式並加入粒子和折射效果。<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>',
  walk: '以 <a href="https://github.com/Ivan666jjj/yuanmingyuan-restoration" target="_blank" rel="noopener noreferrer">Ivan666jjj 的復原計畫</a> 為基礎，補建園路與北庭。衍生場景與圖像採 <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>。',
};
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-detail]');
  if (!btn) return;
  visibleProjects = btn.closest('#rows,#featured-matches') ? matchedProjects : entries;
  jumpToProject(visibleProjects.findIndex((x) => x.key === btn.dataset.detail));
});
zoom.onclick = () => {
  const large = project.classList.toggle('large');
  zoom.setAttribute('aria-expanded', String(large));
  $('zoomlabel').textContent = large ? '縮小' : '放大';
  if (large) $('projectfigure').scrollIntoView({ block: 'nearest', behavior: 'instant' });
};
navPrev.onclick = () => jumpToProject(curProject - 1);
navNext.onclick = () => jumpToProject(curProject + 1);
$('project-close').onclick = () => project.close();
project.addEventListener('click', (e) => {
  if (e.target === project) {
    const r = project.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      project.close();
  }
});
project.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || project.classList.contains('large')) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    jumpToProject(curProject + (e.key === 'ArrowRight' ? 1 : -1));
  }
});

listing();
// Replay the real desktop project's motion lab once when the preview comes into view.
const petClip = $('pet-motion');
let inView = false;
function playPet(restart = false) {
  if (!inView || document.hidden || window.still || project.open) {
    petClip.pause();
    return;
  }
  if (petClip.ended && !restart) return;
  if (restart && petClip.ended) petClip.currentTime = 0;
  petClip.play().catch(() => petClip.classList.remove('playing'));
}
petClip.addEventListener('playing', () => petClip.classList.add('playing'));
petClip.addEventListener('error', () => petClip.classList.remove('playing'));
new IntersectionObserver(
  ([e]) => {
    inView = e.intersectionRatio >= 0.45;
    playPet(inView);
  },
  { threshold: [0, 0.45] },
).observe(petClip.parentElement);
petClip.parentElement.addEventListener('pointerenter', () => playPet(true));
addEventListener('mode', () => playPet(true));
document.addEventListener('visibilitychange', () => playPet());
project.addEventListener('close', () => playPet());
project.addEventListener('beforetoggle', (e) => {
  if (e.newState === 'open') petClip.pause();
});
const ob = new IntersectionObserver(
  (list) => {
    for (const e of list)
      if (e.isIntersecting) {
        ob.unobserve(e.target);
        if (!window.still)
          e.target.animate(
            [
              { opacity: 0.04, transform: 'translateY(42px)' },
              { opacity: 1, transform: 'none' },
            ],
            {
              duration: 780,
              delay: e.target.dataset.wait || 0,
              easing: 'cubic-bezier(.19,.76,.25,1)',
              fill: 'backwards',
            },
          );
      }
  },
  { threshold: 0.06 },
);
document.querySelectorAll('.case,.heading,.about>div,.jobs article,.contact').forEach((el, i) => {
  if (el.matches('.case')) el.dataset.wait = 85 * (i - 1);
  ob.observe(el);
});
let sched = false;
function scrollFrame() {
  sched = false;
  document.querySelector('.bar').style.transform =
    'scaleX(' + scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) + ')';
}
addEventListener(
  'scroll',
  () => {
    if (!sched && !window.still) {
      sched = true;
      requestAnimationFrame(scrollFrame);
    }
  },
  { passive: true },
);
document.querySelectorAll('.primary,.pdf,.deck .round').forEach((node) => {
  node.addEventListener('pointermove', (e) => {
    if (!window.still && e.pointerType === 'mouse') {
      const b = node.getBoundingClientRect();
      node.style.translate =
        ((e.clientX - b.left) / b.width - 0.5) * 9 +
        'px ' +
        ((e.clientY - b.top) / b.height - 0.5) * 8 +
        'px';
    }
  });
  node.addEventListener('pointerleave', () => (node.style.translate = ''));
});

// Render original lettering as a spring field. The project description stays in the DOM.
(() => {
  const lab = $('lab'),
    el = $('dots'),
    ctx = el.getContext('2d'),
    back = lab.querySelector('.wordBackup');
  const pages = [
    ['FLOW', 'flow', '#2548e8'],
    ['HEAR', 'hear', '#134d44'],
    ['ORBIT', 'orbit', '#792c55'],
  ];
  const controls = [...lab.querySelectorAll('.labtabs button')];
  let items = [],
    w = 0,
    h = 0,
    radius = 55,
    last = 0,
    frame = 0,
    visible = false,
    k = 0,
    p = { x: -500, y: -500 },
    time = 0,
    unit = 3;
  let field = document.createElement('canvas'),
    f = field.getContext('2d', { willReadFrequently: true });
  function paint() {
    if (window.still || !w) return;
    const word = pages[k][0];
    const sample = Math.round(Math.min(320, Math.max(148, w / 4.15)));
    field.width = sample;
    field.height = Math.round((sample * h) / w);
    let sh = field.height;
    f.font = '900 120px Arial';
    f.textBaseline = 'alphabetic';
    f.textAlign = 'center';
    const measure = f.measureText(word),
      fw = measure.width,
      fh = measure.actualBoundingBoxAscent + measure.actualBoundingBoxDescent;
    f.translate(sample * 0.5, sh * 0.5);
    f.scale((sample * 0.975) / fw, (sh * 0.73) / fh);
    f.fillText(word, 0, (measure.actualBoundingBoxAscent - measure.actualBoundingBoxDescent) / 2);
    const px = f.getImageData(0, 0, sample, sh).data,
      fresh = [];
    unit = Math.max(1.55, (w / sample) * 0.69);
    for (let x = 0; x < sample; x++)
      for (let y = 0; y < sh; y++)
        if (px[(y * sample + x) * 4 + 3] > 110) {
          const i = fresh.length,
            ax = ((x + 0.5) * w) / sample,
            ay = ((y + 0.5) * h) / sh;
          let prev = items[i % Math.max(items.length, 1)] || {
            x: ax,
            y: ay + 17 * Math.sin(x * 0.3),
            u: 0,
            v: 0,
          };
          fresh.push({ x: prev.x, y: prev.y, u: prev.u, v: prev.v, ax, ay });
        }
    items = fresh;
    request();
  }
  function size() {
    let rect = el.parentElement.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    radius = Math.min(110, w * 0.15);
    let dpr = Math.min(2, devicePixelRatio);
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  }
  function request() {
    if (visible && !window.still && !document.hidden && !frame) frame = requestAnimationFrame(drawDots);
  }
  function drawDots(now) {
    frame = 0;
    let dt = last ? Math.min(1.45, (now - last) / 16.667) : 1;
    time += dt * 0.01667;
    last = now;
    let damp = Math.pow(0.84, dt);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    for (const i of items) {
      let dx = i.x - p.x,
        dy = i.y - p.y,
        r2 = dx * dx + dy * dy,
        vx = 0,
        vy = 0;
      if (r2 < radius * radius) {
        let rr = Math.sqrt(r2) + 0.01,
          u = ((1 - rr / radius) * 4.9) / rr;
        vx = dx * u;
        vy = dy * u;
      }
      const drift = Math.sin(i.ax * 0.013 + time * 2 + i.ay * 0.011) * h * 0.017;
      i.u = (i.u + ((i.ax - i.x) * 0.075 + vx) * dt) * damp;
      i.v = (i.v + ((i.ay + drift - i.y) * 0.075 + vy) * dt) * damp;
      i.x += i.u * dt;
      i.y += i.v * dt;
      ctx.fillRect(i.x, i.y, unit, unit);
    }
    request();
  }
  function scatter(x, y) {
    if (window.still) return;
    for (let i of items) {
      const a = Math.atan2(i.y - y, i.x - x) + Math.random() * 0.6 - 0.3,
        mag = (4 + Math.random() * 17) * Math.min(1, w / 840);
      i.u += mag * Math.cos(a);
      i.v += mag * Math.sin(a);
    }
  }
  function choose(id) {
    k = id;
    const [word, key, color] = pages[k],
      x = entries.find((v) => v.key === key);
    lab.dataset.k = k;
    lab.style.setProperty('--lab', color);
    back.textContent = word;
    controls.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
    $('labmore').dataset.detail = x.key;
    $('labname').textContent = x.title;
    $('labdesc').textContent = x.content;
    $('lablinks').innerHTML = renderLinks(x);
    if (!window.still && w) {
      paint();
      scatter(w / 2, h / 2);
    }
  }
  controls.forEach((b, i) => (b.onclick = () => choose(i)));
  choose(0);
  el.addEventListener('pointermove', (e) => {
    let r = el.getBoundingClientRect();
    p.x = e.clientX - r.left;
    p.y = e.clientY - r.top;
  });
  el.addEventListener('pointerdown', (e) => {
    let r = el.getBoundingClientRect();
    scatter(e.clientX - r.left, e.clientY - r.top);
  });
  for (const t of ['pointerleave', 'pointercancel', 'pointerup'])
    el.addEventListener(t, () => {
      p.x = p.y = -500;
    });
  lab.querySelector('.scatter').onclick = () => scatter(w / 2, h / 2);
  function halt() {
    cancelAnimationFrame(frame);
    frame = last = 0;
  }
  new ResizeObserver(size).observe(el.parentElement);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? request() : halt();
  }).observe(lab);
  addEventListener('mode', () => (window.still ? halt() : size()));
  document.addEventListener('visibilitychange', () => (document.hidden ? halt() : request()));
})();

// Existing links to #about, #portfolio and #contact still point to their sections.
const nav = $('nav'),
  menu = $('menu');
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
}
menu.addEventListener('click', () => {
  const expand = !nav.classList.contains('open');
  toggleMenu(expand);
  if (expand) nav.querySelector('a').focus({ preventScroll: true });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus({ preventScroll: true });
  }
});
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('header')) toggleMenu(false);
});
matchMedia('(min-width: 1041px)').addEventListener('change', () => toggleMenu(false));
const navItems = [...nav.querySelectorAll('a[href^="#"]')];
const stageTitles = navItems.map((a) => document.querySelector(a.hash));
function syncNav() {
  const line = innerHeight * 0.38;
  let index = stageTitles.findLastIndex((el) => el.getBoundingClientRect().top <= line);
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 5) index = navItems.length - 1;
  navItems.forEach((a, i) => {
    if (i === index) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
let navFrame = 0;
addEventListener(
  'scroll',
  () => {
    if (!navFrame)
      navFrame = requestAnimationFrame(() => {
        syncNav();
        navFrame = 0;
      });
  },
  { passive: true },
);
syncNav();

const tabs = [...document.querySelectorAll('.producttabs button')],
  walls = [...document.querySelectorAll('.wall')];
function productAt(i) {
  tabs.forEach((t, j) => {
    t.setAttribute('aria-pressed', String(i === j));
    $(t.getAttribute('aria-controls')).hidden = i !== j;
    walls[j].hidden = i !== j;
  });
  if (!window.still)
    document.querySelector('.productbody').animate(
      [
        { opacity: 0.24, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 310 },
    );
}
tabs.forEach((tab, i) => {
  tab.onclick = () => productAt(i);
  tab.onkeydown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const j = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
    tabs[j].focus();
    productAt(j);
  };
});
$('resume-again').href = document.querySelector('.pdf').href;
const copyEmail = $('copyemail'),
  addr = document.querySelector('.contact span');
let copyTimer;
copyEmail.onclick = async () => {
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(addr.textContent);
    copyEmail.textContent = '已複製信箱';
  } catch {
    const selection = getSelection(),
      range = document.createRange();
    range.selectNodeContents(addr);
    selection.removeAllRanges();
    selection.addRange(range);
    copyEmail.textContent = '已選取，請複製';
  }
  copyTimer = setTimeout(() => {
    copyEmail.textContent = '複製信箱';
  }, 3500);
};

// Load the 3D layer independently. The poster and case navigation work without it.
import('./sculpt.js')
  .then(() => {
    if (sceneID) dispatchEvent(new CustomEvent('model', { detail: sceneID }));
  })
  .catch(() => document.querySelector('.stage').classList.add('no3d'));
