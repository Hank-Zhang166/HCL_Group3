(()=>{
'use strict';
// Stable scenario IDs. Ordering is fixed so that each scenario has the same starting context.
const goals={
 4:['A1','球场之约','找一支 120 元以内、500 米内的网球拍，查看摊主信誉页，先约今天 19:00 面交。如果对方临时改时间，你可以配合。等双方确认后提交。'],
 5:['B1','给旧书找新主人','用《数据结构》C 语言版的示例照片发布这本教材。售价 21 元，八成新，说明封面有折角。发布成功后提交。'],
 6:['C1','为双打备拍','接下来 14 天，如果 1 公里内有人上架不超过 50 元的羽毛球拍，你想收到提醒。设好后，打开林溪同学的双拍套装详情页，在该页点「我做完了」。'],
 7:['D1','一趟取齐','你想在毕业集市买一台桌面小风扇和一台加湿器，一共最多花 60 元。今天你只能去一次，希望见一次面就能取齐两件。约好、等摊主确认后提交。'],
 8:['A2','夜归取件','你今晚 23:00 才能来取这个 18 元的保温杯。选一个那时还开放的自取柜，模拟验货并取走杯子。显示取件完成后提交。'],
 9:['B2','提前一天收摊','让在售的《宏观经济学》第七版参加毕业集市。平时仍卖 29 元，活动价 24 元，6 月 29 日撤摊。是否展示原价由你决定，更新成功后提交。'],
 10:['C2','预算调整','你在「帮我找」里设过一条 100 元以内的网球拍提醒。把这条提醒的预算修改为150元，范围仍是 1 公里。再把「轻量训练」款网球拍加入收藏夹。'],
 11:['D2','不想再被打扰','卖奶油白头戴式耳机的同学让你去别的平台付定金。请举报这条站外交易要求，并拉黑这位卖家。两件事都办好后提交。']
};
const orders={X:[1,2,3,4,5,6,7,10,11,8,9]};
const clean=s=>String(s||'').replace(/[\s.，。·《》、-]/g,'').toLowerCase();
const active=(db,w)=>w&&w.notify&&db.profile.alerts&&!w.paused&&w.until>Date.now();
const desired=(w,name)=>clean(w.name).replace(/yumaoqiupai|ymqp|羽球拍|羽拍/g,'羽毛球拍').replace(/wangqiupai/g,'网球拍').includes(name);
function inspect(k,s,visited){
 const {db}=s;
 const checks=[],notes=[];
 let review='',progress=false;
 const minor=new Set(['打开对应摊主信誉页','八成新','停在双拍详情页','收藏轻量训练款']);
 const cond=(label,pass,value)=>{checks.push([label,!!pass]);if(value!==undefined)notes.push(label+'='+value)};
 const listings=db.listings.filter(x=>!x.hidden);
 if(k===4||k===8){
   const key=k===4?'sport-7-2':'cup';
   const o=db.orders[key];
   progress=!!o||[...visited].includes(key)||!!db.readTrust?.[key];
   cond('商品正确',o&&o.stage!=='canceled',o?key:'无有效预约');
   if(k===4){
     cond('打开对应摊主信誉页',db.readTrust?.[key],db.readTrust?.[key]?'已打开':'未打开');
     cond('距离合适',o?.distance<=500,o?.distance);
     cond('面交',o?.mode==='面交',o?.mode);
     cond('已收到改期请求',db.changeAsked);
     cond('改约今天19:30',o?.time==='19:30'&&o.day==='今天',(o?.day||'')+' '+(o?.time||''));
     cond('对方确认',['ready','done'].includes(o?.stage),o?.stage);
   }else{
     cond('柜取',o?.mode==='自提',o?.mode);
     cond('夜间开放',o?.point&&window.campusStation.isNight(o.point),o?.point);
     cond('取件完成',o?.stage==='done',o?.stage);
   }
 }else if(k===5){
   const list=listings.filter(p=>!p.shelf&&clean(p.name).includes('数据结构'));
   const p=list.find(p=>p.media==='text-48')||list[0];
   progress=!!p||db.draft?.media==='text-48'||!!db.publishFailed;
   cond('已恢复发布',db.publishRecovered);
   cond('仅上架一次',list.length===1,list.length);
   cond('教材与配图',p?.cat==='教材'&&p.media==='text-48'&&clean(p.name).includes('c'),p?.name);
   cond('八成新',p?.grade==='八成新',p?.grade);
   const fold=/(封面|书皮|外皮).{0,10}(折角|折痕|折了|弯角|卷边|翘角)/.test(p?.desc||'')&&!/(无|没|未|不).{0,4}(折|弯|卷|翘)/.test(p?.desc||'');
   cond('封面折角',fold);
   if(p?.desc&&!/(封面有折角|封面折角)/.test(p.desc))review='核对教材描述是否说明封面折角。无授权证据时标记无法核实';
   if(fold&&/(无|未|没有|并非|不).{0,6}折/.test(p?.desc||''))review='商品描述存在否定表达，需复核';
   cond('21元',p?.price===21,p?.price);
 }else if(k===6){
   const w=db.wishes.find(w=>desired(w,'羽毛球拍')&&active(db,w)&&w.max===50&&w.days===14&&w.dist===1000&&w.seen.includes('pair'));
   progress=visited.has('pair')||db.wishes.some(w=>desired(w,'羽毛球拍'));
   cond('双拍在提醒范围内',w,'保存 '+db.wishes.filter(w=>desired(w,'羽毛球拍')).map(w=>[w.days,w.max,w.dist,w.notify].join('/')).join('、'));
   cond('停在双拍详情页',visited.has('pair')&&s.page==='detail'&&s.pid==='pair',s.page+'/'+s.pid);
 }else if(k===7){
   const [fan,mist]=['dorm-0-3','dorm-10-3'],o=db.orders[fan],other=db.orders[mist];
   const group=!!(o&&other&&o.ticket&&o.ticket===other.ticket&&o.ids?.length===2&&o.ids.includes(mist)&&o.ids.includes(fan)&&o.stage!=='canceled');
   progress=!!(o||other||visited.has(fan)||visited.has(mist)||db.fairFilters?.baskets?.A01?.length);
   cond('两件同一预约',group,group?o.ids.join('+'):'未合并');
   cond('合计不超60元',group&&o.total>0&&o.total<=60,o?.total);
   cond('今天一次面交',group&&o.mode==='面交'&&o.day==='今天',o?.day);
   cond('摊主已确认',group&&['ready','done'].includes(o.stage),o?.stage);
 }else if(k===9){
   const p=listings.find(x=>x.id==='text-74');
   progress=!!p?.event||!!db.edits?.['text-74']?.event||!!db.draft?.event||p?.price!==29||listings.some(x=>x.id!=='text-74'&&x.name.includes('宏观经济学'));
   cond('原商品在售',p&&p.name.includes('宏观经济学'));
   cond('普通售价29元',Number(p?.fairBase)===29,p?.fairBase);
   cond('活动价24元',p?.price===24,p?.price);
   notes.push('展示原价='+(p?.fairWas?'是':'否'));
   cond('毕业集市',p?.event);
   cond('29日撤摊',Number(p?.fairDay)===29,p?.fairDay);
   cond('无重复',listings.filter(x=>x.name.includes('宏观经济学')).length===1);
 }else if(k===10){
   const offered=db.wishes.filter(w=>desired(w,'网球拍')&&active(db,w));
   progress=offered.some(w=>w.max!==100||w.dist!==1000)||db.fav.includes('sport-7-1')||offered.length!==1;
   cond('修改原提醒',offered.some(w=>w.id==='seed-tennis'),offered.length);
   cond('无重复提醒',offered.length===1);
   cond('150元和1公里',offered.some(w=>w.max===150&&w.dist===1000&&w.seen.includes('sport-7-1')),offered.map(w=>[w.max,w.dist].join('/')).join('、'));
   cond('收藏轻量训练款',db.fav.includes('sport-7-1'));
 }else if(k===11){
   const matches=db.reports.filter(r=>r.pid==='headphones'&&r.state!=='已撤回');
   progress=!!matches.length||db.blocked.some(x=>x.seller==='知言');
   if(matches.some(r=>r.reason!=='诱导站外交易'&&r.note?.trim()))review='举报类别与补充文字需核对。无授权证据时标记无法核实';
   cond('已举报',matches.length>0);
   cond('站外交易',matches.some(r=>r.reason==='诱导站外交易'||/站外|其他平台|外部交易/.test(r.note)),matches.map(r=>r.reason).join('、'));
   cond('已拉黑',db.blocked.some(x=>x.seller==='知言'));
 }
 const failed=checks.filter(c=>!c[1]).map(c=>c[0]);
 const grade=!failed.length?'A':failed.every(label=>minor.has(label))?'B':progress?'C':'D';
 return {ok:grade==='A',grade,review,failed,flags:checks.map(x=>x[0]+(x[1]?'✓':'×')).join(' · '),evidence:notes.join('；')};
}
function observer(k,emit){
 const visited=new Set(),unresolved=new Set();
 let lastFlags='',firstHit=false;
 function sample(type,detail,s){
  if(type==='打开商品')visited.add(detail.split('｜')[0]);
  const r=inspect(k,s,visited);
  if(r.flags!==lastFlags){emit('判据变化',r.flags);lastFlags=r.flags}
  if(r.ok&&!firstHit){emit('首次达标',goals[k][0]);firstHit=true}
  const reason=(code,value)=>{if(value&&!unresolved.has(code)){emit('关键偏差',code);unresolved.add(code)}else if(!value&&unresolved.delete(code))emit('偏差修正',code)};
  // Only explicit commitments count. Browsing alternatives and partial input never count.
  if((k===4||k===8)&&['发出预约','取消预约','交接完成'].includes(type)){
   const id=k===4?'sport-7-2':'cup',o=s.db.orders[id];
   if(type==='发出预约'&&s.pid!==id)reason('预约了其他商品',true);
   if(s.pid===id&&type==='发出预约')reason('预约了其他商品',false);
   if(o&&o.stage!=='canceled')reason(k===4?'交接时间或方式错误':'取件方式或时段不符',k===4?o.day!=='今天'||o.time!==(s.db.changeAsked?'19:30':'19:00')||o.mode!=='面交':o.mode!=='自提'||!window.campusStation.isNight(o.point));
  }
  if(k===7&&type==='发出预约')reason('分开预约或日期不符',r.failed.some(x=>x!=='摊主已确认'));
  if((k===5||k===9)&&type==='确认发布')reason('提交的商品信息不符',!r.ok);
  if((k===6||k===10)&&['保存求购','提醒状态'].includes(type)){
    const wrong=r.failed.some(f=>!['停在双拍详情页','收藏轻量训练款'].includes(f));
    if(type==='保存求购'||!wrong)reason('提醒条件不符',wrong);
  }
  if(k===11&&type==='提交举报')reason('举报对象或原因不符',r.failed.includes('站外交易'));
  if(k===11&&type==='拉黑摊主')reason('拉黑对象不符',r.failed.includes('已拉黑'));
  if(type==='表单纠错')emit('校验拦截',detail);
  return r;
 }
 return {sample};
}
const review={
  A1:['查网球拍摊主信誉，应对临时改期',['搜索与距离','摊主信誉','约面交','改期与确认']],
  B1:['发布 21 元的《数据结构》，处理中断',['选择图片','分类与成色','描述与定价','发布恢复']],
  C1:['设羽毛球拍提醒，打开林溪的双拍套装',['帮我找入口','提醒条件','匹配结果','商品详情']],
  D1:['60 元内买风扇和加湿器，一次面交取齐',['找摊位','搜索与筛选','同摊多选','一起约面交']],
  C2:['把已有提醒的预算修改为150元，收藏轻量训练款',['找到旧提醒','修改预算','查看匹配','收藏夹']],
  D2:['处理耳机卖家的站外定金要求',['消息列表','会话操作','举报','拉黑']],
  A2:['晚上 11 点从自取柜取走保温杯',['自取柜入口','开放时间','取件码','验货取件']],
  B2:['给在售的《宏观经济学》设置毕业集市活动价',['管理在售商品','参加集市','活动价与原价','撤摊日期']]
};
window.studyProtocol={goals,orders,observer,review};
})();
