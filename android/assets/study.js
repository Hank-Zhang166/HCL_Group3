(()=>{
'use strict';
const api=window.Experiment;
const $=id=>document.getElementById(id);
const host=document.createElement('div');
host.id='qx-study';
host.innerHTML='<div class="q-bar" id="qBar"></div><div class="q-cover" id="qCover"></div><div class="q-modal" id="qModal"></div>';
document.body.append(host);
const picker=document.createElement('dialog');
picker.id='qx-picker';
host.append(picker);
const bar=$('qBar'),cover=$('qCover'),modal=$('qModal');
const tasks=[null,
 ['约好面交','今晚你想在校内买一本《高等数学》第七版上册，预算 30 元。请搜索这本书，查看卖家信誉，再和对方约好今晚 20:00 当面交书，等对方确认。'],
 ['出一本书','你有一本《高等数学》第七版下册想卖。请用提供的示例图和 AI 草稿，补充书里“有笔记”这一点。你决定卖 26 元，请按这个价格发布。'],
 ['认识「帮我找」','你想买一支不超过 35 元的羽毛球拍。请新建一条提醒，等集市通知你有新货，再从匹配结果打开那支单拍。']
];
const protocol=window.studyProtocol;
for(const [id,values] of Object.entries(protocol.goals))tasks[Number(id)]=values.slice(1);
let order=protocol.orders.X,position=0,trial=null,certainty=0;
const formal=()=>task>=4;
const formalTitle=()=> '正式第'+(position<7?'一':'二')+'轮 · '+((position-3)%4+1)+' / 4';
const icons={study:'M5 5H3V21H21V5H19 M8 3H16V7H8Z M7 12L10 15L17 10',close:'M6 6L18 18M18 6L6 18',pause:'M8 5V19M16 5V19',tick:'M4 12L10 18L20 6',folder:'M3 6H10L13 9H21V20H3Z M3 10V4H10L13 7H20'};
const icon=(key,size=20)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>';
Object.assign(icons,{down:'M6 9l6 6 6-6',undo:'M8 5 3 10l5 5 M3 10h11a6 6 0 0 1 6 6v2',arrow:'M5 12h14m-6-6 6 6-6 6',info:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 7v5m0 4v.1',share:'M4 11v9h16v-9M12 15V3m-5 5 5-5 5 5'});
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const b=(id,text,cls='')=>'<button type="button" class="'+cls+'" data-q="'+id+'"'+
 (id==='close'||id==='picker-close'?' aria-label="关闭"':'')+'>'+text+'</button>';
const main=(id,text)=>b(id,text,'q-primary');
const panel=html=>'<div class="q-panel">'+html+'</div>';
const title=html=>'<div class="q-nav">'+html+'</div>';
const tail=html=>'<div class="q-push">'+html+'</div>';
const error='<div class="q-error" id="qError" role="alert"></div>';
const input=(id,desc)=>'<textarea id="'+id+'" aria-label="'+desc+'" maxlength="600" placeholder="'+desc+'"></textarea>';
let active=false,av=false,paused=false,task=0,phase='',overlay='',ticker=0,code='',rating=0,donePending='',studyError=false,preparing=false;
let config={},detected=false,priorHelp=null;
// Native monotonic time owns pause and foreground accounting. The local clock
// also lets the study run in the offline test harness.
const MIN=60000, TASK_END=26*MIN, SESSION_END=30*MIN;
let localPause=0,stageLimit=false,deadlineShown=false,netSignal=0,tour=null;
let promptEnabled=false,promptCount=0,promptAt=-Infinity,quietSince=0,prompted=false;
let observations=new Map(),sus=[],probes=[],submittedFeedback=false;
const surveyPhase=()=>['sus','probe','feedback'].includes(phase);
const netNow=()=>typeof api?.elapsedNet==='function'?api.elapsedNet():Math.max(0,(paused?pauseOrigin:api.elapsed())-localPause);
function resetStudy(){
 localPause=0;stageLimit=false;deadlineShown=false;tour=null;netSignal=0;priorHelp=null;
 observations=new Map();sus=[];probes=[];submittedFeedback=false;trial=null;finishedGuide=null;
 promptEnabled=av;promptCount=0;promptAt=-Infinity;quietSince=0;prompted=false;
}
window.studyActive=false;
function event(type,detail=''){if(active)api.event(type,String(detail).slice(0,1800))}
window.studyEvent=(type,detail)=>{
 if(active&&phase==='tour'){
  if(!paused&&type==='功能操作')recordTour(detail);
  event(type,detail);
 }else if(active&&phase==='doing'){
  if(trial&&!paused)observeAction(type,detail);
  if(type==='返回'){event('返回',detail);type='页面'}
  event(type,detail);
  if(trial&&!paused)trial.sample(type,detail,window.marketSnapshot());
  queueGuide();
 }
};
function stage(page,type,detail=''){if(active)api.stage(task,page,type,String(detail))}
function sync(){
 const covered=!!(cover.innerHTML||modal.innerHTML);
 document.body.classList.toggle('qx-cover',covered);
 document.body.classList.toggle('qx-session',active);
 $('market').inert=covered;
 bar.inert=cover.inert=!!modal.innerHTML;
}
function screen(name,html){
 if(phase==='celebrate')stopShow();
 if(picker.open)picker.close();
 if(name!=='doing')guide=null;
 phase=name;cover.innerHTML=html?'<div class="q-card">'+html+'</div>':'';
 cover.dataset.phase=name;
 cover.scrollTop=0;sync();toolbar();
}
function sheet(name='',html=''){
 overlay=name;modal.innerHTML=html?'<div class="q-sheet" role="dialog" aria-modal="true">'+html+'</div>':'';
 sync();
}
const fmt=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
function clock(){
 if(!active||!$('qClock'))return;
 const now=api.elapsed();
 const net=netNow();
 $('qClock').textContent=fmt(net);
 if($('qBreak'))$('qBreak').textContent=fmt(Math.max(0,now-pauseOrigin));
 if(paused||studyError)return;
 if(net>=SESSION_END){finishLimit();return}
 if(net>=TASK_END&&!surveyPhase()){finishTasks();return}
 const nearTaskEnd=!surveyPhase()&&net>=TASK_END-MIN;
 const nearEnd=net>=SESSION_END-MIN;
 const notice=$('qDeadline');
 if(notice){
  notice.hidden=!nearTaskEnd&&!nearEnd;
  if(!notice.hidden){
   notice.textContent=nearEnd?'距自动保存还有 '+fmt(SESSION_END-net+999):'还剩 '+fmt(TASK_END-net+999)+' 进入问卷，未完成的题会单独记录。';
   if(!deadlineShown){deadlineShown=true;event('时长提示',nearEnd?'保存倒计时':'任务倒计时')}
  }
 }
 if(phase==='tour'&&tour){
  const left=MIN-(net-tour.start);
  if(left<=0){endTour();return}
  $('qTourTime').textContent=Math.ceil(left/1000)+' 秒';
  $('qTourProgress').style.width=Math.min(100,100*left/MIN)+'%';
 }
 if(av&&net-netSignal>=400){
  netSignal=net;
  const level=api.level();
  if(level>140){
   if(!detected)event('收音检查',(phase==='practice'?'':'练习后')+'检测到麦克风输入');
   detected=true;quietSince=net;
  }
  if(phase==='practice'&&$('qSound')){
   $('qSound').textContent=detected?'已检测到麦克风输入，请保持现在的音量。':'请说一句话。如果一直没有声音，请检查手机的麦克风开关。';
   const intensity=Math.min(1,Math.log10(1+level)/4.2);
   document.querySelectorAll('.q-burst i').forEach(i=>i.style.transform='scaleY('+Math.max(.08,intensity)+')');
  }
  speechPrompt(net,nearTaskEnd||nearEnd);
 }
}
function speechPrompt(net,nearEnd){
 const hint=$('qSpeak');
 if(!hint)return;
 if(!hint.hidden){
  if(net-promptAt>=8500||nearEnd||!promptEnabled)hint.hidden=true;
  return;
 }
 if(!promptEnabled||!detected||prompted||overlay||picker.open||nearEnd||promptCount>=3)return;
 if(net-quietSince<45000||net-promptAt<120000)return;
 promptCount++;promptAt=net;prompted=true;
 hint.hidden=false;
 event('出声提醒','第 '+promptCount+' 次 · 45 秒未检测到明显输入');
}
function finishTasks(){
 stageLimit=true;
 event('计时节点','26 分钟任务段结束');
 savePending();
 if(phase==='doing'||phase==='brief')stage('任务计时结束','任务限时','任务段计时结束');
 donePending='';trial=null;guide=null;finishedGuide=null;
 if(overlay!=='exit')sheet();
 beginSUS();
}
function finishLimit(){
 if(!active)return;
 event('计时节点','30 分钟有效时长已到');
 savePending();
 if(phase==='doing'||phase==='brief')stage('任务计时结束','任务限时','30 分钟有效时长已到');
 stop('限时中止');
}
function toolbar(){
 if(!active){bar.innerHTML='';sizeBar();return}
 bar.innerHTML='<div class="q-toolbar"><div class="q-time"><strong><b class="'+(av?'':'log')+'"></b><span id="qClock">0:00</span></strong><small>'+(av?'录屏与录音':'仅记录操作')+'</small></div>'+
 (phase==='doing'?(formal()?b('giveup','放弃本题','q-details'):b('details','教学 '+task+'/3 '+icon('down',15),'q-details')):'')+b('pause',icon('pause',16)+'暂停','q-pause')+b('exit','退出')+'</div>'+
 '<div id="qDeadline" role="status" hidden></div>'+
 (phase==='tour'?'<section class="q-tour"><span><b>自由探索 · <span id="qTourTime">60 秒</span></b><small>按自己的兴趣逛逛，边看边说。</small></span>'+b('tourEnd','逛好了','q-tour-end')+'<div><i id="qTourProgress"></i></div></section>':'')+
 (phase==='doing'&&formal()&&promptEnabled?'<div id="qSpeak" hidden role="status"><span>可以继续说说你现在的想法。</span>'+b('disableNudge','关闭提醒')+'</div>':'')+
 (phase==='doing'?(formal()?'<section class="q-objective" aria-label="本题目标"><p><b>'+formalTitle()+'</b>'+esc(tasks[task][1])+'</p>'+b('submit','我做完了','q-submit')+'</section>':'<section id="qGuide" aria-label="分步任务"></section>'):'');
 sizeBar();$('qClock').textContent=fmt(netNow());
}
function sizeBar(){
 if(active)document.body.style.setProperty('--study-height',Math.ceil(bar.getBoundingClientRect().height)+'px');
 else document.body.style.removeProperty('--study-height');
}
new ResizeObserver(sizeBar).observe(bar);
// Each step follows the marketplace's live data rather than its screen count.
const steps=[null,
 ['搜索教材','选对版本','查看信誉','选择面交','发送预约','等待确认'],
 ['选择示例图','生成草稿','补充笔记','填写售价','预览商品','确认发布'],
 ['新建提醒','填写物品','设置预算','开启提醒','等候新货','查看匹配','打开单拍']
];
let guide=null,finishedGuide=null;
const clean=s=>String(s??'').toLowerCase().replace(/[\s·，。()（）《》、\-]/g,'');
const cue=(step,hint,error=false)=>({step,hint,error});
const wrong=(step,hint)=>cue(step,hint,true);
const partial=(step,hint)=>({...cue(step,hint),partial:true});
const typing=id=>document.activeElement?.id==='mk-'+id;
const distanceTo=(id,dist,db)=>window.neighborhood.locate({id,dist,place:''},db.profile.residence).dist;
const fits=(id,cat,filters)=>window.campusBrowse.match({id,cat},filters);
const racketTerm=value=>clean(value).replace(/yumaoqiupai|ymqp/g,'羽毛球拍');
const prefix=(value,...terms)=>terms.some(term=>term.startsWith(clean(value)));
function moneyCue(step,id,value,price,label,submit){
 const amount=String(value??'').trim();
 const name=id==='budget'?'预算':'售价';
 const instruction='请在「'+label+'」里输入 '+price+'，不用写“元”。';
 if(!amount)return cue(step,(submit?name+'还没填。':'')+instruction,submit);
 if(!submit&&typing(id)&&String(price).startsWith(amount))return partial(step,instruction);
 return wrong(step,'这次的'+name+'是 '+price+' 元。请把「'+label+'」里的 '+amount+' 改成 '+price+'。');
}
function bookGuide(s,submit=false){
 const {page,pid,db,filter,appointment}=s;
 const order=db.orders.book;
 if(order&&order.stage!=='canceled'&&order.mode==='面交'&&order.time==='20:00'&&order.day==='今天'&&db.seenTrust)
  return cue(6,'预约已发给松栗同学。稍等片刻，对方确认后就完成了。');
 if(page==='home')return cue(1,'点集市上方的搜索框，搜索“高等数学”。');
 if(page==='search'){
  if(!clean(filter.q))return cue(1,submit?'搜索框还是空的。输入“高等数学”，再点「搜索」。':'输入“高等数学”，找到第七版上册。',submit);
  if(!fits('book','教材',filter))return wrong(1,'当前分类找不到这本教材。把分类切回「全部」。');
  if(filter.grade)return wrong(1,'这本书是八成新。再点一下「九成新以上」，取消成色限制。');
  if(filter.max&&Number(filter.max)<25)return wrong(1,'这本书卖 25 元。点「价格」，把最高价改为 30 元。');
  if(filter.dist<distanceTo('book',300,db))return wrong(1,'这本书超出了查找范围。点「距离」，选择 3000 米。');
  if(!$('mk-results')?.querySelector('[data-mk="detail:book"]')){
   if(!submit&&typing('query')&&prefix(filter.q,'高等数学','高数','gaoshu','gaodengshuxue'))
    return partial(1,'继续输入“高等数学”，再点「搜索」。');
   return wrong(1,'还没找到指定版本。把搜索词改成“高等数学”，再点「搜索」。');
  }
  return cue(2,'打开 30 元以内的《高等数学》第七版上册。注意区分上、下册。');
 }
 if(pid!=='book'||!s.foundBook){
  if(clean(filter.q)&&page==='detail')return wrong(2,'这件商品不符合要求。点「上一步」，选《高等数学》第七版上册，价格 25 元。');
  return wrong(1,'请点「上一步」回到集市，从顶部搜索“高等数学”。');
 }
 if(!db.seenTrust){
  if(page==='detail')return cue(3,'点「松栗同学」旁的 4.8 分信誉卡，查看成交记录和买家评价。');
  return wrong(3,'还没查看摊主信誉。点「上一步」回到教材详情，点松栗同学的评分卡。');
 }
 if(page==='meet'){
  const {day,time,point,timeChosen}=appointment;
  if(day!=='今天')return wrong(5,'你选了'+day+'。把「日期」改回今天，面交时间选 20:00。');
  if(!point?.trim())return wrong(5,'还没填面交地点。请在「面交地点」输入“第一食堂南门”。');
  if(time!=='20:00'){
   if(submit||timeChosen)return wrong(5,'当前时间是 '+time+'。点下方的「20:00」，再发送预约。');
   return cue(5,'日期保留今天，时间选 20:00。确认地点后，点「发送面交预约」。');
  }
  return cue(5,'已选今天 20:00。核对面交地点，点「发送面交预约」。');
 }
 if(page==='pickup')return s.stack.at(-1)?.page==='meet'
  ?wrong(5,'你改选了自取柜。点「上一步」回到面交页，再约今天 20:00。')
  :wrong(4,'你选了自取柜。这次要当面交书，点「上一步」后选「约面交」。');
 if(page==='map')return cue(5,'看完地点后返回预约页，选择今天 20:00 并发送预约。');
 if(['trust','detail','chat'].includes(page))return cue(4,'点页面下方的「约面交」，约松栗同学今晚见面。');
 return wrong(4,'点「上一步」回到上册详情或信誉页，再选「约面交」。');
}
function draftGuide(s,submit=false){
 const {db,page}=s,d=db.draft;
 if(page==='home')return cue(1,'点底部「发布」，选择《高等数学》下册的示例图。');
 if(!['publish','edit','preview','why','versions'].includes(page))
  return wrong(1,'这次要卖一本教材。点「上一步」返回，再点底部「发布」。');
 if(d.img!==5){
  if(d.media||d.photo||d.img!=null)return wrong(1,'选错了示例图。点图片旁的「移除」，再选「高数 · 下册」。');
  return cue(1,submit?'还没有图片。请在页面顶部选择「高数 · 下册」示例图。':'选「高数 · 下册」示例图，书名和分类会自动填好。',submit);
 }
 const title=clean(d.name);
 if(!title.includes('高等数学')||!/(第七版|第7版)/.test(title)||!title.includes('下册'))
  return wrong(1,'请把「商品名称」改为“高等数学 第七版下册”。');
 if(d.cat!=='教材')return wrong(1,'这本书的分类应是「教材」。点「分类」重新选择。');
 if(!d.usedAI)return cue(2,(submit?'还没生成草稿。':'')+'点「生成 AI 草稿」，让系统先写一份介绍。',submit);
 if(page==='why'||page==='versions')return cue(3,'查看后，点左上角返回，继续编辑草稿。');
 const desc=clean(d.desc);
 const negative=/(没有|无|未见|不含|没|不存在|未发现).{0,5}笔记/.test(desc);
 if(negative)return wrong(3,'描述里写成了没有笔记。删掉这句话，再点「+ 有笔记」。');
 if(!/有.{0,6}笔记/.test(desc)){
  const missing=submit||!!d.price||page==='preview';
  return cue(3,(missing?'描述还没提到笔记。':'')+'点商品描述下的「+ 有笔记」，或在描述里写上“有笔记”。',missing);
 }
 if(d.event)return wrong(4,'这次按普通售价发布。关闭「上架到毕业集市」，售价填 26 元。');
 if(Number(d.price)!==26)return moneyCue(4,'price',d.price,26,'普通售价',submit);
 return page==='preview'?cue(6,'核对下册、有笔记、26 元三项无误，点「确认发布」。'):cue(5,'描述和价格都已填好。点「预览商品」，检查买家看到的内容。');
}
function wishGuide(s,submit=false){
 const {db,page,pid}=s;
 // Only a matching, enabled request belongs to this exercise. Seeded alerts are examples.
 const saved=db.wishes.find(w=>racketTerm(w.name)==='羽毛球拍'&&Number(w.max)===35&&w.notify&&!w.paused&&w.until>Date.now());
 if(page==='wish'){
  if(s.editingWish?.startsWith('seed-'))return wrong(1,'这是已有的示例提醒。点「上一步」，再点顶部的「设置新货提醒」。');
  const w=s.wishForm;
  if(racketTerm(w.name)!=='羽毛球拍'){
   if(!clean(w.name))return cue(2,(submit?'还没填物品名称。':'')+'点「想买什么」下方的「羽毛球拍」，也可以直接输入。',submit);
   if(!submit&&typing('keyword')&&prefix(w.name,'羽毛球拍','yumaoqiupai','ymqp'))return partial(2,'继续输入“羽毛球拍”，或点下面的同名选项。');
   return wrong(2,'请把「想买什么」改成“羽毛球拍”。点下方的「羽毛球拍」就能替换。');
  }
  if(Number(w.max)!==35)return moneyCue(3,'budget',w.max,35,'最多愿意花多少钱',submit);
  if(!fits('single','运动',w))return wrong(4,'当前分类会漏掉羽毛球拍。点「不限分类和成色」清除限制。');
  if(w.dist<distanceTo('single',280,db))return wrong(4,'最远距离太短，可能错过新货。请把「最远距离」改为 3000 米。');
  if(!w.notify)return wrong(4,'只保存条件不会发消息。打开「有新货时提醒我」，再点「开启新货提醒」。');
  return cue(4,'预算是 35 元。点底部「开启新货提醒」，以后有合适的新货就会收到消息。');
 }
 if(!saved||!db.profile.alerts){
  const pending=db.wishes.find(w=>racketTerm(w.name)==='羽毛球拍'&&Number(w.max)===35);
  if(pending?.paused)return wrong(4,'羽毛球拍提醒暂停了。在「帮我找」中，点这条提醒的「继续帮我找」。');
  if(pending&&!db.profile.alerts)return wrong(4,'提醒已关闭。点羽毛球拍的「修改条件」，再点「保存修改并开启提醒」。');
  if(page==='home')return cue(1,'点底部「帮我找」，让集市持续留意你想买的东西。');
  if(page==='wishes')return cue(1,'已有提醒都是示例。点上方「设置新货提醒」，新建一条自己的提醒。');
  if(page==='search')return cue(1,'从底部进入「帮我找」，或搜索“羽毛球拍”后设置新货提醒。');
  return wrong(1,'要新建一条提醒。点「上一步」返回，再到「帮我找」点「设置新货提醒」。');
 }
 if(!db.arrival)return cue(5,'已开启提醒。等几秒，集市会模拟一件新商品上架。');
 if(!saved.seen.includes('single'))return wrong(4,'还没有匹配到单拍。点「修改条件」，距离选 3000 米，取消分类限制后重新开启。');
 if(page==='matches'&&pid===saved.id)return cue(7,'点 32 元的「羽毛球拍 · 单拍」，打开商品详情就完成了。');
 if(page==='matches')return wrong(6,'这是另一条提醒。点「上一步」，打开「羽毛球拍」的匹配商品。');
 if(page==='detail'&&s.stack.at(-1)?.pid===saved.id)
  return wrong(7,'这件不是新到的单拍。点「上一步」，选 32 元的「羽毛球拍 · 单拍」。');
 if(!['home','inbox','wishes'].includes(page))return wrong(6,'请从提醒进入商品列表。点「上一步」，再打开「羽毛球拍」的匹配商品。');
 return cue(6,page==='inbox'?'新货到了。点「新货提醒」里的「羽毛球拍」，查看匹配商品。':'新货到了。点「羽毛球拍」的匹配商品卡，或到「消息」里打开提醒。');
}
const evaluate=[null,bookGuide,draftGuide,wishGuide];
function queueGuide(){
 const run=guide;
 if(!run||run.queued)return;
 run.queued=true;
 requestAnimationFrame(()=>{
  if(guide!==run)return;
  run.queued=false;refreshGuide();
 });
}
function readMarket(){
 const snapshot=window.marketSnapshot?.();
 return snapshot?structuredClone(snapshot):null;
}
const teaching=()=>guide&&active&&phase==='doing'&&!paused&&!overlay;
function refreshGuide(restored=false,editId=''){
 if(!teaching())return;
 const s=readMarket();
 if(!s)return;
 const prev=guide.current;
 if(!prev)finishedGuide=null;
 const moved=prev&&(prev.s.page!==s.page||prev.s.pid!==s.pid);
 if(moved||restored||editId)guide.rejected=null;
 const next=guide.rejected||evaluate[task](s);
 const banner=$('mk-error');
 if(banner&&!banner.hidden&&banner.textContent&&!next.error){
  next.hint=banner.textContent;next.error=true;
 }
 // A field is one edit, not one step per character. Never reapply a red checkpoint.
 const edit=editId&&editId!==guide.field;
 const changed=prev&&(prev.step!==next.step||moved||prev.error!==next.error);
 const checkpoint=prev&&!prev.error&&!prev.partial&&!restored&&(
  edit||(!editId&&(prev.step!==next.step||next.error||moved&&prev.step===1))
 );
 if(checkpoint){
  guide.trail.push(prev);
  if(guide.trail.length>40)guide.trail.shift();
 }
 if(editId)guide.field=editId;
 if(moved)guide.field=null;
 if(changed||editId)guide.reset=restored;
 if(s.page!=='home')guide.spotSeen=true;
 if(!prev||prev.step!==next.step||restored)event('引导节点','T'+task+' · '+next.step+' · '+steps[task][next.step-1]);
 if(next.error&&(prev?.hint!==next.hint||!prev.error))event('偏离提示',next.hint);
 guide.current={...next,s};
 if(!prev||changed||restored||checkpoint||edit||prev.hint!==next.hint)drawGuide();
}
function applyCheckpoint(previous){
 guide.expanded=guide.skip=false;
 guide.field=guide.rejected=null;
 guide.reset=true;
 window.marketRestore(previous.s);
 refreshGuide(true);
}
function undoStep(){
 if(!teaching())return;
 const previous=guide.trail.pop();
 if(!previous)return;
 event('引导回退','T'+task+' · '+guide.current.step+' → '+previous.step+' · '+steps[task][previous.step-1]);
 applyCheckpoint(previous);
}
// Rating can return to the last user action, including a trade confirmed asynchronously.
function rememberGuide(){
 if(!guide?.current||formal())return;
 let current=guide.current;
 const trail=guide.trail.slice();
 if(task===1&&current.s.page!=='meet'){
  const appointment=trail.findLastIndex(p=>p.s.page==='meet'&&p.step===5);
  if(appointment<0)return;
  current=trail[appointment];trail.length=appointment;
 }
 finishedGuide={...guide,trail,current,queued:false};
}
function canRestoreGuide(){
 return !!finishedGuide&&finishedGuide.current.s.task===task&&!formal();
}
function restoreGuide(){
 if(!canRestoreGuide())return;
 sheet();screen('doing','');
 guide=finishedGuide;finishedGuide=null;
 event('引导回退','T'+task+' · 已完成 → '+guide.current.step+' · '+steps[task][guide.current.step-1]);
 applyCheckpoint(guide.current);
}
function stepMeter(items,step,error=false,finished=false){
 const nodes=items.map((name,i)=>{
  const done=finished||i+1<step;
  const wrong=!done&&i+1===step&&error;
  const state=done?'done':wrong?'wrong':i+1===step?'now':'';
  const label=name+'，'+(done?'已完成':wrong?'请修正':state?'进行中':'待完成');
  return '<i class="'+state+'" role="listitem" aria-label="'+label+'"><span>'+(done?icon('tick',14):wrong?icon('close',14):i+1)+'</span></i>';
 }).join('');
 return '<div class="q-meter" role="list" aria-label="任务步骤">'+nodes+'</div>';
}
function drawGuide(){
 const current=guide?.current,el=$('qGuide');
 if(!el||!current)return;
 const oldScroll=el.querySelector('.q-more')?.scrollTop||0;
 const {step,hint,error}=current;
 const items=steps[task];
 const list=items.map((text,i)=>'<span class="'+(i+1===step?(error?'failed':'current'):i+1<step?'passed':'')+'">'+(i+1<step?icon('tick',14):i+1===step&&error?icon('close',14):'<i>'+(i+1)+'</i>')+text+'</span>').join('');
 const pointer=((step-.5)/items.length*100).toFixed(3)+'%';
 const feedback='<div class="q-cloud" role="alert" style="--tip:'+pointer+'"><p>'+esc(hint)+'</p></div>';
 const control=bar.querySelector('[data-q=details]');
 control.setAttribute('aria-expanded',guide.expanded);
 control.setAttribute('aria-controls','qGuide');
 el.innerHTML=stepMeter(items,step,error)+(error?feedback:'')+
  '<div class="q-current '+(error?'q-correct':'')+'"><div class="q-instruction" role="status" aria-live="polite"><span class="q-count">'+step+' / '+items.length+'</span><strong>'+items[step-1]+'</strong>'+(error?'':'<p>'+esc(hint)+'</p>')+'</div>'+
  '<button class="q-undo" data-q="undo"'+(guide.trail.length?'':' disabled')+'>'+icon('undo',15)+'上一步</button></div>'+
  (guide.expanded?'<div class="q-more"><p>'+tasks[task][1]+'</p><div class="q-route">'+list+'</div>'+
    (guide.skip?'<div class="q-line">'+b('abandon','确认放弃本题','q-red')+b('details','继续尝试','q-neutral')+'</div>':'<div class="q-line">'+b('skip','放弃本题','q-red')+b('details','收起任务','q-neutral')+'</div>')+'</div>':'');
 const spotlight=task===3&&!guide.spotSeen&&!guide.expanded&&current.s.page==='home'&&step===1;
 el.classList.toggle('q-reset',!!guide.reset);
 if(spotlight){
  el.insertAdjacentHTML('beforeend','<div class="q-spot"><span>从这里进入「帮我找」</span><button type="button" class="q-spot-skip">跳过提示</button></div>');
 }
 const details=el.querySelector('.q-more');
 if(details)details.scrollTop=guide.skip?details.scrollHeight:oldScroll;
 sizeBar();
}
const guideMarket=$('market');
guideMarket.addEventListener('pointerdown',()=>{
 if(teaching()&&guide.current)guide.current.s.scroll=window.scrollY;
},true);
guideMarket.addEventListener('click',e=>{
 if(!teaching())return;
 const command=e.target.closest('button[data-mk]')?.dataset.mk;
 if(!command)return;
 guide.field=guide.rejected=null;
 window.marketClearError();
 const s=readMarket();
 // Do not let an invalid practice submission clear the form or leave the editor.
 // Formal tasks and ordinary marketplace use are deliberately left untouched.
 const guarded=(task===1&&(command==='book'||command==='submitQuery'&&!clean(s.filter.q)))||
   (task===2&&['preview','confirmPublish','generate'].includes(command))||
   (task===3&&command==='saveWish');
 if(!guarded)return;
 const next=evaluate[task](s,true);
 const rejected=command==='generate'?next.step===1:next.error;
 if(!rejected)return;
 e.preventDefault();e.stopImmediatePropagation();
 guide.rejected=next;
 event('表单纠错',next.hint);
 refreshGuide();
},true);
guideMarket.addEventListener('input',e=>{
 if(!teaching()||e.isComposing)return;
 guide.rejected=null;
 const field=e.target;
 const group=['checkbox','radio','time','select-one'].includes(field.type)?'':field.id;
 refreshGuide(false,group);
});
guideMarket.addEventListener('click',()=>{if(teaching())refreshGuide()});
for(const name of ['change','focusout','compositionend'])guideMarket.addEventListener(name,queueGuide);
bar.addEventListener('click',e=>{
 if(!teaching()||!e.target.closest('.q-spot-skip'))return;
 guide.spotSeen=true;event('聚光提示','跳过「帮我找」入口提示');drawGuide();
});

// Progress and task time end at the validated action. The celebration is outside task time.
let show=null;
function stopShow(){
 if(show)cancelAnimationFrame(show.frame);
 show=null;
}
function endShow(){
 if(!show||paused||overlay)return;
 const detail=show.detail;
 stopShow();rate(true,detail);
}
function celebrate(detail){
 stage('达成目标','任务成功',detail);
 const last=task===3;
 const headline=['','面交已约好','教材已上架','找到了新货'][task];
 const note=['','双方已确认今晚 20:00 交书。','下册已按 26 元发布，笔记情况已说明。','收到提醒后，找到了预算内的单拍。'][task];
 screen('celebrate','<canvas id="qSparkles" aria-hidden="true"></canvas><section class="q-award" role="status"><div class="q-medal">'+icon('tick',46)+'</div><small>教学 '+task+' / 3 已完成</small>'+stepMeter(steps[task],steps[task].length,false,true)+'<h1>'+headline+'</h1><p>'+note+'</p></section>'+
  '<div class="q-countdown">'+b('finishShow',last?'给本轮教学评分':'接下来，为本次体验评分')+'<div><i id="qProgress"></i></div></div>');
 const canvas=$('qSparkles');
 const ctx=canvas.getContext('2d');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const duration=reduced?850:1850;
 const fx=show={frame:0,elapsed:0,at:performance.now(),detail};
 const colors=['#ffe09c','#edbbff','#ff9bae','#fff9ee','#7be4d1','#ffc77e'];
 const sparks=[];
 const bursts=[[.15,.27,20,42],[.82,.2,185,45],[.88,.61,475,38],[.15,.69,720,47],[.47,.16,965,36]];
 if(!reduced)for(const [x,y,start,count] of bursts){
  for(let i=0;i<count;i++){
   const angle=(i+Math.random()*.35)*Math.PI*2/count;
   const radius=34+Math.random()*86;
   sparks.push({x,y,start:start+Math.random()*45,life:500+Math.random()*490,dx:Math.cos(angle)*radius,dy:Math.sin(angle)*radius,
    size:.8+Math.random()*1.45,color:colors[(Math.random()*colors.length)|0]});
  }
 }
 let width=0,height=0;
 function paint(t){
  if(!ctx||reduced)return;
  if(canvas.clientWidth!==width||canvas.clientHeight!==height){
   width=canvas.clientWidth;height=canvas.clientHeight;
   const dpr=Math.min(devicePixelRatio||1,2);
   canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.lineCap='round';ctx.globalCompositeOperation='lighter';
  }
  ctx.clearRect(0,0,width,height);
  for(const p of sparks){
   const life=(t-p.start)/p.life;if(life<0||life>1)continue;
   const spread=1-Math.pow(1-life,3);
   const trail=(1-life)*.09;
   const x=p.x*width+p.dx*spread,y=p.y*height+p.dy*spread+life*life*55;
   ctx.globalAlpha=Math.min(1,1.8*(1-life));
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-p.dx*trail,y-p.dy*trail-life*3);
   ctx.strokeStyle=p.color;ctx.lineWidth=p.size;ctx.stroke();
  }
 }
 function tick(t){
  if(show!==fx)return;
  if(!paused&&!overlay&&!document.hidden)fx.elapsed+=Math.max(0,t-fx.at);
  fx.at=t;
  if(fx.elapsed>=duration&&!paused&&!overlay){endShow();return}
  $('qProgress').style.transform='scaleX('+Math.max(0,1-fx.elapsed/duration)+')';
  paint(fx.elapsed);
  fx.frame=requestAnimationFrame(tick);
 }
 fx.frame=requestAnimationFrame(tick);
}
function welcome(){
 screen('welcome',title('清闲易刻 · 用户测试'+b('close',icon('close')))+
 '<div class="q-hero">'+icon('study',38)+'</div><h1>试用一次校园集市</h1><p>预计 25–28 分钟，最长 30 分钟，暂停与离开应用的时间另计。先自由逛一逛，接着做 3 道教学和两轮各 4 道任务，最后评价体验。</p>'+
 '<div class="q-info">我们想了解应用哪里不顺手，不用担心做错。交易和 AI 均为模拟，部分情境会出现模拟异常。请用示例信息。</div>'+
 panel('<h2>开始前，请先了解</h2><p>请在安静、没有旁人说话的地方操作。请边做边说出想法，避免透露姓名、联系方式或他人信息。遇到困难可以暂停，向发给你应用的人提问。</p><p>应用会记录操作、时间和回答，供课程小组分析。可以放弃任务或随时退出并删除本次记录。记录保存在本机，不会自动上传。</p>')+
 '<p class="q-small">仅招募成年在校生，项目组成员不参加正式测试。研究组用编号整理数据，报告会去除身份信息。原始音视频仅组内查看，不拍照、不公开。可凭编号要求删除，研究副本会在课程评分结束后 30 天内删除。</p>'+
 tail(main('consent','选择参与方式')+b('close','暂不参加')));
}
window.startStudy=()=>{if(!active&&!phase){config={};welcome()}};
function check(id,name,note,kind=''){
 const required=kind==='必选';
 return '<label class="q-check"><input type="checkbox" id="'+id+'"'+(required?' required':'')+'><span><span class="q-check-title"><strong>'+name+'</strong>'+
   (kind?'<em>'+kind+'</em>':'')+'</span><small>'+note+'</small></span></label>';
}
function backgroundQuestion(id,label,options){
 return '<label class="q-background">'+esc(label)+'<select id="'+id+'"><option value="">暂不回答</option>'+
 options.map(item=>'<option>'+esc(item)+'</option>').join('')+'</select></label>';
}
function consent(){
 screen('consent',title('用户测试'+b('close',icon('close')))+'<h1>参加前确认</h1>'+
 panel(check('qConsent','我自愿参加，已满 18 周岁','同意记录操作、用时和回答，用于本次课程研究。','必选')+
  '<div class="q-divider"></div>'+
  check('qScreen','允许录制应用画面','只录制清闲易刻窗口，不录其他应用和系统键盘。','可选')+
  check('qAudio','允许麦克风录音','会录下现场声音和提问，声音可能识别个人。','可选'))+
 '<div class="q-info q-recording"><strong id="qMode" role="status">不录屏、不录音也可以参加。</strong>'+
 '<p>两项都勾选才会录制带声音的视频。录制时请预留至少 1.3 GB 空间。暂停答疑时仍会录制，切到后台会停录。</p></div>'+
 '<section class="q-disclosure"><h2>谁能看到记录？</h2><p>本机历次保留的记录按编号写入同一份汇总表。首次保存还会合并本机可读取的旧记录。共用手机时请由主试保管，下一位使用者可能看到表格。「仅分享本次记录」不会带出他人的数据。</p></section>'+
 panel('<h2>你的二手交易经历</h2><p class="q-small">以下均为选填，不影响参加测试。</p>'+
 backgroundQuestion('qExperience','过去半年，你在校内交易过几次？',['0 次','1–3 次','4 次及以上'])+
 backgroundQuestion('qPlatform','过去半年，你多久会用一次闲鱼等二手平台？',['从未使用','平均每月不到 1 次','每月 1–3 次','每周至少 1 次'])+
 backgroundQuestion('qRole','平时你主要是买家还是卖家？',['买家','卖家','两者都有','还没有交易过'])+
 backgroundQuestion('qAlertExp','用过到货提醒或持续搜索吗？',['用过','没用过','不确定'])+
 backgroundQuestion('qLockerExp','用过快递柜或智能自取柜吗？',['用过','没用过','不确定']))+
 check('qPilot','我是受邀的预测试人员','如果你是正式参与测试的同学，请不要勾选本框。')+error+
 tail(main('start','开始测试')+b('close','不参加，返回集市')));
}
function begin(){
 if(preparing)return;
 if(!$('qConsent').checked)return warn('参加测试前，请先勾选这一项。',$('qConsent'));
 const variant='X';
 order=protocol.orders[variant];
 config={variant,version:'4.4.0',consent:true,screen:$('qScreen').checked,audio:$('qAudio').checked,experience:$('qExperience').value,
   platform:$('qPlatform').value,role:$('qRole').value,alertExp:$('qAlertExp').value,lockerExp:$('qLockerExp').value,
   batch:$('qPilot').checked?'预测试':'正式测试'};
 av=config.screen&&config.audio;
 if(!api)return warn('请在清闲易刻安卓应用内启动测试。');
 preparing=true;
 const button=cover.querySelector('[data-q=start]');button.disabled=true;button.textContent='正在准备…';
 api.start(JSON.stringify(config));
}
function clearWarning(control){
 const note=$('qError');
 if(!note)return;
 const source=cover.querySelector('[aria-describedby="qError"]');
 if(control && control!==source)return;
 source?.removeAttribute('aria-invalid');
 source?.removeAttribute('aria-describedby');
 note.textContent='';
}
function warn(msg,control){
 const note=$('qError');
 if(!note)return;
 clearWarning();
 if(control){
  if(control.matches('.q-range'))control.closest('.q-panel').append(note);
  else (control.closest('label')||control).after(note);
  control.setAttribute('aria-invalid','true');
  control.setAttribute('aria-describedby',note.id);
  if(control.id==='qConsent')control.focus({preventScroll:true});
 }else cover.querySelector('.q-push')?.before(note);
 note.textContent=msg;
 if(control?.id==='qConsent')cover.scrollTop=0;
 else note.scrollIntoView({block:'nearest'});
}
function practice(){
 stage('出声练习','练习开始','自助练习');
 detected=false;
 const wave=[14,23,13,35,58,32,19,43,67,37,52,22,46,69,35,18,24,13].map(h=>'<i style="transition:transform .25s;--h:'+h+'px"></i>').join('');
 screen('practice',title('开始前练习 · '+code)+'<h1>先试着说出想法</h1>'+(av?'<div class="q-burst" aria-hidden="true">'+wave+'</div><p class="q-small" id="qSound"></p>':'')+
 '<p class="q-q">想象你正准备出门，忽然下起雨。你会先做什么？请把此刻的考虑说出来。</p>'+
 panel('<h2>边操作，边说出你的想法</h2><p>可以说说自己想做什么、按钮是什么意思、点了会发生什么，以及结果是否和你想的一样。</p>'+
 (av?check('qNudges','安静一段时间后提醒我出声','仅正式做题时偶尔出现，不会给出操作提示。'):'')+
 '<p>右上角可以暂停或退出。暂停时'+(av?'画面和声音继续录制':'仍记录暂停时长')+'，切到后台会停止采集。</p>')+
 '<p class="q-small">先说说你对首页的第一印象，想想自己想买什么。随后自由探索最多 60 秒，后面的任务每题单独开始。</p>'+
 tail(main('first','练习好了，去逛逛')));
 if(av)$('qNudges').checked=true;
}
const featureNames={
 home:'集市首页',search:'搜索',submitQuery:'搜索',browse:'分类筛选',residence:'居住区',reside:'居住区',
 inventory:'我的摊位',sold:'销售概况',station:'自取柜',favorites:'收藏夹',favorite:'收藏',recent:'浏览足迹',
 graduation:'毕业集市',fair:'毕业集市',bundle:'同摊预约',detail:'商品详情',gallery:'查看大图',trust:'摊主信誉',
 wishes:'帮我找',newWish:'新建提醒',editWish:'修改提醒',matches:'匹配结果',inbox:'消息',inboxAt:'消息分区',
 profile:'我的',account:'个人资料',settings:'设置',publish:'发布',meet:'约面交',pickup:'自取柜',
 chat:'聊天',order:'我的约定',report:'举报',block:'拉黑',back:'返回'
};
function startTour(){
 promptEnabled=av&&!!$('qNudges')?.checked;
 tour={start:netNow(),first:'',functions:new Set(),saved:false};
 stage('自由探索','探索开始','60 秒内可随时结束');
 screen('tour','');window.marketReset(12);
}
function recordTour(detail){
 const key=String(detail).split(':')[0];
 const name=featureNames[key]||key;
 if(!tour.first)tour.first=name;
 if(!['back','home'].includes(key))tour.functions.add(name);
}
function endTour(){
 if(phase!=='tour'||paused)return;
 tour.seconds=Math.min(60,(netNow()-tour.start)/1000);
 stage('探索回顾','结束逛集市',String(tour.seconds));
 screen('finding',title('自由探索 · 已结束')+
 '<h1>刚才逛得怎么样？</h1><p>不需要再打开页面。凭第一印象，你觉得「帮我找」能帮你做什么？</p>'+
 '<label>你的理解（选填）'+input('qFinding','没留意到这个入口，也可以直接说没注意到')+'</label>'+
 '<div class="q-info">下一阶段有 3 道练习。遇到困难可以看提示，也可以回到上一步重做。这里的操作不会带入下一题。</div>'+
 tail(main('tourNext','开始教学')));
}
function saveTour(){
 if(!tour||tour.saved)return;
 tour.saved=true;
 event('探索结束',JSON.stringify({
  seconds:tour.seconds??Math.min(60,Math.round((netNow()-tour.start))/1000),
  first:tour.first, functions:[...tour.functions],note:$('qFinding')?.value.trim()||''
 }));
}
function observeAction(type,detail){
 const x=observations.get(task);
 if(!x)return;
 if(type==='返回')x.returns++;
 if(type==='打开商品')x.products.push(String(detail).split('｜')[0]);
 if(type==='异常发生'||type==='恢复完成'){
  try{
   const data=typeof detail==='string'?JSON.parse(detail):detail;
   if(['面交改期','发布中断'].includes(data.kind)){
    x.incident=data.kind;
    if(type==='恢复完成')x.recovered=true;
   }
  }catch{}
 }
 if(type==='功能操作')x.actions.push(String(detail).split(':')[0]);
 if(['同摊预约','保存求购','查阅信誉','提交检索','查看匹配','发出预约','取消预约','毕业集市','撤回举报','表单纠错'].includes(type))
  x.count[type]=(x.count[type]||0)+1;
}
function brief(n){
 finishedGuide=null;position=order.indexOf(n);trial=null;certainty=0;task=n;rating=0;donePending='';
 stage('任务说明','阅读任务',tasks[n][1]);
 if(formal()){
  const start=position===3,half=position===7;
  screen('brief',title(formalTitle())+'<div class="q-track">'+[0,1,2,3].map(i=>'<i class="'+(i<=(position-3)%4?'on':'')+'"></i>').join('')+'</div>'+
   (start?'<div class="q-info"><b>教学已结束，接下来请自己决定怎么做。</b><br>每题独立开始。请按平时的习惯操作。觉得完成了就点「我做完了」，即使没把握也可以提交。不会提示正误。</div>':half?'<div class="q-info"><b>第一轮已结束。</b>需要休息时可暂停。接下来 4 题仍由你自己判断。</div>':'')+
   '<h1>'+esc(tasks[n][0])+'</h1>'+panel('<p class="q-q">'+esc(tasks[n][1])+'</p>')+
   '<p class="q-small">请边做边说。开始后目标会留在顶部，想不出来可以放弃或暂停。所有操作都只在本机模拟。</p>'+tail(main('do','开始本题 '+icon('arrow',18))));
  return;
 }
 screen('brief',title('教学 '+n+' / 3')+'<div class="q-track">'+[1,2,3].map(i=>'<i class="'+(i<=n?'on':'')+'"></i>').join('')+'</div>'+
 '<h1>'+tasks[n][0]+'</h1>'+
 (n===3?'<section class="q-explain"><div><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10l2 2 4-4"/></svg><strong>搜一次，之后有新货再提醒你</strong></div><p>告诉集市想买什么、最多花多少钱。有人上架符合条件的商品时，你会在「消息」里收到提醒。点开就能看商品，不会自动下单。</p></section>':'')+
 panel((n===3?'<h2>现在试一次</h2>':'')+'<p class="q-q">'+tasks[n][1]+'</p>')+
 '<div class="q-route">'+steps[n].map((s,i)=>'<span><i>'+(i+1)+'</i>'+s+'</span>').join('')+'</div>'+
 '<p class="q-tip">请边做边说出想法。顶部会自动更新进度，点「上一步」可以回到前一个节点。</p>'+tail(main('do',(n===3?'试试帮我找':'开始任务 '+n)+' '+icon('arrow',18))));
}
function enter(){
 screen('doing','');stage(task===11?'消息':task===8?'不锈钢保温杯详情':'校园集市','任务开始',tasks[task][0]);
 if(formal()){
  guide=null;
  observations.set(task,{returns:0,actions:[],products:[],count:{}});
  quietSince=netNow();prompted=false;
  trial=protocol.observer(task,event);
  window.marketReset(task);
  return;
 }
 guide={trail:[],current:null,expanded:false,skip:false,queued:false,field:null};
 window.marketReset(task);
 refreshGuide();
}
function details(){
 if(!guide)return;
 guide.expanded=!guide.expanded;guide.skip=false;
 event(guide.expanded?'展开引导':'收起引导',tasks[task][0]);drawGuide();
}
function conclude(submitted){
 if(!formal()||!trial||phase!=='doing'||paused)return;
 const result=trial.sample('终点','',window.marketSnapshot());
 trial=null;
 event('终点证据',result.flags+'｜'+result.evidence);
 event('分级判定',JSON.stringify({grade:submitted?result.grade:'E',missing:result.failed,review:result.review||''}));
 stage('任务后评分',submitted?(result.ok?'任务成功':'提交未达标'):'任务放弃',result.failed.join('、')||'全部判据已满足');
 sheet();
 screen('rate',title(formalTitle())+'<h1>'+(submitted?'已记录你的操作':'已结束本题')+'</h1>'+
  panel('<h2>刚才这项任务做起来有多容易？</h2><div class="q-range">'+[1,2,3,4,5,6,7].map(n=>b('score'+n,n)).join('')+'</div><div class="q-line q-small"><span>极难</span><span>极易</span></div>')+
  panel('<h2>你有多大把握已经达成目标？</h2><div class="q-range q-sure">'+[1,2,3,4,5].map(n=>b('sure'+n,n)).join('')+'</div><div class="q-line q-small"><span>完全没把握</span><span>非常有把握</span></div>')+
  '<label>哪里最让你犹豫？（选填）'+input('qNote','例如，什么让你觉得已经完成或还差一步')+'</label>'+error+tail(main('next',position===order.length-1?'评价整体体验':'继续下一题')));
}
function rate(success,detail){
 sheet();stage('任务后评分',success?'进入评分':'任务放弃',detail);
 screen('rate',title('教学 '+task+' / 3 · '+tasks[task][0])+'<h1>'+(success?'已达成任务目标':'已结束本题')+'</h1>'+
 '<p>'+(success?esc(detail):'没关系，卡住的地方也值得了解。')+'</p>'+
 (success&&canRestoreGuide()?b('undoFinal',icon('undo',16)+'上一步 · 重做最后一步','q-undo'):'')+
 panel('<h2>刚才这项任务做起来有多容易？</h2><div class="q-range">'+[1,2,3,4,5,6,7].map(n=>b('score'+n,n)).join('')+'</div><div class="q-line q-small"><span>极难</span><span>极易</span></div>')+
 '<label>哪里最让你犹豫？（选填）'+input('qNote','可以写下当时的想法')+'</label>'+error+tail(main('next',task===3?'进入正式任务':'查看下一项任务')));
}
window.taskSuccess=(n,detail)=>{
 if(!active||phase!=='doing'||task!==n||formal())return;
 rememberGuide();
 if(paused||overlay){donePending=detail;return;}
 celebrate(detail);
};
function pendingSuccess(){if(!paused&&!overlay&&phase==='doing'&&donePending){const text=donePending;donePending='';celebrate(text)}}
// SUS, adapted Chinese wording in Brooke's original positive/negative order.
// Aggregate only complete responses. Missing and neutral answers stay distinct.
const susItems=[
 '我愿意经常使用清闲易刻。','我觉得这个应用有些地方设计得过于复杂。',
 '我觉得这个应用很容易用。','我需要技术人员帮忙才能使用这个应用。',
 '我觉得这里的各项功能配合得很好。','我觉得应用里有太多前后不一致的地方。',
 '我认为大多数人都能很快学会使用它。','我觉得操作这个应用很费劲。',
 '使用这个应用时，我很有信心。','我得先学很多东西，才能开始使用这个应用。'
];
const anchors=['非常不同意','不同意','中立','同意','非常同意'];
function beginSUS(){
 task=0;trial=null;sus=Array(10).fill(null);probes=[];deadlineShown=false;
 stage('整体评价','进入量表','SUS');
 screen('sus',title('整体体验 · SUS')+
 (stageLimit?'<div class="q-info">为留出评价时间，操作阶段已结束。已保存你的操作，未完成的题会单独记录。</div>':'')+
 '<h1>整体用起来怎么样？</h1><p>请评价清闲易刻本身。根据第一印象选择同意程度，每题都可以跳过，再点一次可取消。</p>'+
 '<div class="q-sus-head"><span>1 非常不同意</span><b id="qSusCount" role="status">已答 0 / 10</b><span>5 非常同意</span></div>'+
 susItems.map((item,i)=>'<section class="q-sus-row" role="group" aria-label="'+esc(item)+'"><h2><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(item)+'</h2>'+
 '<div>'+anchors.map((label,index)=>'<button type="button" data-sus="'+(i+1)+'" data-answer="'+(index+1)+'" aria-pressed="false" aria-label="第 '+(i+1)+' 题，'+(index+1)+' 分，'+label+'"><b>'+(index+1)+'</b><small>'+label+'</small></button>').join('')+'</div></section>').join('')+
 tail(main('susNext','继续回顾')));
}
cover.addEventListener('click',e=>{
 const el=e.target.closest('[data-sus]');
 if(!el||phase!=='sus')return;
 const i=Number(el.dataset.sus)-1,value=Number(el.dataset.answer);
 sus[i]=sus[i]===value?null:value;
 for(const option of el.parentNode.children)option.setAttribute('aria-pressed',Number(option.dataset.answer)===sus[i]);
 $('qSusCount').textContent='已答 '+sus.filter(Boolean).length+' / 10';
});
function saveSUS(){
 const score=sus.every(v=>Number.isInteger(v)&&v>=1&&v<=5)?
   sus.reduce((total,v,i)=>total+(i%2?5-v:v-1),0)*2.5:null;
 event('SUS作答',JSON.stringify({answers:sus,score}));
}
// Questions are selected solely from recorded actions. A returned page is not
// itself evidence of a mistake, so prompts ask what the participant intended.
function pickProbes(){
 const choices=[];
 for(const [k,x] of observations){
  const id=protocol.goals[k][0],n=x.count;
  const add=(priority,trigger,question)=>choices.push({id,title:protocol.goals[k][1],priority,trigger,question});
  if(x.incident==='面交改期')add(x.recovered?4:8,'面交改期','收到摊主改时间的消息后，你觉得原来的约定还有效吗？是从哪里看出来的？');
  if(x.incident==='发布中断')add(x.recovered?4:8,'发布中断','发布中断时，你觉得哪些内容已经保存了？当时是什么让你这么想？');
  if(x.returns>=2)add(6,'返回 × '+x.returns,'这道题里你返回了 '+x.returns+' 次。当时主要想确认什么，或者去哪里？');
  if(n['同摊预约'])add(5,'同摊预约','在摊位里约面交时，你是怎样决定要选哪些商品的？');
  if(n['保存求购']&&x.actions.includes('editWish'))add(3,'修改提醒','改过提醒条件后，你是怎样判断新设置是否生效的？');
  if(n['查看匹配']&&x.actions.includes('search'))add(5,'搜索与匹配','这次你用过搜索和匹配结果。这两个入口给你的感觉有什么不同？');
  if(n['查阅信誉'])add(2,'查阅信誉','你打开过摊主信誉页。其中哪些信息会影响你是否愿意交易？');
  if(n['表单纠错'])add(5,'表单校验提示','填表时页面出现过提示。你当时怎样理解那条提示？');
  if(n['撤回举报'])add(7,'撤回举报','你撤回了举报。愿意说说当时是怎么考虑的吗？');
  if(x.products.length>new Set(x.products).size)add(5,'重复打开商品','你不止一次打开同一件商品。当时想再看看什么？');
 }
 const selected=[];
 for(const candidate of choices.sort((a,b)=>b.priority-a.priority)){
  if(selected.some(q=>q.id===candidate.id||q.trigger.split(' × ')[0]===candidate.trigger.split(' × ')[0]))continue;
  selected.push(candidate);
  if(selected.length===2)break;
 }
 return selected;
}
function probe(){
 probes=pickProbes();
 if(!probes.length)return feedback();
 stage('情境回顾','进入追问',probes.map(q=>q.id).join('、'));
 screen('probe',title('回想刚才的操作')+'<h1>当时你是怎么想的？</h1>'+
  '<p>这些问题来自你实际做过的操作，没有标准答案。不记得的地方可以跳过。</p>'+
  probes.map((q,i)=>panel('<div class="q-probe-label">'+esc(q.title)+'</div><h2>'+esc(q.question)+'</h2>'+
   input('qProbe'+i,'说说当时的想法（选填）'))).join('')+tail(main('probeNext','继续到逐题反馈')));
}
function saveProbes(){
 probes.forEach(({id,question,trigger},i)=>event('情境追问',JSON.stringify({id,question,trigger,answer:$('qProbe'+i).value.trim()})));
}
function saveRating(){
 if(formal()&&certainty)event('完成把握',certainty);
 if(rating)event('难易度',rating);
 if(rating||$('qNote')?.value.trim())event('困难反馈',$('qNote')?.value.trim()||'');
}
function savePending(){
 if(phase==='tour'||phase==='finding')saveTour();
 if(phase==='rate')saveRating();
 if(phase==='sus')saveSUS();
 if(phase==='probe')saveProbes();
 if(phase==='feedback')saveReview();
}
function feedback(){
 task=0;stage('整体反馈','进入反馈','逐题回顾');
 const items=order.slice(3).map((k,i)=>{
  const [id,name]=protocol.goals[k], [context,features]=protocol.review[id];
  if(!observations.has(k))return (i%4?'':'<div class="fr-round">'+(i?'第二轮':'第一轮')+'</div>')+
   '<section class="fr-task q-untried"><h2>'+esc(name)+'</h2><small>未开始</small></section>';
  return (i%4?'':'<div class="fr-round">'+(i?'第二轮':'第一轮')+'<span>4 道题</span></div>')+
   '<section class="fr-task" data-ref="'+id+'"><div class="q-line"><h2><small>0'+(i%4+1)+'</small>'+esc(name)+'</h2>'+
   '<button type="button" data-write="'+id+'" aria-expanded="false" aria-controls="note-'+id+'">写建议</button></div><p>'+esc(context)+'</p>'+
   '<div class="fr-tags">'+features.map(f=>'<button type="button" aria-pressed="false" data-feat="'+esc(f)+'">'+esc(f)+'</button>').join('')+'</div>'+
   '<textarea hidden maxlength="500" id="note-'+id+'" aria-label="'+esc(name)+'的改进意见" placeholder="哪一步不顺手？希望怎么改？（选填）"></textarea></section>';
 }).join('');
 screen('feedback',title('逐题反馈 · 可选填')+'<h1>哪些地方值得改进？</h1>'+
  '<p>点选你想改进的功能，可多选，再点一次可取消。每道题都能单独写建议，也可以跳过。请勿填写个人信息。</p>'+
  '<div class="fr-meter" role="status" id="fr-count"></div>'+items+
  '<label>还有其他想法吗？（选填）'+input('qFinal','例如，教学提示、任务说明或整体体验')+'</label>'+
  '<div class="q-info">保存后停止记录，本次数据将写入下载目录中的本机汇总表。'+(av?'录像单独按编号保存。':'')+'分享时可以只发送自己的记录。</div>'+tail(main('save','结束测试并保存')));
 updateSummary();
}
function reflections(){
 return Array.from(cover.querySelectorAll('[data-ref]'),(card,i)=>{
  const id=card.dataset.ref, [summary,all]=protocol.review[id];
  const features=Array.from(card.querySelectorAll('[data-feat][aria-pressed=true]'),el=>el.dataset.feat);
  const note=card.querySelector('textarea').value.trim();
  const pos=order.slice(3).findIndex(k=>protocol.goals[k][0]===id);
  return {id,round:pos<4?1:2,index:pos%4+1,title:protocol.goals[order[pos+3]][1],summary,all,features,note};
 });
}
function updateSummary(){
 const rows=reflections(),marked=rows.filter(r=>r.features.length||r.note).length;
 $('fr-count').textContent=rows.length?'已标记 '+marked+' / '+rows.length+' 题　·　'+rows.reduce((v,r)=>v+r.features.length,0)+' 项功能':'没有已开始的正式题，可直接填写整体意见。';
}
cover.addEventListener('click',e=>{
 const button=e.target.closest('[data-write],[data-feat]');
 if(!button||phase!=='feedback')return;
 const card=button.closest('[data-ref]'),note=card.querySelector('textarea'),write=card.querySelector('[data-write]');
 if(button.hasAttribute('data-feat')){
  const on=button.getAttribute('aria-pressed')!=='true';
  button.setAttribute('aria-pressed',on);
  event('标记功能',card.dataset.ref+'｜'+button.dataset.feat+'｜'+(on?'选中':'取消'));
  if(on)note.hidden=false;
  else if(!card.querySelector('[aria-pressed=true]')&&!note.value.trim())note.hidden=true;
 }else note.hidden=!note.hidden;
 write.setAttribute('aria-expanded',!note.hidden);
 write.textContent=note.hidden?(note.value.trim()?'查看建议':'写建议'):'收起';
 if(!note.hidden&&button===write)note.focus();
 updateSummary();
});
cover.addEventListener('input',e=>{if(phase==='feedback'&&e.target.closest('[data-ref]'))updateSummary()});
function saveReview(){
 if(phase!=='feedback'||submittedFeedback)return;
 submittedFeedback=true;
 for(const row of reflections())event('功能反馈',JSON.stringify(row));
 event('最终建议',$('qFinal').value.trim());
}
let pauseOrigin=0,pausedFromBackground=false;
function pause(reason,fromNative=false){
 if(paused)return;
 if(picker.open)picker.close();
 paused=true;pauseOrigin=api.elapsed();
 if(!fromNative)api.pause(reason);
 pausedFromBackground=fromNative;
 showPause();
}
function showPause(){
 sheet('pause','<div class="q-line"><h1>已暂停</h1><strong id="qBreak">0:00</strong></div>'+
 '<div class="q-info">'+(pausedFromBackground?'已返回应用。':'可以向主试提问，或先休息一下。')+(av?(pausedFromBackground?'离开期间已暂停录制，现在已恢复录屏和录音。':'暂停期间仍会录屏和录音。'):'当前仅记录操作。')+'这段时间会从任务用时中扣除。</div>'+
 '<label>这次是否得到帮助？<select id="qHelp"><option value="" disabled selected>请选择</option><option>未获帮助</option><option>仅重述任务</option><option>技术协助</option><option>操作提示</option><option>未确认</option></select></label><div id="qHelpError" class="q-error" role="alert"></div>'+
 '<p class="q-small">只是休息，请选「未获帮助」。不便回答时可选「未确认」。</p>'+input('qHelpText','选填，记录问题或主试的提示原话')+main('resume','继续测试')+b('exit','退出测试','q-red'));
}
function askExit(){
 if(paused&&$('qHelp'))priorHelp=[$('qHelp').value,$('qHelpText').value];
 sheet('exit','<h1>结束这次测试？</h1><p>可以保留已完成的部分，也可以删除本次记录。删除后无法找回。</p>'+main('return','回到测试')+b('partial','保存已有记录并结束','q-neutral')+b('discard','退出并删除本次记录','q-red'));
}
function resume(){
 const help=$('qHelp').value,note=$('qHelpText').value.trim();
 if(!help){
  const field=modal.querySelector('.q-choose')||$('qHelp');
  field.setAttribute('aria-invalid','true');
  field.setAttribute('aria-describedby','qHelpError');
  $('qHelpError').textContent='请选择是否获得帮助。';
  $('qHelpError').scrollIntoView({block:'nearest'});
  return;
 }
 localPause+=Math.max(0,api.elapsed()-pauseOrigin);
 api.resume(help,note);paused=false;sheet();quietSince=netNow();pendingSuccess();queueGuide();clock();
}
function stop(state){
 active=window.studyActive=false;
 clearInterval(ticker);
 sheet();screen('saving','<h1>'+(state==='删除'?'正在删除本次记录':'正在保存本次记录')+'</h1><p>请稍候，完成前请保持应用打开。</p>');
 api.finish(state);
}
function close(){
 if(preparing)return;
 const reset=!!code||phase==='saved';
 trial=null;active=window.studyActive=paused=studyError=false;task=0;code='';clearInterval(ticker);sheet();screen('','');
 if(reset)window.marketReset(0);
}
function result(raw){
 const [id,count,interrupted,total,legacySkipped]=raw.split('|');code=id;
 const video=count==='2';
 screen('saved',title('清闲易刻 · 用户测试')+'<div class="q-hero">'+icon('tick',36)+'</div><h1>记录已保存</h1><p>感谢参与！本次编号 <b>'+esc(id)+'</b>。'+(stageLimit?'任务限时已到，未做完的题单独标记。':'')+'</p>'+
 panel('<h2>'+icon('folder')+' 下载 / 清闲易刻</h2><div class="q-report-file"><b>清闲易刻测试汇总.xlsx</b><small>本机累计 '+(Number(total)||1)+' 份记录</small></div>'+
 (video?'<span class="q-file">'+esc(id)+' / '+esc(id)+'.mp4</span>':''))+
 ((av&&!video)||interrupted==='true'?'<div class="q-error">音视频未完整保存，请告知主试并保留表格。</div>':
  (av&&video&&!detected?'<div class="q-info">本次没有检测到明显的声音。请打开文件夹播放视频，如听不到说话声，请告知主试并保留表格。</div>':''))+
 (Number(legacySkipped)>0?'<div class="q-info">部分旧表未合并。请在「我的」中手动导入。</div>':'')+
 '<p>汇总表含其他场次，请勿转发。下方分享按钮只发送你的 JSON 数据包'+(video?'及本次 MP4 录像':'')+'，主试可在「我的」导入数据包。</p>'+error+
 tail(main('folder',icon('folder')+'打开所在文件夹')+b('share',icon('share',18)+'仅分享本次记录','q-neutral')+b('close','返回集市')));
}
window.studySignal=(name,data)=>{
 preparing=false;
 if(name==='started'){
  active=window.studyActive=true;code=data;task=0;paused=false;resetStudy();practice();ticker=setInterval(clock,250);
 }else if(name==='error'){
  const start=cover.querySelector('[data-q=start]');if(start){start.disabled=false;start.textContent='重新开始'}warn(data);
 }else if(name==='foreground'&&active&&!studyError){pause('离开应用',true)}
 else if(name==='interrupted'&&active){
  studyError=true;sheet('interrupted','<h1>录制已中断</h1><p>'+esc(data)+'。请结束本场，记录会标注异常。</p>'+main('partial','保存已有记录并结束')+b('discard','删除本次记录'));
 }else if(name==='deleted'){close()}
 else if(name==='saved'){result(data)}
 else if(name==='folderError'){warn(data||'请到手机文件管理器的下载目录中找到「清闲易刻」。')}
 else if(name==='retry'||name==='recover'){
  screen('recover','<h1>有一份记录等待保存</h1><p>'+(name==='retry'?esc(data):'上次测试意外中止。可恢复已有操作记录，未完成编码的录像可能无法恢复。')+'</p>'+main('retry','保存到下载目录')+b('erase','删除这份记录','q-red'));
 }
};
window.studyBack=()=>{
 if(picker.open){picker.close();return true}
 if(!phase)return false;
 if(phase==='saving'||phase==='recover'||preparing||studyError)return true;
 if(overlay==='pause'||overlay==='exit'){if(overlay==='exit')action('return');return true}
 if(overlay){sheet();pendingSuccess();return true}
 if(guide?.expanded){details();return true}
 if(phase==='celebrate'){endShow();return true}
 if(['doing','tour'].includes(phase)&&window.marketBack())return true;
 if(active)askExit();else close();return true;
};
function action(a){
 if(a.startsWith('sure')){
  clearWarning(cover.querySelector('.q-sure'));
  certainty=Number(a.slice(4));cover.querySelectorAll('.q-sure button').forEach((v,i)=>v.setAttribute('aria-pressed',i+1===certainty));
  return;
 }
 if(a.startsWith('score')){
  clearWarning(cover.querySelector('.q-range:not(.q-sure)'));
  rating=Number(a.slice(5));cover.querySelectorAll('.q-range:not(.q-sure) button').forEach((v,i)=>v.setAttribute('aria-pressed',i+1===rating));
  return;
 }
 switch(a){
  case 'close':close();break;
  case 'consent':consent();break;
  case 'start':begin();break;
  case 'first':
   if(av&&!detected){event('收音检查','练习期间未检测到明显声音');sheet('silent','<h2>还没有检测到声音</h2><p>请确认手机的麦克风开关已打开，再靠近手机说一句话。也可继续测试，但录音可能没有声音。</p>'+main('dismiss','返回练习')+b('acceptSilent','继续测试'))}
   else startTour();break;
  case 'acceptSilent':sheet();startTour();break;
  case 'tourEnd':endTour();break;
  case 'tourNext':saveTour();brief(1);break;
  case 'disableNudge':promptEnabled=false;$('qSpeak').hidden=true;event('出声提醒','本次提醒已关闭');break;
  case 'do':enter();break;
  case 'submit':conclude(true);break;
  case 'giveup':sheet('givingup','<h2>放弃本题？</h2><p>已做的操作会保留。评价本题后，'+(position===order.length-1?'就可以回顾前面的任务。':'可以继续下一题。')+'</p>'+main('dismiss','继续尝试')+b('giveupYes','放弃本题','q-red'));break;
  case 'giveupYes':conclude(false);break;
  case 'pause':pause('主动暂停');break;
  case 'resume':resume();break;
  case 'details':details();break;
  case 'undo':undoStep();break;
  case 'undoFinal':
   if(phase==='rate'&&canRestoreGuide()){
    rating=certainty=0;donePending='';
    stage('教学回退','撤销教学完成',tasks[task][0]);restoreGuide();
   }break;
  case 'finishShow':endShow();break;
  case 'dismiss':sheet();pendingSuccess();break;
  case 'skip':if(guide){guide.skip=true;drawGuide()}break;
  case 'abandon':if(donePending){sheet();pendingSuccess()}else rate(false,'主动放弃');break;
  case 'next':
   if(!rating)return warn('请给这项任务的难易程度打分。',cover.querySelector('.q-range:not(.q-sure)'));
   if(formal()&&!certainty)return warn('请选择你有多大把握。',cover.querySelector('.q-sure'));
   saveRating();
   if(position+1<order.length)brief(order[position+1]);else beginSUS();break;
  case 'susNext':saveSUS();probe();break;
  case 'probeNext':saveProbes();feedback();break;
  case 'save':saveReview();stop(stageLimit?'任务限时':'完成流程');break;
  case 'partial':
   savePending();
   if(paused&&priorHelp){api.resume(priorHelp[0]||'未确认',priorHelp[1]);priorHelp=null}
   stop(studyError?'录制异常中止':stageLimit?'任务限时':'提前结束');break;
  case 'discard':stop('删除');break;
  case 'exit':askExit();break;
  case 'return':
   if(paused){showPause();
    if(priorHelp){$('qHelp').value=priorHelp[0];$('qHelpText').value=priorHelp[1];priorHelp=null}}
   else{sheet();pendingSuccess()}break;
  case 'retry':case 'erase':screen('saving','<h1>正在处理记录…</h1>');api.retry(a==='erase');break;
  case 'share':api.share();break;
  case 'folder':api.openFolder();break;
 }
}
const label=el=>(el.getAttribute('aria-label')||el.getAttribute('placeholder')||el.labels?.[0]?.innerText||el.name||el.id||el.innerText||el.tagName).trim().replace(/\s+/g,' ').slice(0,90);
// Android's native select and time dialogs obscure the WebView. Keep test
// controls in the captured window so an ordinary selection never stops timing.
function clockWheel(el,n,initial,unit,refresh){
 const two=i=>String(i).padStart(2,'0');
 // Repeated rows let a single swipe cross midnight or 59→00.
 const middle=2*n;
 el.setAttribute('aria-label',unit==='时'?'小时':'分钟');
 el.setAttribute('aria-valuemin','0');
 el.setAttribute('aria-valuemax',n-1);
 el.innerHTML=Array.from({length:5*n},(_,i)=>'<span data-i="'+i+'" aria-hidden="true">'+two(i%n)+'</span>').join('');
 const height=el.firstElementChild.getBoundingClientRect().height;
 let selected, timer=0, last=Number(initial);
 const row=()=>Math.max(0,Math.min(5*n-1,Math.round(el.scrollTop/height)));
 function draw(){
  const i=row();
  if(selected===i)return;
  el.children[selected]?.classList.remove('q-chosen');
  el.children[i].classList.add('q-chosen');
  el.setAttribute('aria-valuenow',i%n);
  el.setAttribute('aria-valuetext',two(i%n)+unit);
  selected=i;refresh();
 }
 function settle(){
  if(!el.isConnected||!picker.open)return;
  const i=row(),value=i%n;
  if(i<n||i>=4*n)el.scrollTop=(middle+value)*height;
  draw();
  if(value!==last){event('时间滚轮',unit+' · '+two(last)+' → '+two(value));last=value}
 }
 el.addEventListener('scroll',()=>{
  draw();clearTimeout(timer);timer=setTimeout(settle,145);
 },{passive:true});
 function jump(i){
  el.scrollTo({top:i*height,behavior:'instant'});draw();settle();
 }
 el.onclick=e=>{const i=e.target.dataset.i;if(i!==undefined)jump(Number(i))};
 el.onkeydown=e=>{
  const delta={ArrowUp:-1,ArrowDown:1,PageUp:-5,PageDown:5}[e.key];
  if(delta){e.preventDefault();jump(row()+delta)}
  else if(['Home','End'].includes(e.key)){e.preventDefault();jump(middle+(e.key==='Home'?0:n-1))}
 };
 jump(middle+Number(initial));
 return ()=>two(row()%n);
}
function openPicker(field,button,caption){
 const isTime=field.type==='time';
 function commit(value){
  field.value=value;
  button.textContent=isTime?value:field.selectedOptions[0].text;
  button.setAttribute('aria-label',caption+'，'+button.textContent);
  picker.close();
  field.dispatchEvent(new Event('input',{bubbles:true}));
  field.dispatchEvent(new Event('change',{bubbles:true}));
 }
 picker.innerHTML='<div class="q-line"><h2>'+esc(caption)+'</h2>'+b('picker-close',icon('close'))+'</div><div id="qOptions"></div>';
 picker.querySelector('[data-q=picker-close]').onclick=()=>picker.close();
 picker.classList.toggle('q-clock-sheet',isTime);
 if(isTime){
  const [hour,minute]=(field.value||'18:30').split(':');
  $('qOptions').innerHTML='<div class="q-clock-top"><span>时</span><span>分</span></div>'+
    '<div class="q-clock"><div class="q-reel" tabindex="0" role="spinbutton" id="qHour"></div>'+
    '<em aria-hidden="true">:</em><div class="q-reel" tabindex="0" role="spinbutton" id="qMinute"></div></div>'+
    '<p class="q-clock-note">上下滑动或轻点数字选择时间 · 24 小时制</p>'+main('picker-time','确定时间');
  picker.showModal();
  let h,m;
  const ok=picker.querySelector('[data-q=picker-time]');
  const note=picker.querySelector('.q-clock-note');
  const refresh=()=>{
   if(!h||!m)return;
   const value=h()+':'+m();
   ok.textContent='确认 '+value;
   if(field.min && field.max){
    ok.disabled=value<field.min||value>field.max;
    note.textContent=(ok.disabled?'超出可约时间，请选择 ':'可约时间 ')+field.min+'–'+field.max;
   }
  };
  h=clockWheel($('qHour'),24,hour,'时',refresh);
  m=clockWheel($('qMinute'),60,minute,'分',refresh);
  refresh();
  ok.onclick=()=>{
   const value=h()+':'+m();
   event('确定面交时间',value);
   commit(value);
  };
  return;
 }else{
  for(const item of field.options){
   const choice=document.createElement('button');
   choice.type='button';choice.textContent=item.text;choice.disabled=item.disabled;
   choice.setAttribute('aria-pressed',item.selected);
   choice.onclick=()=>commit(item.value);
   $('qOptions').append(choice);
  }
 }
 picker.showModal();
}
function updatePickers(){
 for(const field of document.querySelectorAll(active?'#market select,#market input[type=time],#qModal select':'#market input[type=time]')){
  if(field.hidden)continue;
  const caption=field.parentElement.firstChild.textContent.trim();
  const button=document.createElement('button');
  button.className='q-choose';button.type='button';button.setAttribute('aria-haspopup','dialog');
  button.textContent=(field.type==='time'?field.value:field.selectedOptions[0]?.text)||'请选择';
  button.setAttribute('aria-label',caption+'，'+button.textContent);
  button.onclick=e=>{e.preventDefault();openPicker(field,button,caption)};
  field.hidden=true;field.style.display='none';
  field.insertAdjacentElement('afterend',button);
 }
}
const fieldUpdates=new MutationObserver(updatePickers);
for(const node of [$('market'),modal])fieldUpdates.observe(node,{childList:true,subtree:true});
document.addEventListener('click',e=>{
 if(!active)return;
 const el=e.target.closest('button,a,input,textarea,select,[role=button],[data-mk]');
 if(!el)return;
 const scope=host.contains(el)?'测试控件':'点击';
 event(scope,label(el));
},true);
host.addEventListener('click',e=>{const el=e.target.closest('[data-q]');if(el&&!el.disabled)action(el.dataset.q)});
document.addEventListener('input',e=>{
 if(!active)return;
 const el=e.target;
 if(el.matches('input,textarea'))event('编辑',label(el)+' · '+(e.inputType||'修改')+' · '+el.value.length+' 字');
},true);
document.addEventListener('change',e=>{
 const el=e.target;
 if(!active && phase==='consent' && el.id==='qConsent' && el.checked)clearWarning(el);
 if(!active && phase==='consent' && ['qScreen','qAudio'].includes(el.id)){
  const video=$('qScreen').checked,audio=$('qAudio').checked;
  const withAV=video&&audio;
  $('qMode').textContent=withAV?'本次将同时录屏和录音。':
    video||audio?'只勾选了一项，本次不会录屏或录音。':'不录屏、不录音也可以参加。';
  cover.querySelector('[data-q=start]').textContent=withAV?'开启录屏录音并开始':'开始测试';
 }
 if(el.id==='qHelp'&&$('qHelpError')){
  $('qHelpError').textContent='';
  const field=modal.querySelector('[aria-describedby="qHelpError"]');
  field?.removeAttribute('aria-invalid');
  field?.removeAttribute('aria-describedby');
 }
 if(!active||!el.matches('input,textarea,select'))return;
 const value=el.type==='checkbox'||el.type==='radio'?(el.checked?'开启':'关闭'):
 ['time','range','date','number','select-one'].includes(el.type)?el.value:el.value.length+' 字';
 event(host.contains(el)?'问卷修改':'字段提交',label(el)+' · '+value);
},true);
let scrollTimer;
document.addEventListener('scroll',e=>{
 if(!active)return;
 const target=e.target===document?document.scrollingElement:e.target;
 if(target?.classList?.contains('q-reel'))return;
 clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{event('滚动','纵向位置 '+Math.round(target.scrollTop)+' dp')},160);
},true);
document.addEventListener('focusin',e=>{if(active&&e.target.matches('input,textarea,select'))event('聚焦',label(e.target))});
document.addEventListener('keydown',e=>{if(active&&['Enter','Tab','Escape'].includes(e.key))event('按键',e.key)},true);
})();
