(() => {
  'use strict';

  // All locations, opening windows, distances and pickup tokens are simulated.
  const stations = [
    { name:'学生活动中心自取柜', short:'活动中心', address:'学生活动中心 · 一层南门', zone:'B', distance:210, start:450, close:1290, tint:'jade', at:[181,51], landmark:'沿主路直行，从南门进入一层大厅' },
    { name:'紫荆自取柜', short:'紫荆', address:'紫荆学生公寓 · 6 号楼东侧', zone:'A', distance:320, start:0, close:1440, tint:'plum', at:[283,64], landmark:'沿紫荆路向北，到 6 号楼东侧雨棚' },
    { name:'体育馆自取柜', short:'体育馆', address:'综合体育馆 · 西侧入口', zone:'C', distance:690, start:480, close:1320, tint:'honey', at:[286,145], landmark:'顺着操场边的小路走至体育馆西门' },
    { name:'双清自取柜', short:'双清', address:'双清学生公寓 · 南门内', zone:'F', distance:1450, start:390, close:1350, tint:'jade', at:[119,55], landmark:'过路口后北行，从双清学生公寓南门进入' },
    { name:'红杉自取柜', short:'红杉', address:'红杉公寓 · 1 号楼西侧', zone:'G', distance:1830, start:420, close:1230, tint:'honey', at:[212,164], landmark:'沿操场南侧前行，在 1 号楼西侧取件' },
    { name:'校内车行寄放点', short:'车行', address:'校内车行 · 门前寄放区', zone:'D', distance:530, start:480, close:1200, tint:'jade', at:[119,55], landmark:'在路口向北转，抵达车行门前', bike:true },
    { name:'西操场东门', short:'西操场', address:'西操场东门 · 有篷车架', zone:'E', distance:420, start:0, close:1440, tint:'honey', at:[212,164], landmark:'沿操场南侧前往东门车架', bike:true },
    { name:'研究生院自取柜', short:'研究生院', address:'深圳研究生院 · 教学楼一层', zone:'J', distance:190, start:420, close:1260, tint:'jade', at:[181,51], landmark:'沿主路走到教学楼南门，进入大厅向左', south:true },
    { name:'深圳公寓自取柜', short:'深圳公寓', address:'学生公寓 · 3 号楼连廊', zone:'K', distance:380, start:0, close:1440, tint:'plum', at:[283,64], landmark:'沿林荫路向北，在 3 号楼东侧连廊取件', south:true },
    { name:'南区球馆自取柜', short:'南区球馆', address:'南区球馆 · 西入口', zone:'L', distance:630, start:540, close:1320, tint:'honey', at:[286,145], landmark:'沿操场外侧走向球馆西入口', south:true },
    { name:'南区有篷车架', short:'南区', address:'南区操场 · 东侧车架', zone:'N', distance:410, start:0, close:1440, tint:'plum', at:[212,164], landmark:'沿南区操场外侧到达车架', south:true, bike:true },
    { name:'深圳公寓车架', short:'公寓', address:'学生公寓 · 1 号楼车棚', zone:'P', distance:320, start:420, close:1335, tint:'jade', at:[119,55], landmark:'过路口向北，抵达公寓车棚', south:true, bike:true }
  ];
  const dayMs = 24*60*60*1000;
  let getOrders=()=>({}), getArea=()=>'', getName=()=>null;
  let scenarioMinutes=()=>null;
  function connect(reader,area,productName,clock){
    if(clock)scenarioMinutes=clock;
    getOrders=reader;
    getArea=area||(()=> '');
    getName=productName||(()=>null);
    for(const o of Object.values(getOrders()))if(o.mode==='自提')o.point=normalize(o.point);
  }
  const legacy=new Map([['紫荆服务台','紫荆自取柜'],['学生服务中心前台','学生活动中心自取柜'],['体育馆服务台','体育馆自取柜']]);
  const normalize=point=>legacy.get(point)||point;
  const findStation=point=>stations.find(s=>s.name===normalize(point));
  const rack=s=>!!s.bike;
  const allDay=s=>s.start===0&&s.close===1440;
  const isNight=point=>!!findStation(point)&&allDay(findStation(point));
  const fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
  const hours=s=>allDay(s)?'24 小时开放':fmt(s.start)+'–'+fmt(s.close);
  function choices(bikes=false){
    const area=String(getArea()||'');
    const southern=area.includes('深圳');
    const distances = area.includes('双清')? {F:130,B:810,A:1200,C:1250,G:1950,D:290,E:710} :
      area.includes('红杉')? {G:170,B:580,A:1400,C:510,F:1850,D:670,E:320} :
      southern&&area.includes('公寓')? {J:510,K:150,L:420,N:460,P:110} : {};
    return stations.filter(s=>!!s.south===southern && rack(s)===bikes)
      .map(s=>({...s,distance:distances[s.zone]??s.distance})).sort((a,b)=>a.distance-b.distance);
  }
  function expiry(o){
    const due=Number(o.readyAt||o.created||Date.now())+dayMs;
    const point=findStation(o.point);
    return point?lastAccess(point,due):due;
  }
  const expired=o=>o?.mode==='自提'&&o.stage==='ready'&&expiry(o)<=Date.now();
  function remaining(due){
    const minutes=Math.min(1440,Math.ceil((due-Date.now())/60000));
    if(minutes<=0)return '已超时';
    return '剩 '+(minutes>=60?Math.floor(minutes/60)+' 小时 ':'')+(minutes%60?minutes%60+' 分':'');
  }
  function lastAccess(s,due){
    const d=new Date(due);
    const m=d.getHours()*60+d.getMinutes();
    if(allDay(s)||(m>s.start&&m<s.close)) return due;
    if(m<=s.start)d.setDate(d.getDate()-1);
    d.setHours(0,s.close,0,0);
    return d.getTime();
  }
  // A2 explicitly asks the participant to collect at 23:00. The demo uses local time.
  function minutesAt(at=Date.now()){
    const d=new Date(at);
    return scenarioMinutes()??(d.getHours()*60+d.getMinutes());
  }
  const openAt=(s,minutes)=>minutes>=s.start&&minutes<s.close;
  function canAccess(point,at){
    const s=findStation(point);
    return !!s&&openAt(s,minutesAt(at));
  }
  const closedHint=s=>'暂未开放，请在 '+hours(s)+' 取'+(rack(s)?'车':'件')+'。';
  const readyHint=s=>'点亮起的'+(rack(s)?'车位':'柜门')+'，模拟出示取件码';
  function timeBand(s,compact=false){
    const minutes=minutesAt();
    const open=openAt(s,minutes);
    const info=allDay(s)?'全天可取':open?'开放中':(minutes>=s.close?'明日 ':'')+fmt(s.start)+' 开柜';
    return `<div class="st-hours${open?'':' st-shut'}">${compact?'':`<strong>${icon('clock',18)}${hours(s)}</strong>`}<span><i></i>${info}</span></div>`;
  }
  const label = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  const track = (type, detail) => window.studyEvent?.(type, detail);
  const glyphs = {
    arrow:'M5 12h14m-6-6 6 6-6 6',
    down:'m6 9 6 6 6-6',
    check:'m5 12 4 4L19 6',
    map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16',
    place:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
    walk:'M14 3a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0ZM5 13l1-4 5-2 5 5 3 1M12 8l-2 6 5 3 1 5M9 15l-3 6',
    cycle:'M9.4 16a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 1 1 7.4 0Zm12.6 0a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 1 1 7.4 0ZM6 16l4-8h6l-5 8H6l3-8m9 8-3-11h3M8 5h3',
    box:'M3 7l9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10M7 5l9 4v4',
    clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 3',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
    again:'M4 10a8 8 0 1 1 1 7M3 4v6h6'
  };
  const icon = (name, size=17) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${glyphs[name]}"/></svg>`;
  const action = (id, title, cls='m-btn') =>
    `<button type="button" data-mk="${id}" class="${cls}">${title}</button>`;
  const control = (id, title, cls='', props='') =>
    `<button type="button" class="${cls}" data-st="${id}" ${props}>${title}</button>`;
  function inUse(site,index){return (index+site.zone.charCodeAt(0))%3===0}
  // Keep a parcel in its original compartment when an earlier order is collected.
  // If one bank is full, the next bank has its own continuous series of numbers.
  function reservations(s){
    const active=Object.entries(getOrders()).filter(([,o])=>o.mode==='自提'&&normalize(o.point)===s.name&&
      ['pending','ready'].includes(o.stage)&&!expired(o));
    const busy=new Map();
    const awaiting=[];
    for(const [id,o] of active){
      if(Number.isInteger(o.stationSlot)&&o.stationSlot>=0&&!inUse(s,o.stationSlot)&&!busy.has(o.stationSlot)){
        busy.set(o.stationSlot,{id,o});
      }else awaiting.push([id,o]);
    }
    const bank=rack(s)?3:6;
    for(const [id,o] of awaiting){
      const offset=digits([id,s.zone,o.created].join(':'))%bank;
      for(let i=0;;i++){
        const index=bank*Math.floor(i/bank)+(offset+i)%bank;
        if(inUse(s,index)||busy.has(index))continue;
        o.stationSlot=index;
        busy.set(index,{id,o});
        break;
      }
    }
    return busy;
  }
  const suitable = p => p && (p.id === 'bike' || /自行车|单车|公路车|山地车|折叠车/.test(p.name));
  const asTime = t => {
    const d = new Date(t);
    return `${d.getMonth()+1} 月 ${d.getDate()} 日 ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  };
  const slotName = (s,i) => s.zone + (15 + i);
  function digits(key) {
    let value = 97;
    for (const ch of key) value = (value * 31 + ch.charCodeAt(0)) % 8999;
    return 1000 + value;
  }
  function room(s, phase, assigned=-1, storing=false) {
    const isRack = rack(s);
    const slots = isRack ? 3 : 6;
    const occupied=reservations(s);
    const start=assigned<0?0:Math.floor(assigned/slots)*slots;
    let doors = '';
    for (let i=start;i<start+slots;i++) {
      const own = i === assigned;
      const reserved=occupied.get(i);
      const mine=phase==='browse'&&reserved;
      const used = !own && (inUse(s,i)||!!reserved);
      const live = own && phase === 'ready';
      const descriptor=mine?'查看我的约定':live?'我的寄存物':used?'使用中':own&&phase==='pending'?'等待寄存':'可用';
      const inside=isRack ? icon('cycle',36) :
        '<span class="st-parcel"><i></i><b></b></span>';
      doors+=control('door',
        `<span class="st-interior">${live ? inside : ''}</span>
        <span class="st-door-front"><span class="st-number">${s.zone}${15+i}</span>
        <span class="st-light"></span>${isRack ? icon('cycle',24) : ''}<span class="st-pull"></span></span>`,
        'st-door'+(live||mine?' st-assigned':'')+(used&&!mine?' st-occupied':''),
        `data-index="${i}" data-availability="${descriptor}" aria-label="${slotName(s,i)} 号${isRack?'车位':'柜'}，${descriptor}" aria-expanded="false" ${mine?'data-mk="order:'+label(mine.id)+'"':''}`
      );
    }
    return `<div class="st-illustration st-${s.tint}" data-zone="${s.zone}" data-phase="${phase}">
      <div class="st-shelf">
        <div class="st-plaque"><i></i>${label(s.short)} · ${isRack?'寄放区':'自取柜'}<i></i></div>
        <div class="st-lockers${isRack?' st-bikes':''}">${doors}</div>
        ${control('owl','<img src="station-owl.svg" alt="">','st-owl','aria-label="查看取件说明" aria-expanded="false"')}
        <div class="st-keypad-hint">取件指南</div>
        ${storing&&!isRack?'<div class="st-parcel st-moving"><i></i><b></b></div>':''}
      </div>
      <div class="st-help" role="status">${icon('box',16)}<span>${phase==='ready'?(openAt(s,minutesAt())?readyHint(s):closedHint(s)):phase==='pending'?(storing?'存好后，取件位置会亮起':'摊主确认后开始存件'):phase==='done'?'已取走物品，凭证自动作废':'轻触'+(isRack?'车位':'柜门')+'查看状态，点小鸮看指南'}</span></div>
      <div class="st-explain" hidden><div><b>怎样取件？</b>摊主存好后，在首页点「自取柜」查看取件码。点开对应的商品，模拟${isRack?'取车':'开柜'}。</div></div>
    </div>`;
  }
  function siteInfo(st) {
    return `<span class="st-bullet st-${st.tint}">${icon(rack(st)?'cycle':'place',19)}</span>
      <span class="st-grow"><strong>${st.name}</strong><small>${st.address}</small>
        <span class="st-site-hours${allDay(st)?' st-all-day':''}">${icon('clock',14)}${hours(st)}</span></span>
      <span class="st-dist">${st.distance} 米</span>`;
  }
  function chooser(s, points) {
    return `<div class="st-choice-list" aria-label="选择取件位置">${points.map(st => control('site',
      siteInfo(st)+'<i>'+icon('check',14)+'</i>',
      'st-site',`aria-pressed="${st.zone===s.zone}" data-site="${st.zone}"`)).join('')}</div>`;
  }
  function board(s) {
    return `<div class="st-board">
      <div class="st-line"><b>${s.name}</b>${control('route',icon('map')+'路线','st-link','aria-expanded="false"')}</div>
      ${timeBand(s)}
      <div class="st-below"><span>${s.address}</span><b>${s.distance} 米</b></div>
      <div class="st-route-slot" hidden></div>
      ${room(s,'browse')}
    </div>`;
  }
  function selectLocation(s, points) {
    return `<section class="st-locations"><div class="st-line"><h2>取件地点</h2><span class="st-subtle">按距离排序</span></div>${chooser(s,points)}</section>`;
  }
  function pickup(p, appointment, mini){
    const points=choices(suitable(p));
    const s=points.find(st=>st.name===normalize(appointment?.point))||points[0];
    if(appointment) appointment.point=s.name;
    return `<div class="st-view" data-selected="${s.zone}">
       <input type="hidden" id="mk-point" value="${s.name}">
       ${mini}
       <p class="st-tip">${scenarioMinutes()!=null?'模拟取件时间 '+fmt(scenarioMinutes())+'。':''}${appointment?.acceptedAt?'换柜需要摊主重新确认。':'摊主存好后，在首页点「自取柜」查看取件码。'}</p>
       <div class="st-preview" aria-live="polite">${summary(s)}</div>
       ${selectLocation(s,points)}
       ${board(s)}
       <p class="st-tip">存件后最多保留 24 小时，请在关闭前取走。预约和取件均为模拟。</p>
       ${action('meet','改为面交','m-flat m-block')}
    </div>`;
  }
  function summary(s){
    return `<span>已选 · ${s.name}</span><b>${icon('clock',16)}${hours(s)}</b>`;
  }
  // Both entry points use the same reservation and simulated code.
  function pickupInfo(id,o) {
    const s=findStation(o.point) || choices(suitable({id,name:getName(id)}))[0];
    const phase=expired(o)?'expired':o.stage;
    if(phase==='ready'||phase==='pending')reservations(s);
    const i=o.stationSlot;
    const token=phase==='ready'?digits([id,s.zone,o.created].join(':')):null;
    return {s,phase,i,token,due:expiry(o)};
  }
  function ticket({s,i,token}) {
    return `<span class="st-ticket">
      <span><small>模拟取件码</small><strong>${token}</strong></span>
      <span><small>${rack(s)?'车位':'柜号'}</small><strong>${slotName(s,i)}</strong></span>
    </span>`;
  }
  function pickupCard(id,o){
    const info=pickupInfo(id,o);
    const {s,phase,due}=info;
    const ready=phase==='ready',ended=phase==='expired';
    const status=ended?'已超时':phase==='change'?'需更换地点':ready?remaining(due):o.acceptedAt?'待存件':'待确认';
    const link=ended?'查看详情':ready?(openAt(s,minutesAt())?(rack(s)?'去取车':'去取件'):'查看取件时间'):'查看进度';
    return action('order:'+label(id),`
      <span class="st-line"><strong class="st-place">${label(s.name)}</strong>
        <span class="st-timeleft"${ready?' data-deadline="'+due+'"':''}>${status}</span></span>
      ${ready?`<span class="st-at">${icon(rack(s)?'cycle':'place',16)}${label(s.address)}</span>
        ${ticket(info)}
        <span class="st-line st-limit"><span>${hours(s)}</span><span>${asTime(due)} 前取</span></span>`:''}
      <span class="st-line st-item"><span>${label(getName(id)||'待取商品')}</span>
        <span class="st-open">${link}${icon('arrow',15)}</span></span>`,
      'st-mine st-'+phase);
  }
  function pickups(){
    const items=Object.entries(getOrders()).filter(([,o])=>o.mode==='自提'&&['ready','pending','change'].includes(o.stage))
      .sort(([,a],[,b])=>Number(expired(a))-Number(expired(b))||expiry(a)-expiry(b));
    return `<section class="st-pickups"><div class="st-line"><h2>我的取件</h2>${action('inboxAt:orders','所有约定 '+icon('arrow',16),'st-link')}</div>
      ${items.length?items.map(([id,o])=>pickupCard(id,o)).join(''):'<p class="st-tip">暂时没有待取的商品。</p>'}
    </section>`;
  }
  // Browsing a location never writes a choice to a booking or an existing order.
  function lobby(){
    return `<div class="st-view st-lobby">
      ${pickups()}
      <section class="st-locations">
        <div class="st-line"><h2>查看附近的自取柜</h2></div>
        <div class="st-choice-list">${choices().map(s=>`<div class="st-nearby st-view" data-selected="${s.zone}">
          ${control('nearby',siteInfo(s)+icon('down',17),'st-toggle','aria-expanded="false"')}
          <div class="st-site-info" hidden></div>
        </div>`).join('')}</div>
      </section>
      <p class="st-tip">预约时，在商品详情页或聊天里点「自取柜」。</p>
    </div>`;
  }
  // Measure the current height before cancelling a previous motion, so a second
  // tap can reverse the fold without jumping to either end.
  function fold(button,panel,open){
    const start=panel.getBoundingClientRect().height;
    const opacity=panel.hidden?0:Number(getComputedStyle(panel).opacity);
    panel.getAnimations?.().forEach(a=>a.cancel());
    button.setAttribute('aria-expanded',String(open));
    panel.inert=!open;
    panel.hidden=false;
    const finish=()=>{
      if(button.getAttribute('aria-expanded')!==String(open))return;
      panel.hidden=!open;
      if(!open && panel.matches('.st-site-info'))panel.replaceChildren();
      if(open && panel.isConnected && panel.getBoundingClientRect().bottom>innerHeight-90)
        panel.scrollIntoView({block:'nearest',behavior:window.marketMotion.scrollBehavior()});
    };
    if(window.marketMotion.scrollBehavior()!=='smooth')return finish();
    const end=open?panel.getBoundingClientRect().height:0;
    const motion=panel.animate([
      {height:start+'px',opacity,overflow:'clip'},
      {height:end+'px',opacity:open?1:0,overflow:'clip'}
    ],{duration:open?230:180,easing:'cubic-bezier(.2,.7,.25,1)',fill:'both'});
    motion.onfinish=()=>{motion.cancel();finish()};
  }
  function reveal(el){
    if(window.marketMotion.scrollBehavior()==='smooth')
      el.animate([{opacity:.32,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:170,easing:'ease-out'});
  }
  function sitePanel(s){
    return `<div class="st-line">${timeBand(s,true)}${control('route',icon('map')+'路线','st-link','aria-expanded="false"')}</div>
      <div class="st-route-slot" hidden></div>${room(s,'browse')}`;
  }
  function showRoute(host,s,ride){
    host.querySelector('[data-st=route]').setAttribute('aria-expanded','true');
    const slot=host.querySelector('.st-route-slot');
    slot.hidden=false;
    slot.innerHTML=routePanel(s,ride);
  }
  // Save only display preferences. Rebuild the doors from live orders on return.
  function panels(view){
    const saved=[];
    for(const host of view.querySelectorAll('.st-view[data-selected]')){
      const expanded=key=>!!host.querySelector('[data-st="'+key+'"][aria-expanded=true]');
      if(host.matches('.st-nearby')&&!expanded('nearby'))continue;
      if(!expanded('nearby')&&!expanded('route')&&!expanded('owl'))continue;
      saved.push({zone:host.dataset.selected,route:expanded('route'),guide:expanded('owl'),
        ride:!!host.querySelector('[data-st=ride][aria-pressed=true]')});
    }
    return saved;
  }
  function restorePanels(view,saved){
    if(!saved?.length)return;
    const sites=[...choices(),...choices(true),...stations];
    for(const host of view.querySelectorAll('.st-view[data-selected]')){
      const state=saved.find(p=>p.zone===host.dataset.selected);
      if(!state)continue;
      const s=sites.find(site=>site.zone===state.zone);
      if(!s)continue;
      const slot=host.querySelector('.st-site-info');
      if(slot){
        host.querySelector('.st-toggle').setAttribute('aria-expanded','true');
        slot.innerHTML=sitePanel(s);
        slot.hidden=false;
      }
      if(state.route&&host.querySelector('[data-st=route]'))showRoute(host,s,state.ride);
      if(state.guide&&host.querySelector('.st-explain')){
        host.querySelector('[data-st=owl]').setAttribute('aria-expanded','true');
        host.querySelector('.st-explain').hidden=false;
      }
    }
  }
  function nearby(button,host,s){
    const slot=host.querySelector('.st-site-info');
    const open=button.getAttribute('aria-expanded')!=='true';
    if(open && !slot.firstElementChild)slot.innerHTML=sitePanel(s);
    fold(button,slot,open);
    track(open?'查看自取柜':'收起自取柜',s.name);
  }
  function teaser(p) {
    const bikes=suitable(p);
    return action('pickup',`<img src="locker-mark.svg" alt=""><span class="st-grow">
      <strong>${bikes?'自行车寄放':'自取柜'} · ${choices(bikes).length} 处可选</strong>
      <small>含 24 小时开放${bikes?'车架':'自取柜'} · 存入后凭码取</small></span>${icon('arrow')}`,'st-teaser');
  }
  function order(p,o,mini,review,notice) {
    const info=pickupInfo(p.id,o);
    const {s,i,due,phase}=info;
    const active=phase==='ready'||phase==='pending';
    const open=openAt(s,minutesAt());
    const storing=phase==='pending'&&!!o.acceptedAt;
    const actions=phase==='pending'?
      `<div class="m-row m-both">${action('pickup',storing?'商量换柜':'更换取件位置')}${action('cancel','取消预约','m-flat')}</div>`:'';
    const contact=phase==='ready'||storing?action('chat','联系摊主','m-btn m-block'):'';
    const labels=['待确认','待存件','待取件','已完成'];
    const index=phase==='pending'?(o.acceptedAt?1:0):phase==='ready'?2:3;
    const stepper=`<div class="st-status" aria-label="寄存进度">${labels.map((t,k)=>
      `<span class="${k<index||phase==='done'?'st-past':k===index?'st-now':''}"><i>${k<index||phase==='done'?icon('check',14):k+1}</i>${t}</span>`).join('')}</div>`;
    let main='';
    if(active){
      main=`<div class="st-board">
        <div class="st-line"><b>${s.name}</b>${control('route',icon('map')+'路线','st-link','aria-expanded="false"')}</div>
        ${timeBand(s)}
        <div class="st-below"><span>${s.address}</span>${scenarioMinutes()!=null?'<b>模拟 '+fmt(scenarioMinutes())+'</b>':''}</div>
        <div class="st-route-slot" hidden></div>
        ${phase==='ready'?`${ticket(info)}
        <div class="st-deadline"><b>${remaining(due)}</b><span>${asTime(due)} 前取</span></div>`:''}
        ${room(s,phase,i,storing)}
        ${phase==='pending'?'':`<div class="st-content">
           <div class="st-pickup-controls">
           ${control('unlock',open?unlockLabel(s):'暂未开放','m-btn m-fill m-block',open?'':'disabled')}
           <div class="st-verify" hidden><strong>已核验 · 请检查实物</strong><p>核对${label(p.name)}的成色与描述。发现问题，请先联系摊主。</p>
           ${action('complete','已验货，确认取走','m-btn m-fill m-block')}
           </div>
           </div>
        </div>`}
      </div>`;
    }else if(phase==='change'){
      main=`<div class="st-panel"><h2>需要更换取件地点</h2>
        <p>${s.name}开放时间为 ${hours(s)}。${scenarioMinutes()==null?'预约时未开放':fmt(scenarioMinutes())+' 无法取件'}，商品还没存入。</p>
        ${action('pickup','重新选择地点','m-btn m-fill')}${action('cancel','取消预约','m-flat')}</div>`;
    }else if(phase==='done'){
      main=`<div class="st-receipt"><div class="st-stamp">${icon('check',25)}</div><h2>已完成取件</h2>
        <p>${label(s.name)} · 取件码已失效</p>
        ${o.completedAt?`<small>${asTime(o.completedAt)}</small>`:''}
        ${review?`<span>已评价 ${Number(review.score)} 星 · ${label(review.truth)}</span>${action('trust','查看更新后的信誉','m-flat')}`:action('review','评价这次交易','m-btn m-fill m-block')}</div>`;
    }else main=invalidCard(phase==='expired',due,s);
    return `<div class="st-view" data-selected="${s.zone}" data-due="${due}" data-phase="${phase}">
      ${active||phase==='done'?stepper:''}${notice}${main}${contact}${actions}${mini}
      ${action('home','返回集市','m-flat m-block')}</div>`;
  }
  function invalidCard(ended,due,s){
    return `<div class="st-panel"><h2>${ended?'已超过取件时间':'预约已取消'}</h2>
      <p>${ended?s.name+'的寄存于 '+asTime(due)+' 到期。':''}原取件码已作废，请与摊主重新约定。</p>
      ${action('pickup','重新预约'+(rack(s)?'寄放':'自取柜'),'m-btn m-fill')}${action('meet','改为面交')}</div>`;
  }
  function noLongerValid(host){
    if(!host||host.dataset.phase!=='ready'||Date.now()<Number(host.dataset.due))return false;
    const s=stations.find(item=>item.zone===host.dataset.selected);
    host.dataset.phase='expired';
    host.querySelector('.st-status')?.remove();
    host.querySelector('.st-board').outerHTML=invalidCard(true,Number(host.dataset.due),s);
    host.querySelector('[data-mk="chat"]')?.remove();
    track('寄存超时',s.name);
    return true;
  }
  // Don’t accept a stale pickup if the app slept while the order was open.
  document.addEventListener('click',e=>{
    if(noLongerValid(e.target.closest('.st-view[data-phase="ready"]'))){
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  const unlockLabel=s=>icon('lock',18)+'模拟凭码'+(rack(s)?'取车':'开柜');
  function refreshAccess(host,s){
    const open=openAt(s,minutesAt());
    const button=host.querySelector('[data-st=unlock]');
    if(!button || button.disabled===(!open))return open;
    button.disabled=!open;
    button.hidden=false;
    button.innerHTML=open?unlockLabel(s):'暂未开放';
    host.querySelector('.st-verify').hidden=true;
    host.querySelector('.st-assigned')?.setAttribute('aria-expanded','false');
    host.querySelector('.st-help span').textContent=open?readyHint(s):closedHint(s);
    return open;
  }
  function refreshTicket(){
    for(const band of document.querySelectorAll('#mk-view .st-hours')){
      const s=stations.find(st=>st.zone===band.closest('.st-view')?.dataset.selected);
      if(s && band.classList.contains('st-shut')===openAt(s,minutesAt()))
        band.outerHTML=timeBand(s,!band.querySelector('strong'));
    }
    for(const el of document.querySelectorAll('#mk-view .st-mine [data-deadline]')){
      const due=Number(el.dataset.deadline);
      if(due<=Date.now()){
        el.closest('.st-pickups').outerHTML=pickups();
        break;
      }
      el.textContent=remaining(due);
    }
    const host=document.querySelector('#mk-view .st-view[data-phase="ready"]');
    if(!host||noLongerValid(host))return;
    refreshAccess(host,stations.find(st=>st.zone===host.dataset.selected));
    const rest=host.querySelector('.st-deadline b');
    if(rest)rest.textContent=remaining(Number(host.dataset.due));
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshTicket()});
  setInterval(refreshTicket,30000);
  function routeGraphic(st, ride) {
    const [x,y]=st.at;
    const path=ride?`M47 164H${x===181?212:x}V${y}${x===181?'H181':''}`:`M47 164V105H${x}V${y}`;
    const trees=[[21,31],[36,42],[63,26],[83,39],[23,132],[20,145],[67,141],[76,151],[151,147],[164,147],[173,147],[244,119],[256,119],[317,175],[303,178],[319,35],[329,46],[259,58],[270,58],[88,190],[114,187],[128,187],[227,177]];
    const buildings=[[65,54,31,32],[4,56,21,36],[131,12,54,16],[196,35,17,44],[135,64,33,17],[296,16,15,51],[296,63,45,14],[83,114,44,19],[232,135,32,13],[287,107,52,19],[294,135,19,17],[226,191,77,9]];
    return `<svg class="st-map-art" viewBox="0 0 360 203" role="img" aria-label="从图书馆到${label(st.name)}的${ride?'骑行':'步行'}示意路线">
     <rect width="360" height="203" fill="#f6f2e9"/>
     <path d="M0 0H106V48Q54 56 0 45ZM8 111H37V150H6ZM128 45h53v49h-51ZM207 18H272V83H212ZM57 180H165V203H57ZM294 165H351V203H303Z" fill="#deead4"/>
     <path d="M200-14Q233 4 222 25T248 56Q270 62 245 83T278 106T313 93T374 107" stroke="#bedaeb" stroke-width="18" fill="none"/>
     <path d="M200-14Q233 4 222 25T248 56Q270 62 245 83T278 106T313 93T374 107" stroke="#d4ecf0" stroke-width="13" fill="none"/>
     <rect x="128" y="110" width="75" height="42" rx="21" fill="#e3b6a2"/><rect x="132" y="114" width="67" height="34" rx="17" fill="none" stroke="white"/><rect x="136" y="118" width="59" height="26" rx="13" fill="#aeca9b"/>
     <g stroke="#fff" stroke-width="5.5" fill="none"><path d="M0 51H203M0 19L360 20M119 0V204M181 16V100M212 0V220M283 0V203M327 0V209M0 95L362 93M0 142H121M0 182L356 186"/></g>
     ${['#e5dfd9','#fff'].map((fill,i)=>`<path d="M-5 105H370M47 0V215M0 164H365" stroke="${fill}" stroke-width="${i?11:14}" fill="none"/>`).join('')}
     ${buildings.map(([bx,by,w,h])=>`<rect x="${bx}" y="${by+3}" width="${w}" height="${h}" rx="2" fill="#cec5bc"/><rect x="${bx}" y="${by}" width="${w}" height="${h}" rx="2" fill="#e5dcd0" stroke="#d6cbbd"/>`).join('')}
     ${trees.map(([tx,ty],i)=>`<circle cx="${tx+1}" cy="${ty+2}" r="5" fill="#81ae82" opacity=".45"/><circle cx="${tx}" cy="${ty}" r="4.5" fill="${i%2?'#9bc192':'#acd09b'}"/>`).join('')}
     <g fill="#6b716e" font-size="10.4" text-anchor="middle" font-weight="500">
       <text x="166" y="135">操场</text><text x="81" y="74">学堂</text><text x="248" y="29">荷塘</text>
     </g>
     <path d="${path}" stroke="white" stroke-width="10" stroke-linejoin="round" fill="none"/>
     <path d="${path}" stroke="${ride?'#26806b':'#7e318b'}" stroke-width="6" stroke-linejoin="round" fill="none"/>
     <path d="${path}" stroke="white" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 10" fill="none" class="st-waypoints"/>
     <circle cx="47" cy="164" r="14" fill="#317acb" opacity=".18"/><circle cx="47" cy="164" r="7" fill="#2870b6" stroke="white" stroke-width="3"/>
     <rect x="17" y="176" width="60" height="21" rx="8" fill="white"/><text x="47" y="190" text-anchor="middle" font-size="12" fill="#365375">图书馆</text>
     <g transform="translate(${x} ${y})"><ellipse cy="3" rx="11" ry="3" fill="#8c577e" opacity=".25"/>
      <path d="M0 0C-5-8-14-16-14-24a14 14 0 0 1 28 0C14-16 5-8 0 0Z" fill="#702577" stroke="#fff" stroke-width="2"/>
      <circle cy="-24" r="5" fill="#ffdb8e"/>
     </g>
    </svg>`;
  }
  function routePanel(s,ride=false) {
    const distance=s.distance+(ride?80:0);
    const minutes=Math.max(2,Math.round(distance/(ride?188:76)));
    return `<div class="st-map">
      <div class="st-canvas">${routeGraphic(s,ride)}<span>模拟路线</span></div>
      <div class="st-walk-mode">
       ${control('walk',icon('walk')+'步行','',`aria-pressed="${!ride}"`)}
       ${control('ride',icon('cycle')+'骑行','',`aria-pressed="${ride}"`)}
       <strong>${minutes} 分钟</strong><small>${distance} 米</small>
      </div>
      <div class="st-itinerary">
        <span>图书馆南门</span><small>${ride?'沿南侧主路骑行，到达附近停车区后步行':'向北至林荫路，在第一个路口向东'}</small>
        <span>${label(s.name)}</span><small>${label(s.landmark)}</small>
      </div>
    </div>`;
  }
  function map(point){
    const s=findStation(point)||{...choices()[0],name:point||'约定交接点',landmark:'在双方约定的公共区域碰面，核对物品后再交接。'};
    return `<div class="st-view" data-selected="${s.zone}" data-point="${label(s.name)}">
      <div class="st-panel"><h2>${label(s.name)}</h2><div class="st-route-slot">${routePanel(s)}</div>
      <p class="st-tip">起点和道路为模拟示意。请与摊主确认具体位置，以校园实际通行为准。</p></div>
      ${action('back','返回预约','m-btn m-block')}</div>`;
  }
  function doorClick(door,host){
    const scene=door.closest('.st-illustration');
    const hint=scene.querySelector('.st-help span');
    const targeted=door.classList.contains('st-assigned');
    const name=door.getAttribute('aria-label').split('，')[0];
    const ready=scene.dataset.phase==='ready';
    const blocked=door.classList.contains('st-occupied');
    if(ready&&Date.now()>=Number(host.dataset.due)){
      hint.textContent='凭证已过期，请更换取货点重新预约。';
      return;
    }
    const station=stations.find(st=>st.zone===scene.dataset.zone);
    if(ready&&!refreshAccess(host,station))return;
    if(!ready&&scene.dataset.phase==='browse'&&!openAt(station,minutesAt())){
      hint.textContent=closedHint(station);
      return;
    }
    if(ready&&!targeted){
      const correct=scene.querySelector('.st-assigned');
      hint.textContent='这是其他寄存位，请点亮起的 '+correct.querySelector('.st-number').textContent+'。';
      track('取件纠错',name+' 与凭证不符');
      return;
    }
    if(blocked||scene.dataset.phase==='pending'){
      hint.textContent=blocked?name+' 使用中，不可开启。':'存件完成后才能取件。';
      track('查看柜位',name+' · '+(blocked?'已占用':'待存件'));
      return;
    }
    const open=door.getAttribute('aria-expanded')!=='true';
    for(const other of scene.querySelectorAll('.st-door'))other.setAttribute('aria-expanded',String(other===door&&open));
    if(ready){
      host.querySelector('.st-verify').hidden=!open;
      host.querySelector('[data-st=unlock]').hidden=open;
      hint.textContent=open?name+' 已开启，请核对商品。':name+' 已关闭，可再次开启。';
      if(open)host.querySelector('.st-verify').scrollIntoView({block:'nearest',behavior:'smooth'});
    }else{
      hint.textContent=open?name+' 空闲，寄存时自动分配。':name+' 已关闭。';
    }
    track(open?'开启寄存位':'关闭寄存位',name);
  }
  function chooseSite(button,host,s){
    if(button.getAttribute('aria-pressed')==='true')return;
    const previous=host.querySelector('.st-board');
    const preview=host.querySelector('.st-preview');
    if(preview){preview.innerHTML=summary(s);reveal(preview);}
    host.dataset.selected=s.zone;
    const input=host.querySelector('#mk-point');
    if(input){
      input.value=s.name;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    for(const option of host.querySelectorAll('.st-site')) option.setAttribute('aria-pressed',String(button===option));
    const routeOpen=previous.querySelector('[data-st=route]').getAttribute('aria-expanded')==='true';
    const ride=!!previous.querySelector('[data-st=ride][aria-pressed=true]');
    previous.outerHTML=board(s);
    const next=host.querySelector('.st-board');
    if(routeOpen)showRoute(next,s,ride);
    reveal(next);
    track('选择自取位置',s.name+' · '+hours(s));
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('button[data-st]');
    const host=button?.closest('.st-view');
    if(!host||button.dataset.mk)return;
    const zone=button.dataset.site||host.dataset.selected;
    const site=[...choices(),...choices(true),...stations].find(s=>s.zone===zone);
    if(!site)return;
    const name=host.dataset.point;
    const s=name&&site.name!==name?{...site,name,landmark:'在双方约定的公共区域碰面，核对物品后再交接。'}:site;
    switch(button.dataset.st){
      case 'door':doorClick(button,host);break;
      case 'nearby':nearby(button,host,s);break;
      case 'site':chooseSite(button,host,s);break;
      case 'unlock':
        doorClick(host.querySelector('.st-assigned'),host);
        break;
      case 'route':{
        const panel=host.querySelector('.st-route-slot');
        const open=button.getAttribute('aria-expanded')!=='true';
        if(open&&!panel.innerHTML)panel.innerHTML=routePanel(s);
        fold(button,panel,open);
        track(open?'查看取件路线':'收起取件路线',s.name);
        break;
      }
      case 'ride':case 'walk':{
        if(button.getAttribute('aria-pressed')==='true')return;
        const ride=button.dataset.st==='ride';
        const panel=host.querySelector('.st-route-slot');
        panel.innerHTML=routePanel(s,ride);
        panel.querySelector('[aria-pressed=true]').focus({preventScroll:true});
        reveal(panel.querySelector('.st-canvas'));
        reveal(panel.querySelector('.st-itinerary'));
        track('切换路线',s.name+' · '+(ride?'骑行':'步行'));
        break;
      }
      case 'owl':{
        const help=host.querySelector('.st-explain');
        const open=button.getAttribute('aria-expanded')!=='true';
        fold(button,help,open);
        track('取件说明',open?'展开':'收起');
      }
    }
  });
  window.campusStation={connect,pickup,order,map,lobby,pickups,panels,restorePanels,teaser,isNight,canAccess,expired,expiry,refreshTicket};
})();

