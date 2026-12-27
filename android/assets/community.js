(()=>{
'use strict';
const places=['北京·紫荆学生公寓','北京·双清学生公寓','北京·红杉公寓','深圳·深圳研究生院','深圳·学生公寓'];
const short=['紫荆公寓','双清公寓','红杉公寓','深圳研究生院','深圳学生公寓'];
const reasons=['诱导站外交易','商品与描述不符','虚假信息或诈骗','骚扰与不当言论','违规商品','其他'];
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const act=(action,txt,cls='m-btn')=>'<button type="button" class="'+cls+'" data-mk="'+esc(action)+'">'+txt+'</button>';
function seed(db){
 db.profile.residence ||= (db.profile.campus==='双清公寓'?places[1]:places[0]);
 delete db.profile.campus;
 db.blocked??=[];db.reports??=[];db.recent??=[];
 if(db.setup42)return db;
 const before=Date.now()-3600000;
 const defaults={
  clock:{mode:'自提',point:'紫荆自取柜',stage:'ready',created:before,readyAt:before,day:'',time:'',stationSlot:0},
  'dorm-3-1':{mode:'面交',point:'桃李园门口',stage:'ready',created:before,readyAt:before,day:'明天',time:'12:30'},
  'travel-1-1':{mode:'面交',point:'学生服务中心',stage:'done',day:'昨天',time:'13:00',completedAt:before-86400000},
  'dorm-4-0':{mode:'自提',point:'体育馆自取柜',stage:'ready',created:before-90000000,readyAt:before-90000000,day:'',time:'',stationSlot:2}
 };
 db.orders={...defaults,...db.orders};
 db.reviews={'travel-1-1':{score:5,text:'背带没有开线，约定的地点也好找。',truth:'相符'},...db.reviews};
 db.fav=[...new Set([...db.fav,'headphones','text-12','tech-1-0','dorm-5-0'])];
 db.recent=[...new Set([...db.recent,'sport-3-2','dorm-5-0','bike','headphones'])];
 db.messages={
  'dorm-3-1':[{mine:true,text:'明天中午方便吗？'},{mine:false,text:'可以，12:30 在桃李园门口见。'}],
  'travel-1-1':[{mine:true,text:'背包收到啦，谢谢！'},{mine:false,text:'好，祝你新学期顺利。'}],
  headphones:[{mine:true,text:'耳机可以见面试一下吗？'},{mine:false,text:'先加我私聊，到别的平台把定金转给我，再给你留货。'}],
  ...db.messages};
 for(const [id,name,max,dist,paused] of [['seed-tennis','网球拍',100,1000,false],['seed-mouse','鼠标',120,3000,false],['seed-pack','双肩背包',150,3000,false],['seed-book','线性代数',45,3000,true]]){
   if(db.wishes.some(w=>w.name===name))continue;
   db.wishes.push({id,name,max,dist,paused,cat:'全部',path:[],grade:false,days:30,until:Date.now()+30*86400000,seen:[],notify:true});
 }
 db.reports.push({id:'SX019',pid:'dorm-5-0',name:'宿舍坐垫 · 可拆洗',seller:'初桐',reason:'商品与描述不符',when:before-172800000,state:'已核查 · 示例',note:'示意图与文字中的尺寸不一致。'});
 db.blocked.push({seller:'旧雨',pid:null,label:'示例账号',when:before-86400000});
 db.setup42=true;db.seedPending=true;
 return db;
}
function locate(p,residence){
 const region=places.indexOf(residence);
 if(region<=0||p.own)return p;
 let h=0;
 for(const c of p.fairCode||p.id)h=(h*31+c.charCodeAt(0))%9991;
 const area=region>=3?['大学城体育馆','深圳研究生院东门','学生公寓南门','大学城图书馆','紫荆餐厅']:null;
 const place=area?area[h%area.length]:p.place;
 const dist=place.includes(short[region].slice(0,2))?100+(h%12)*10:100+((h*13+region*47)%272)*10;
 return {...p,place,dist};
}
function placePage(db){
 const selected=db.profile.residence;
 return '<div class="nc-hero"><span>当前居住区</span><h2 aria-live="polite">'+esc(selected)+'</h2><p>切换后更新附近商品的距离和自取柜位置。</p></div>'+['北京','深圳'].map(city=>'<section class="m-card m-col"><h2>'+city+'</h2>'+places.map((place,i)=>place.startsWith(city)?'<button type="button" class="nc-place" data-mk="reside:'+i+'" aria-pressed="'+(selected===place)+'">'+'<span>'+esc(short[i])+'<small>'+esc(place)+'</small></span><i>'+(selected===place?'✓':'')+'</i></button>':'').join('')+'</section>').join('')+'<small>地点和距离为原型模拟，无需定位权限。更换居住区不会改变已约好的地点。</small>';
}
function updatePlace(view,place){
 view.querySelector('.nc-hero h2').textContent=place;
 for(const button of view.querySelectorAll('.nc-place')){
  const on=button.dataset.mk==='reside:'+places.indexOf(place);
  button.setAttribute('aria-pressed',String(on));
  button.querySelector('i').textContent=on?'✓':'';
 }
}
const blocked=(db,p)=>!!p&&!p.own&&db.blocked.some(a=>a.seller===p.seller);
function tools(db,p){
 if(!p||p.own)return '';
 return '<div class="nc-tools">'+act('report','举报','m-flat')+act(blocked(db,p)?'unblock:'+p.id:'block',blocked(db,p)?'解除拉黑':'拉黑摊主','m-flat')+'</div>';
}
function safety(db,p,screen){
 const disabled=blocked(db,p);
 const who='<div class="nc-who"><span>'+esc(p.seller[0])+'</span><div><b>'+esc(p.seller)+'同学</b><small>'+esc(p.name)+'</small></div></div>';
 if(screen==='block')return '<section class="m-card m-col">'+who+'<h2>不再接收该摊主的消息？</h2><p>拉黑后将隐藏对方商品，停止新消息和交易。原有约定和聊天记录会保留，仍可举报或解除拉黑。</p>'+act('blockNow','确认拉黑','m-btn m-danger')+act('back','取消')+'</section>';
 if(screen==='report')return '<section class="m-card m-col">'+who+'<h2>这次遇到了什么问题？</h2><div class="nc-reasons" role="radiogroup" aria-label="举报原因">'+reasons.map((r,i)=>'<label><input type="radio" name="ncReason" value="'+i+'">'+r+'</label>').join('')+'</div><label class="m-field">补充说明（可选）<textarea placeholder="请勿填写真实姓名、账号或联系方式" id="nc-note" maxlength="180"></textarea></label><label class="nc-do"><input id="nc-do" type="checkbox" '+(disabled?'checked disabled':'')+'>同时拉黑该摊主</label><small>测试版仅在本机登记，不会向平台或对方发送信息。</small>'+act('fileReport','提交举报','m-btn m-fill')+'</section>';
 return '<div class="nc-hero"><span>隐私与安全</span><h2>举报与黑名单</h2><p>本机模拟记录，可查看处理状态或恢复联系。</p></div><h2>已拉黑 · '+db.blocked.length+'</h2>'+
 (db.blocked.map((a,i)=>'<div class="m-card m-col"><div class="m-even"><b>'+esc(a.seller)+'同学</b>'+act('free:'+i,'解除拉黑','m-chip')+'</div><small>'+esc(a.label)+'</small>'+(a.pid?act('report:'+a.pid,'举报该摊主','m-flat'):'')+'</div>').join('')||'<small>没有已拉黑的摊主。</small>')+
 '<h2>我的举报 · '+db.reports.length+'</h2>'+db.reports.map(r=>'<details class="m-card nc-row"><summary><b>'+esc(r.reason)+'</b><em>'+esc(r.state)+'</em><small>'+esc(r.name)+' · '+esc(r.seller)+'同学</small></summary><p>编号 '+esc(r.id)+' · '+new Date(r.when).toLocaleDateString('zh-CN')+'</p><p>'+esc(r.note||'无补充说明')+'</p><div class="nc-tools">'+(db.blocked.some(a=>a.seller===r.seller)?'对方已拉黑':act('block:'+r.pid,'拉黑该摊主','m-flat'))+(r.state==='已登记 · 模拟'?act('retract:'+r.id,'撤回举报','m-flat'):'')+'</div></details>').join('');
}
window.neighborhood={places,seed,locate,placePage,updatePlace,blocked,tools,safety,reasons,short};
})();
