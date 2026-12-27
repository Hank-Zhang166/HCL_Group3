(() => {
  'use strict';
  // One clock powers the fair, stalls, listings, and the seller's editor.
  // June is a local scenario. A new practice or study round starts at the same point.
  const HOUR = 3600000, DAY = 24 * HOUR;
  const opening = 28 * DAY + 15 * HOUR;
  const close = day => Number(day) * DAY + 21 * HOUR;
  let started = Date.now(), pulse = 0;
  const now = () => opening + Math.max(0, Date.now() - started);
  const today = () => Math.floor(now() / DAY);
  const pad = n => String(n).padStart(2,'0');
  const esc = x => String(x ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const yuan = x => Number(Number(x).toFixed(2)).toString();
  const names = ['全部','宿舍','教材','数码','运动','出行'];
  const glyph = (name,size=16) => {
    const lines = {
      search:'M17.5 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5L21 21',
      plus:'M5 12h14M12 5v14',
      check:'m4 12 5 5 11-11',
      alarm:'M5 4 2 7m17-3 3 3M12 8v5l3 2M6 21l1-2m11 2-1-2M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
      cut:'M4 4h8l9 9-8 8-9-9Zm4 4h.1',
      sort:'M7 4v16m-4-4 4 4 4-4M17 20V4m-4 4 4-4 4 4',
      back:'M15 5l-7 7 7 7',
      next:'M9 5l7 7-7 7',
      close:'m6 6 12 12M6 18 18 6',
      pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
      settings:'M3 7h6m5 0h7M3 17h11m5 0h2M14 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM19 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
      shop:'M4 12v8h16v-8M9 20v-5h6v5M5 4h14l3 6a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2Z',
      goods:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
      down:'M5 9l7 7 7-7',
    };
    return '<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="'+lines[name]+'"/></svg>';
  };
  const shops = [
    // Booth, student, display name, last day, items, activity prices, location, distance.
    ['A01','栀夏','栀夏的宿舍',28,'dorm', [0,10,18,14,12],[29,26,19,25,12],'紫荆公寓',180],
    ['A02','一棉','木色书桌',29,'dorm',[6,24,22,2],[43,38,19,21],'紫荆公寓',180],
    ['A03','杏仁','搬家小铺',30,'dorm',[20,4,8,16],[22,24,18,15],'紫荆公寓',180],
    ['B01','听澜','工科书房',28,'text',[11,19,27,35],[13,10,8,28],'六教南门',460],
    ['B02','棠舟','纸上花园',29,'text',[43,51,59,67],[23,16,18,12],'六教南门',460],
    ['B03','叶茶','期末旧书摊',30,'text',[75,83,91],[12,26,24],'六教南门',460],
    ['C01','九川','光影实验室',28,'tech',[19,7,9,23],[168,488,39,108],'大礼堂',950],
    ['C02','云笺','数码小站',30,'tech',[1,11,13,15],[40,228,49,348],'大礼堂',950],
    ['C03','栗子','随行数码',29,'tech',[3,5,17,21],[48,149,64,27],'大礼堂',950],
    ['D01','雨桥','社团器材间',28,'sport',[2,4,8,0],[39,34,16,45],'紫荆操场',650],
    ['D02','南山','运动补给站',29,'sport',[6,10,12,14],[98,140,79,58],'紫荆操场',650],
    ['D03','逸风','周末训练营',30,'sport',[20,22,24,16],[27,80,46,38],'紫荆操场',650],
    ['E01','茶芒','骑行角',28,'travel',[13,15,19,5],[24,32,33,36],'东南门',1500],
    ['E02','冬野','远行清单',29,'travel',[1,11,17,3],[62,30,24,20],'东南门',1500],
    ['E03','鹿鸣','户外同好会',30,'travel',[7,9,21,23],[1120,699,48,40],'东南门',1500],
  ];
  const zone = {A:'宿舍生活',B:'教材教辅',C:'数码电器',D:'运动装备',E:'出行户外',F:'精选散摊',M:'我的摊位'};
  const extras = {lamp:'F01',bike:'F02',clock:'F03','text-3':'F04','sport-18-3':'F05'};
  // Preserve prices and owners on original scenarios. The book and the delayed arrival
  // are intentionally absent; both have their own discovery tasks.
  const eligible = p => !!p?.event && !['book','single'].includes(p.id);
  const codeOf = p => p.own ? 'M01' : p.fairCode || extras[p.id] || 'F06';
  const dayOf = p => [28,29,30].includes(Number(p.fairDay)) ? Number(p.fairDay) : 30;
  const live = p => eligible(p) && now() < close(dayOf(p));
  const saving = p => p.fairWas>0 && Number(p.fairWas)>Number(p.price) ? Number((p.fairWas-p.price).toFixed(2)) : 0;
  const stallName = (p,db) => p.own ? db?.profile?.stall || '我的摊位' : p.fairTitle || p.seller+'的摊位';
  const when = day => (day===today()?'今天 ':day===today()+1?'明天 ':'')+'6.'+day+' 21:00';
  const clock = day => {
    const seconds=Math.max(0,Math.ceil((close(day)-now())/1000));
    return pad(Math.floor(seconds/3600))+':'+pad(Math.floor(seconds/60)%60)+':'+pad(seconds%60);
  };
  const localTime = () => '模拟 6.'+today()+' '+pad(Math.floor(now()/HOUR)%24)+':'+pad(Math.floor(now()/60000)%60);
  const countdown = day => '<time data-fair-end="'+day+'">'+clock(day)+'</time>';
  function tick() {
    const times=document.querySelectorAll('[data-fair-end],[data-fair-now]');
    if(!times.length){clearInterval(pulse);pulse=0;return;}
    for(const el of times) {
      const day=el.dataset.fairEnd;
      const text=!day?localTime():now()>=close(day)?'已撤摊':clock(day);
      if(el.textContent!==text)el.textContent=text;
      if(day&&now()>=close(day)&&document.querySelector('.gf-main')&&!document.querySelector('.gf-main').dataset.expired){
        document.querySelector('.gf-main').dataset.expired='1';
        document.querySelector('[data-mk="fair:refresh"]')?.click();
        break;
      }
    }
  }
  function startTicker(){if(!pulse)pulse=setInterval(tick,1000)}
  let favorite;
  function init(sample, renderFavorite) {
    favorite=renderFavorite;
    const products=new Map(sample.filter(Boolean).map(p=>[p.id,p]));
    shops.forEach(([booth,seller,title,day,group,idx,prices,place,dist],number)=>{
      const n=13+(number*11)%22;
      idx.forEach((index,i)=>{
        const p=products.get(group+'-'+index+(group==='text'?'':'-3'));
        if(!p)return;
        Object.assign(p,{event:true,seller,place,dist,fairDay:day,fairCode:booth,fairTitle:title,
          fairWas:p.fairWas||p.price,price:prices[i],n,sold:n+2+number%4,same:n-number%3,
          rating:[4.9,4.8,4.7,5][number%4]});
      });
    });
  }
  let guideOpen=false;
  document.addEventListener('toggle',ev=>{
    if(ev.target.matches('.gf-info') && ev.target.isConnected)guideOpen=ev.target.open;
  },true);
  function reset() {
    guideOpen=false;
    started=Date.now();
    clearInterval(pulse);pulse=0;
  }
  const baseFilters=()=>({query:'',category:'全部',cap:0,strict:false,end:0,onlyDeals:false,order:0,panel:false});
  const stateFor=db=>db.fairFilters?.v===43?db.fairFilters:
    (db.fairFilters={...baseFilters(),v:43,view:'stalls',focus:'',baskets:{},scroll:0});
  const minute=()=>Math.floor(now()/60000)%1440;
  // A single item and a whole basket share the same fair clock and closing time.
  function meetingSlots(items) {
    const days = items.filter(eligible).map(dayOf);
    if (!days.length) return null;
    const end = Math.min(...days);
    const current = Math.floor(now()/60000);
    const startDay = Math.floor(current/1440);
    const last = Math.floor(close(end)/60000)-1;
    const time = n => pad(Math.floor(n/60))+':'+pad(n%60);
    const options = [];
    for (const [offset,label] of ['今天','明天','后天'].entries()) {
      const date = startDay+offset;
      const min = Math.max(0,current+1-date*1440);
      const max = Math.min(1439,last-date*1440);
      if (min<=max) options.push({date,label,min:time(min),max:time(max)});
    }
    return {end,options};
  }
  const orderLabels=['综合排序','价格最低','优惠最多','即将撤摊','离我最近'];
  const selectBtn=(action,content,className='',active=null,aria='')=>
    '<button type="button" class="'+className+'" data-mk="fair:'+esc(action)+'"'+(active===null?'':' aria-pressed="'+!!active+'"')+(aria?' aria-label="'+esc(aria)+'"':'')+'>'+content+'</button>';
  const normal=text=>String(text).normalize('NFKC').toLowerCase().trim();
  // Require price language, so edition numbers and product models remain keywords.
  function parseBudget(text) {
    let cap, strict=false;
    const pattern=/(?:(不超过|预算(?:为|在)?|最高(?:价)?|至多|最多|不高于|低于|小于|不到|<=|≤|<)\s*¥?\s*(\d+(?:\.\d+)?)\s*(?:元|块钱|块)?\s*(?:以内|以下|内)?|¥?\s*(\d+(?:\.\d+)?)\s*(?:元|块钱|块)?\s*(?:以内|以下|内(?!存|置|核|页|胆)))\s*的?/g;
    const words=text.normalize('NFKC').replace(pattern,(match,pre,n,other)=>{
      if (!amount(n||other)) return match;
      cap=Number(n||other);
      strict=['低于','小于','不到','<'].includes(pre);
      return ' ';
    }).trim();
    return {words,cap,strict};
  }
  // Preview extracted filters while the IME is open. Only commit them on an
  // explicit action, so partially typed numbers never replace a prior budget.
  function parsed(state){
    const s={...state};
    const dated=normal(s.query)
      .replace(/(今天|今日|今晚|明天|明日|后天|6[月.\/-](?:28|29|30)日?)\s*(?:[早晚]上?|21[点时]|21:00)?\s*(?:撤摊|收摊|截止|结束)?/g,(_,when)=>{
        s.end=when.startsWith('6')?Number(when.match(/2[89]|30/)[0]):today()+(/明/.test(when)?1:when==='后天'?2:0);return ' ';
      });
    const {words,cap,strict}=parseBudget(dated);
    if(cap)Object.assign(s,{cap,strict});
    const q=words
      .replace(/(?:有)?(?:优惠|折扣|打折|降价|特价)(?:价)?/g,()=>{s.onlyDeals=true;return ' ';})
      .replace(/宿舍生活|教材教辅|数码电器|运动装备|出行户外|宿舍|教材|数码|运动|出行/g,cat=>{s.category=cat.slice(0,2);return ' ';})
      .replace(/毕业(?:季)?集市|帮我找|我想买|找一下|搜一下|我要买|同学|摊主|摊位号?|号摊|撤摊|收摊/g,' ')
      .replace(/([a-fm])\s*0?([1-9])(?:号)?/g,(_,zone,n)=>zone+'0'+n)
      .replace(/[，。、,;；！？!?\s的·]+/g,' ').trim();
    s.words=q;
    return s;
  }
  function commit(state){
    const {words,...filters}=parsed(state);
    Object.assign(state,filters,{query:words});
  }
  function qualifies(item,s,db){
    if(s.category!=='全部'&&item.cat!==s.category||s.cap&&(s.strict?item.price>=s.cap:item.price>s.cap)
      ||s.end&&dayOf(item)!==s.end||s.onlyDeals&&!saving(item))return false;
    if(!s.words)return true;
    const code=codeOf(item);
    const haystack=normal([item.name,item.keywords,item.seller,item.place,item.grade,code,zone[code[0]],stallName(item,db)].join(' '));
    const parts=item.name.split(/\s*·\s*/);
    const reversed=normal(parts.reverse().join(''));
    return s.words.split(' ').every(word=>haystack.includes(word)||reversed.includes(word)
      ||haystack.replace(/[\s·]/g,'').includes(word)||word===String(item.price)+'元');
  }
  const occupied=(db,p)=>db.orders?.[p.id]&&db.orders[p.id].stage!=='canceled';
  function clearSelection(db,code){
    const s=stateFor(db);
    delete s.baskets[code||s.focus];
  }
  function leaveStall(s){
    s.focus='';s.lead='';s.fromDetail=null;s.review=false;
    requestAnimationFrame(()=>window.scrollTo(0,s.scroll||0));
  }
  function back(db){
    const s=stateFor(db);
    if(s.review){s.review=false;return true;}
    if(s.focus){
      if(s.fromDetail){
        returnToSource(db);
        return false;
      }
      leaveStall(s);return true;
    }
    if(s.panel){s.panel=false;return true;}
    return false;
  }
  // The catalog passed by market.js already reflects residence and blocked sellers.
  let current=[];
  const eligiblePick=(p,s,db)=>p&&codeOf(p)===s.focus&&live(p)&&!p.own&&!occupied(db,p);
  function returnToSource(db){
    const s=stateFor(db),from=s.fromDetail;
    if(from)Object.assign(s,{focus:from.focus,lead:from.lead||'',fromDetail:from.previous,review:false});
  }
  function act(id,db,add=[]){
    const s=stateFor(db);
    const [op,val,lead]=id.split(':');
    const query=document.getElementById('gf-query');
    if(query){
      logQuery(query);
      s.query=query.value;
      if(op==='erase')s.query='';
      commit(s);
    }
    if(op==='query'||op==='erase'){
      requestAnimationFrame(()=>document.querySelector('.gf-search')?.scrollIntoView({block:'start',behavior:window.marketMotion.scrollBehavior()}));
    }
    if(op==='category')s.category=s.category===val?'全部':val;
    if(op==='today')s.end=s.end===today()?0:today();
    if(op==='day')s.end=s.end===Number(val)?0:Number(val);
    if(op==='deals')s.onlyDeals=!s.onlyDeals;
    if(op==='cap'){s.cap=s.cap?0:Number(val);s.strict=false;}
    if(op==='sort')s.order=Number(val);
    if(op==='options')s.panel=!s.panel;
    if(op==='clear')Object.assign(s,baseFilters(),{panel:s.panel});
    if(op==='change')Object.assign(s,{view:val,panel:false});
    if(op==='edit'){
      const input=document.getElementById('gf-max');
      if(input.validity.badInput||input.value!==''&&!amount(input.value)){
        input.setAttribute('aria-invalid','true');
        input.setAttribute('aria-describedby','gf-error');
        input.focus();
        document.getElementById('gf-error').hidden=false;
        return false;
      }
      s.cap=Number(input.value)||0;s.strict=false;
    }
    if(op==='focus'||op==='visit'){
      if(op==='visit'){
        s.fromDetail={focus:s.focus,lead:s.lead,previous:s.fromDetail};
        if(add.length)s.baskets[val]=[...new Set([...add,...(s.baskets[val]||[])])];
      }
      else{s.scroll=window.scrollY;s.fromDetail=null;}
      Object.assign(s,{focus:val,lead:lead||'',panel:false,review:false});
      if(op==='visit')return 'graduation';
      requestAnimationFrame(()=>window.scrollTo(0,0));
    }
    if(op==='unfocus')leaveStall(s);
    if(op==='pick'){
      const item=current.find(p=>p.id===val);
      if(!eligiblePick(item,s,db))return true;
      const old=s.baskets[s.focus]||[];
      s.baskets[s.focus]=old.includes(val)?old.filter(id=>id!==val):old.concat(val);
      if(!s.baskets[s.focus].length)s.review=false;
    }
    if(op==='clearBag'){clearSelection(db);s.review=false;}
    if(op==='review')s.review=!s.review;
    return true;
  }
  function logQuery(el){
    if(!el?.dataset.edited)return;
    delete el.dataset.edited;
    const {db}=window.marketSnapshot();
    const s=parsed({...stateFor(db),query:el.value});
    const hits=current.filter(p=>qualifies(p,s,db)).length;
    window.studyEvent?.('集市搜索',`${el.value.trim().length} 字｜${s.category}｜${s.end?'6.'+s.end:'不限日期'}｜${s.cap?(s.strict?'<':'≤')+s.cap:'不限价格'}｜命中 ${hits} 件`);
  }
  document.addEventListener('change',ev=>{
    if(ev.target.id==='gf-query')logQuery(ev.target);
  });
  function refreshQuery(el){
    el.dataset.edited='1';
    const target=document.getElementById('gf-results');
    if(!target)return;
    const {db}=window.marketSnapshot();
    const state=stateFor(db);
    if(state.query===el.value)return;
    state.query=el.value;
    window.marketMotion.refresh(()=>{target.innerHTML=results(current,db,parsed(state))},true);
    window.marketFeed.bind();
    document.querySelector('.gf-erase').hidden=!el.value;
  }
  document.addEventListener('input',ev=>{
    if(ev.target.id==='gf-query'&&!ev.isComposing)refreshQuery(ev.target);
    if(ev.target.id==='gf-max' && ev.target.hasAttribute('aria-invalid')){
      ev.target.removeAttribute('aria-invalid');
      ev.target.removeAttribute('aria-describedby');
      document.getElementById('gf-error').hidden=true;
    }
  });
  document.addEventListener('compositionend',ev=>{
    if(ev.target.id==='gf-query')refreshQuery(ev.target);
  });
  document.addEventListener('keydown',ev=>{
    if(ev.key!=='Enter'||ev.isComposing||ev.keyCode===229)return;
    if(!['gf-query','gf-max'].includes(ev.target.id))return;
    ev.preventDefault();
    document.querySelector(ev.target.id==='gf-query'?'[data-mk="fair:query"]':'[data-mk="fair:edit"]')?.click();
  });
  function art(){
    return `<svg class="gf-art" width="175" height="142" aria-hidden="true" viewBox="0 0 175 142" fill="none">
      <defs>
        <linearGradient id="gf-wood" x1=".68" y1="0" x2=".34" y2="1"><stop stop-color="#F7AD6D"/><stop offset="1" stop-color="#B15E48"/></linearGradient>
        <linearGradient id="gf-front" x1=".45" y1="0" x2=".56" y2="1"><stop stop-color="#FFCF83"/><stop offset="1" stop-color="#E3895B"/></linearGradient>
        <linearGradient id="gf-canvas" x1=".2" y1="0" x2=".75" y2="1"><stop stop-color="#FFA8AB"/><stop offset="1" stop-color="#DB5284"/></linearGradient>
        <radialGradient id="gf-sun"><stop stop-color="#FFF7DC"/><stop offset="1" stop-color="#FCCF8F"/></radialGradient>
      </defs>
      <ellipse cx="112" cy="76" rx="61" ry="59" fill="url(#gf-sun)" opacity=".93"/>
      <path d="M9 125q-4-23 10-25 0-19 14-23 9-12 19-7l105 1q13-9 20 5v62H19Z" fill="#AA74A2"/>
      <g fill="#F6D0D6"><path d="M1 51l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM22 17l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/><circle cx="134" cy="8" r="2"/><circle cx="34" cy="56" r="1.8"/></g>
      <path d="M31 90C18 44 47 23 69 27l1 8q-38 2-33 47ZM154 98q29-23 20-46-16 4-20 46Z" fill="#AE6A60"/>
      <path d="M49 57h97v65H49z" fill="#A15953"/><path d="M56 62h84v43H56z" fill="#FFCD8E"/>
      <path d="M51 63q34 19 91 1" stroke="#CD806A" stroke-width="2"/>
      <g fill="#FFF9B4"><circle cx="64" cy="69" r="3"/><circle cx="83" cy="73" r="3"/><circle cx="102" cy="73" r="3"/><circle cx="122" cy="70" r="3"/></g>
      <path d="m49 39 94-3 17 22-130 4Z" fill="#FFF1D2"/>
      <path d="M30 62 49 39l12-.4-11 23ZM67 61l7-23 14-.4L86 60Zm37-1-3-23 14-.6 8 23Zm37-1-13-23 15-.3L160 58Z" fill="url(#gf-canvas)"/>
      <path d="M30 61q2 18 20 0m17-1q5 17 19 0m18-1q9 16 19 0m18-1q12 17 19 0" fill="#C34973"/><path d="M50 61q5 17 17-.5m19-.5q6 18 18-1m19 0q9 16 18-1" fill="#F7DBBA"/>
      <path d="M47 39h96" stroke="#FECA91" stroke-width="3" stroke-linecap="round"/>
      <g stroke="#A56553" stroke-width="1.2"><path d="M101 105q-13-6-8-19l-1-13 10 6q6-3 13-1l9-6v13q7 13-5 20Z" fill="#FEF7DB"/><path d="M94 76l7 5-5 3Zm28 0-6 4 5 3Z" fill="#EF9B85" stroke="none"/>
      <path d="M103 80h10l-6 6Z" stroke="none" fill="#F8CA8B"/>
      </g>
      <g fill="#653751"><ellipse cx="101" cy="91" rx="1.6" ry="2.4"/><ellipse cx="116" cy="91" rx="1.6" ry="2.4"/><path d="M106 93h4l-2 2Z"/></g>
      <path d="M108 95q-3 4-5 0m5 0q3 4 5 0" stroke="#653751" stroke-width="1.2"/>
      <path d="M47 106h99v25H47z" fill="url(#gf-wood)"/><path d="M49 110h95v18H49z" fill="url(#gf-front)"/><path d="M72 111v17m24-17v17m24-17v17" stroke="#BC6A4A"/>
      <path d="M45 106h102" stroke="#8B4B4C" stroke-width="7" stroke-linecap="round"/><path d="M44 103h103" stroke="#FFD394" stroke-width="5" stroke-linecap="round"/>
      <path d="M65 101V83h6v18Zm7 0V79h5v22Z" fill="#598E8C"/><path d="M80 102 78 84l5-1 3 18Z" fill="#A85A81"/>
      <g transform="translate(82 8) rotate(-10 19 11)"><path d="M6 11v11q13 5 29-1v-9" fill="#592E64"/><path d="m-3 10 25-9 24 9-24 10Z" fill="#774980"/><path d="M21 10 41 13v12" stroke="#D28F46" stroke-width="2"/><path d="m39 25-2 5h7l-2-5Z" fill="#DD9950"/></g>
      <path d="M20 139q-15-26 8-31 5-26 20-11 11 8 8 24 9-1 12 18M121 138q-6-17 11-15-5-29 14-20 22-15 19 12 18-3 15 27" fill="#477F75"/>
      <path d="M30 135q-2-22-9-24 16-2 17 17 8-26 14-23 4 15-15 30Zm124 1q-21-9-19-20 12 3 17 11 3-25 11-26 1 21-9 35Z" fill="#8AB78B"/>
    </svg>`;
  }
  function hero(items){
    const end=items.length?Math.min(...items.map(dayOf)):30;
    return `<div class="gf-hero"><div class="gf-banner">${art()}
      <div class="gf-body"><b>6.01 — 6.30　毕业季</b><h2>同摊好物，一次面交</h2>
      <div class="gf-left">${glyph('alarm',14)} ${end===today()?'距今天 21:00 撤摊':'距下一批撤摊'}</div>
      <div class="gf-time">${countdown(end)}</div><small data-fair-now>${localTime()}</small></div></div>
      <details class="gf-info"${guideOpen?' open':''}>
        <summary>逛摊指南 ${glyph('down',15)}</summary>
        <dl>
          <dt>找好物</dt>
          <dd>可以直接以商品名、摊主名、摊号以及撤摊日等关键词进行搜索，比如试试「明天撤摊50元内教材」。</dd>
          <dt>约面交</dt>
          <dd>同一个摊位可以同时买好几件，先进入店铺，然后挨个点「选上」，一起加入购物栏！</dd>
        </dl>
      </details></div>`;
  }
  function search(s){
    return `<div class="gf-search" role="search">
      ${glyph('search',19)}
      <input id="gf-query" type="search" enterkeyhint="search" autocomplete="off" maxlength="60" placeholder="输入商品名、摊主名进行搜索" aria-label="在毕业集市搜索" value="${esc(s.query)}">
      <button type="button" data-mk="fair:erase" class="gf-erase" aria-label="清空搜索词" ${s.query?'':'hidden'}>${glyph('close',16)}</button>
      ${selectBtn('query','搜索','gf-submit')}
    </div>`;
  }
  function toolbar(s,matches,count){
    const chosen=(label,action,active)=>selectBtn(action,label+glyph('check',14),'gf-chip',active);
    const otherDay=s.end && s.end!==today();
    const sort=orderLabels.map((v,i)=>selectBtn('sort:'+i,v+(s.order===i?glyph('check',14):''),'gf-chip',s.order===i)).join('');
    const price=s.cap?(s.strict?'低于 '+yuan(s.cap):yuan(s.cap)+' 元内'):'30 元内';
    const canReset=!!(s.words||s.end||s.cap||s.onlyDeals||s.category!=='全部'||s.order);
    return `<section class="gf-filters">
      <div class="gf-tabs">${selectBtn('change:stalls',glyph('shop',17)+'逛摊位 '+count,'',s.view==='stalls')}${selectBtn('change:items',glyph('goods')+'看商品 '+matches.length,'',s.view==='items')}</div>
      <div class="gf-cats">${names.map(cat=>selectBtn('category:'+cat,cat,'',cat===s.category)).join('')}</div>
      <div class="gf-quick" role="group" aria-label="快捷筛选">
        ${otherDay?chosen('6.'+s.end+' 撤摊','day:'+s.end,true):chosen('今天撤摊','today',s.end===today())}
        ${chosen(price,'cap:'+(s.cap||30),s.cap>0)}
        ${chosen('有优惠','deals',s.onlyDeals)}
        <button type="button" data-mk="fair:options" class="gf-more" aria-expanded="${s.panel}">${glyph('settings',16)}${s.panel?'收起':'筛选'}</button>
      </div>
      ${s.panel?`<div class="gf-options">
        <b>排序方式</b><div>${sort}</div>
        <b>撤摊日期</b><div>${[28,29,30].filter(day=>now()<close(day)).map(day=>chosen('6.'+day,'day:'+day,s.end===day)).join('')}</div>
        <label for="gf-max">每件最高价（元）</label>
        <div><input id="gf-max" type="number" inputmode="decimal" min="0.01" step="0.01" max="999999" placeholder="留空不限价" value="${s.cap||''}">${selectBtn('edit','应用预算','gf-apply')}</div>
        <small id="gf-error" role="alert" hidden>请输入 0.01 到 999999 之间的金额，最多两位小数。不限价可直接留空。</small>
      </div>`:''}</section>
      <div class="gf-count" aria-live="polite"><span>${count} 个摊位 · ${matches.length} 件${s.order?' · '+orderLabels[s.order]:''}</span>
      ${canReset?selectBtn('clear','清空全部条件','gf-more'):'<small>点商品进摊，同摊可多选</small>'}</div>`;
  }
  function picture(item) {
    const src=item.photo||window.catalogImage(item);
    const ix=item.img??5;
    const background='--x:'+([0.6,50,99.4][ix%3])+'%;--y:'+([0.6,50,99.4][Math.floor(ix/3)])+'%';
    return src?'<img class="gf-image" src="'+esc(src)+'" loading="lazy" alt="">':
      '<span class="gf-image m-img" style="'+background+'"><span class="m-sprite"></span></span>';
  }
  function tile(p){
    const date=dayOf(p),sale=saving(p);
    const label=date===today()?'今天撤摊':'6.'+date+' 撤摊';
    const title=esc(p.name),key=esc(p.id);
    return `<article class="gf-product">
      <button type="button" data-mk="fair:focus:${codeOf(p)}:${key}" class="gf-link">
        <span class="gf-pic">${picture(p)}<b class="gf-when ${date===today()?'gf-today':''}">${label}</b></span>
        <span class="gf-copy"><b>${title}</b><small>${p.own?'我的摊位':codeOf(p)+' · '+esc(p.seller)+'同学'} · ${esc(p.grade)}</small>
        <span class="gf-price"><strong>¥${yuan(p.price)}</strong>${sale?'<del>¥'+yuan(p.fairWas)+'</del><em>省'+yuan(sale)+'</em>':'<small>毕业价</small>'}</span></span>
      </button>
      ${p.own?'':favorite(p,true)}
    </article>`;
  }
  function group(items){
    const groups=new Map();
    for(const p of items){
      const code=codeOf(p);
      if(!groups.has(code))groups.set(code,[]);
      groups.get(code).push(p);
    }
    return groups;
  }
  function header(items,db,inside=false){
    const p=items[0],code=codeOf(p),seller=p.own?'我的摊位':esc(p.seller)+'同学';
    const name=esc(stallName(p,db)),day=Math.min(...items.map(dayOf));
    const stamp=day===today()?'今天':day===today()+1?'明天':'6.'+day;
    const rating=p.own?'我发布的商品':`★ ${p.rating}　已售 ${p.sold} 件`;
    const contact=inside?`${seller} · ${rating}`:`${seller}${p.own?'':' · ★ '+p.rating} · ${items.length} 件在售`;
    const line=`<span class="gf-id">${code}</span><span class="gf-name"><strong>${name}</strong><small>${contact}</small></span>
      <span class="gf-bell ${day===today()?'gf-hot':''}">${stamp}撤摊<b>21:00${items.some(i=>dayOf(i)!==day)?' 起':''}</b></span>`;
    return `${inside?`<div class="gf-shop-top">${line}</div>`:selectBtn('focus:'+code,line,'gf-shop-top')}
      <div class="gf-street">
        <span>${glyph('pin',14)} ${esc(p.place)}${p.own?'':' · '+p.dist+' 米'}</span>
        <span>${glyph('alarm',14)} 剩 ${countdown(day)}</span>
      </div>`;
  }
  function stallCard(hits,all,db){
    const p=hits[0],code=codeOf(p),few=hits.length<all.length;
    const amount=Math.max(...hits.map(saving)),chosen=stateFor(db).baskets[code]?.length;
    const shown=hits.slice(0,3);
    const labels=few?`匹配 ${hits.length} 件`:`${zone[code[0]]} · 共 ${all.length} 件`;
    const text=chosen?`已选 ${chosen} 件 · 进摊`:`进摊看${few||all.length>3?'全部 '+all.length+' 件':all.length>1&&!p.own?'同摊好物':'详情'}`;
    return `<article class="gf-shop" data-zone="${code[0]}">
      ${header(all,db)}
      <div class="gf-shop-pics ${shown.length===1?'gf-single':''}">
        ${shown.map(item=>`<button type="button" data-mk="fair:focus:${code}:${esc(item.id)}" class="gf-example">
          <span class="gf-pic">${picture(item)}</span>
          <span><b>${esc(item.name)}</b><strong>¥${yuan(item.price)}</strong>${saving(item)?'<del>¥'+yuan(item.fairWas)+'</del>':''}</span>
        </button>`).join('')}
      </div>
      <div class="gf-invite"><div><small>${labels}</small>${amount?'<em>单件最高省 ¥'+yuan(amount)+'</em>':''}</div>
        ${selectBtn('focus:'+code,text+glyph('next',14),'gf-enter')}</div>
    </article>`;
  }
  function row(p,db,chosen){
    const sale=saving(p),active=chosen.includes(p.id);
    const status=occupied(db,p);
    const text=active?'已选':'选上';
    const control=p.own?`<button type="button" class="gf-enter" data-mk="change:${esc(p.id)}">编辑</button>`:
      status?`<button type="button" data-mk="order:${esc(p.id)}" class="gf-in-use">已预约<br>查看进度</button>`:
      selectBtn('pick:'+p.id,(active?glyph('check',16):glyph('plus',16))+text,'gf-pick',active,(active?'取消选择':'选择')+p.name);
    return `<div class="gf-row ${active?'gf-selected':''}">
      <button type="button" class="gf-row-item" data-mk="detail:${esc(p.id)}">
        <span class="gf-pic">${picture(p)}</span>
        <span class="gf-copy"><b>${esc(p.name)}</b>
        <small>${esc(p.grade)} · ${status?'已约，不能重复选':p.own?'6.'+dayOf(p)+' 撤摊':'查看详情 '+glyph('next',13)}</small>
        <span class="gf-price"><strong>¥${yuan(p.price)}</strong>${sale?'<del>¥'+yuan(p.fairWas)+'</del>':''}</span></span>
      </button>${control}</div>`;
  }
  function basket(stock,s,db){
    const chosen=s.baskets[s.focus]||[],items=stock.filter(p=>chosen.includes(p.id));
    const total=items.reduce((sum,p)=>sum+Number(p.price),0),sale=items.reduce((sum,p)=>sum+saving(p),0);
    const count=items.length;
    return `<section class="gf-basket">
      ${count&&s.review?`<div class="gf-review">
        <div>已选 ${count} 件 · ${esc(stock[0].seller)}同学 ${selectBtn('clearBag','清空已选','gf-more')}</div>
        ${items.map(item=>`<div><span>${esc(item.name)}</span><b>¥${yuan(item.price)}</b>${selectBtn('pick:'+item.id,glyph('close',17),'gf-remove',null,'移除'+item.name)}</div>`).join('')}
        </div>`:''}
      <div class="gf-total">
        <div aria-live="polite">
          ${count?`<button type="button" data-mk="fair:review" class="gf-inspect" aria-expanded="${!!s.review}">已选 ${count} 件 ${glyph('down',15)}</button>
            <strong>¥${yuan(total)}</strong>${sale?'<small>比原价省 ¥'+yuan(sale)+'</small>':''}`:
            `<b>勾选想要的商品</b><small>同一摊主 · 可多件一起约</small>`}
        </div>
        ${count?`<button type="button" class="gf-agree" data-mk="bundle:${esc(chosen.join(','))}">${count>1?'一起约面交':'预约面交'}</button>`:
        '<button type="button" class="gf-agree" disabled>预约面交</button>'}
      </div>
    </section>`;
  }
  function spotlight(stock,s,db){
    const code=s.focus,chosen=s.baskets[code]||[];
    const leave=selectBtn('unfocus',glyph('back')+(s.fromDetail?'全部摊位':'返回逛摊'),'gf-more');
    if(!stock.length)return `<section class="gf-empty">${leave}${glyph('shop',32)}<h3>这个摊位已无在售商品</h3><small>商品可能已成交、撤摊，或已被你屏蔽。</small></section>`;
    const p=stock[0];
    if(s.lead)stock=[...stock].sort((a,b)=>Number(b.id===s.lead)-Number(a.id===s.lead));
    const hits=s.fromDetail?stock:stock.filter(item=>qualifies(item,s,db));
    const separate=hits.length&&hits.length<stock.length;
    const lines=items=>items.map(item=>row(item,db,chosen)).join('');
    return `<div class="gf-sides">${leave}<span>${zone[code[0]]} · ${stock.length} 件</span></div>
      <section class="gf-focus" data-zone="${code[0]}">${header(stock,db,true)}
        <div class="gf-slogan">${p.own?'这是你的摊位，可编辑商品和活动价。':stock.length===1?'点击商品查看详情。':'同摊可多选，和'+esc(p.seller)+'同学约一次面交。'}</div>
      </section>
      <section class="gf-inventory">
        ${separate?`<h3>符合搜索条件 · ${hits.length} 件</h3>${lines(hits)}<h3>这个摊位还在卖</h3>${lines(stock.filter(item=>!hits.includes(item)))}`:lines(stock)}
      </section>
      ${p.own?'':basket(stock,s,db)}`;
  }
  function results(all,db,s){
    const shops=group(all);
    if(s.focus)return spotlight(shops.get(s.focus)||[],s,db);
    const featured=['dorm-20-3','tech-1-3','travel-3-3','sport-2-3','text-43','dorm-24-3'];
    const priority=p=>p.own?0:featured.includes(p.id)?1+featured.indexOf(p.id):saving(p)>0?8:9;
    const sorts=[
      (a,b)=>priority(a)-priority(b),
      (a,b)=>a.price-b.price,
      (a,b)=>saving(b)-saving(a),
      (a,b)=>dayOf(a)-dayOf(b),
      (a,b)=>a.dist-b.dist
    ];
    const matches=all.filter(item=>qualifies(item,s,db)).sort(sorts[s.order]);
    const groups=group(matches);
    const list=Array.from(groups.entries());
    const body=!matches.length?
      `<section class="gf-empty">${glyph('shop',32)}<h3>${all.length?'没找到同时符合条件的商品':'本场已收摊'}</h3>
      ${all.length?'<small>试试减少关键词，或点一下已选条件取消筛选。</small>'+selectBtn('clear','重置搜索和筛选','gf-apply'):'<button type="button" data-mk="home" class="gf-apply">回到校园集市</button>'}</section>`:
      s.view==='stalls'?'<div class="gf-stalls">'+list.map(([id,row])=>stallCard(row,shops.get(id),db)).join('')+'</div>':
      '<div class="gf-grid">'+matches.map(tile).join('')+'</div>';
    const total=s.view==='stalls'?groups.size+' 个摊位':matches.length+' 件商品';
    return toolbar(s,matches,groups.size)+body+(matches.length?'<div class="feed-end">已显示全部 '+total+'</div>':'');
  }
  function page(items,db){
    const s=stateFor(db);
    current=items.filter(p=>live(p)&&!p.hidden&&db.orders?.[p.id]?.stage!=='done'&&
      (p.own||!db.blocked?.some(b=>(b.seller||b)===p.seller)));
    for(const [focus,ids] of Object.entries(s.baskets)){
      s.baskets[focus]=ids.filter(id=>eligiblePick(current.find(p=>p.id===id),{focus},db));
    }
    if(!s.baskets[s.focus]?.length)s.review=false;
    startTicker();
    return `<div class="gf-main">
      ${s.focus?'':hero(current)+search(s)}
      <div id="gf-results">${results(current,db,parsed(s))}</div>
      <button type="button" hidden data-mk="fair:refresh" aria-hidden="true" tabindex="-1"></button>
    </div>`;
  }
  function badge(p,others=0) {
    if(!live(p))return '';
    const day=dayOf(p),sale=saving(p);
    startTicker();
    const preview=document.getElementById('mk-view')?.dataset.screen==='preview';
    const invite=!preview&&others>0;
    const body=`<span class="gf-offer-top"><strong>${glyph('shop',17)}毕业集市 · ${codeOf(p)} 摊</strong>${preview?'发布后生效':invite?'':'进入摊位 '+glyph('next',15)}</span>
      <span class="gf-offer-price"><b>活动价 ¥${yuan(p.price)}</b>${sale?'<del>原标价 ¥'+yuan(p.fairWas)+'</del><em>省 ¥'+yuan(sale)+'</em>':''}</span>
      <span class="gf-shop-bottom"><b>${when(day)} 撤摊</b><small>还剩 ${countdown(day)}</small></span>
      ${invite?'<span class="gf-more-items"><span>同摊还有 '+others+' 件，可一起面交</span><b>进摊挑选 '+glyph('next',14)+'</b></span>':''}`;
    return preview?'<div class="gf-offer">'+body+'</div>':selectBtn('visit:'+codeOf(p)+':'+p.id,body,'gf-offer',null);
  }
  const amount=x=>Number(x)>=0.01&&Number(x)<=999999&&/^\d+(\.\d{1,2})?$/.test(String(x));
  function editor(d){
    const day=dayOf(d),base=d.fairBase??d.price;
    const currentPrice=d.event?d.price:'';
    return `<div class="gf-enroll">
      <div class="gf-edit-title">${glyph('shop',18)}毕业集市定价</div>
      <div class="m-row m-both">
        <label class="m-field">活动价 / 元<input type="number" inputmode="decimal" min="0.01" max="999999" step="0.01" id="mk-fair-price" value="${esc(currentPrice)}" placeholder="填写活动价"></label>
        <label class="m-field">撤摊日期<select id="mk-fair-day">${[28,29,30].map(i=>'<option value="'+i+'"'+(day===i?' selected':'')+(close(i)<=now()?' disabled':'')+'>6 月 '+i+' 日</option>').join('')}</select></label>
      </div>
      <label class="m-toggle"><span class="m-col m-gap"><b>显示原标价</b>
      <small id="gf-origin">使用普通售价${amount(base)?' ¥'+yuan(base):''}作为原标价</small></span>
      <input id="mk-fair-show" type="checkbox" role="switch" ${d.event&&d.fairWas?'checked':''}></label>
      <div class="gf-preview" id="gf-preview" aria-live="polite">${priceNote(base,currentPrice,d.event&&!!d.fairWas,day)}</div>
    </div>`;
  }
  function priceNote(base,price,show,day){
    const save=Number(base)-Number(price);
    const info=amount(price)?'活动价 ¥'+yuan(price):'填写活动价后可预览';
    const compare=show&&amount(base)&&amount(price)&&save>0?` <del>¥${yuan(base)}</del> · 省 ¥${yuan(save)}`:'';
    return `<b>${info}${compare}</b><small>6 月 ${day} 日 21:00 撤出毕业集市</small>`;
  }
  function readEditor(){
    const on=document.getElementById('mk-event')?.checked;
    const base=document.getElementById('mk-price')?.value||'';
    const item=document.getElementById('mk-fair-price');
    if(!item)return {};
    const price=item.value;
    const day=Number(document.getElementById('mk-fair-day').value)||30;
    const show=document.getElementById('mk-fair-show').checked;
    document.getElementById('gf-origin').textContent='使用普通售价'+(amount(base)?' ¥'+yuan(base):'')+'作为原标价';
    document.getElementById('gf-preview').innerHTML=priceNote(base,price,show,day);
    if(!on)return {price:base,fairBase:null,fairWas:'',fairDay:null};
    return {price,fairBase:amount(base)?Number(base):base,fairWas:show&&base!==''?Number(base):'',fairDay:day};
  }
  function validate(d){
    if(!d.event)return null;
    if(!amount(d.fairBase))return {target:'#mk-price',message:d.fairBase?'普通售价应为 0.01 至 999999 元，最多两位小数。':'请填写普通售价。'};
    if(!amount(d.price))return {target:'#mk-fair-price',message:d.price?'活动价应为 0.01 至 999999 元，最多两位小数。':'请填写活动价。'};
    if(Number(d.price)>Number(d.fairBase))return {target:'#mk-fair-price',message:'活动价不能高于普通售价 '+yuan(d.fairBase)+' 元。'};
    if(d.fairWas!==undefined&&d.fairWas!==''&&Number(d.price)>=Number(d.fairBase))
      return {target:'#mk-fair-price',message:'两个价格相同，请降低活动价或关闭「显示原标价」。'};
    if(close(dayOf(d))<=now())return {target:'#mk-fair-day',message:'这一天已撤摊，请换个日期。'};
    return null;
  }
  window.campusFair={amount,init,page,act,back,badge,editor,readEditor,validate,reset,live,codeOf,dayOf,today,minute,meetingSlots,parseBudget,clearSelection,returnToSource};
})();
