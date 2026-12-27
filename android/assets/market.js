(() => {
  'use strict';

  const root = document.getElementById('market'),
    view = document.getElementById('mk-view'),
    dock = document.getElementById('mk-bottom'),
    tip = document.getElementById('mk-tip');
  const marks = {
    store: 'M4 11v9h16v-9M3 7l2-4h14l2 4v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0V7Zm6 13v-6h6v6M3 7h18',
    ask: 'M18 4H6a1 1 0 0 0-1 1v16l7-4 7 4V5a1 1 0 0 0-1-1M9 9h6m-6 3h3',
    plus: 'M12 5v14M5 12h14',
    inbox:
      'M21 11.5c0 4.6-4 8-9 8a13 13 0 0 1-4.2-.7L3 20l1.5-4C3.5 14.8 3 13.2 3 11.5c0-4.5 4-8 9-8s9 3.5 9 8ZM8 11.5h.1m3.9 0h.1m3.9 0h.1',
    user: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0Z',
    next: 'm9 6 6 6-6 6',
    back: 'M20 12H4m7-7-7 7 7 7',
    test: 'M8 4H5a2 2 0 0 0-2 2v13h18V6a2 2 0 0 0-2-2h-3M8 3h8v4H8ZM8 13l3 3 5-5',
    search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM16 16l5 5',
    check: 'm5 12 5 5L20 7',
    shield: 'M12 2 4 5v6c0 5 3 8.5 8 11 5-2.5 8-6 8-11V5ZM8.5 11.5l2.5 2.5 5-5',
    pin: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l4 2',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    reset: 'M4 11a8 8 0 1 1 2 6M4 5v6h6',
    tune: 'M3 7h10m4 0h4M3 17h4m4 0h10M13 4h4v6h-4ZM7 14h4v6H7Z',
    close: 'M5 5l14 14M19 5 5 19',
    box: 'm3 7 9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10M7 5l9 4',
    star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
    book: 'M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-4-1-6-1-9 1-3-2-6-2-9-1ZM12 6v14',
    magic: 'm10 3 2.5 6L19 12l-6.5 2.5L10 21l-2.5-6.5L1 12l6.5-3ZM19 2v5m-2.5-2.5h5M20 16v5m-2.5-2.5h5',
    bell: 'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4ZM10 20q2 3 4 0',
    tag: 'M3 3h9l10 10-9 9L3 12ZM8 8h.1',
  };
  const icon = (n, size = 21, fill = false) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${marks[n] || marks.box}"/></svg>`;
  const esc = (x) =>
    String(x ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const originalItems = [
    [
      'book',
      0,
      '高等数学 第七版上册',
      '教材',
      25,
      '八成新',
      '松栗',
      4.8,
      300,
      '第一教学楼',
      '同济大学数学系编，前两章有铅笔笔记，封底右下角轻微折痕。可当面翻阅。',
      18,
      16,
      15,
    ],
    [
      'lamp',
      1,
      '可调光夹灯',
      '宿舍',
      32,
      '九成新',
      '青禾',
      4.9,
      450,
      '紫荆公寓',
      '三档亮度，灯头可转向。夹口有硅胶垫，内侧有浅划痕，附电源线。',
      26,
      25,
      24,
    ],
    [
      'bike',
      2,
      '校园通勤自行车',
      '出行',
      180,
      '七成新',
      '北岛',
      4.8,
      850,
      '西操场东门',
      '26 英寸，单速带锁。车座高度可调，前后刹车正常，后挡泥板有磨痕。支持试骑。',
      18,
      17,
      16,
    ],
    [
      'cup',
      3,
      '不锈钢保温杯',
      '宿舍',
      18,
      '八成新',
      '夏至',
      4.7,
      600,
      '学生服务中心',
      '480 mL 旋盖款，内胆已清洗。密封圈完整，底沿有两处磕点。',
      12,
      11,
      10,
    ],
    [
      'pair',
      4,
      '羽毛球拍双拍套装',
      '运动',
      45,
      '八成新',
      '林溪',
      4.9,
      400,
      '综合体育馆',
      '两支成人拍和拍袋一起出。拍线完整，拍框有少量掉漆，手胶已更换。',
      31,
      29,
      28,
    ],
    [
      'headphones',
      7,
      '奶油白头戴式耳机',
      '数码',
      120,
      '九成新',
      '知言',
      4.9,
      550,
      '图书馆北门',
      '蓝牙连接正常，附充电线。耳垫刚更换，支持现场试音。',
      22,
      21,
      20,
    ],
    [
      'clock',
      8,
      '复古橙色小闹钟',
      '宿舍',
      15,
      '八成新',
      '向阳',
      4.7,
      200,
      '桃李园',
      '静音扫秒，闹铃正常，底座有少量磕碰。送一节电池。',
      11,
      10,
      9,
    ],
    [
      'single',
      6,
      '羽毛球拍 · 单拍',
      '运动',
      32,
      '九成新',
      '小桐',
      4.9,
      280,
      '综合体育馆',
      '轻量成人单拍，橙色拍框，拍线完好，送一只练习球。',
      20,
      18,
      18,
    ],
  ].map(([id, img, name, cat, price, grade, seller, rating, dist, place, desc, sold, n, same]) => ({
    id,
    img,
    name,
    cat,
    price,
    grade,
    seller,
    rating,
    dist,
    place,
    desc,
    sold,
    n,
    same,
    event: ['book', 'lamp', 'bike', 'clock'].includes(id),
  }));
  const sample = window.campusCatalog(originalItems);
  const nc=window.neighborhood, fair=window.campusFair, browse=window.campusBrowse;
  fair.init(sample, favorite);
  browse.init(sample);
  const categories = ['全部', '教材', '宿舍', '出行', '运动', '数码'];
  const blankDraft = () => ({
    name: '',
    desc: '',
    price: '',
    grade: '八成新',
    cat: '教材',
    event: false,
    img: null,
    usedAI: false,
    history: [],
  });
  const starterIds = new Set(['text-52','text-74','tech-16-3','dorm-22-2','travel-13-1','sport-19-1']);
  const starterStock = () => sample.filter(p=>starterIds.has(p.id)).map(p=>({
    ...p, own:true, shelf:true, dist:0, usedAI:false, history:[], event:false
  }));
  const blank = () => ({
    profile: {
      name: '小满',
      stall: '小满的摊位',
      residence:nc.places[0],
      bio: '把闲置交给刚好需要的同学。',
      display: true,
      visible: true,
      alerts: true,
    },
    fav: [],
    listings: starterStock(),
    stocked: true,
    orders: {},
    messages: {},
    reviews: {},
    wishes: [],
    notices: [],
    draft: blankDraft(),
    edits: {},
    arrival: false,
    seenTrust: false,
  });
  const freshFilter = () => ({ q: '', cat: '全部', path:[], max: '', dist: 3000, sort: '综合', grade:false });
  const storeKey = 'qxyk-p4-market-v1';
  function separateDrafts(data) {
    data.edits ??= {};
    // Older saves kept a copy of the listing being edited in the new-item slot.
    if (data.draft?.id) {
      data.edits[data.draft.id] ??= data.draft;
      data.draft = blankDraft();
    }
    return data;
  }
  function loadDb() {
    try {
      const loaded=JSON.parse(localStorage.getItem(storeKey))||blank();
      if(loaded.profile.stall==='小满的书摊')loaded.profile.stall='小满的摊位';
      if(!loaded.stocked){
        loaded.listings.push(...starterStock());
        loaded.stocked=true;
      }
      return separateDrafts(nc.seed(loaded));
    } catch {
      return nc.seed(blank());
    }
  }
  let db = loadDb(),
    task = 0,
    stack = [],
    page = 'home',
    pid = 'lamp',
    filter = freshFilter(),
    noticeTimer, expiryTimer, inboxTab,
    success = false,
    context = 0;
  let wishForm, appointment, review, editingWish;
  // Separate unsent forms by product and handoff method, including during tutorial undo.
  let bookingDrafts={};
  const chatDrafts = new Map();
  function currentDraft() {
    const editing = page==='edit' || (['preview','versions','why'].includes(page) && stack.at(-1)?.page==='edit');
    return editing ? db.edits[pid] : db.draft;
  }
  let foundBook = false, foundSingle = false, limit = 20;
  let undoAction = null;
  const asOwn = p=>({...p, seller:db.profile.display?db.profile.name:'匿名', place:db.profile.visible?db.profile.residence:'校内'});
  const byId = new Map(sample.map(p => [p.id, p]));
  const all = () => {
    const stock=new Map(db.listings.filter(p=>p.shelf).map(p=>[p.id,p]));
    return [...db.listings.filter(p=>!p.shelf&&!p.hidden).map(asOwn), ...sample.flatMap(p=>{
      if(p.id==='single'&&!db.arrival)return [];
      if(!stock.has(p.id))return [p];
      const mine=stock.get(p.id);
      return mine.hidden?[]:[asOwn(mine)];
    })].filter(p=>!nc.blocked(db,p)).map(p=>nc.locate(p,db.profile.residence));
  };
  const get = (id = pid) => {
    const mine=db.listings.find(p=>p.id===id);
    return mine?asOwn(mine):nc.locate(byId.get(id)||sample[0],db.profile.residence);
  };
  const order = () => db.orders[pid];
  window.campusStation.connect(() => db.orders,()=>db.profile.residence,id=>get(id)?.name,()=>task===8?23*60:null);
  const stored=o=>o?.mode==='自提'&&o.stage==='ready'&&!window.campusStation.expired(o);
  const locked=o=>stored(o)||o?.stage==='done';
  const track = (type, detail) => window.studyEvent?.(type, detail);
  const key = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const field = (id, label, value, placeholder = '', type = 'text', max = 80) =>
    `<label class="m-field">${label}<input id="mk-${id}" name="${id}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" maxlength="${max}" ${type === 'number' ? 'inputmode="decimal" min="0" step="0.01"' : ''}></label>`;
  const area = (id, label, value, hint = '', max = 300) =>
    `<label class="m-field">${label}<textarea id="mk-${id}" name="${id}" rows="3" maxlength="${max}" placeholder="${esc(hint)}">${esc(value)}</textarea></label>`;
  const select = (id, label, value, list) =>
    `<label class="m-field">${label}<select id="mk-${id}" name="${id}">${list.map((e) => `<option ${e == value ? 'selected' : ''}>${esc(e)}</option>`).join('')}</select></label>`;
  const toggle = (id, label, value, note = '') =>
    `<label class="m-toggle"><span class="m-col m-gap"><b>${label}</b>${note ? `<small>${note}</small>` : ''}</span><input id="mk-${id}" type="checkbox" role="switch" ${value ? 'checked' : ''}></label>`;
  const by = (id) => document.getElementById('mk-' + id),
    val = (id) => by(id)?.value.trim() || '';
  const btn = (action, label, classes = 'm-btn', attrs = '') =>
    `<button type="button" data-mk="${esc(action)}" class="${classes}" ${attrs}>${label}</button>`;
  const main = (action, label) => btn(action, label, 'm-btn m-fill');
  const flat = (action, label) => btn(action, label, 'm-flat');
  const tag = (label, classes = 'm-wash') => `<span class="m-tag ${classes}">${label}</span>`;
  const section = (content, classes = '') => `<div class="m-card m-col ${classes}">${content}</div>`;
  const link = (action, ic, label, detail = '') =>
    btn(
      action,
      `<span class="m-ico">${icon(ic)}</span><span class="m-grow"><b>${label}</b>${detail ? `<small>${detail}</small>` : ''}</span>${icon('next', 17)}`,
      'm-line',
    );
  const list = (body) => `<div class="m-list">${body}</div>`;
  const art = (name) => `<img class="m-art" src="market-${name}.svg" alt="">`;
  const price = (n) => `<span class="m-price"><i>¥</i>${esc(n)}</span>`;
  const two = (a, b) => `<div class="m-row m-both">${a}${b}</div>`;
  const muted = (text) => `<span class="m-note">${text}</span>`;
  const status = (text) => `<span class="m-info">${text}</span>`;
  const tabs = ['home', 'wishes', 'publish', 'inbox', 'profile'];
  const appTitle = document.title;
  const titles = {
    home: '清闲易刻',
    search: '逛集市',
    detail: '商品详情',
    gallery: '查看大图',
    trust: '摊主信誉',
    chat: '联系摊主',
    meet: '预约面交',
    pickup: '预约自取',
    map: '交接地点',
    station: '校园自取柜',
    safety:'举报与黑名单',residence:'我的居住区',block:'拉黑摊主',report:'举报',matches:'匹配的新货',
    recent: '浏览足迹',
    order: '交接进度',
    cancel: '取消预约',
    review: '交易评价',
    wishes: '帮我找',
    wish: '设置新货提醒',
    inbox: '消息与约定',
    orderHistory: '历史约定',
    profile: '我的摊位',
    account: '账号资料',
    settings: '通知与隐私',
    favorites: '我的收藏',
    publish: '发布闲置',
    edit: '编辑商品',
    preview: '发布预览',
    published: '上架成功',
    inventory: '我的商品',
    fairListing: '参加毕业集市',
    sold: '成交概况',
    unshelved: '已下架',
    graduation: '毕业集市',
    records:'汇总测试记录',
    why: '估价依据',
    versions: '草稿历史',
    verify: '卖家核验',
    pickupCode: '取货凭证',
  };
  function toast(text, action = '') {
    clearTimeout(noticeTimer);
    tip.innerHTML = action
      ? btn(action, `${icon('bell', 20)}<span>${esc(text)}</span>${icon('next', 18)}`, '')
      : `<div class="m-toast">${esc(text)}</div>`;
    tip.classList.add('m-show');
    tip.style.visibility = 'visible';
    noticeTimer = setTimeout(clearToast, action ? 8500 : 2800);
  }
  function clearToast() {
    tip.classList.remove('m-show');
    tip.style.visibility = 'hidden';
    tip.innerHTML = '';
  }
  function save() {
    if (task) return true;
    try {
      localStorage.setItem(storeKey, JSON.stringify(db));
      return true;
    } catch {
      toast('本机存储空间不足，请精简已上传的图片。');
      return false;
    }
  }
  function showPage(next, id, kind, scroll, relatedScroll, panels) {
    const update = () => {
      page = next;
      pid = id;
      clearToast();
      render();
      if(panels)window.campusStation.restorePanels(view,panels);
      if (scroll != null) window.scrollTo(0, scroll);
      window.marketFeed.sync();
      if (relatedScroll) view.querySelector('.x-related')?.scrollTo(relatedScroll, 0);
    };
    // Preserve the study's timing, checkpoints and in-page updates.
    if (!kind || task || window.studyActive) return update();
    let shared;
    if (page === 'detail' && next === 'gallery' && pid === id) {
      shared = {type:'photo', from:'product', to:'gallery', id};
    } else if (page === 'gallery' && next === 'detail' && pid === id) {
      shared = {type:'photo', from:'gallery', to:'product', id};
    } else if (kind === 'back' && page === 'detail') {
      shared = {type:'card', from:'product', to:'tile', id:pid};
    } else if (kind === 'forward' && next === 'detail') {
      shared = {type:'card', from:'tile', to:'product', id};
    }
    window.marketMotion.navigate({kind,shared}, update);
  }
  function showStall(previous) {
    const current = db.fairFilters?.focus;
    if (previous === current) return current ? render() : window.marketMotion.refresh(()=>window.marketFeed.refine(render));
    showPage(page, pid, current ? 'forward' : 'back');
  }
  function go(next, id = pid, replace = false) {
    if (next === 'home' && page !== 'home') filter = freshFilter();
    if (tabs.includes(next)) {
      stack = [];
    } else if (!replace && (next !== page || id !== pid)) {
      const relatedScroll = page === 'detail' ? view.querySelector('.x-related')?.scrollLeft : 0;
      const panels=['station','pickup','order'].includes(page)?window.campusStation.panels(view):undefined;
      stack.push({ page, pid, scroll: scrollY, relatedScroll, panels, limit, filter:{...filter} });
    }
    if (next !== page) limit = 20;
    const changed = next !== page || (next === 'detail' && id !== pid);
    showPage(next, id, changed && (tabs.includes(next) ? 'tab' : 'forward'), 0);
    track(
      '页面',
      titles[page] + (['detail', 'trust', 'order', 'chat'].includes(page) ? ' · ' + get().name : ''),
    );
  }
  window.marketBack = function () {
    if(by('reset-demo').open){by('reset-demo').close();return true}
    const stall = db.fairFilters?.focus;
    if(page==='graduation'&&fair.back(db)){showStall(stall);track('返回','毕业集市');return true;}
    if(page==='home' && view.querySelector('.br-drawer')){activate('browse:close');return true}
    const state = stack.pop();
    if (page === 'home' && !state) return false;
    if (!state) {
      go('home');
      return true;
    }
    if(state.filter)filter=state.filter;
    if(['meet','pickup'].includes(state.page)&&bookingDrafts[state.pid]?.[state.page])
      appointment=bookingDrafts[state.pid][state.page];
    limit = state.limit || 20;
    showPage(state.page, state.pid, 'back', state.scroll, state.relatedScroll, state.panels);
    track('返回', titles[page]);
    return true;
  };
  // Both the preview and the app call this after confirmation. A failed write
  // must leave the current session intact, including any pending responses.
  window.marketResetDemo = function () {
    if (task || window.studyActive) return false;
    try {
      localStorage.setItem(storeKey, JSON.stringify(nc.seed(blank())));
    } catch {
      return false;
    }
    window.marketReset(0);
    return true;
  };
  window.marketReset = function (n = 0) {
    by('reset-demo').close();
    ++context;
    chatDrafts.clear();
    task = Number(n);
    db = task ? nc.seed(blank()) : loadDb();
    fair.reset();
    success = false;
    pid = 'lamp';
    foundBook = foundSingle = false;
    undoAction = null;
    limit = 20;
    filter = freshFilter();
    appointment = wishForm = review = undefined;
    bookingDrafts={};
    editingWish = null;
    prepareAlerts();
    page='home'; stack=[];inboxTab=null;
    window.scrollTo(0,0);
    go(task===11?'inbox':task===8?'detail':'home',task===8?'cup':'lamp');
    if(task)track('起点',(page==='home'?'首页':titles[page])+(task===8?' · '+get().name:''));
    if (!task) resumeMarket();
  };
  window.marketSnapshot = () => ({
    page, pid, db, filter, appointment, bookingDrafts, wishForm, review, stack, editingWish, inboxTab,
    scroll: window.scrollY, foundBook, foundSingle, limit, task, selectedName:get().name,
  });
  window.marketRestore = (source) => {
    if (!task || source?.task !== task) return;
    const saved = structuredClone(source);
    separateDrafts(saved.db);
    chatDrafts.clear();
    ++context;
    clearToast();
    success = false;
    undoAction = null;
    ({ page, pid, db, filter, appointment, bookingDrafts={}, wishForm, review, stack, editingWish,
        foundBook, foundSingle, limit, inboxTab } = saved);
    render();
    window.scrollTo(0, saved.scroll || 0);
    track('页面', titles[page]);
    resumeMarket();
  };
  function achieve(n, detail) {
    if (task !== n || success) return;
    success = true;
    track('达成条件', detail);
    window.taskSuccess?.(n, detail);
  }
  function later(fn, ms) {
    const stamp = context;
    setTimeout(() => {
      if (stamp === context) fn();
    }, ms);
  }
  function verifyTask1() {
    const o = db.orders.book;
    if (
      foundBook &&
      db.seenTrust &&
      o?.mode === '面交' &&
      o.time === '20:00' &&
      o.day === '今天' &&
      ['ready', 'done'].includes(o.stage)
    )
      achieve(
        1,
        (o.viewedBefore ? '先查看信誉后预约' : '先预约后查看') +
          ' · 松栗同学 · ¥25 教材今晚 20:00 面交已确认',
      );
  }
  function photo(p, classes = '') {
    const index = p.img ?? 5;
    const source = p.photo || window.catalogImage(p);
    const image = source
      ? `<img class="m-photo" loading="lazy" decoding="async" alt="" src="${esc(source)}">`
      : '<span class="m-sprite"></span>';
    return `<span role="img" aria-label="${esc(p.name || '样例图')}" class="m-img ${classes} ${source?'m-file':''}" style="--x:${[0.6,50,99.4][index % 3]}%;--y:${[0.6,50,99.4][Math.floor(index / 3)]}%">${image}${db.orders[p.id]?.stage === 'done' ? '<span class="m-sold">已成交</span>' : ''}</span>`;
  }
  function mini(p) {
    return btn(
      'detail:' + p.id,
      `${photo(p, 'm-th')}<span class="m-grow m-col m-gap"><b>${esc(p.name)}</b><span class="m-row">${price(p.price)}<small>${esc(p.grade)}</small></span></span>${icon('next', 16)}`,
      'm-card m-row',
    );
  }
  function favorite(p, compact = false) {
    const on = db.fav.includes(p.id);
    return btn(
      'favorite:' + p.id,
      icon('star', compact ? 18 : 23, on),
      `${compact ? 'm-fav' : 'm-round'} ${on ? 'm-faved' : ''}`,
      `aria-label="${on ? '取消收藏' : '收藏'}${esc(p.name)}" aria-pressed="${on}"`,
    );
  }
  function productTile(p, event) {
    const state = p.own ? '我的摊位' : p.dist + ' 米';
    const label = event ? tag('已加入','m-soft')
      : '<span class="m-verified">' + icon('shield',13) + '校内认证</span>';
    const content = `${photo(p)}<span class="m-details">
      <strong>${esc(p.name)}</strong>
      <span class="m-even"><span class="m-note">${esc(p.grade)} · ${state}</span></span>
      <span class="m-even">${price(p.price)}${label}</span></span>`;
    return `<article class="m-tile">${btn('detail:' + p.id,content,'m-mainlink')}${p.own?'':favorite(p,true)}</article>`;
  }
  function grid(items, event = false) {
    if (!items.length)
      return section(
        `<div class="x-empty-icon">${icon('search',30)}</div><h3>还没找到符合条件的商品</h3>${relaxSuggestion()}${two(btn('resetFilter', '清空条件'), main('filterWish', '设新货提醒'))}`,
        'm-empty',
      );
    return `<div class="m-grid">${items.slice(0,limit).map(p=>productTile(p,event)).join('')}</div>
      ${items.length>limit ? btn('more','加载更多 · 还有 '+(items.length-limit)+' 件','x-more') : ['home','search'].includes(page)?'<div class="feed-end">已显示全部 '+items.length+' 件商品</div>':''}`;
  }
  function isTarget(p) {
    return p.id==='book'||p.id==='single';
  }
  function canonical(input) {
    return norm(input).replace(/gaodengshuxue|gaoshu|高数(?!学)/g,'高等数学')
      .replace(/yumaoqiupai|ymqp/g,'羽毛球拍').replace(/wangqiupai/g,'网球拍').replace(/baowenbei/g,'保温杯').replace(/第?7版/g,'第七版')
      .replace(/第?8版/g,'第八版').replace(/上卷/g,'上册').replace(/下卷/g,'下册');
  }
  function matchScore(p, text) {
    const title=canonical(p.name);
    const words=text.trim().split(/[\s,，、]+/).map(canonical).filter(Boolean);
    if (!words.length) return 0;
    const index=canonical([p.name,p.cat,p.place,p.seller,p.keywords||'',p.id==='book'?'同济大学 教科书':'',p.id==='lamp'?'台灯':''].join(' '));
    if (!words.every(word=>index.includes(word))) return -1;
    return title===words.join('')?6:words.every(word=>title.includes(word))?3:1;
  }
  // Keep the home list and the numbers in its category picker in sync.
  const soldItem=p=>db.orders[p.id]?.stage==='done';
  const browseStock=()=>all().filter(p=>page!=='home'||(!p.own&&!soldItem(p)));
  function results(criteria=filter,stock=browseStock()) {
    const searching=page==='search' && !!norm(criteria.q);
    const ranks=new Map();
    const items=stock.filter(p=>{
      if (isTarget(p) && !searching) return false;
      if (!browse.match(p,criteria)) return false;
      if (criteria.max && (criteria.strict?p.price>=Number(criteria.max):p.price>Number(criteria.max))) return false;
      if (p.dist>Number(criteria.dist)) return false;
      if (criteria.grade && !['九成新','全新'].includes(p.grade)) return false;
      if(!searching)return true;
      const weight=matchScore(p,criteria.q);
      if(weight<0)return false;
      ranks.set(p.id,weight);
      return true;
    });
    if(criteria.sort==='价格最低') items.sort((a,b)=>a.price-b.price);
    else if(criteria.sort==='距离最近') items.sort((a,b)=>a.dist-b.dist);
    else if(searching) items.sort((a,b)=>ranks.get(b.id)-ranks.get(a.id)||a.dist-b.dist);
    else if(db.profile.residence!==nc.places[0])items.sort((a,b)=>a.dist-b.dist);
    // Stable partition keeps the chosen ordering within each group.
    if(page==='search')items.sort((a,b)=>Number(soldItem(a))-Number(soldItem(b)));
    return items;
  }
  const norm = (x) =>
    String(x)
      .toLowerCase()
      .replace(/[\s·，。()（）《》、\-]/g, '');
  const catTabs = () => browse.panel(filter,browseStock().filter(p=>!isTarget(p)||page==='search'&&norm(filter.q)),page);
  const sales = () => [
    db.listings.filter((p) => !p.hidden && db.orders[p.id]?.stage !== 'done').length,
    24 + db.listings.filter((p) => db.orders[p.id]?.stage === 'done').length,
  ];
  function studyLink() {
    return task || window.studyActive
      ? ''
      : `<button class="m-study" onclick="window.startStudy()">${icon('test', 16)}用户测试</button>`;
  }
  function quickIcon(mark){
    if(mark==='box')return '<img class="x-host" src="locker-mark.svg" alt="">';
    const paths={
      favorites:'<path fill="#ae405d" d="M7 17h12l5 5h16v17H7z"/><rect x="11" y="9" width="24" height="24" rx="3" transform="rotate(10 20 20)" fill="#fffbeb"/><path fill="url(#gem-favorites)" d="M4 21h39l-3 17q0 3-4 3H11q-3 0-4-3Z"/><path fill="#fff8d8" stroke="#fff8d8" stroke-linejoin="round" d="m24 24 2.2 4.5 5 .7-3.6 3.5.8 5-4.4-2.4-4.4 2.4.8-5-3.6-3.5 5-.7Z"/>',
      clock:'<g transform="rotate(-12 24 24)"><rect x="9" y="7" width="27" height="34" rx="5" fill="#277c70"/><rect x="12" y="6" width="26" height="32" rx="4" fill="#fff8e9"/><path stroke="#75b6a2" stroke-linecap="round" stroke-width="3" d="M18 13h13m-13 6h8"/></g><circle cx="29" cy="29" r="15" fill="url(#gem-clock)"/><circle cx="29" cy="29" r="11.6" fill="#f6fffa"/><path d="M29 22v7l5 3" fill="none" stroke="#2c7267" stroke-linecap="round" stroke-width="2.8"/>',
      store:'<path fill="#b56836" d="M8 18h32v22H8z"/><path fill="#fff9dc" d="M11 21h26v14H11z"/><rect x="5" y="34" width="38" height="7" rx="2" fill="url(#gem-store)"/><path fill="#83516a" d="M15 27h10v7H15zm12-3h6v10h-6z"/><path fill="#fffbef" d="M4 17l6-10h28l6 10c0 8-8 8-8 3 0 6-8 6-8 0 0 6-8 6-8 0 0 6-8 6-8 0-1 5-8 5-8-3"/><path fill="url(#gem-store)" d="M4 17l6-10h6l-4 10c0 9-8 9-8 0m16 0 1-10h6l1 10c0 9-8 9-8 0m16 0-4-10h6l6 10c0 9-8 9-8 0"/>'
    };
    const [a,b]=({favorites:['#ff97a3','#d73b67'],clock:['#69ccb0','#147568'],store:['#ffb955','#d26927']})[mark];
    return `<svg viewBox="0 0 48 48" width="39" height="39" aria-hidden="true"><defs><linearGradient id="gem-${mark}" x2="0.3" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${paths[mark]}</svg>`;
  }
  function shortcuts() {
    const pending = activeTickets();
    const pickups = pending.filter(([,o])=>o.mode==='自提' && o.stage==='ready');
    const actions = [
      ['station','box','自取柜','violet'],
      ['favorites','favorites','收藏夹','coral'],
      ['recent','clock','浏览足迹','sage'],
      ['graduation','store','毕业集市','amber']
    ];
    return `<div class="x-actions">${actions.map(([to,mark,title,tone])=>btn(to,`<span class="x-gem ${tone}">${quickIcon(mark)}${mark==="box"&&pickups.length?'<i class="x-occupied" role="img" aria-label="有待取件"></i>':""}</span>${title}`,'x-tool')).join('')}</div>
    ${pending.length?link('inboxAt:orders','clock','有 '+pending.length+' 笔约定进行中',pickups.length?pickups.length+' 件待取 · 查看约定':'查看最新进度'):''}`;
  }
  function home() {
    const [active, sold] = sales();
    return `${btn('search', `${icon('search', 21)}搜商品、摊主或地点<span class="m-end">搜索</span>`, 'm-search')}
    ${btn('inventory',`<span class="x-owner">我的摊位</span><span class="x-tallies">在售 ${active} 件 · 已售 ${sold} 件</span><span class="x-manage">管理在售商品 ${icon('next',15)}</span><span class="x-spark"></span>`,'x-fair')}
    <div id="mk-shortcuts">${shortcuts()}</div>
    ${catTabs()}${grid(results())}
    ${muted('校内认证只核验身份。商品与交易均为模拟。')}`;
  }
  function rememberSearch(){
    const query=(filter.rawQuery ?? filter.q).trim();
    if(!query)return;
    db.history=[query,...(db.history||[]).filter(t=>t!==query)].slice(0,7);
    save();
  }
  function withoutFilter(key) {
    const changes={
      max:{max:'',autoPrice:false,strict:false,rawQuery:undefined},
      cat:{cat:'全部',path:[]},dist:{dist:3000},grade:{grade:false},
    };
    return {...filter,...changes[key]};
  }
  function relaxSuggestion() {
    if (page==='search'||page==='home') {
      const stock=browseStock();
      const options=[['max','价格',filter.max],['dist','距离',filter.dist<3000],
        ['grade','成色',filter.grade],['cat','分类',filter.cat!=='全部']];
      for (const [key,label,active] of options) {
        if (!active) continue;
        const total=results(withoutFilter(key),stock).length;
        if (total) return btn('relax:'+key,'放宽'+label+'限制，查看 '+total+' 件商品','m-btn m-soft');
      }
    }
    return '<p>试试缩短关键词或放宽预算。也可以等新货上架时收到提醒。</p>';
  }
  function chips(){
    const previous=(db.history||[]).length;
    const terms=previous?db.history:['耳机','自行车','计算器','台灯','保温杯'];
    return `<div class="x-suggestions"><div class="m-even"><b>${previous?'最近搜索':'大家在找'}</b>${previous?flat('clearHistory','清除记录'):''}</div>
      <div class="m-row m-wrap m-gap">${terms.map((s,i)=>btn('query:'+i,esc(s),'m-chip')).join('')}</div></div>`;
  }
  function resultArea() {
    const items = results();
    const refined=filter.q||filter.max||filter.cat!=='全部'||filter.dist<3000||filter.grade||filter.sort!=='综合';
    const count='<b>'+items.length+' 件商品</b>';
    const resultLabel=refined && items.length && !filter.folded
      ? btn('viewResults',icon('grid',16)+'查看 '+count,'x-see-results')
      : count;
    const remove=(key,text)=>btn('loosen:'+key,text+icon('close',13),'br-tag','aria-label="移除'+text+'限制"');
    const terms=[
      filter.cat!=='全部' && remove('cat',esc([filter.cat,...filter.path].join(' / '))),
      filter.max && remove('max',(filter.strict?'低于':'≤')+' ¥'+esc(filter.max)),
      filter.dist<3000 && remove('dist',filter.dist+' 米内'),
      filter.grade && remove('grade','九成新以上'),
    ].filter(Boolean);
    return `${refined||filter.folded?'':chips()}
    <div class="m-even x-result-count">${resultLabel}${items.length?flat('filterWish',icon('bell',16)+' 新货提醒'):''}</div>
    ${terms.length?'<div class="br-status x-search-tags">'+terms.join('')+'</div>':''}
    ${muted(terms.length?'仅核验校内身份':'全部 · 价格不限 · 3000 米内 · 仅核验校内身份')}
    ${grid(items)}`;
  }
  function updateResults(typing = false) {
    limit = 20;
    window.marketMotion.refresh(() => { by('results').innerHTML = resultArea(); }, typing);
  }
  function applyFilters(stay=true) {
    limit = 20;
    window.marketMotion.refresh(stay?()=>window.marketFeed.refine(render):render);
  }
  function searchHeader() {
    const expanded=!filter.folded;
    const sorts=['综合','价格最低','距离最近'].map(s=>btn('sort:'+s,s,
      'x-sort'+(filter.sort===s?' m-picked':''),'aria-pressed="'+(filter.sort===s)+'"')).join('');
    return `<header class="m-header x-search-head" aria-label="逛集市">
      <div class="m-row">${btn('back',icon('back',23),'m-round','aria-label="返回"')}
        <form id="x-find" class="m-search" role="search">${icon('search',19)}<input id="mk-query" type="search" maxlength="48" value="${esc(filter.rawQuery ?? filter.q)}" placeholder="搜商品、摊主或地点" aria-label="商品搜索" enterkeyhint="search">${btn('submitQuery','搜索','x-go-search')}</form>
      </div>
      <div class="x-sorts" role="group" aria-label="排序与筛选">${sorts}
        ${btn('topFilters',icon('tune',16)+'<span>'+(expanded?'收起筛选':'调整筛选')+'</span>','x-adjust','aria-controls="mk-filters" aria-expanded="'+expanded+'"')}
      </div>
    </header>`;
  }
  function search() {
    return `<div id="mk-filters" class="x-filters" ${filter.folded?'inert':''}><div>
      ${catTabs()}
      <div class="x-refine">
        ${two(field('max','最高价 / 元',filter.max,'不限','number'),select('dist','距离 / 米',filter.dist,[300,500,1000,3000]))}
        <div class="m-even">
          ${btn('grade','<span>'+icon('check',14)+'</span>九成新以上','x-grade','aria-pressed="'+filter.grade+'"')}
          ${flat('resetFilter',icon('reset',15)+'重置')}
        </div>
      </div>
    </div></div>
    <div id="mk-results" class="m-col m-dense">${resultArea()}</div>`;
  }
  // A scrolled-away filter panel should come back into view on the first tap.
  function syncFilterAction() {
    if (page!=='search') return;
    const control=view.querySelector('.x-adjust');
    const panel=by('filters');
    const header=control.closest('header');
    const headerBottom=getComputedStyle(header).position==='sticky'?
      header.offsetHeight+(parseFloat(getComputedStyle(header).top)||0):Math.max(0,header.getBoundingClientRect().bottom);
    const remaining=panel.getBoundingClientRect().bottom-headerBottom;
    // Ignore small shifts caused by scroll anchoring, the IME, or a resizing category tree.
    const expanded=control.getAttribute('aria-expanded')==='true';
    const visible=!filter.folded && (scrollY<=0 || panel.matches(':focus-within') || remaining>(expanded?0:36));
    if (control.getAttribute('aria-expanded')===String(visible)) return;
    control.setAttribute('aria-expanded',visible);
    control.querySelector('span').textContent=visible?'收起筛选':'调整筛选';
  }
  window.addEventListener('scroll',syncFilterAction,{passive:true});
  window.addEventListener('resize',syncFilterAction);
  view.addEventListener('focusin',syncFilterAction);
  view.addEventListener('focusout',()=>{if(page==='search')requestAnimationFrame(syncFilterAction)});
  function setFiltersFolded(folded) {
    if(folded&&invalidSearchPrice())return;
    by('query').blur();
    filter.folded=folded;
    by('filters').toggleAttribute('inert',folded);
    window.scrollTo({top:0,behavior:window.marketMotion.scrollBehavior()});
    syncFilterAction();
    updateResults();
  }
  function stats(p) {
    const r = db.reviews[p.id],
      n = p.n + (r ? 1 : 0);
    return {
      n,
      sold: p.sold + (db.orders[p.id]?.stage === 'done' ? 1 : 0),
      rating: r ? ((p.rating * p.n + r.score) / n).toFixed(1) : p.rating,
      same: p.same + Number(r?.truth === '相符'),
    };
  }
  function badge(p) {
    const s = stats(p);
    return btn(
      'trust',
      `<span class="m-row"><span class="m-avatar">${esc(p.seller[0])}</span><span class="m-grow m-col m-gap"><b>${esc(p.seller)}同学</b><span class="m-verified">${icon('shield', 14)}校内已认证</span></span><span class="m-star">${icon('star', 15, true)}${s.rating}</span>${icon('next', 16)}</span><span class="m-small">查看摊主信誉 · 已成交 ${s.sold} 笔 · ${s.n} 人评价</span>`,
      'm-identity',
    );
  }
  function productSpecs(p) {
    const rows = p.spec?.length ? p.spec : [
      ['分类',p.cat],['成色',p.grade],['发布方',p.seller+'同学'],['交接',p.place||'校内']
    ];
    return '<dl class="x-spec">'+rows.map(([key,value]) =>
      `<div><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`
    ).join('')+'</dl>';
  }
  function inspectList(p) {
    const checks = {
      教材:['核对封面、版次和上下册','查看笔记、缺页和装订'],
      数码:['通电检查主要功能','对照配件，确认账号已解绑'],
      运动:['检查接缝和磨损','试握或试穿，核对尺码'],
      宿舍:['核对尺寸和宿舍使用要求','检查清洁情况与功能'],
      出行:['核对尺寸和配件','现场试用，检查磨损和安全性']
    };
    const fields = [...(checks[p.cat]||['核对规格','确认物品状况']),'与摊主确认成交价和交接方式'];
    const marked = db.checks?.[p.id]||[];
    return `<details class="x-checklist"><summary>${icon('check',17)}到手检查清单 <small id="x-checks">${marked.length} / ${fields.length}</small></summary>
      ${fields.map((v,i)=>`<label><input type="checkbox" data-inspect="${i}" ${marked.includes(i)?'checked':''}>${esc(v)}</label>`).join('')}</details>`;
  }
  function sameStallCount(p){
    if(!fair.live(p)||p.own||nc.blocked(db,p)||(order()&&order().stage!=='canceled'))return 0;
    return all().filter(q=>q.id!==p.id&&q.seller===p.seller&&fair.codeOf(q)===fair.codeOf(p)&&
      fair.live(q)&&!q.own&&(!db.orders[q.id]||db.orders[q.id].stage==='canceled')).length;
  }
  function detail(p) {
    const state = order();
    const available = !p.own && (!state||state.stage==='canceled');
    const related = all().filter(item=>item.cat===p.cat && item.id!==p.id && !isTarget(item) && !item.own && db.orders[item.id]?.stage!=='done')
      .sort((a,b)=>Math.abs(a.price-p.price)-Math.abs(b.price-p.price)).slice(0,4);
    const condition = p.flaw || (p.own ? '请对照发布描述检查物品' : '支持现场检查');
    const id = badge(p);
    return `<section class="x-product">
      ${btn('gallery',photo(p,'m-heroimg')+'<span class="x-enlarge">'+icon('search',16)+' 看大图</span>','m-mainlink x-cover')}
      <div class="x-intro">
        <div class="m-even">${price(p.price)}<span class="m-small m-inline">${icon('pin',14)}${p.own?'我的摊位':esc(p.place)+' · '+p.dist+' 米'}</span></div>
        <h1>${esc(p.name)}</h1>
        <div class="x-tags">${tag(esc(p.grade),'m-soft')}${tag(esc(p.cat))}${p.age?tag(esc(p.age),'x-muted'):''}${available?tag('可自提','x-muted'):''}</div>
      </div>
    </section>
    ${fair.badge(p,sameStallCount(p))}
    ${p.own?status('这是你发布的商品，可在我的摊位继续编辑。'):id}
    ${state?list(link('order','clock',stageName(state),esc(state.point)+' · '+esc(state.mode))):''}
    ${section(`<h2>规格与成色</h2>${productSpecs(p)}
      <div class="x-wear"><span>${icon('tag',15)} 细节说明</span><b>${esc(condition)}</b></div>
      <div class="m-cut"></div><h3>摊主的话</h3><p>${esc(p.desc)}</p>
      ${p.own?'':inspectList(p)}`)}
    ${available?window.campusStation.teaser(p):''}
    ${nc.tools(db,p)}
    ${!p.own&&related.length?'<div class="m-even"><h2>同类商品</h2>'+flat('similar','按分类继续找 '+icon('next',15))+'</div><div class="x-related">'+related.map(other=>productTile(other,false)).join('')+'</div>':''}`;
  }
  function gallery(p) {
    return `<div class="x-viewer">${btn('zoomImage',photo(p,'m-zoom'),'x-zoom','aria-label="放大或还原图片" aria-pressed="false"')}</div>
      <div class="m-even"><h2>${esc(p.name)}</h2>${price(p.price)}</div>
      ${muted('轻点图片可放大，拖动查看细节。'+(p.photo?'本机上传。':'商品图片为模拟示意。'))}
      ${section(productSpecs(p)+'<p>'+esc(p.desc)+'</p>')}`;
  }
  function trust(p) {
    const s=stats(p);
    const approved=s.n?Math.round(s.same*100/s.n):0;
    const review=db.reviews[p.id];
    const comments={
      教材:'约好时间带书过来，装订和笔记都能当面看。',
      宿舍:'尺寸说得很清楚，特意帮忙包好了边角。',
      数码:'当场试用了主要功能，配件也核对过了。',
      运动:'沟通很顺利，可以先检查磨损情况。',
      出行:'交接地点好找，留了足够的试用时间。'
    };
    const recent=[...(review?[['我',review.score,review.text||review.truth]]:[]),['清溪',5,comments[p.cat]||'守时，沟通很顺畅。'],['阿棠',4,'实物和描述相符，换了时间也及时回复了。']];
    return `<section class="x-campus-id">
      <div class="m-even"><b>校园集市 · 信誉卡</b><span>${icon('shield',15)} 身份已核验</span></div>
      <div class="x-cardbody"><span class="m-avatar">${esc(p.seller[0])}</span><div><h1>${esc(p.seller)}同学</h1><small>校内摊主</small></div><div class="x-score">${icon('star',21,true)}${s.rating}</div></div>
      <div class="x-metrics"><span><b>${s.sold}</b>累计成交</span><span><b>${approved}%</b>描述相符</span><span><b>${s.n}</b>买家评价</span></div></section>
      ${section(`<div class="m-even"><h3>实物与描述相符</h3><strong>${s.same} / ${s.n}</strong></div>
        <div class="x-meter"><i style="width:${approved}%"></i></div>
        <p>星级取自已完成交易的买家评分。校内认证只核验身份，交易前请检查实物。</p>`)}
      ${nc.tools(db,p)}<h2>近期评价</h2>${recent.map(([name,stars,text])=>section(`<div class="m-even"><b>${esc(name)}</b><span class="m-gold">${'★'.repeat(stars)}</span></div><p>${esc(text)}</p>`)).join('')}
      ${muted('除本机提交的评价外，均为模拟记录。')}`;
  }
  function chat(p) {
    const conversations = db.messages[pid] || [];
    const suggestions=['方便验货吗？','价格能商量吗？','可以寄存吗？'];
    if(nc.blocked(db,p))return mini(p)+status('已拉黑该摊主，不再接收新消息。')+section(conversations.map(m=>'<p>'+esc(m.text)+'</p>').join(''))+nc.tools(db,p);
    const existing=order();
    const booked=existing && (inProgress(existing)||existing.stage==='done');
    return `${mini(p)}<div class="x-dialog">
      <div class="x-byline">${esc(p.seller)}同学 · 模拟会话</div>
      <div class="m-bubble">${booked?esc(p.name)+' · '+esc(stageName(existing)):'你好，'+esc(p.name)+'还在。'+esc(p.desc)}</div>
      ${conversations.map(m=>`<div class="m-bubble ${m.mine?'m-mine':''}">${esc(m.text)}</div>`).join('')}
      ${conversations.at(-1)?.mine?'<div class="x-typing">对方正在输入<span>...</span></div>':''}</div>
      ${nc.tools(db,p)}<div class="x-quick">${suggestions.map(q=>btn('phraseChat:'+q,q,'m-chip')).join('')}</div>
      ${booked?btn('order','查看交接进度'):two(btn('meet','约面交'),btn('pickup','自取柜'))}
      <div class="x-composer"><input type="text" id="mk-msg" maxlength="200" value="${esc(chatDrafts.get(pid)?.text)}" placeholder="给摊主发消息…" aria-label="聊天消息" enterkeyhint="send">${main('send','发送')}</div>`;
  }
  // Every piece is locked by the same appointment. Read one entry per ticket after JSON reload.
  const tickets=()=>Object.entries(db.orders).filter(([id,o])=>!o.ids||o.ids[0]===id);
  const inProgress=o=>['pending','ready','change'].includes(o.stage)&&!window.campusStation.expired(o);
  const activeTickets=()=>tickets().filter(([,o])=>inProgress(o));
  function setTicket(id,o,change={}){
    Object.assign(o,change);
    for(const k of o.ids||[id])db.orders[k]=o;
  }
  function bundleError(ids,prior){
    const first=get(ids[0]);
    if(!ids.length||new Set(ids).size!==ids.length)return '请重新选择摊位上的商品。';
    for(const id of ids){
      const p=get(id),existing=db.orders[id];
      if(p.id!==id||p.own||!fair.live(p)||nc.blocked(db,p))return '有商品已不能预约，请返回摊位重新选择。';
      if(fair.codeOf(p)!==fair.codeOf(first)||p.seller!==first.seller)return '不同摊主需要分别约时间。请先选同一摊位的商品。';
      if(existing&&existing.stage!=='canceled'&&!(prior&&existing.ticket===prior&&['pending','ready'].includes(existing.stage)))return '有商品已预约或已成交，请到「消息」查看约定。';
    }
  }
  const deadline=ids=>Math.min(...ids.map(id=>fair.dayOf(get(id))));
  const meetingSlots=()=>fair.meetingSlots((appointment.ids||[pid]).map(id=>get(id)));
  const inSlot=(slot,time)=>time>=slot.min && time<=slot.max;
  function ticketView(p,o){
    if(!o?.ids)return mini(p);
    const items=o.ids.map(id=>get(id));
    return section('<div class="bundle-head"><b>'+esc(p.seller)+'同学 · '+esc(fair.codeOf(p))+' 摊</b><span>'+items.length+' 件一起面交</span></div>'+
      items.map(q=>'<div class="bundle-line">'+photo(q,'m-th')+'<span>'+esc(q.name)+'</span>'+price(q.price)+'</div>').join('')+
      '<div class="bundle-head"><small>6 月 '+deadline(o.ids)+' 日 21:00 前交接</small><b>合计 ¥'+Number(items.reduce((n,i)=>n+Number(i.price),0).toFixed(2))+'</b></div>');
  }
  function meetup(p, self = false) {
    if (self) return window.campusStation.pickup(p,appointment,mini(p));
    const o=appointment;
    const slots=meetingSlots();
    if (slots && !slots.options.length) return ticketView(p,o)+section(
      '<h3>已没有可约的面交时间</h3><p>6 月 '+slots.end+' 日 21:00 撤摊，当前没有剩余时段。</p>'+btn('back','返回'));
    const slot=slots && (slots.options.find(s=>s.label===o.day)||slots.options[0]);
    if (slot) {
      o.day=slot.label;
      o.fairDate=slot.date;
      if(o.time && !inSlot(slot,o.time))o.time=o.time<slot.min?slot.min:slot.max;
    }
    const days=slots?slots.options.map(s=>s.label):['今天','明天','后天'];
    const times=task===4&&db.changeAsked&&pid==='sport-7-2'?['18:30','19:00','19:30','20:00']:['18:30','19:00','20:00','21:00'];
    const timeField='<label class="m-field">面交时间<input type="time" id="mk-time" value="'+esc(o.time)+'"'+
      (slot?' min="'+slot.min+'" max="'+slot.max+'"':'')+'></label>';
    return `${ticketView(p,o)}
      ${!o.ticket&&sameStallCount(p)?btn('addFromStall',icon('store',18)+'再选同摊商品，一起面交'+icon('next',15),'m-btn gf-add-more'):''}
      ${section(`<h3>约定时间与地点</h3>
      ${task===4&&pid==='sport-7-2'&&db.changeAsked&&!db.changeRecovered?'<small>摊主提议今天 19:30，地点不变。</small>':''}
      ${field('point','面交地点',o.point,'请输入校园公共地点','text',40)}
      ${two(select('day','日期',o.day,days),timeField)}
      ${slot?muted('6 月 '+slots.end+' 日 21:00 撤摊 · '+slot.label+'可约 '+slot.min+'–'+slot.max):''}
      <div class="m-row m-wrap m-gap">${times.filter(t=>!slot||inSlot(slot,t)).map(t=>btn('time:'+t,t,'m-chip m-time '+(t===o.time?'m-picked':''))).join('')}</div>
      ${flat('map',icon('pin',16)+' 查看地点示意 '+icon('next',15))}`)}
      ${status('摊主会模拟回复。约定后可改期或取消，请先验货再出示交接码。')}
      ${o.ids?muted('这次约定内的商品共用一个交接码，改期或取消对整单生效。'):flat('pickup','改为自取柜')}`;
  }
  function stageName(o) {
    if(window.campusStation.expired(o))return '已超时';
    if (o.stage === 'change') return o.mode==='自提'?'需更换地点':'摊主申请改为今天 19:30';
    if (o.stage === 'canceled') return '已取消';
    if (o.stage === 'done') return '已完成';
    if(o.stage==='pending')return o.acceptedAt?'待存件':'待确认';
    return o.mode==='面交'?'待交接':'待取件';
  }
  function pendingNotice(p,o){
    if(o.stage!=='pending')return '';
    const title=o.acceptedAt?'摊主正在存件':'等待摊主确认';
    const note=o.acceptedAt?'摊主已接单，存好后就能看到取件码。':
      '已向'+esc(p.seller)+'同学发送'+(o.mode==='面交'?'面交':'自取')+'预约。';
    return `<div class="m-pending" role="status"><i aria-hidden="true"></i>
      <div><strong>${title}</strong><small>${note}</small></div><span>模拟</span></div>`;
  }
  function progress(o) {
    const labels = o.mode === '面交' ? ['待确认', '待交接', '已完成'] : ['待存件', '待取件', '已完成'];
    if(o.stage==='change')return '<b>等待重新约定</b>';
    const n = ['pending', 'ready', 'done'].indexOf(o.stage);
    return `<div class="m-step">${labels.map((s, i) => `<span class="${i <= n ? 'm-done' : ''} ${i < n ? 'm-past' : ''}"><b>${i < n ? icon('check', 13) : i + 1}</b>${s}</span>`).join('')}</div>`;
  }
  function orderPage(p) {
    const o = order();
    if (!o) return `${mini(p)}${status('尚未预约，返回商品详情选择交接方式。')}`;
    if (o.mode === '自提') return window.campusStation.order(p,o,mini(p),db.reviews[pid],pendingNotice(p,o));
    const code = '4268';
    let next = '';
    if (o.stage === 'canceled')
      next = section(
        o.ids?'<h2>整单已取消</h2><p>原交接码已失效。返回摊位后可以重新选商品，约一次新的面交。</p>'+main('revisitStall','回到摊位重新选择'):`<h2>预约已取消</h2><p>原预约及凭证已作废。仍有需要可以重新预约。</p>${two(btn('meet', '重新面交'), btn('pickup', '重新自提'))}`,
      );
    if(o.stage==='change')next='<section class="fix44"><div>'+icon('clock',21)+' 摊主想改时间</div><p>“临时加了一节课，今天 19:00 赶不过来，可以改到 19:30 吗？地点不变。”</p><small>原预约未生效，重新约定后需要对方确认。</small>'+two(btn('cancel','取消预约'),main('meet','重新约时间'))+'</section>';
    if (o.stage === 'ready')
      next = section(
        `<div class="m-even">${tag('我是买家', 'm-soft')}<b>对方已确认</b></div><p>到场检查实物后，向卖家出示交接码。</p><div class="m-center"><small>交接码</small><div class="m-code">${code}</div></div>${main('complete', '已验货，模拟对方核验')}${flat('verify', '切换至卖家核验视角')}${muted('仅供模拟交接，不发生实际支付。')}`,
      );
    if (o.stage === 'done')
      next = section(
        `<h2>交接已完成</h2>${db.reviews[pid] ? `<p>已评价 ${db.reviews[pid].score} 星 · ${esc(db.reviews[pid].truth)}</p>${flat('trust', '查看更新后的信誉')}` : main('review', '评价这次交易')}`,
      );
    return `${pendingNotice(p,o)}${ticketView(p,o)}
 ${o.stage === 'canceled' ? '' : section(`${progress(o)}<div class="m-cut"></div><b>${o.mode} · ${esc(o.point)}</b>${muted(`${esc(o.day)} ${esc(o.time)}`)}`)}
 ${next}
 ${['ready', 'pending'].includes(o.stage) ? two(btn('meet', '重新商量时间'), flat('cancel', '取消预约')) : ''}
 ${flat('home', '返回集市')}`;
  }
  const recoveryEvent=(type,kind,detail)=>track(type,JSON.stringify({kind,detail}));
  function beginRecovery(kind,detail){
    db.remedy??={};
    if(db.remedy[kind])return;
    db.remedy[kind]=true;recoveryEvent('开始恢复',kind,detail);
  }
  function scheduleTrade(id,o) {
    // The timed course tasks retain their original 1.6 s wait. In the demo,
    // a pickup has a separate acceptance and deposit, even across reloads.
    const pickup=o.mode==='自提';
    const timed=task>0&&task<=11;
    const start=o.created||Date.now();
    const acceptedAt=start+(timed?700:2400);
    const readyAt=start+(timed?1600:pickup?5400:3000);
    if(pickup&&!o.acceptedAt)later(()=>{
      if(db.orders[id]!==o||o.stage!=='pending'||Date.now()>=readyAt)return;
      if(!window.campusStation.canAccess(o.point,acceptedAt))return requestNewSite(id,o);
      o.acceptedAt=acceptedAt;
      save();
      refreshTrade(id,o);
    },Math.max(0,acceptedAt-Date.now()));
    later(()=>confirmTrade(id,o,readyAt),Math.max(0,readyAt-Date.now()));
  }
  function requestNewSite(id,o){
    setTicket(id,o,{stage:'change',read:false});
    save();
    track('模拟回复',get(id).name+' · 取件地点未开放');
    if(!refreshTrade(id,o)&&page!=='inbox')toast('取件地点未开放，重新选择','order:'+id);
  }
  function refreshTrade(id,o){
    if(pid===id && stored(o) && ['pickup','meet','cancel'].includes(page)){
      showCurrentOrder();
      toast('商品已存入，请按原取件码取件。');
      return true;
    }
    const viewingOrder=page==='order' && (pid===id||o.ids?.includes(pid));
    const viewingStation=page==='station' && o.mode==='自提';
    if(viewingOrder){
      const panels=window.campusStation.panels(view);
      render();
      window.campusStation.restorePanels(view,panels);
      const changed=view.querySelector('.m-pending,.st-ticket,.m-code');
      if(changed && window.marketMotion.scrollBehavior()==='smooth')
        changed.animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'});
    }else if(page==='inbox')render();
    else{
      if(viewingStation){
        view.querySelector('.st-pickups').outerHTML=window.campusStation.pickups();
        observePickups();
      }
      if(o.stage!=='pending')refreshBadges();
    }
    return viewingOrder||viewingStation;
  }
  function confirmTrade(id, o, readyAt) {
    if (db.orders[id] !== o || o.stage !== 'pending') return;
    if(task===4&&id==='sport-7-2'&&o.mode==='面交'&&o.day==='今天'&&o.time==='19:00'){
      setTicket(id,o,{stage:'change',read:false});
      if(!db.changeAsked){
        db.changeAsked=true;
        recoveryEvent('异常发生','面交改期','初约今天 19:00，摊主提出改为 19:30');
      }
      if(page==='order'&&pid===id||page==='inbox'){render();window.scrollTo(0,0)}
      else { refreshBadges(); toast('摊主想换个时间 · 查看约定','order:'+id); }
      return;
    }
    if(o.mode==='自提'&&!window.campusStation.canAccess(o.point,readyAt))return requestNewSite(id,o);
    setTicket(id,o,{stage:'ready',readyAt,read:false});
    if(task===4&&id==='sport-7-2'&&db.changeAsked&&!db.changeRecovered&&o.mode==='面交'&&o.day==='今天'&&o.time==='19:30'){
      db.changeRecovered=true;
      recoveryEvent('恢复完成','面交改期','双方确认今天 19:30 面交');
    }
    save();
    track('模拟回复', get(id).name + ' · ' + stageName(o));
    const viewing=refreshTrade(id,o);
    if(window.campusStation.expired(o))return;
    if (!viewing && page!=='inbox') toast(o.mode==='面交'?'摊主已确认，查看约定':'商品已存好，查看取件码','order:'+id);
    verifyTask1();
  }
  function showCurrentOrder(){
    // Don't return to stale confirmation pages after booking or changing a reservation.
    while(stack.at(-1)?.pid===pid && ['meet','pickup','order','cancel'].includes(stack.at(-1).page))stack.pop();
    delete bookingDrafts[pid];
    go('order',pid,true);
  }
  function sendOrder() {
    const mode = page === 'pickup' ? '自提' : '面交';
    if(order()?.ids&&order().stage!=='canceled'&&order().ticket!==appointment.ticket)return warn('这件商品已有同摊约定。请到「消息」里查看或修改整单。');
    const point = val('point'),
      time = val('time'),
      day = val('day');
    if(mode==='自提'&&order()?.mode===mode&&order().stage==='pending'&&point===order().point)
      return showCurrentOrder();
    if(!point)return mode==='自提'?warn('请选择一个自取柜。','.st-choice-list'):warn('请填写面交地点。','#mk-point');
    if(mode==='面交'&&!time)return warn('请选择面交时间。','#mk-time');
    if (mode==='面交') {
      const slots=meetingSlots();
      if (slots) {
        const slot=slots.options.find(s=>s.label===day && s.date===appointment.fairDate);
        if (!slot || !inSlot(slot,time)) {
          render();
          const next=slots.options.find(s=>s.label===day)||slots.options[0];
          return warn('所选时间已过或超出撤摊时间。'+(next?
            next.label+'可约 '+next.min+'–'+next.max+'。':'没有可用的面交时段。'),'#mk-time');
        }
      }
    }
    const o = { mode, point, time, day, distance:get().dist, viewedBefore: db.seenTrust, stage: 'pending', created: Date.now() },
      id = pid;
    if(mode==='面交'&&appointment.ids){
      const ids=appointment.ids,err=bundleError(ids,appointment.ticket);
      if(err)return warn(err);
      o.ids=ids.slice();o.ticket=key();o.total=Number(ids.reduce((sum,k)=>sum+Number(get(k).price),0).toFixed(2));fair.clearSelection(db,fair.codeOf(get(ids[0])));
      track('同摊预约',ids.join('、')+'｜'+ids.length+'件');
    }
    if(task===4&&id==='sport-7-2'&&db.changeAsked)beginRecovery('面交改期','重新发出预约');
    setTicket(id,o);
    save();
    track('发出预约', `${get().name} · ${mode} · ${point} ${day} ${time}`);
    showCurrentOrder();
    scheduleTrade(id,o);
  }
  function wishSummary(w){
    const target=w.name?.trim()?'「'+w.name.trim()+'」':'你想买的物品';
    const max=Number(w.max)>0?'不超过 '+Number(w.max)+' 元的':'';
    return '未来 '+w.days+' 天，'+w.dist+' 米内有'+max+target+'上架，'+(w.notify?'就在「消息」里提醒你。':'只在「帮我找」中更新。');
  }
  function relatedWish(w){
    if(!norm(w.name))return null;
    const same=db.wishes.filter(x=>x.id!==editingWish&&!x.paused&&x.until>Date.now()&&canonical(x.name)===canonical(w.name));
    if(!same.length)return null;
    const exact=same.find(x=>x.max===Number(w.max)&&x.dist===Number(w.dist)&&x.days===Number(w.days)&&
      (x.cat||'全部')===(w.cat||'全部')&&JSON.stringify(x.path||[])===JSON.stringify(w.path||[])&&
      !!x.grade===!!w.grade&&!!x.notify===!!w.notify);
    return {previous:exact||same[0],exact:!!exact};
  }
  function wishHint(w){
    const match=relatedWish(w);
    if(!match||editingWish&&!match.exact)return '';
    const {previous:q,exact}=match;
    const summary=['¥'+q.max+' 以内',q.dist+' 米内',q.days+' 天'];
    if(q.cat&&q.cat!=='全部')summary.push([q.cat,...(q.path||[])].join(' / '));
    if(q.grade)summary.push('九成新以上');
    if(!q.notify||!db.profile.alerts)summary.push('提醒已关闭');
    const heading=exact?(q.notify?'你已经设过这条提醒了':'你已经保存过这个条件了'):'已有「'+q.name+'」'+(q.notify?'提醒':'搜索条件');
    return '<div><strong>'+esc(heading)+'</strong><small>'+esc(summary.join(' · '))+'</small></div>'+
      (exact?flat('back','返回'):flat('editWish:'+q.id,'修改原提醒'));
  }
  function refreshWish(){
    const label=by('summary');
    if(label)label.textContent=wishSummary(wishForm);
    const hint=by('wish-hint');
    if(hint)hint.innerHTML=wishHint(wishForm);
    const button=dock.querySelector('[data-mk="saveWish"]');
    if(button)button.textContent=wishAction();
  }
  function wishAction(){
    const match=relatedWish(wishForm);
    if(match?.exact)return match.previous.notify?'修改原提醒':'修改原条件';
    if(match&&!editingWish&&fair.amount(wishForm.max))return wishForm.notify?'另存一条提醒':'另存一条搜索条件';
    return editingWish?(wishForm.notify?'保存修改并开启提醒':'保存修改，关闭提醒'):(wishForm.notify?'开启新货提醒':'只保存搜索条件');
  }
  function wishEditor() {
    const w = wishForm;
    return `<div class="x-watch"><div>${icon('bell',19)} <b>帮你盯着新上架的商品</b></div><p id="mk-summary">${esc(wishSummary(w))}</p></div>
    ${section(`${field('keyword','想买什么',w.name,'输入商品名，例如羽毛球拍','text',48)}
    <div class="m-row m-wrap m-gap">${['台灯','羽毛球拍','高等数学'].map(term=>btn('keyword:'+term,term,'m-chip')).join('')}</div>
    ${field('budget','最多愿意花多少钱（元）',w.max,'填写能接受的最高价','number')}
    <div class="x-wish-hint" id="mk-wish-hint" role="status">${wishHint(w)}</div>
    ${two(select('range','最远距离（米）',w.dist,[300,500,1000,3000]),select('days','帮我找几天',w.days,[7,14,30,60,90]))}
    ${(w.cat&&w.cat!=='全部'||w.grade)?'<div class="m-even"><b>'+esc([w.cat||'全部',...(w.path||[])].join(' / '))+(w.grade?' · 九成新以上':'')+'</b>'+flat('clearExtras','不限分类和成色')+'</div>':''}
    ${toggle('notify','有新货时提醒我',w.notify,'关闭后仍可到「帮我找」查看匹配结果。')}`)}
    ${muted('仅在应用内模拟上新，不会联系卖家或自动下单。')}${!db.profile.alerts?muted('开启提醒会同步打开设置里的新货提醒。'):''}`;
  }
  function matches(w,p) {
    return !p.own && db.orders[p.id]?.stage!=='done' && p.price<=w.max && p.dist<=w.dist &&
      (!w.cat||browse.match(p,{cat:w.cat,path:w.path||[]})) && (!w.grade||['九成新','全新'].includes(p.grade)) &&
      matchScore(p,w.name)>=0;
  }
  function concealed(p) {
    return isTarget(p) && !(p.id==='book'?foundBook:foundSingle) && !db.recent?.includes(p.id);
  }
  function prepareAlerts(){
    if(!db.seedPending)return;
    const products=all();
    for(const w of db.wishes.filter(w=>w.id.startsWith('seed-'))){
      w.seen=products.filter(p=>matches(w,p)).map(p=>p.id);
      if(!w.paused&&w.seen.length&&w.notify)
        db.notices.push({wid:w.id,id:w.seen[0],read:w.id!=='seed-mouse'});
    }
    delete db.seedPending;
    save();
  }
  function matchesPanel(w,hits){
    if(!hits.length)return status(w.paused?'查找已暂停':'暂时没有符合条件的商品');
    const first=hits.find(p=>p.id==='single')||hits[0];
    return btn('matches:'+w.id,photo(first,'m-th')+'<span class="m-grow"><b>已找到'+hits.length+'件匹配商品</b><small>查看全部 · 低至 ¥'+Math.min(...hits.map(p=>p.price))+'</small></span>'+icon('next',17),'nc-alert');
  }
  function matchPage(){
    const w=db.wishes.find(w=>w.id===pid);
    if(!w)return status('提醒已删除。')+btn('wishes','返回帮我找');
    const hits=all().filter(p=>matches(w,p)).sort((a,b)=>Number(b.id==='single')-Number(a.id==='single')||a.price-b.price);
    return '<div class="nc-hero"><span>匹配到 '+hits.length+' 件 · '+(w.paused?'已暂停':w.until<Date.now()?'已过期':'持续查找中')+'</span><h2>'+esc(w.name)+'</h2><p>¥'+w.max+' 以内 · '+w.dist+' 米内 · '+w.days+' 天</p></div>'+
      '<div class="m-even"><b>符合条件的商品</b>'+flat('editWish:'+w.id,'修改条件')+'</div>'+
      (hits.length?grid(hits):status('当前没有匹配商品。可以调整预算和距离，或等待新货。'));
  }
  function wishes() {
    const wishes = db.wishes;
    return `${wishes.length ? '' : `${art('wish')}<div class="m-col m-gap"><h1>现在没找到？让集市帮你找</h1><p>告诉我们你想买什么、最多愿意花多少钱。有符合条件的商品上架，我们就在「消息」里提醒你。</p></div>`}${main('newWish', icon('plus', 19) + '设置新货提醒')}
 ${wishes
   .map((w) => {
     const hits = all().filter((p) => matches(w, p));
     const expired = w.until < Date.now();
     return section(`<div class="m-even"><h2>${esc(w.name)}</h2>${tag(expired ? '已到期' : w.paused ? '已暂停' : '持续搜索中', expired || w.paused ? 'm-wash' : 'm-soft')}</div>
 <div class="x-wish-budget"><p>最高 ¥${w.max} · ${w.dist} 米内 · ${w.days} 天${w.cat&&w.cat!=='全部'?' · '+esc([w.cat,...(w.path||[])].join(' / ')):''}${w.grade?' · 九成新以上':''}</p>
 ${flat('editWish:'+w.id,'修改条件')}</div>
 ${muted(`${w.notify && db.profile.alerts ? '已开启匹配提醒' : '提醒已关闭'} · ${new Date(w.until).toLocaleDateString('zh-CN')} 到期`)}
 ${matchesPanel(w,hits)}
 <div class="m-even">${expired ? '' : flat('pauseWish:' + w.id, w.paused ? '继续帮我找' : '暂停查找')}${flat('removeWish:' + w.id, '删除')}</div>`);
   })
   .join('')}`;
  }
  function newWish(w = {}) {
    editingWish = w.id;
    wishForm = { name: '', max: '', dist: 1000, days: 30, notify: true, cat:'全部', grade:false, ...w };
    go('wish');
  }
  function saveWish() {
    const w = {
      id: editingWish || key(),
      name: val('keyword'),
      max: Number(val('budget')),
      dist: Number(val('range')),
      days: Number(val('days')),
      notify: by('notify').checked,
      cat: wishForm.cat, grade: !!wishForm.grade,path:wishForm.path||[],
      paused: false,
    };
    if(!norm(w.name))return warn(task===3?'「想买什么」还没填，请输入「羽毛球拍」。':'请填写商品名。','#mk-keyword');
    if(!fair.amount(val('budget')))return warn(task===3?'请在预算栏填 35，表示最多愿意出 35 元。':val('budget')?'预算应为 0.01 至 999999 元，最多两位小数。':'请填写预算。','#mk-budget');
    const match=relatedWish(w);
    if(match?.exact){
      track('修改已有提醒',match.previous.id);
      return newWish(match.previous);
    }
    w.until = Date.now() + w.days * 86400000;
    w.seen = [];
    if (w.notify) db.profile.alerts = true;
    if (canonical(w.name)==='羽毛球拍') w.name='羽毛球拍';
    db.wishes = [w, ...db.wishes.filter((z) => z.id !== w.id)];
    db.notices = db.notices.filter((a) => a.wid !== w.id);
    save();
    go('wishes');
    scan();
    track('保存求购', `${w.name} · ¥${w.max} · ${w.dist}米 · ${w.days}天 · ${w.notify ? '提醒开启' : '提醒关闭'}`);
    scheduleArrival();
  }
  function scheduleArrival() {
    if (db.arrival || !db.wishes.some((w) => !w.paused && matches(w, sample.at(-1)))) return;
    later(() => {
      if (db.arrival || !db.wishes.some((w) => !w.paused && matches(w, sample.at(-1)))) return;
      db.arrival = true;
      save();
      track('模拟上新', '羽毛球拍 · 单拍 ¥32');
      const notified=scan();
      if(page==='home' && !view.querySelector('input:focus')) render();
      if(!notified && ['wishes','inbox','matches'].includes(page))render();
    }, 4100);
  }
  function scan() {
    const fresh=[],products=all();
    for (const w of db.wishes) {
      if(w.paused||w.until<Date.now()||!w.notify||!db.profile.alerts)continue;
      const batch=products.filter(p=>!w.seen.includes(p.id)&&matches(w,p));
      if(!batch.length)continue;
      w.seen.push(...batch.map(p=>p.id));
      db.notices=db.notices.filter(a=>a.wid!==w.id);
      db.notices.unshift({wid:w.id,id:batch[0].id,read:false});
      fresh.push(w);
      track('匹配提醒', w.name+' · '+batch.length+' 件');
    }
    if(!fresh.length)return;
    save();
    if(['wishes','inbox','matches'].includes(page))render();
    else refreshBadges();
    const w=fresh[0];
    toast('「'+w.name+'」有新货 · 查看商品','matches:'+w.id);
    return true;
  }
  function checkMatch() {
    if (
      foundSingle &&
      pid === 'single' &&
      db.profile.alerts &&
      db.wishes.some(
        (w) =>
          w.notify &&
          !w.paused &&
          w.until > Date.now() &&
          norm(w.name).includes('羽毛球拍') &&
          w.max === 35 &&
          w.seen.includes('single'),
      )
    )
      achieve(3, '已开启 35 元以内的羽毛球拍提醒，并找到 32 元的单拍');
  }
  // Message badges count unread updates. The home locker badge tracks uncollected items.
  function unreadState() {
    const threads=new Set(),orders=new Set(),alerts=new Set();
    let until=Infinity;
    for (const [id,rows] of Object.entries(db.messages)) {
      if (rows.some(m=>m.read===false) && !nc.blocked(db,get(id))) threads.add(id);
    }
    for (const [id,o] of activeTickets()) {
      // Saved pickups from before read tracking have no flag.
      const pickup=o.stage==='ready' && o.mode==='自提';
      if (pickup) until=Math.min(until,window.campusStation.expiry(o));
      if (o.read===false || (pickup && o.read==null)) orders.add(id);
    }
    let stock;
    for (const n of db.notices) {
      if (n.read || !db.profile.alerts) continue;
      const w=db.wishes.find(w=>w.id===n.wid);
      if (!w?.notify || w.paused || w.until<=Date.now()) continue;
      stock??=all();
      if (stock.some(p=>matches(w,p))) {
        alerts.add(n.wid);
        until=Math.min(until,w.until);
      }
    }
    return {threads,orders,alerts,until,total:threads.size+orders.size+alerts.size};
  }

  function markRead(everything=false) {
    if (!everything && document.hidden)return;
    let changed=false;
    const read=item=>{
      if (item.read!==true) {item.read=true;changed=true;}
    };
    if (everything || page==='chat') {
      for (const [id,rows] of Object.entries(db.messages)) {
        if (everything || id===pid) for (const m of rows) if(m.read===false)read(m);
      }
    }
    if (everything || page==='order') {
      for (const [id,o] of activeTickets()) {
        if (o.stage==='pending')continue;
        if (everything || id===pid) read(o);
      }
    }
    if (everything || page==='matches') {
      for(const n of db.notices) if(everything || n.wid===pid)read(n);
    }
    if (changed) save();
    return changed;
  }

  // Only a code that can actually be seen counts as read. The top and bottom
  // navigation bars cover part of the viewport, especially on smaller phones.
  const visibleCodes=new IntersectionObserver(entries=>{
    if(page!=='station'||document.hidden)return;
    let changed=false;
    for(const entry of entries){
      if(entry.intersectionRatio<.6||!view.contains(entry.target))continue;
      visibleCodes.unobserve(entry.target);
      const id=entry.target.closest('.st-mine').dataset.mk.slice('order:'.length);
      const order=db.orders[id];
      if(order?.stage==='ready'&&!order.read&&!window.campusStation.expired(order)){
        order.read=true;
        changed=true;
      }
    }
    if(changed){save();refreshBadges()}
  },{rootMargin:'-62px 0px -69px',threshold:.6});
  function observePickups(){
    visibleCodes.disconnect();
    if(page==='station'&&!document.hidden)
      for(const ticket of view.querySelectorAll('.st-mine .st-ticket'))visibleCodes.observe(ticket);
  }

  // Refresh expiring reminders even if the page stayed open or was put to sleep.
  let nextExpiry=Infinity;
  function watchExpiry(until){
    clearTimeout(expiryTimer);
    nextExpiry=until;
    if(Number.isFinite(until))expiryTimer=setTimeout(checkExpiry,Math.min(2147483647,Math.max(1,until-Date.now())));
  }
  function checkExpiry(){
    if(Date.now()<nextExpiry)return watchExpiry(nextExpiry);
    window.campusStation.refreshTicket();
    observePickups();
    if(['inbox','profile','wishes'].includes(page))render();
    else refreshBadges();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)return;
    checkExpiry();
    observePickups();
    if(markRead())refreshBadges();
  });

  // An incoming reply must not replace a form or interrupt typing.
  function refreshBadges() {
    const unread=unreadState();
    watchExpiry(unread.until);
    if(page==='home')by('shortcuts').innerHTML=shortcuts();
    if(dock.querySelector('.m-nav'))dock.innerHTML=navigation(unread);
  }

  const inboxTabs=[['threads','会话'],['orders','约定'],['alerts','新货提醒']];
  const unreadLabel='<em class="mi-unread">未读</em>';
  function inbox(unread) {
    inboxTab??=task===11?'threads':inboxTabs.find(([id])=>unread[id].size)?.[0]||'threads';
    const nav=inboxTabs.map(([id,name])=>{
      const count=unread[id].size,selected=id===inboxTab;
      return btn('inboxAt:'+id,name+(count?'<b>'+count+'</b>':''),'mi-tab'+(count?' mi-new':''),
        'role="tab" id="mi-'+id+'" aria-selected="'+selected+'" aria-controls="mk-conversations" tabindex="'+(selected?0:-1)+'"'+
        (count?' aria-label="'+name+'，'+count+' 条未读"':''));
    }).join('');
    return '<div class="mi-links" role="tablist" aria-label="消息分类">'+nav+'</div>'+
      '<div class="mi-panel" role="tabpanel" id="mk-conversations" aria-labelledby="mi-'+inboxTab+'">'+inboxContent(unread)+'</div>';
  }
  function orderList(rows,unread){
    return list(rows.map(([id,o])=>{
      const p=get(id),fresh=unread.orders.has(id);
      const name=o.ids?.length>1?esc(p.seller)+'同学 · 同摊 '+o.ids.length+' 件':esc(p.name);
      const detail=[o.point,o.day,o.time].filter(Boolean).map(esc).join(' ');
      return btn('order:'+id,photo(p,'m-th')+'<span><b>'+name+'</b><small>'+detail+'</small></span>'+
        '<span class="mi-state">'+(fresh?unreadLabel:'')+esc(stageName(o))+'</span>'+icon('next',16),'mi-thread mi-order');
    }).join(''));
  }
  function orderHistory(unread){
    const rows=tickets().filter(([,o])=>!inProgress(o))
      .sort(([,a],[,b])=>(b.completedAt||b.created||0)-(a.completedAt||a.created||0));
    return rows.length?orderList(rows,unread):status('还没有历史约定。');
  }
  function inboxContent(unread){
    if(inboxTab==='orders'){
      const rows=activeTickets().sort(([a,x],[b,y])=>Number(unread.orders.has(b))-Number(unread.orders.has(a))||y.created-x.created);
      return '<div class="m-even mi-heading"><h2>进行中 · '+rows.length+'</h2>'+
        flat('orderHistory','历史约定 '+icon('next',15))+'</div>'+
        (rows.length?orderList(rows,unread):status('目前没有进行中的约定。'));
    }
    if(inboxTab==='alerts'){
      const stock=all();
      const notices=[...new Set(db.notices.map(a=>a.wid))].map(id=>db.wishes.find(w=>w.id===id)).filter(Boolean);
      const alerts=notices.sort((a,b)=>Number(unread.alerts.has(b.id))-Number(unread.alerts.has(a.id))).map(w=>{
        const hits=stock.filter(p=>matches(w,p));
        if(!hits.length)return '';
        return btn('matches:'+w.id,photo(hits[0],'m-th')+'<span class="m-grow"><b>'+esc(w.name)+'</b><small>已找到'+hits.length+'件匹配商品</small></span>'+
          (unread.alerts.has(w.id)?unreadLabel:'')+icon('next',16),'nc-alert');
      }).join('');
      return (alerts||status('设置提醒后，新到的匹配商品会出现在这里。'))+
        list(link('wishes','ask','管理新货提醒',db.wishes.length+' 个搜索条件'));
    }
    const lastUpdate=id=>Math.max(chatDrafts.get(id)?.at||0,db.messages[id]?.at(-1)?.at||0);
    const messages=[...new Set([...Object.keys(db.messages),...chatDrafts.keys()])].reverse()
      .filter(id=>db.messages[id]?.length||chatDrafts.has(id))
      .sort((a,b)=>Number(unread.threads.has(b))-Number(unread.threads.has(a))||lastUpdate(b)-lastUpdate(a));
    return messages.length ? list(messages.map(id=>{
      const q=get(id),last=db.messages[id]?.at(-1),draft=chatDrafts.get(id);
      const summary=nc.blocked(db,q)?'已拉黑 · '+esc(last?.text):draft?'<strong class="x-draft-label">草稿</strong> '+esc(draft.text):(last?.mine?'我说 · ':'')+esc(last?.text);
      return btn('chat:'+id,photo(q,'m-th')+'<span><b>'+esc(q.seller)+'同学 · '+esc(q.name)+'</b><small>'+
        summary+'</small></span>'+(unread.threads.has(id)?unreadLabel:'')+icon('next',16),'mi-thread');
    }).join('')):status('联系摊主后，可在这里接着聊。');
  }
  function selectInboxTab(id){
    const index=inboxTabs.findIndex(([key])=>key===id);
    if(index<0)return;
    const prev=inboxTabs.findIndex(([key])=>key===inboxTab);
    inboxTab=id;
    if(page!=='inbox')return go('inbox');
    window.scrollTo(0,0);
    if(index===prev)return;
    const panel=by('conversations');
    for(const tab of view.querySelectorAll('.mi-tab')){
      const selected=tab.id==='mi-'+id;
      tab.setAttribute('aria-selected',String(selected));
      tab.tabIndex=selected?0:-1;
    }
    panel.setAttribute('aria-labelledby','mi-'+id);
    panel.innerHTML=inboxContent(unreadState());
    if(window.marketMotion.scrollBehavior()==='smooth')
      panel.animate([{opacity:.4,transform:'translateX('+(index>prev?10:-10)+'px)'},{opacity:1,transform:'none'}],{duration:165,easing:'ease-out'});
  }

  function profile() {
    const p = db.profile,
      [active, sold] = sales();
    return `<div class="m-profile m-col"><div class="m-row"><span class="m-avatar">${esc(p.name[0])}</span><span class="m-grow"><h2>${esc(p.name)}同学</h2><small>${p.visible ? esc(p.residence) + ' · ' : ''}校内已认证</small></span>${btn('account', '编辑资料', 'm-tag')}</div><p>${esc(p.bio)}</p></div>
 ${section(
   `<div class="m-even"><h3>${esc(p.stall)}</h3>${flat('inventory', '管理商品 ' + icon('next', 15))}</div><div class="m-even">${[
     ['在售', active],
     ['已售', sold],
     ['收藏', db.fav.length],
     ['进行中', activeTickets().length],
   ]
     .map(([t, n], i) =>
       btn(
         ['inventory', 'sold', 'favorites', 'inboxAt:orders'][i],
         `<b style="font-size:21px">${n}</b><small>${t}</small>`,
         'm-col m-gap m-grow',
       ),
     )
     .join('')}</div>`,
 )}
 ${list(link('wishes', 'ask', '我的新货提醒', `${db.wishes.length} 个搜索条件`) + link('inbox', 'inbox', '消息与约定') + link('graduation', 'store', '毕业集市'))}
 ${list(link('account', 'user', '账号资料') + link('settings', 'tune', '通知与隐私'))}
 ${list(link('safety','shield','举报与黑名单','查看处理记录、解除拉黑')+link('recent','clock','浏览足迹','找回最近看过的商品')+link('station','box','校园自取柜','开放时段、柜位和路线'))}
 ${!task&&window.Experiment?list(link('records','test','汇总测试记录','查看总表、合并其他设备的记录')):''}
 ${task||window.studyActive?'':`<div class="m-demo-actions">${studyLink()}${btn('resetDemo',icon('reset',16)+'重置演示','m-study m-demo-reset','aria-haspopup="dialog" aria-controls="mk-reset-demo"')}</div>`}
 ${muted(`${esc(appTitle)} 4.4.0<br>交易仅供演示，数据保存在本机。`)}`;
  }
  function inventory() {
    const [active,sold]=sales(), archived=db.listings.filter(p=>p.hidden);
    const totals=[['inventory','在售',active],['sold','已售',sold],['unshelved','已下架',archived.length]];
    const tabs='<div class="x-shop-tabs">'+totals.map(([dest,label,n])=>btn(dest,label+' '+n,page===dest?'m-on':'','aria-pressed="'+(page===dest)+'"')).join('')+'</div>';
    const heading=`<div class="x-shop-head"><div><h2>${esc(db.profile.stall)}</h2><p>${db.profile.visible?esc(db.profile.residence)+' · ':''}校内已认证</p></div>${btn('publish',icon('plus',16)+' 发布','m-btn m-fill')}</div>`;
    const rollup=[['教材',9,203],['宿舍',6,152],['运动',4,138],['数码',3,265],['出行',2,177]];
    if(page==='sold'){
      const count=rollup.reduce((a,r)=>a+r[1],0),amount=rollup.reduce((a,r)=>a+r[2],0);
      return heading+tabs+section(`<div class="m-even"><h2>历史成交</h2>${tag('模拟记录')}</div><div class="m-even"><span>共 ${count} 件</span>${price(amount)}</div>
      <div class="x-proportions">${rollup.map((r,i)=>'<i style="width:'+r[1]/count*100+'%;background:var(--s'+i+')"></i>').join('')}</div>
      ${rollup.map(([name,n,total],i)=>`<div class="x-sales-row"><i style="background:var(--s${i})"></i><b>${name}</b><span>${n} 件</span><b>¥${total}</b></div>`).join('')}
      ${muted('上方色条按成交件数分布。金额为模拟成交价合计。')}`)+btn('inventory','管理在售商品');
    }
    const hidden=page==='unshelved';
    const items=hidden?archived:db.listings.filter(p=>!p.hidden&&!soldItem(p));
    return heading+tabs+(items.length?items.map(raw=>{
      const p=asOwn(raw);
      const label=p.event?'管理集市':'参加毕业集市';
      const details=btn('detail:'+p.id,photo(p,'m-th')+'<span class="x-stock-text"><b>'+esc(p.name)+'</b><small>'+esc(p.grade)+' · '+esc(p.cat)+'</small>'+price(p.price)+(p.event?'<small class="x-in-fair">毕业集市 · 6 月 '+fair.dayOf(p)+' 日撤摊</small>':'')+'</span>'+icon('next',17),'x-stock','aria-label="查看详情 '+esc(p.name)+'"');
      return section(`${details}
        <div class="x-stock-actions">${hidden?main('relist:'+p.id,'重新上架'):flat('withdraw:'+p.id,'下架')+flat('change:'+p.id,db.edits[p.id]?'继续编辑':'编辑商品')+btn('fairListing:'+p.id,label,'m-chip','aria-label="'+label+' '+esc(p.name)+'"')}</div>`);
    }).join(''):status(hidden?'暂无下架商品。下架后可以在这里重新上架。':'暂时没有在售商品。发布新闲置，或从「已下架」中恢复。'));
  }
  // Only commit the fair fields on confirmation. A separate item draft stays private.
  function fairListing(p){
    const base=p.fairBase??p.price;
    const draft=p.event?p:{...p,event:true,fairBase:base,price:'',fairDay:30,fairWas:''};
    const toggleFair=p.event?toggle('event','参加毕业集市',true,'退出后按普通售价 ¥'+base+' 继续出售。'):
      '<input type="checkbox" id="mk-event" checked hidden>';
    return section(`<div class="x-stock">${photo(p,'m-th')}<span class="x-stock-text"><b>${esc(p.name)}</b>
        <span>普通售价 ${price(base)}</span></span></div>
        <input id="mk-price" type="hidden" value="${esc(base)}">${toggleFair}${fair.editor(draft)}`)+
      main('saveFair',p.event?'保存修改':'确认参加')+flat('back','取消');
  }
  function saveFair(){
    const item=db.listings.find(p=>p.id===pid&&!p.hidden);
    if(!item||soldItem(item))return warn('这件商品已不在售。','[data-mk=saveFair]');
    const patch={event:by('event').checked,...fair.readEditor()};
    const error=fair.validate(patch);
    if(error)return warn(error.message,error.target);
    patch.price=Number(patch.price);
    const previous=db.listings,draft=db.edits[pid];
    db.listings=previous.map(p=>p===item?{...p,...patch}:p);
    // Preserve unpublished text and the draft's ordinary price across enrollment changes.
    if(draft){
      const base=draft.fairBase??draft.price;
      db.edits[pid]={...draft,...patch,price:patch.event?patch.price:base,
        fairBase:patch.event?base:null,fairWas:patch.fairWas?base:''};
    }
    if(!save()){
      db.listings=previous;
      if(draft)db.edits[pid]=draft;
      clearToast();
      return warn('保存失败，请清理本机空间后重试。','[data-mk=saveFair]');
    }
    track('确认发布',item.name+' · '+(patch.event?'毕业集市 ¥'+patch.price:'退出毕业集市'));
    window.marketBack();
    toast(!patch.event?'已退出毕业集市，恢复普通售价':item.event?'已更新集市信息':'已参加毕业集市');
  }
  function account() {
    const p = db.profile;
    return (
      art('idcard') +
      section(
        `<h3>校内账号 · 已认证</h3>${field('nickname', '昵称', p.name, '显示在摊位上的名字', 'text', 14)}${field('stall', '摊位名称', p.stall, '给摊位起个名字', 'text', 20)}${select('residence', '我的居住区', p.residence, nc.places)}${area('bio', '个人简介', p.bio, '介绍一下你的摊位', 80)}${main('saveProfile', '保存资料')}`,
      )
    );
  }
  function settings() {
    const p = db.profile;
    return `${section(`${toggle('alerts', '新货提醒', p.alerts, '在应用内展示提醒，关闭后仍保留搜索条件。')}${toggle('display', '公开显示昵称', p.display, '关闭后，商品页使用「匿名同学」。')}${toggle('visible', '展示居住区', p.visible, '在个人主页和摊位展示居住区。')}${main('saveSettings', '保存设置')}`)}${muted('设置和收藏保存在本机。测试模式使用独立样例数据。')}`;
  }
  function validDraft(d, preview = false) {
    if (d.img == null && !d.photo && !d.media) return {target:'.m-upload',message:'请添加一张商品图片。'};
    if (!d.name.trim()) return {target:'#mk-name',message:'请填写商品名称。'};
    if (preview && !d.desc.trim()) return {target:'#mk-description',message:'请补充商品描述。'};
    if (preview && d.event) return fair.validate(d);
    if (preview && !fair.amount(d.price))
      return {target:'#mk-price',message:task===2?'请填写 26 元。':d.price?'售价应为 0.01 至 999999 元，最多两位小数。':'请填写售价。'};
    return null;
  }
  function saveFields() {
    const d = currentDraft();
    if (!by('name')) return;
    Object.assign(d, {
      name: by('name').value,
      grade: val('grade'),
      cat: val('category'),
      event: by('event').checked,
      price: val('price'),
      ...fair.readEditor(),
      desc: by('description').value,
    });
    return save();
  }
  function editor() {
    const d = currentDraft(),
      has = d.img != null || d.photo || d.media;
    const photoField = has
      ? `<div class="m-row">${photo(d, 'm-th')}<span class="m-grow"><b>${d.photo ? '相册图片' : d.media?'商品图片':'教材示例图'}</b><br>${muted('1 张图片')}</span>${flat('clearPhoto', '移除')}</div>`
      : `<div class="m-upload"><b>选择示例图</b><div class="nc-samples">${btn('sample',photo(get('text-1'),'m-th')+'高数 · 下册','')}${btn('sampleData',photo(get('text-48'),'m-th')+'数据结构 · C','')}</div><small>选图后可编辑书名和成色</small>${task || window.studyActive ? '' : '<input id="mk-upload" type="file" accept="image/*" aria-label="从手机相册选图">'}</div>`;
    return `${section(`${photoField}${field('name', '商品名称', d.name, '填写物品和版本', 'text', 50)}
 ${two(select('category', '分类', d.cat, categories.slice(1)), select('grade', '成色', d.grade, ['全新', '九成新', '八成新', '七成新', '有明显使用痕迹']))}`)}
 ${section(`<div class="m-even"><b class="m-inline m-purple">${icon('magic', 19)} AI 草稿</b>${muted('本机模拟 · 可直接手写')}</div>
 ${btn('generate', d.usedAI ? '重新生成' : '生成 AI 草稿', 'm-btn ' + (d.usedAI ? '' : 'm-fill'))}
 ${
   d.usedAI
     ? `<div id="mk-generated" class="m-col m-gap">${d.cat === '教材' && d.name.includes('高等数学') ? `<b>参考价 ¥22–28</b><small>同校近 30 天仅 3 笔 · 小样本，仅供参考</small>${flat('why', '为什么这样估价 ' + icon('next', 14))}` : muted('暂无足够同类成交，暂不提供估价。请自行填写售价。')}
 ${muted('草稿已保存，请核对商品信息、磨损和缺陷。')}</div>`
     : ''
 }
 ${area('description', '商品描述', d.desc, '请如实说明使用情况和瑕疵')}
 ${d.cat === '教材' ? '<div class="m-row m-wrap m-gap">' + ['有笔记', '封面折角', '附赠资料'].map((term) => btn('phrase:' + term, '+ ' + term, 'm-chip')).join('') + '</div>' : ''}
 ${field('price', '普通售价 / 元', d.fairBase??d.price, '由你决定', 'number')}
 ${d.history.length ? flat('versions', '查看并恢复旧稿 · ' + d.history.length) : ''}`)}
 ${section(toggle('event', '上架到毕业集市', d.event, '开启后可设置活动价和撤摊日期')+fair.editor(d))}
 ${two(btn('saveDraft', '保存草稿'), main('preview', d.id?'预览修改':'预览商品'))}`;
  }
  function draftVersion(d) {
    const {name,desc,price,grade,cat,usedAI,event,fairBase=null,fairWas='',fairDay=null}=d;
    return {name,desc,price,grade,cat,usedAI,event,fairBase,fairWas,fairDay};
  }
  function generate() {
    saveFields();
    const d = currentDraft(),
      reason = validDraft(d);
    if (reason) return warn(reason.message,reason.target);
    if (d.desc || d.price || d.usedAI)
      d.history.unshift(draftVersion(d));
    const name = d.name.trim();
    d.desc = d.usedAI
      ? `${d.name.trim()}，${d.grade}。支持校内面交，见面可检查实物。`
      : `转让${d.name.trim()}，${d.grade}，可在校内交接。`;
    d.usedAI = true;
    save();
    track('生成 AI 草稿', name + ' · 可回退 ' + d.history.length + ' 版');
    render();
    by('generated').scrollIntoView({ block: 'center' });
    toast('已生成草稿，内容可修改');
  }
  function publish() {
    const d = currentDraft(),
      why = validDraft(d, true);
    if (why) {
      window.marketBack();
      return warn(why.message,why.target);
    }
    if(task===5&&!db.publishFailed&&(d.media==='text-48'||d.name.includes('数据结构'))){
      db.publishFailed=true;
      db.heldDraft={name:d.name,desc:d.desc,price:d.price,grade:d.grade};
      recoveryEvent('异常发生','发布中断','模拟网络中断，尚未发布，保留原草稿');
      render();window.scrollTo(0,0);return;
    }
    if(task===5&&db.publishFailed&&!db.publishRecovered&&(d.media==='text-48'||d.name.includes('数据结构'))){
      beginRecovery('发布中断','尝试再次发布');
      db.publishRecovered=true;
    }
    const p = {
      ...d,
      name: d.name.trim(),
      desc: d.desc.trim(),
      id: d.id || key(),
      seller: db.profile.display ? db.profile.name : '匿名',
      price: Number(d.price),
      hidden:false,
      own: true,
      dist: 0,
      place: db.profile.residence,
    };
    const previousListings=db.listings;
    db.listings = [p, ...db.listings.filter((x) => x.id !== p.id)];
    if (d.id) delete db.edits[d.id];
    else db.draft = blankDraft();
    if(task===5&&db.publishRecovered&&db.heldDraft){
      const changed=Object.keys(db.heldDraft).filter(k=>db.heldDraft[k]!==d[k]);
      recoveryEvent('恢复完成','发布中断',changed.length?'已上架，重试前调整 '+changed.length+' 个字段':'草稿内容完整，重试上架成功');
      delete db.heldDraft;
    }
    if (!save()) {
      db.listings=previousListings;
      if (d.id) db.edits[d.id]=d;
      else db.draft=d;
      clearToast();
      return warn('未能保存商品。草稿还在，请缩小图片或清理存储空间后重试。','[data-mk="confirmPublish"]');
    }
    track(
      '确认发布',
      `${p.name} · ¥${p.price} · ${p.usedAI ? '使用 AI' : '手动填写'} · ${p.img === 5||p.media ? '示例图' : '自行选图'}`,
    );
    stack = [];
    go('published', p.id, true);
    if (d.id) toast('已保存修改，原商品已更新');
    const title = norm(p.name);
    if (
      p.img === 5 &&
      p.usedAI &&
      p.cat === '教材' &&
      title.includes('高等数学') &&
      /(第七版|第7版)/.test(title) &&
      title.includes('下册') &&
      p.price === 26 &&
      /有.{0,6}笔记/.test(norm(p.desc)) &&
      !/(没有|无|未见|不含|没|不存在|未发现).{0,5}笔记/.test(norm(p.desc))
    )
      achieve(2, '高数第七版下册 · 示例图 · AI 草稿 · 补充有笔记 · 自定 ¥26 · 已上架');
  }
  function preview() {
    const d = currentDraft();
    if(task===5&&db.publishFailed&&!db.publishRecovered)return '<section class="fix44"><div>'+icon('clock',21)+' 刚才的发布没有成功</div><p>网络短暂中断，现在已恢复。商品还没上架，图片和填写的内容都保留在草稿中。</p>'+two(btn('back','回到草稿'),main('confirmPublish','重新发布'))+'</section>'+
      section('<div class="m-row">'+photo(d,'m-th')+'<span class="m-grow"><b>'+esc(d.name)+'</b><br>'+price(d.price)+' · '+esc(d.grade)+'</span></div><p>'+esc(d.desc)+'</p>');

    return `${photo(d, 'm-heroimg')}${section(`<h2>${esc(d.name)}</h2><div class="m-row">${price(d.price)}${tag(esc(d.cat))}${tag(esc(d.grade))}</div><p>${esc(d.desc)}</p>${muted(d.event ? '发布后加入毕业集市' : '发布到校园集市')}`)}
 ${d.event?fair.badge({...d,own:true}):''}
 ${status('请核对描述与价格。此处为模拟发布，商品仅在本机可见。')}
 ${two(btn('back', '返回修改'), main('confirmPublish', d.id?'保存修改':'确认发布'))}`;
  }
  function screen(unread) {
    const p = get(),
      o = order();
    switch (page) {
      case 'residence':return nc.placePage(db);
      case 'safety':case 'report':case 'block':return nc.safety(db,p,page);
      case 'matches':return matchPage();
      case 'home':
        return home();
      case 'search':
        return search();
      case 'detail':
        return detail(p);
      case 'gallery':
        return gallery(p);
      case 'trust':
        return trust(p);
      case 'chat':
        return chat(p);
      case 'meet':
      case 'pickup':
        return meetup(p, page === 'pickup');
      case 'order':
        return orderPage(p);
      case 'station':
        return window.campusStation.lobby();
      case 'map':
        return window.campusStation.map(appointment?.point || o?.point || p.place);
      case 'cancel':
        if(locked(o))return orderPage(p);
        return `${ticketView(p,o)}${section(`<h2>${o.ids?.length>1?'要取消这 '+o.ids.length+' 件商品的面交吗？':'要取消这次预约吗？'}</h2><p>取消后，原预约和交接凭证会立即作废。想换个时间，可以重新商量。</p>${main(o.mode === '面交' ? 'meet' : 'pickup', o.mode === '面交' ? '重新商量时间' : '更换自提点')}${btn('doCancel', '确认取消预约', 'm-btn m-danger')}${flat('back', '保留原预约')}`)}`;
      case 'verify':
        return `${ticketView(p,o)}${section(`${tag('当前为卖家视角')}<h3>请买家出示交接码</h3>${field('code', '输入买家提供的 4 位数字', '', '交接码', 'number')}${main('checkCode', '核验交接码')}${flat('back', '切回买家视角')}`)}${muted('模拟核验，仅用于演示交接流程。')}`;
      case 'review':
        return `${mini(p)}${section(`<b>本次交易体验</b><div class="m-rating">${[1, 2, 3, 4, 5].map((i) => btn('score:' + i, icon('star', 29, i <= review.score), '', `aria-label="${i} 星"`)).join('')}</div>${select('truth', '实物与描述', review.truth, ['相符', '部分相符', '不相符'])}${area('review', '评价内容（选填）', review.text, '说说你这次的交易体验')}${main('saveReview', '提交评价')}`)}`;
      case 'wishes':
        return wishes();
      case 'wish':
        return wishEditor();
      case 'records':{
        if(task||window.studyActive)return status('测试结束后可在「我的」查看汇总。');
        const n=Number(window.Experiment?.recordCount?.()||0);
        return '<section class="records44"><small>本机累计 · 按测试编号去重</small><h2>'+n+' 份测试记录</h2><p>下载 / 清闲易刻 / 清闲易刻测试汇总.xlsx</p>'+main('lastFiles','打开汇总文件夹')+'</section>'+
        section('<h2>合并其他手机的记录</h2><p>请参与者在测试结束时选「仅分享本次记录」。收到文件后，保存到这台手机，选择一个或多个 JSON 数据包。录像请按编号单独保管。</p>'+main('collect','选择文件并合并')+
        muted('也支持由 4.2 或 4.3 版直接导出的单人 XLSX。重复编号略过，原始文件保留。'))+
        section('<h2>更新汇总表</h2><p>重新生成会用已保留的记录覆盖自动汇总表。手工标注前请另存副本。如多人共用设备，请由主试保管文件。</p>'+btn('rebuild','重新导出全部记录'));
      }
      case 'inbox':
        return inbox(unread);
      case 'orderHistory':return orderHistory(unread);
      case 'profile':
        return profile();
      case 'account':
        return account();
      case 'settings':
        return settings();
      case 'recent': {
        const recent=(db.recent||[]).map(id=>all().find(p=>p.id===id)).filter(Boolean);
        return recent.length ? '<div class="m-even"><b>最近看过 '+recent.length+' 件</b>'+flat('clearRecent','清除足迹')+'</div>'+grid(recent)
          : section('<div class="x-empty-icon">'+icon('clock',28)+'</div><h2>还没有浏览记录</h2><p>打开过的商品会按时间出现在这里。</p>'+main('home','去逛集市'));
      }
      case 'favorites':
        return db.fav.length
          ? grid(all().filter((p) => db.fav.includes(p.id)))
          : `${status('点商品图上的星星，就能在这里找到它。')}${main('home', '去逛集市')}`;
      case 'inventory': case 'sold': case 'unshelved':
        return inventory();
      case 'fairListing':
        return fairListing(p);
      case 'graduation':
        return fair.page(all(),db);
      case 'publish':
      case 'edit':
        return editor();
      case 'preview':
        return preview();
      case 'published':
        return `${section(`<span class="m-check">${icon('check', 32)}</span><h1 class="m-center">商品已上架</h1>${p.event ? tag('已加入毕业集市', 'm-soft') : ''}<p class="m-center">商品已在本机的校园集市展示。</p>`)}${mini(p)}${main('inventory', '管理我的商品')}${btn('change:' + p.id, '修改这件商品')}${flat('home', '回到集市')}`;
      case 'why':
        return section(
          `<h2>参考区间 ¥22–28</h2><p>同校近 30 天内有 3 笔同教材、相近成色的模拟成交，价格分别为 ¥22、¥25、¥28。</p>${status('样本较少，估价不稳定。请结合版本、笔记和磨损情况自主定价。')}${btn('back', '返回编辑')}`,
        );
      case 'versions':
        return `${muted('重新生成前会保存当前版本。恢复后也可以再切回。')}${currentDraft().history.map((d, i) => section(`<h3>${esc(d.name)} · ${d.price ? '¥' + esc(d.price) : '未定价'}</h3><p>${esc(d.desc) || '尚未填写'}</p>${btn('restore:' + i, '恢复这一版')}`)).join('')}`;
      default:
        return home();
    }
  }
  function navigation(unread) {
    const p = get();
    if(page==='detail'&&p.own)return '<div class="m-dock">'+btn('inventory','管理商品')+(p.hidden?main('relist:'+p.id,'重新上架'):main('change:'+p.id,'编辑商品'))+'</div>';
    if(['detail','trust','chat'].includes(page)&&nc.blocked(db,p))return '<div class="m-dock">'+btn('report','举报')+main('unblock:'+p.id,'解除拉黑')+'</div>';
    if (page === 'detail' && !p.own) {
      const o = order();
      if (o && o.stage !== 'canceled')
        return `<div class="m-dock">${btn('chat', '联系摊主')}${main('order', '查看交接进度')}</div>`;
      return `<div class="m-dock">${flat('chat', icon('inbox', 18) + '联系')}${btn('pickup', '自取柜')}${main('meet', '约面交')}</div>`;
    }
    if (page === 'trust')
      return `<div class="m-dock">${btn('back', '返回上一页')}${order() && order().stage !== 'canceled' ? main('order', '查看交接进度') : main('meet', '约面交')}</div>`;
    if (page === 'meet' && !by('time')) return '';
    if (page === 'meet' || page === 'pickup')
      return `<div class="m-dock">${main('book', page === 'meet' ? (appointment?.ids?.length>1?'一起约面交 · '+appointment.ids.length+' 件':'发送面交预约') : (order()?.stage==='pending'&&order()?.mode==='自提'?'确认取件地点':'确认预约'))}</div>`;
    if (page === 'wish') return `<div class="m-dock">${main('saveWish',wishAction())}</div>`;
    const active =
      {
        safety:'profile',report:'profile',block:'profile',matches:'wishes',residence:'home',
        inventory: 'profile', sold:'profile', unshelved:'profile',
        account: 'profile',
        settings: 'profile',
        favorites: 'profile',
        edit: 'publish',
        preview: 'publish',
        published: 'publish',
        order: 'inbox', orderHistory: 'inbox',
        chat: 'inbox',
        review: 'inbox',
      }[page] || page;
    return `<nav class="m-nav" aria-label="主导航">${tabs.map((t, i) => btn(t, `<span>${icon(['store', 'ask', 'plus', 'inbox', 'user'][i], 23)}</span>${['集市', '帮我找', '发布', '消息', '我的'][i]}${t === 'inbox' && unread.total ? '<i class="m-dot" role="img" aria-label="'+unread.total+' 条未读"></i>' : ''}`, `${t === active ? 'm-now' : ''} ${i === 2 ? 'm-pub' : ''}`)).join('')}</nav>`;
  }
  function render() {
    window.marketMotion.finish();
    markRead();
    const unread=unreadState();
    watchExpiry(unread.until);
    const title = page==='wish'&&editingWish?'修改新货提醒':page==='fairListing'&&get().event?'管理毕业集市':titles[page];
    view.dataset.screen=page;
    document.title = page === 'home' ? appTitle : `${title} · ${appTitle}`;
    const head =
      page === 'home'
        ? `<header class="m-top"><span class="m-brand">${icon('store', 23)}</span><span class="m-word">清闲易刻</span>${btn('residence',icon('pin',13)+'<span>'+esc(nc.short[nc.places.indexOf(db.profile.residence)]||'居住区')+'</span>','nc-loc','aria-label="更改我的居住区"')}<span class="m-push"></span>${studyLink()}</header>`
        : page === 'search' ? searchHeader()
        : `<header class="m-header">${btn('back', icon('back', 23), 'm-round', 'aria-label="返回"')}<h1>${title}</h1>${page==='inbox'&&unread.total?flat('readAll','全部已读'):''}${page === 'detail' && !get().own ? favorite(get()) : ''}${page === 'profile' ? btn('settings', icon('tune'), 'm-round', 'aria-label="设置"') : ''}${page === 'publish' && db.draft.name ? flat('clearDraft', '清空草稿') : ''}${page==='residence'?flat('back','完成'):page==='graduation'?btn('inventory','参加集市','x-fair-enter'):page==='fairListing'?'':btn('search', icon('search', 22), 'm-round', 'aria-label="搜索"')}</header>`;
    root.dataset.screen=page;
    view.innerHTML =
      head + `<main class="m-stack"><div id="mk-error" role="alert" hidden></div>${screen(unread)}</main>`;
    dock.innerHTML = navigation(unread);
    observePickups();
    window.marketFeed.bind();
    syncFilterAction();
  }
  // Keep one error next to the first invalid control. Unrelated edits leave it alone.
  function clearFieldError(changed){
    const note=by('error');
    if(!note || note.hidden)return;
    if(changed && (!note.dataset.clearOn || !changed.closest(note.dataset.clearOn)))return;
    for(const control of view.querySelectorAll('[aria-describedby="mk-error"]')){
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-describedby');
    }
    note.hidden=true;
    note.textContent='';
  }
  window.marketClearError=clearFieldError;
  function warn(text,selector){
    clearFieldError();
    const note=by('error');
    const field=selector && view.querySelector(selector);
    // Side-by-side inputs need a full-width line below the pair.
    const anchor=field?.closest('.m-both,.x-composer') || field?.closest('label') || field;
    if(anchor)anchor.after(note);
    else view.querySelector('main').append(note);
    note.className='m-warn';
    note.dataset.clearOn=({
      '#mk-fair-price':'#mk-fair-price,#mk-price,#mk-fair-show,#mk-event',
      '#mk-fair-day':'#mk-fair-day,#mk-event',
      '#mk-time':'#mk-time,#mk-day',
      '.st-choice-list':'#mk-point'
    })[selector] || selector || '';
    note.hidden=false;
    note.textContent=text;
    if(field){
      field.setAttribute('aria-describedby',note.id);
      if(!field.matches('button'))field.setAttribute('aria-invalid','true');
    }
    // Read geometry after the custom time picker and the study header are in place.
    requestAnimationFrame(()=>{
      if(!note.isConnected || note.hidden || note.textContent!==text || !note.getClientRects().length)return;
      const control=field?.hidden?field.parentElement.querySelector('.q-choose'):field;
      if(control && control!==field){
        control.setAttribute('aria-invalid','true');
        control.setAttribute('aria-describedby',note.id);
      }
      const top=Math.max(0,document.getElementById('qBar')?.getBoundingClientRect().bottom||0,
        view.querySelector('.m-header')?.getBoundingClientRect().bottom||0)+12;
      const bottom=Math.min(window.visualViewport?.height||innerHeight,
        dock.firstElementChild?.getBoundingClientRect().top||innerHeight)-12;
      const rect=note.getBoundingClientRect();
      const context=control?.closest('.m-field')||control;
      const start=Math.max(context?.getBoundingClientRect().top??rect.top,rect.bottom-(bottom-top));
      const delta=start<top?start-top:rect.bottom>bottom?rect.bottom-bottom:0;
      if(delta)window.scrollBy({top:delta,behavior:window.marketMotion.scrollBehavior()});
    });
    track('表单纠错',text);
  }

  function rememberUndo(fields) {
    const copy=Object.fromEntries(fields.map(key=>[key,structuredClone(db[key])]));
    undoAction=()=>{Object.assign(db,copy);scheduleArrival()};
  }
  function activate(action) {
    const [a, id] = action.split(/:(.*)/),
      p = get(),
      d = currentDraft();
    const prohibit=()=>nc.blocked(db,p);
    if(task===5&&db.publishFailed&&!db.publishRecovered&&page==='preview'&&['back','confirmPublish'].includes(a))beginRecovery('发布中断',a==='back'?'返回草稿':'点击重新发布');
    if(['meet','pickup','book','send','phraseChat'].includes(a)&&prohibit())return toast('已拉黑该摊主，解除后才能联系。');
    if(['meet','pickup','cancel','doCancel','book'].includes(a)&&locked(order()))return showCurrentOrder();
    switch (a) {
      case 'resetDemo':
        if (page==='profile' && !task && !window.studyActive) by('reset-demo').showModal();
        return;
      case 'cancelReset':
        return by('reset-demo').close();
      case 'confirmReset':
        if (!by('reset-demo').open || page!=='profile')return;
        by('reset-demo').close();
        if (task || window.studyActive)return;
        return toast(window.marketResetDemo()?'演示已重置':'重置失败，请检查本机存储空间。');
      case 'readAll':
        markRead(true);
        render();
        return toast('已全部标为已读');
      case 'inbox':
        inboxTab=null;
        return go('inbox');
      case 'inboxAt':
        selectInboxTab(id);
        track('消息分区',id);return;
      case 'reside':{
        const place=nc.places[Number(id)];
        if(!place||place===db.profile.residence)return;
        db.profile.residence=place;
        save();
        track('更改居住区',place);
        nc.updatePlace(view,place);
        scan();
        return;
      }
      case 'browse':{
        const message=browse.act(id,filter);
        const category=id.startsWith('go/');
        applyFilters(!category);
        if(category)window.marketFeed.firstResults(true);
        track('层级筛选',message);return;
      }
      case 'fair': {
        const stall = db.fairFilters?.focus;
        const dest=fair.act(id,db);
        track('毕业集市',id);
        if(dest===false)return;
        if(dest==='graduation')return go('graduation');
        showStall(stall);
        if(!stall && id.startsWith('change:'))window.marketFeed.firstResults();
        return;
      }
      case 'blockNow':
      case 'fileReport':{
        if(a==='fileReport'){
          const choice=view.querySelector('[name=ncReason]:checked');
          if(!choice)return warn('请选择举报原因。','.nc-reasons');
          const r={id:'SX'+key().slice(-6).toUpperCase(),seller:p.seller,name:p.name,pid,when:Date.now(),reason:nc.reasons[Number(choice.value)],note:document.getElementById('nc-note').value.trim(),state:'已登记 · 模拟'};
          db.reports.unshift(r);
          track('提交举报',pid+'｜'+r.reason);
        }
        if(!prohibit()&&(a==='blockNow'||document.getElementById('nc-do').checked)){
          db.blocked.unshift({seller:p.seller,pid,label:p.name,when:Date.now()});
          track('拉黑摊主',pid+'｜'+p.seller);
        }
        save();go('safety',pid,true);return toast(a==='fileReport'?'举报已登记 · 仅本机模拟':'已拉黑，可在黑名单中解除');
      }
      case 'unblock':case 'free':{
        const index=a==='free'?Number(id):db.blocked.findIndex(b=>b.seller===get(id).seller);
        if(index>=0)db.blocked.splice(index,1);
        track('解除拉黑',id);save();render();return toast('已恢复联系');
      }
      case 'retract':{
        const record=db.reports.find(r=>r.id===id);
        if(record)record.state='已撤回';
        save();track('撤回举报',id);render();return;
      }
      case 'matches':{
        const w=db.wishes.find(w=>w.id===id);
        if(!w)return go('wishes');
        go('matches',id);
        track('查看匹配',w.name+'｜'+all().filter(p=>matches(w,p)).length);
        return;
      }
      case 'home':
        filter = freshFilter();
        return go('home');
      case 'search':
        {const origin={...filter};
        filter = page==='home'?{...filter,path:[...(filter.path||[])]}:freshFilter();
        go('search');
        if(stack.length)stack.at(-1).filter=origin;}
        return by('query').focus();
      case 'back':
        return window.marketBack();
      case 'inventory':case 'sold':case 'unshelved':
        return go(a,pid,['inventory','sold','unshelved'].includes(page));
      case 'collect': if(!task)return window.Experiment?.importRecords?.();return;
      case 'rebuild': if(!task)return window.Experiment?.rebuild?.();return;
      case 'lastFiles': if(!task)return window.Experiment?.openFolder();return;
      case 'moreHits': {
        const w=db.wishes.find(w=>w.id===id);
        if(!w)return;
        filter={...freshFilter(),q:w.name,max:w.max,dist:w.dist,cat:w.cat||'全部',grade:!!w.grade};
        go('search');
        return;
      }
      case 'topFilters':
        setFiltersFolded(view.querySelector('.x-adjust').getAttribute('aria-expanded')==='true');
        return;
      case 'viewResults':
        setFiltersFolded(true);
        view.querySelector('.x-adjust').focus({preventScroll:true});
        return;
      case 'relax':
      case 'loosen':
        filter=withoutFilter(id);
        if (a==='relax' && page==='search') filter.folded=true;
        applyFilters();
        if (page==='search' && a==='relax') window.scrollTo({top:0,behavior:window.marketMotion.scrollBehavior()});
        return;
      case 'clearRecent':
        db.recent=[]; save(); render(); return;
      case 'clearHistory':
        db.history=[]; save();
        window.marketMotion.refresh(() => { view.querySelector('.x-suggestions').outerHTML=chips(); });
        return;
      case 'query': {
        const suggestions=db.history?.length ? db.history : ['耳机','自行车','计算器','台灯','保温杯'];
        by('query').value=suggestions[Number(id)] || '';
        return activate('submitQuery');
      }
      case 'submitQuery': {
        if(invalidSearchPrice())return;
        readQuery();
        rememberSearch();
        by('query').value=filter.q;
        delete filter.rawQuery;
        setFiltersFolded(true);
        track('提交检索',filter.q+' · '+results().length+' 件');
        return;
      }
      case 'undo':
        if (undoAction) { const restore=undoAction; undoAction=null; restore(); save(); render(); track('撤销','已恢复'); }
        return;
      case 'grade':
        filter.grade=!filter.grade;
        applyFilters();return;
      case 'more': {
        const current=window.scrollY;
        limit+=20;
        render();
        window.scrollTo(0,current);
        return;
      }
      case 'cat':
        filter.cat = id;filter.path=[];
        applyFilters();
        track('切换分类', id);
        return;
      case 'sort':
        filter.sort = id;
        applyFilters();
        track('商品排序', id);
        return;
      case 'resetFilter':
        filter = freshFilter();
        applyFilters();
        if (page === 'search') window.scrollTo({top:0,behavior:window.marketMotion.scrollBehavior()});
        return;
      case 'favorite': {
        const on = db.fav.includes(id);
        db.fav = on ? db.fav.filter((k) => k !== id) : [...db.fav, id];
        save();
        const name=get(id).name;
        // Keep the grid and its scroll position intact unless a tile was removed.
        if(page==='favorites')render();
        else for(const button of view.querySelectorAll('[data-mk="favorite:'+CSS.escape(id)+'"]')){
          button.classList.toggle('m-faved',!on);
          button.setAttribute('aria-pressed',String(!on));
          button.setAttribute('aria-label',(on?'收藏':'取消收藏')+name);
          const star=button.querySelector('svg');
          star.setAttribute('fill',on?'none':'currentColor');
          if(!on && window.marketMotion.scrollBehavior()==='smooth')
            star.animate([{transform:'scale(.9)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:185,easing:'ease-out'});
        }
        track('收藏', `${name} · ${on ? '取消' : '加入'}`);
        return toast(on ? '已取消收藏' : '已收藏');
      }
      case 'detail': {
        const item=get(id);
        const viaSearch=page==='search' && !!norm(filter.q);
        if(id==='single')foundSingle=page==='matches'&&db.wishes.some(w=>w.id===pid&&w.max===35&&w.notify&&!w.paused&&w.until>Date.now()&&w.seen.includes('single')&&norm(w.name).includes('羽毛球拍'));
        if (!viaSearch && page!=='matches' && concealed(item)) {
          filter=freshFilter();
          if(id==='single')filter.max=35;
          go('search');
          track('到货检索','等待输入关键词');
          return;
        }
        if (viaSearch) {
          rememberSearch();
          if(id==='book')foundBook=true;
          track('搜索选品',filter.q+' · '+item.name);
        }
        track('打开商品',id+'｜'+page+'｜'+item.name);
        for (const n of db.notices) if (n.id === id) n.read = true;
        db.recent=[id,...(db.recent||[]).filter(k=>k!==id)].slice(0,40);
        save();
        go(a, id);
        checkMatch();
        return;
      }
      case 'trust':
        if (pid === 'book') db.seenTrust = true;
        db.readTrust??={};db.readTrust[pid]=true;
        go('trust');
        track('查阅信誉',pid+'｜'+p.seller);
        verifyTask1();
        return;
      case 'revisitStall':
        fair.act('focus:'+fair.codeOf(p),db);
        return go('graduation');
      case 'addFromStall':{
        const ids=appointment.ids||[pid],err=bundleError(ids);
        if(err)return toast(err);
        fair.act('visit:'+fair.codeOf(p)+':'+pid,db,ids);
        return go('graduation');
      }
      case 'bundle':{
        const ids=id.split(','),err=bundleError(ids);
        if(err)return toast(err);
        const first=get(ids[0]),source=stack.at(-1);
        const resume=source?.page==='meet'&&fair.codeOf(get(source.pid))===fair.codeOf(first)&&get(source.pid).seller===first.seller;
        const previous=resume?appointment:bookingDrafts[first.id]?.meet;
        if(resume){
          stack.pop();
          fair.returnToSource(db);
        }
        appointment={ids,point:previous?.point??first.place,day:previous?.day||'今天',time:previous?.time??'18:30'};
        const slots=meetingSlots();
        const slot=slots?.options.find(s=>s.label===appointment.day);
        const conflict=previous&&slots?.options.length&&(!slot||!inSlot(slot,appointment.time));
        if(conflict)appointment.time='';
        delete bookingDrafts[first.id];
        go('meet',first.id,resume);
        if(conflict)warn('原时间不在可约时段内。最早撤摊时间是 6 月 '+slots.end+' 日 21:00，请重新选时间。','#mk-time');
        return;
      }
      case 'order':{
        const k=id||pid,t=db.orders[k];
        return go('order',t?.ids?.[0]||k);
      }
      case 'meet':
      case 'pickup': {
        const prev = order();
        if(task===4&&db.changeAsked&&pid==='sport-7-2')beginRecovery('面交改期','重新打开预约');
        if(a==='pickup'&&prev?.ids&&prev.stage!=='canceled')return go('order',prev.ids[0]);
        const sameMode=prev && prev.stage!=='canceled' && prev.mode===(a==='meet'?'面交':'自提');
        const forms=bookingDrafts[pid]??={};
        const point =
          a === 'pickup' ? ''
            : pid === 'book'
              ? '第一食堂南门'
              : p.place;
        appointment=forms[a]??={point,day:'今天',time:'18:30',...(sameMode?prev:{})};
        // Toggling back is a return, not another level in the back stack.
        if(['meet','pickup'].includes(page)&&stack.at(-1)?.page===a&&stack.at(-1).pid===pid)
          return window.marketBack();
        return go(a);
      }
      case 'time':
        appointment.time = id;
        appointment.timeChosen = true;
        render();
        track('选择面交时间', id);
        return;
      case 'similar':
        filter={...freshFilter(),cat:p.cat};
        return go('search');
      case 'zoomImage': {
        const photoButton=view.querySelector('.x-zoom');
        const expanded=photoButton.classList.toggle('x-magnified');
        photoButton.setAttribute('aria-pressed',expanded);
        const box=photoButton.parentElement;
        box.scrollTo((box.scrollWidth-box.clientWidth)/2,(box.scrollHeight-box.clientHeight)/2);
        return;
      }
      case 'phraseChat':
      case 'send': {
        const text = a==='phraseChat'?id:val('msg');
        if (!text) return warn('请先输入消息。','#mk-msg');
        const records = (db.messages[pid] ??= []);
        records.push({ mine: true, text, at:Date.now() });
        if (!save()) { records.pop(); return; }
        if (a==='send') chatDrafts.delete(pid);
        render();
        window.scrollTo(0, document.body.scrollHeight);
        const threadId = pid;
        track('发出消息', p.name);
        later(() => {
          if(nc.blocked(db,p))return;
          const reply=/验货|验一下|检查|试一试|试用|看看实物/.test(text)
            ? '可以，面交时你先检查，确定没问题再出示交接码。'
            : /价|便宜|优惠/.test(text)?'暂时按标价出哦。'
            : /寄存|柜|自提/.test(text)?'可以放在自取柜。预约时选好柜子，记得看开放时间。'
            : '收到啦，方便的话可以在预约里选时间和地点。';
          const viewing=page==='chat' && pid===threadId;
          records.push({mine:false,text:reply,at:Date.now(),read:viewing&&!document.hidden});
          save();
          if(page==='inbox')render();
          else if(!viewing)refreshBadges();
          if (viewing) {
            const dialog=view.querySelector('.x-dialog');
            dialog.querySelector('.x-typing')?.remove();
            dialog.insertAdjacentHTML('beforeend','<div class="m-bubble">'+esc(reply)+'</div>');
            if(document.activeElement!==by('msg'))window.scrollTo(0, document.body.scrollHeight);
          }
        }, 1000);
        return;
      }
      case 'book':
        return sendOrder();
      case 'doCancel':
        if (order()&&['ready','pending','change'].includes(order().stage)) {
          const prev=order();
          if(prev.ids){
            for(const id of prev.ids)delete db.orders[id];
            db.orders[pid]={...prev,stage:'canceled'};
          }else prev.stage='canceled';
          save();
          track('取消预约', p.name);
          delete bookingDrafts[pid];
          stack = [];
          go('order', pid, true);
        }
        return;
      case 'checkCode':
        if (val('code') !== '4268') return warn('交接码不对，请和买家核对。','#mk-code');
      case 'complete':
        if (order()?.stage === 'ready') {
          if(order().mode==='自提'){
            const door=view.querySelector('.st-assigned[aria-expanded="true"]');
            if(!door||!stored(order())||!window.campusStation.canAccess(order().point)){
              window.campusStation.refreshTicket();
              return;
            }
          }
          setTicket(pid,order(),{stage:'done',completedAt:Date.now()});
          save();
          track('交接完成', p.name + ' · ' + order().mode);
          stack = [];
          go('order', pid, true);
        }
        return;
      case 'review':
        review = { score: 5, truth: '相符', text: '' };
        return go('review');
      case 'score':
        review = { score: Number(id), truth: val('truth'), text: val('review') };
        render();
        return;
      case 'saveReview':
        for(const id of order()?.ids||[pid])db.reviews[id] = { ...review, truth: val('truth'), text: val('review') };
        save();
        go('order', pid, true);
        toast('评价已保存');
        return;
      case 'keyword':
        by('keyword').value = id;
        clearFieldError(by('keyword'));
        wishForm.name = id;
        refreshWish();
        track('选择求购关键词', id);
        return;
      case 'phrase': {
        const area = by('description');
        if (!area.value.includes(id))
          area.value =
            area.value.trim() +
            (area.value.trim() && !/[。！？]$/.test(area.value.trim()) ? '，' : '') +
            id +
            '。';
        saveFields();
        clearFieldError(area);
        track('添加商品描述', id);
        return;
      }
      case 'newWish':
        return newWish();
      case 'clearExtras':
        wishForm.grade=false;wishForm.cat='全部';wishForm.path=[];render();return;
      case 'filterWish':
        return newWish({ name: filter.q, max: filter.strict?(Number(filter.max)-.01).toFixed(2):filter.max, dist: filter.dist,cat:filter.cat,grade:filter.grade,path:filter.path||[] });
      case 'editWish':
        return newWish(db.wishes.find((w) => w.id === id));
      case 'pauseWish': {
        const w = db.wishes.find((w) => w.id === id);
        w.paused = !w.paused;
        if (w.paused) for (const n of db.notices) if(n.wid===id)n.read=true;
        save();
        render();
        scan();
        track('提醒状态',w.name+'｜'+(w.paused?'暂停':'开启'));
        scheduleArrival();
        return;
      }
      case 'removeWish':
        rememberUndo(['wishes','notices']);
        db.wishes = db.wishes.filter((w) => w.id !== id);
        db.notices = db.notices.filter((n) => n.wid !== id);
        save();
        render();
        track('提醒状态','删除提醒');
        return toast('搜索条件已删除 · 撤销','undo');
      case 'saveWish':
        return saveWish();
      case 'sampleData':
        Object.assign(d,{media:'text-48',img:null,photo:null,name:'数据结构 C 语言版',cat:'教材',grade:'八成新'});
        save();track('选择示例图',d.name);render();return;
      case 'sample':
        Object.assign(d, {
          img: 5,media:null,
          photo: null,
          name: '高等数学 第七版下册',
          cat: '教材',
          grade: '八成新',
        });
        save();
        track('选择示例图', d.name);
        render();
        return;
      case 'clearPhoto':
        d.img = null;
        d.photo = null;
        d.media = null;
        save();
        render();
        return;
      case 'saveFair':
        return saveFair();
      case 'clearDraft':
        rememberUndo(['draft']);
        db.draft = blankDraft();
        save();
        render();
        toast('草稿已清空 · 撤销','undo');
        return;
      case 'generate':
        return generate();
      case 'saveDraft':
        if (!saveFields()) return;
        track('保存草稿', d.name);
        return toast('草稿已保存');
      case 'preview': {
        saveFields();
        const msg = validDraft(d, true);
        if (msg) return warn(msg.message,msg.target);
        return go('preview');
      }
      case 'restore': {
        const version = d.history.splice(Number(id), 1)[0];
        if (!version) return;
        d.history.unshift(draftVersion(d));
        Object.assign(d, version);
        save();
        track('恢复草稿', d.name);
        window.marketBack();
        toast('已恢复所选版本');
        return;
      }
      case 'confirmPublish':
        return publish();
      case 'change':
        db.edits[id] ??= structuredClone(get(id));
        return go('edit', id);
      case 'relist': {
        const entry=db.listings.find(p=>p.id===id);
        if(!entry)return;
        entry.hidden=false;
        save(); go('inventory',pid,true);
        toast('已重新上架');
        return;
      }
      case 'withdraw':
        rememberUndo(['listings']);
        db.listings = db.listings.map(x => x.id===id ? {...x,hidden:true} : x);
        save();
        render();
        toast('商品已下架 · 撤销','undo');
        return;
      case 'saveProfile':
        if (!val('nickname'))return warn('请填写昵称。','#mk-nickname');
        if (!val('stall'))return warn('请填写摊位名称。','#mk-stall');
        Object.assign(db.profile, {
          name: val('nickname'),
          stall: val('stall'),
          residence: val('residence'),
          bio: val('bio'),
        });
        save();
        go('profile');
        toast('资料已保存');
        return;
      case 'saveSettings':
        Object.assign(db.profile, {
          alerts: by('alerts').checked,
          display: by('display').checked,
          visible: by('visible').checked,
        });
        if (!db.profile.alerts) for(const n of db.notices)n.read=true;
        save();
        go('profile');
        toast('设置已保存');
        scan();
        return;
      default:
        if (titles[a]) go(a, id || pid);
    }
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mk]');
    if (!b || !root.contains(b)) return;
    const action = b.dataset.mk;
    clearToast();
    track('功能操作',action);
    activate(action);
  });
  root.addEventListener('input', (e) => {
    clearFieldError(e.target);
    if(e.target.id==='br-max')browse.editBudget(filter,e.target);
    if(page==='fairListing'){
      fair.readEditor();
      view.querySelector('[data-mk=saveFair]').textContent=by('event').checked?(get().event?'保存修改':'确认参加'):'退出毕业集市';
    }
    if (page==='chat' && e.target.id==='mk-msg') {
      const text=e.target.value;
      if (text.trim()) chatDrafts.set(pid,{text,at:Date.now()});
      else chatDrafts.delete(pid);
    }
    if (page === 'publish' || page === 'edit') saveFields();
    if (page === 'wish') {
      Object.assign(wishForm, {name:val('keyword'),max:val('budget'),dist:Number(val('range')),
        days:Number(val('days')),notify:by('notify').checked});
      refreshWish();
    }
    if (page === 'search' && !e.isComposing) readFilters(e.target);
    if (page === 'meet' || page === 'pickup') {
      appointment.point = val('point');
      appointment.time = val('time');
      if(e.target.id==='mk-time')appointment.timeChosen=true;
      appointment.day = val('day');
      if (page==='meet' && e.target.id==='mk-day' && meetingSlots()) return render();
      for (const button of view.querySelectorAll('[data-mk^="time:"]'))
        button.classList.toggle('m-picked', button.dataset.mk === 'time:' + appointment.time);
    }
  });
  function readQuery() {
    const raw=val('query');
    if (raw===(filter.rawQuery ?? filter.q)) return false;
    const {words,cap,strict}=fair.parseBudget(raw);
    // Leave the text and caret alone until submit. A manually entered cap wins.
    if (!filter.max || filter.autoPrice) {
      filter.max=cap?String(cap):'';
      filter.autoPrice=!!cap;
      filter.strict=strict;
      by('max').value=filter.max;
      clearFieldError(by('max'));
    }
    filter.q=words;
    filter.rawQuery=cap?raw:undefined;
    return true;
  }
  function invalidSearchPrice(){
    const input=by('max');
    if(!input||(!input.validity.badInput&&(!input.value||fair.amount(input.value))))return false;
    warn('最高价应为 0.01 至 999999 元，最多两位小数。','#mk-max');
    return true;
  }
  function readFilters(input) {
    if (input.id==='mk-query') {
      if (!readQuery()) return;
      // A new keyword in the pinned search box starts at the first match.
      if (scrollY>0) window.scrollTo(0,0);
    }
    if (input.id==='mk-max') {
      if(invalidSearchPrice())return;
      Object.assign(filter,{max:val('max'),autoPrice:false,strict:false,rawQuery:undefined});
      by('query').value=filter.q;
    }
    if (input.id==='mk-dist') filter.dist=Number(val('dist'));
    updateResults(input.id !== 'mk-dist');
  }
  root.addEventListener('compositionend', e => {
    if (page === 'search' && e.target.id === 'mk-query') readFilters(e.target);
  });
  root.addEventListener('change', async (e) => {
    const target = e.target;
    if (target.hasAttribute('data-inspect')) {
      db.checks ??= {};
      db.checks[pid]=[...view.querySelectorAll('[data-inspect]:checked')].map(c=>Number(c.dataset.inspect));
      document.getElementById('x-checks').textContent=db.checks[pid].length+' / 3';
      track('验货清单',get().name+' · '+db.checks[pid].length+' 项');
      save();
    }
    if (page === 'search' && ['mk-query', 'mk-max', 'mk-dist'].includes(target.id))
      track(
        '生效筛选',
        `${filter.q} · ¥${filter.max || '不限'} · ${filter.dist}米 · ${results().length}件`,
      );
    if (target.id !== 'mk-upload' || task || window.studyActive) return;
    const file = target.files?.[0];
    if (!file) return;
    const draft = currentDraft();
    try {
      const image = await createImageBitmap(file),
        canvas = document.createElement('canvas');
      const scale = Math.min(1, 800 / Math.max(image.width, image.height));
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      if (draft !== (draft.id ? db.edits[draft.id] : db.draft) || task) return;
      draft.img = null;
      draft.photo = canvas.toDataURL('image/jpeg', 0.82);
      save();
      if (['publish','edit'].includes(page) && draft === currentDraft()) render();
    } catch {
      if(['publish','edit'].includes(page) && draft===currentDraft() && !task)
        warn('图片无法读取，请换一张图片或使用示例图。','.m-upload');
    }
  });
  root.addEventListener('keydown', (e) => {
    if(e.target.matches('.mi-tab')){
      const i=inboxTabs.findIndex(([id])=>id===inboxTab),n=inboxTabs.length;
      const next={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
      if(next!=null){
        e.preventDefault();
        const tab=view.querySelectorAll('.mi-tab')[next];
        tab.click();tab.focus({preventScroll:true});
      }
      return;
    }
    if (e.key !== 'Enter') return;
    if (e.target.id === 'mk-msg' && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      activate('send');
    }
    if (e.target.id === 'mk-query' && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      activate('submitQuery');
    }
  });
  function resumeMarket() {
    for (const [id, o] of tickets())
      if (o.stage === 'pending') scheduleTrade(id,o);
    scan();
    scheduleArrival();
  }
  window.archiveChanged=()=>{if(!task&&page==='records')render()};
  prepareAlerts();
  render();
  resumeMarket();
})();
