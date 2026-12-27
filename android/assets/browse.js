// Category paths are independent of the current keyword and can be saved with alerts.
// Opening a filter drawer only changes the view; applying a filter changes the list.
(() => {
  'use strict';
  const roots=['教材','宿舍','出行','运动','数码'];
  // Rows map product families in catalog.js, not individual configurations.
  // Keep the topic hierarchy shallow for broad categories with only a few items.
  const taxonomy = {
    sport: [
      ['装备/球拍/网球拍',7],['装备/球拍/羽毛球拍',3],['装备/球拍/乒乓球拍',4],
      ['装备/球类/篮球',0],['装备/球类/足球',1],['装备/球类/排球',2],
      ['装备/滑板轮滑/轮滑鞋',10],['装备/滑板轮滑/长板',11],['装备/飞盘',21],['装备/登山杖',22],
      ['健身/力量训练/哑铃',6],['健身/力量训练/弹力带',9],['健身/力量训练/引体杆',16],['健身/力量训练/健腹轮',19],
      ['健身/瑜伽垫',5],['健身/泡沫轴',17],['健身/跳绳',8],
      ['鞋服护具/运动鞋/跑鞋',12],['鞋服护具/运动鞋/羽毛球鞋',13],['鞋服护具/手套/拳击手套',14],
      ['鞋服护具/手套/守门员手套',24],['鞋服护具/泳镜',15],['鞋服护具/护腕',18],
      ['配件/运动水壶',20],['配件/计时器',23]
    ],
    tech: [
      ['影音/耳机/入耳式',4],['影音/耳机/头戴式',5],['影音/音箱',6],['影音/麦克风',8],['影音/投影仪',24],
      ['电脑平板/笔记本',16],['电脑平板/平板电脑',14],['电脑平板/阅读器',2],['电脑平板/显示器',15],
      ['电脑外设/键鼠/键盘',0],['电脑外设/键鼠/鼠标',1],['电脑外设/手柄',18],
      ['电脑外设/扩展存储/扩展坞',13],['电脑外设/扩展存储/移动硬盘',11],['电脑外设/数位板',23],
      ['电脑外设/电脑支架',10],['电脑外设/内胆包',21],
      ['摄影/相机/数码相机',7],['摄影/相机/拍立得',22],['摄影/摄像头',17],['摄影/三脚架',9],['摄影/照片打印',19],
      ['充电/充电宝',3],['充电/充电头',12],['智能穿戴/运动手表',20]
    ],
    dorm: [
      ['桌面学习/照明/台灯',1],['桌面学习/照明/夜灯',11],['桌面学习/书架',24],['桌面学习/折叠桌',6],
      ['桌面学习/笔袋',3],['桌面学习/留言板',22],['桌面学习/闹钟',18],
      ['收纳清洁/收纳盒',2],['收纳清洁/编织篮',14],['收纳清洁/洗衣袋',12],
      ['收纳清洁/晾衣架',16],['收纳清洁/垃圾桶',19],['收纳清洁/帆布袋',21],
      ['餐具水杯/餐具',7],['餐具水杯/水杯',8],['餐具水杯/饭盒',9],
      ['起居/坐垫',5],['起居/毛毯',15],['起居/拖鞋',17],['起居/台镜',4],
      ['起居/小电器/风扇',0],['起居/小电器/加湿器',10],
      ['装饰/绿植',23],['装饰/花瓶',13],['装饰/玩偶',20]
    ],
    travel: [
      ['骑行/自行车/通勤车',6],['骑行/自行车/公路车',7],['骑行/自行车/折叠车',8],['骑行/自行车/山地车',9],
      ['骑行/安全防护/头盔',4],['骑行/安全防护/车锁',5],['骑行/安全防护/车灯',14],
      ['骑行/车载配件/车篮',2],['骑行/车载配件/手机支架',13],['骑行/车载配件/货架',19],
      ['骑行/车载配件/车把包',16],['骑行/打气筒',15],
      ['箱包/行李箱',0],['箱包/双肩包',1],['箱包/手提包',12],['箱包/单肩包',18],['箱包/收纳包',11],
      ['旅行用品/颈枕',10],['旅行用品/证件夹',17],['旅行用品/雨伞',3],
      ['露营/防潮垫',20],['露营/折叠椅',21],['露营/帐篷',22],['露营/露营灯',23],['露营/睡袋',24]
    ],
    text: [
      ['理学/基础数学/高等数学',0,1,2,3,4,5],['理学/基础数学/线性代数',6,7],['理学/基础数学/概率统计',8],
      ['理学/基础数学/微积分',9,10],['理学/数学进阶/分析与方程',11,12,16,17,18],
      ['理学/数学进阶/代数与几何',13,14],['理学/数学进阶/离散与运筹',15,19],
      ['理学/物理/大学物理',20,21],['理学/物理/实验',22],['理学/物理/量子力学',23],
      ['工学/力学',24,25,26,38],['工学/机械与制图',27,28],['工学/电子与控制',29,30,31,32,33],
      ['工学/热学与材料',34,35,36],['工学/建筑与土木',37,39],
      ['计算机/数据结构与算法',48,49,50],['计算机/系统与网络',51,52,53,54,55],
      ['计算机/图形与软件',56,57],['计算机/人工智能',58,59,60,61],['计算机/编程语言',62,63,64],
      ['生化环境/化学',40,41,42,43],['生化环境/生物',44,45,46],['生化环境/环境',47],
      ['设计/交互与研究',65,66,67,68],['设计/视觉与艺术',69,70,71],['设计/工业设计',72],
      ['经管/经济学',73,74,75],['经管/管理与营销',76,79,80],['经管/会计与金融',77,78],['经管/统计学',81],
      ['人文/社科与心理',82,83],['人文/哲学与艺术',84,85],
      ['外语/英语/综合教程',86,87],['外语/英语/四六级',88,89],['外语/日语',90],['外语/德语',91]
    ]
  };
  const parent={text:'教材',tech:'数码',dorm:'宿舍',travel:'出行',sport:'运动'};
  const originals={book:'text-0',lamp:'dorm-1',clock:'dorm-18',cup:'dorm-8',pair:'sport-3',
    single:'sport-3',bike:'travel-6',headphones:'tech-5'};
  const paths=new Map(), children=new Map(), aliases=new Map();
  const drawers=new WeakMap();
  const route=(f)=>!f.cat||f.cat==='全部'?[]:[f.cat,...(Array.isArray(f.path)?f.path:[])];
  const key=route=>route.join('/');
  const within=(path,trail)=>trail.every((item,i)=>path[i]===item);
  const number=n=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:2});
  const icon=(name,size=15)=>{
    const d={
      arrow:'m9 6 6 6-6 6',back:'m15 6-6 6 6 6',down:'m6 9 6 6 6-6',
      close:'m6 6 12 12M18 6 6 18',check:'M4 12l5 5 11-11',
      grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
      clean:'M20 10a8 8 0 1 0-2 8M20 4v6h-6'
    };
    return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d[name]+'"/></svg>';
  };
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  function init(sample){
    paths.clear();children.clear();aliases.clear();
    for(const [family,groups] of Object.entries(taxonomy)){
      for(const [trail,...indices] of groups){
        const path=[parent[family],...trail.split('/')];
        for(const index of indices)paths.set(family+'-'+index,path);
        for(let i=1;i<path.length;i++){
          const k=key(path.slice(0,i));
          if(!children.has(k))children.set(k,new Set());
          children.get(k).add(path[i]);
        }
      }
    }
    for(const p of sample){
      const path=known(p);
      if(!path)continue;
      // Match locally listed goods too, preferring a specific name over a short suffix.
      const terms=[path.at(-1),String(p.name||'').split(/[ ·]/)[0]];
      if(!aliases.has(p.cat))aliases.set(p.cat,new Map());
      for(const x of terms)if(x.length>=2)aliases.get(p.cat).set(x,path);
    }
    for(const [cat,terms] of aliases)aliases.set(cat,[...terms].sort((a,b)=>b[0].length-a[0].length));
  }
  function known(p){
    const id=originals[p.id]||String(p.id).replace(/^((?:dorm|sport|tech|travel)-\d+)-\d+$/,'$1');
    const route=paths.get(id);
    return route?.[0]===p.cat?route:null;
  }
  function pathFor(p){
    const direct=known(p);
    if(direct)return direct;
    const title=String(p.name||'').replace(/高数(?!学)/g,'高等数学').replace(/羽拍/g,'羽毛球拍');
    return aliases.get(p.cat)?.find(([term])=>title.includes(term))?.[1]||[p.cat,'其他'];
  }
  function match(p,f){
    if(!f.cat||f.cat==='全部')return true;
    if(f.cat!==p.cat)return false;
    if(!Array.isArray(f.path)||!f.path.length)return true;
    const path=pathFor(p);
    return f.path.every((name,i)=>name===path[i+1]);
  }
  const button=(id,label,cls='',attrs='')=>'<button type="button" data-mk="browse:'+esc(id)+'" class="'+cls+'" '+attrs+'>'+label+'</button>';
  function hierarchy(current,available,counts,home){
    if(!current.length)return '';
    const all=key(current),leaf=!children.has(all);
    const parentTrail=leaf?current.slice(0,-1):current;
    const branch=key(parentTrail);
    const toParent='go/'+key(current.slice(0,-1));
    const crumbs=current.map((part,i)=>{
      const last=i===current.length-1;
      return (i?icon('arrow',11):'')+(last?'<strong aria-current="page">'+esc(part)+'</strong>':button('go/'+key(current.slice(0,i+1)),esc(part),'br-ancestor'));
    }).join('');
    const count=home?'<small class="br-count" aria-live="polite">'+(counts.get(all)||0)+' 件</small>':'';
    const siblings=[...children.get(branch)||[]];
    if(available.has(branch+'/其他'))siblings.push('其他');
    const options=siblings.filter(label=>available.has(branch+'/'+label)||label===current.at(-1)).map(label=>{
      const k=branch+'/'+label,selected=k===all;
      const info=home?'<small>'+(counts.get(k)||0)+'</small>':'';
      return button(selected?toParent:'go/'+k,esc(label)+info+(selected?icon('check',13):children.has(k)?icon('arrow',12):''),
        'br-option'+(selected?' br-selected':''),'aria-pressed="'+selected+'"');
    }).join('');
    const back=home?'':button(toParent,icon('back',16),'br-back','aria-label="返回上级分类"');
    return '<section class="br-level"><div class="br-summary">'+back+
      '<nav aria-label="分类路径" class="br-crumbs">'+crumbs+'</nav>'+count+button('go/','清空','br-clear','aria-label="清空分类"')+'</div>'+
      (options?'<div class="br-branches">'+options+'</div>':'')+'</section>';
  }
  function drawer(f,mode,available,total,current){
    if(!mode)return '';
    let body='',label='';
    if(mode==='index'){
      label='全部分类';
      for(const root of roots){
        const sub=[...children.get(root)||[]];
        if(available.has(root+'/其他'))sub.push('其他');
        const sections=sub.filter(name=>available.has(root+'/'+name)).map(name=>button('go/'+root+'/'+name,esc(name),'br-sub')).join('');
        body+='<div class="br-index-row">'+button('go/'+root,root+icon('arrow',11),'br-root')+'<div>'+sections+'</div></div>';
      }
    }else{
      const choices={
        max:[['','不限'],[30,'30 元内'],[50,'50 元内'],[100,'100 元内'],[150,'150 元内'],[300,'300 元内']],
        dist:[[3000,'不限'],[300,'300 米内'],[500,'500 米内'],[1000,'1 公里内']],
        sort:['综合','价格最低','距离最近'].map(v=>[v,v])
      };
      label={max:'最高价',dist:'距离范围',sort:'排序方式'}[mode];
      const preset=choices[mode].map(([v,t])=>{
        const selected=String(f[mode]??'')===String(v);
        return button(mode+'/'+v,t+(selected?icon('check',14):''),'br-option'+(selected?' br-selected':''),'aria-pressed="'+selected+'"');
      }).join('');
      body='<div class="br-branches">'+preset+'</div>';
      if(mode==='max'){
        body+='<div class="br-budget"><label for="br-max">自定上限</label><input id="br-max" '+(drawers.get(f)?.invalid?'aria-invalid="true" aria-describedby="br-error" ':'')+'type="number" inputmode="decimal" min="0.01" max="999999" step="0.01" placeholder="元" value="'+esc(drawers.get(f)?.draft??(Number(f.max)||''))+'">'+button('apply','确定','br-apply')+'</div>';
        if(drawers.get(f)?.invalid)body+='<div role="alert" id="br-error" class="br-invalid">请输入 0.01 至 999999 元之间的金额，最多两位小数。</div>';
      }
    }
    const hits=mode==='index'||current.length?'':'<small aria-live="polite">'+total+' 件</small>';
    return '<div class="br-drawer" data-mode="'+mode+'"><div class="br-drawer-top"><b>'+label+'</b>'+hits+button('close','收起'+icon('close',14),'br-clear')+'</div>'+body+'</div>';
  }
  function panel(f,allItems,page){
    const home=page==='home';
    const current=route(f);
    const available=new Set(),counts=new Map();
    let total=0;
    if(home||current.length){
      for(const p of allItems){
        const path=pathFor(p);
        const eligible=(!f.max||p.price<=Number(f.max))&&p.dist<=Number(f.dist||3000)&&(!f.grade||['九成新','全新'].includes(p.grade));
        if(eligible&&within(path,current))total++;
        let k='';
        for(const part of path){
          k+=(k?'/':'')+part;
          available.add(k);
          if(eligible)counts.set(k,1+(counts.get(k)||0));
        }
      }
    }
    const rootsUI='<div class="m-tabs br-tabs" role="group" aria-label="商品分类">'+['全部',...roots].map(root=>{
      const selected=(f.cat||'全部')===root;
      return button('go/'+(root==='全部'?'':root),root,selected?'m-on':'','aria-pressed="'+selected+'"');
    }).join('')+'</div>';
    const branches=hierarchy(current,available,counts,home);
    if(!home)return '<section class="br-browser">'+rootsUI+branches+'</section>';
    const mode=drawers.get(f)?.mode;
    const toggle=(id,label,active=false)=>button('open/'+id,label+(id==='index'?'':icon('down',15)),
      'br-toggle'+(active||mode===id?' br-on':''),'aria-expanded="'+(mode===id)+'"');
    const toolbar='<div class="br-tools">'+toggle('index',icon('grid',14)+'分类')+toggle('sort',f.sort||'综合',f.sort&&f.sort!=='综合')+
      toggle('max','价格',!!f.max)+toggle('dist','距离',Number(f.dist)<3000)+
      button('grade','<span>'+icon('check',12)+'</span>九成新以上','br-toggle'+(f.grade?' br-on':''),'aria-pressed="'+!!f.grade+'"')+'</div>';
    const badges=[];
    if(f.max)badges.push(['max','≤ ¥'+number(f.max)]);
    if(Number(f.dist)<3000)badges.push(['dist',number(f.dist)+' 米内']);
    const active=f.grade||badges.length||(f.sort&&f.sort!=='综合');
    const selected=badges.map(([k,v])=>button('remove/'+k,v+icon('close',13),'br-tag','aria-label="移除'+v+'限制"')).join('');
    const count=current.length || (mode && mode!=='index')?'':'<b aria-live="polite">'+total+' 件商品</b>';
    const status=active?'<div class="br-status">'+count+selected+button('clear',icon('clean',14)+'重置','br-reset')+'</div>':'';
    return '<section class="br-browser">'+rootsUI+branches+toolbar+drawer(f,mode,available,total,current)+'</section>'+status;
  }
  function act(id,f){
    const [action,...args]=String(id).split('/');
    const v=args[0];
    const prev=drawers.get(f)?.mode;
    // Presets apply immediately. Only a panel toggle or category navigation
    // closes the open picker. Replacing an invalid budget clears its error.
    if(['go','open','close'].includes(action))drawers.delete(f);
    else if(prev==='max' && (['max','apply','clear'].includes(action)||(action==='remove' && v==='max')))drawers.set(f,{mode:prev});
    if(typeof document!=='undefined' && (action==='go' || (action==='open' && prev!==v))){
      requestAnimationFrame(()=>{
        const panel=document.querySelector('#mk-view .br-browser');
        if(!panel || (panel.dataset.pin && panel.dataset.pin!=='normal'))return;
        if(action==='go' && panel.dataset.pin && panel.querySelector('.br-selected') && innerHeight>530)return;
        const bounds=panel.getBoundingClientRect();
        const height=window.visualViewport?.height||window.innerHeight;
        const safe=Math.max(0,document.querySelector('#qBar')?.getBoundingClientRect().bottom||0)
          +(document.querySelector('#market .m-header')?.offsetHeight||0)+10;
        // During expansion the panel itself is still clipped to its previous height.
        const bottom=panel.lastElementChild.getBoundingClientRect().bottom;
        if(bottom>height-155||bounds.top<safe-20)
          window.scrollBy({top:bounds.top-safe,behavior:window.marketMotion.scrollBehavior()});
      });
    }
    switch(action){
      case 'go':
        f.cat=v||'全部';
        f.path=args.slice(1);
        return '分类 · '+(route(f).join(' > ')||'全部');
      case 'open':
        if(prev===v)return '收起筛选';
        drawers.set(f,{mode:v});
        return '展开'+({max:'价格',dist:'距离',sort:'排序',index:'分类总览'})[v];
      case 'close':return '收起筛选';
      case 'grade':
        f.grade=!f.grade;
        return '成色 · '+(f.grade?'九成新以上':'不限');
      case 'apply':{
        const el=document.getElementById('br-max');
        const max=Number(el?.value);
        if(!max||!el.checkValidity()||max<.01||max>999999){
          drawers.set(f,{mode:'max',invalid:true,draft:el?.value||''});
          return '价格输入无效';
        }
        f.max=String(max);
        return '最高价 · '+f.max+' 元';
      }
      case 'max': f.max=v;return '最高价 · '+(v?v+' 元':'不限');
      case 'dist': f.dist=Number(v);return '距离 · '+(f.dist===3000?'不限':v+' 米内');
      case 'sort': f.sort=v;return '排序 · '+v;
      case 'remove':
        if(v==='max')f.max='';
        if(v==='dist')f.dist=3000;
        return '移除'+(v==='max'?'价格上限':'距离限制');
      case 'clear':
        Object.assign(f,{max:'',dist:3000,sort:'综合',grade:false});
        return '重置筛选 · 保留当前分类';
    }
    return '';
  }
  function editBudget(f,input){
    // Keep the unsubmitted amount through re-renders, e.g. a change of condition.
    drawers.set(f,{mode:'max',draft:input.value});
    if(!input.hasAttribute('aria-invalid'))return;
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    document.getElementById('br-error')?.remove();
  }
  if(typeof document!=='undefined')document.addEventListener('keydown',e=>{
    if(e.target.id==='br-max'&&e.key==='Enter'){
      e.preventDefault();
      e.target.parentElement.querySelector('.br-apply')?.click();
    }
  });
  window.campusBrowse={init,panel,match,act,pathFor,editBudget};
})();
