// Run with Node, Playwright and Edge. Uses a local mock bridge, never starts recording.
const path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const target=pathToFileURL(path.resolve(__dirname,'../android/assets/index.html')).href;
const reasons={4:'打开对应摊主信誉页',5:'封面折角',6:'停在双拍详情页',7:'两件同一预约',8:'夜间开放',9:'29日撤摊',10:'收藏轻量训练款',11:'已拉黑'};
function bridge(bit){
  window.testLog=[];let t=Date.now(),n=0;
  const log=(type,...args)=>testLog.push([type,...args]);
  window.Experiment={
    start(c){t=Date.now();log('config',JSON.parse(c));studySignal('started',bit?'Q1111111111':'Q0000000000')},
    elapsed(){return Date.now()-t},
    stage(id,page,type,detail){n=id;log(type,id,page,detail)},
    event(type,detail){log(type,n,detail)},
    finish(type){log('finish',type);studySignal('saved','Q0000000000|1|false')},
    pause(){log('pause')},resume(){log('resume')},openFolder(){window.didOpen=true},lastExport(){return ''},share(){},level(){return 0}
  };
}
async function assess(browser,bit){
 const incomplete=!bit,width=bit?390:320;
 const p=await browser.newPage({viewport:{width,height:bit?844:670},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error('js',bit,e.stack)});
 p.setDefaultTimeout(4500);
 const wait=ms=>p.waitForTimeout(ms);
 const find=a=>a.startsWith('@')?'[data-q="'+a.slice(1)+'"]':/^[#\.\[]/.test(a)?a:'[data-mk="'+a+'"]';
 // Exercise the controls a participant can actually reach, including the in-app pickers.
 const click=async a=>{
   await p.locator(find(a)).filter({visible:true}).first().tap();
   await wait(55);
 };
 const type=async(id,v)=>{
   const el=p.locator(id==='__max'?'#br-max':'#mk-'+id);
   if(await el.evaluate(e=>e.tagName==='SELECT')){
     const option=await el.evaluate((field,value)=>[...field.options].find(o=>o.value===value).text,v);
     await el.locator('..').locator('.q-choose').tap();
     await p.locator('#qOptions').getByRole('button',{name:option,exact:true}).tap();
   }else await el.fill(v);
   await wait(70);
 };
 const actions=async(...args)=>{for(const a of args){if(Array.isArray(a))await type(...a);else if(typeof a==='number')await wait(a);else await click(a)}};
 const logs=()=>p.evaluate(()=>testLog);
 const enter=async()=>{await click('@do');await wait(70);return p.evaluate(()=>marketSnapshot().task)};
 const match=async name=>{
   const id=await p.evaluate(name=>marketSnapshot().db.wishes.find(w=>w.name.includes(name))?.id,name);
   assert.ok(id,'no saved alert '+name);await click('matches:'+id);
 };
 const success=async (k,formal)=>{
   if(formal){
     await click('@submit');
     await wait(180);
     const checks=(await logs()).filter(x=>['提交未达标','任务成功'].includes(x[0]));
     assert.equal(checks.at(-1)?.[0],incomplete?'提交未达标':'任务成功',JSON.stringify(checks.at(-1)));
     if(incomplete)assert.ok(checks.at(-1)?.[3].includes(reasons[k]),JSON.stringify(checks.at(-1)));
     const judged=JSON.parse((await logs()).filter(x=>x[0]==='分级判定').at(-1)[2]);
     assert.equal(judged.grade,!incomplete?'A':[4,6,10].includes(k)?'B':'C');
     assert.equal(await p.locator('#qCover').getByText(/提交未达标|判据|任务成功|你做错了/).count(),0);
   }
   if(k===1||k===4){
     await click('@next');
     assert.ok(await p.locator('.q-range:not(.q-sure)[aria-invalid=true]+.q-line+#qError').isVisible());
   }
   await click('@score6');
   if(k===4){
     assert.ok(await p.locator('#qError').isHidden());
     await click('@next');
     assert.ok(await p.locator('.q-sure[aria-invalid=true]+.q-line+#qError').isVisible());
   }
   if(formal)await click('@sure4');
   await click('@next');
   console.log('OK',bit,k);
 };
 const formal=async k=>{
   await p.evaluate(()=>{
     if(!document.querySelector('#qBar .q-objective')?.innerText.trim())throw Error('goal not displayed');
     if(document.querySelector('#qGuide .q-meter,.q-route:not([hidden])'))throw Error('formal mode leaked guide');
     if(document.documentElement.scrollWidth>innerWidth+1)throw Error('formal horizontal overflow');
   });
   assert.equal(await p.evaluate(()=>marketSnapshot().page),k===11?'inbox':k===8?'detail':'home');
   if(k===4){
    await actions('browse:go/运动','browse:go/运动/装备','browse:go/运动/装备/球拍','browse:go/运动/装备/球拍/网球拍','browse:open/max','browse:max/100','browse:open/dist','browse:dist/500');
    await actions('browse:open/max',['__max','120'],'browse:apply','browse:close','detail:sport-7-2',...(incomplete?[]:['trust']),'meet','time:19:00','book',1820);
    await actions('meet','time:19:30','book',1820);
   }else if(k===5){
    await actions('publish','sampleData',['description',incomplete?'内页整洁，可当面核对。':'封面有折角，内页整洁，可当面核对。'],['price','21'],'preview','confirmPublish');
    assert.ok(await p.isVisible('.fix44'));await click('confirmPublish');
   }else if(k===6){
    await actions('wishes','newWish','keyword:羽毛球拍',['budget','50'],['days','14'],'saveWish');
    await match('羽毛球拍');await click('detail:pair');if(incomplete)await click('back');
   }else if(k===7){
    if(incomplete){
      await click('graduation');await p.fill('#gf-query','今天撤摊 30元内 风扇');
      await actions('fair:focus:A01:dorm-0-3','fair:pick:dorm-0-3');
    }else{
      await actions('search',['query','风扇'],'detail:dorm-0-3','meet','time:19:00','addFromStall','fair:pick:dorm-10-3');
    }
    await actions('bundle:dorm-0-3'+(incomplete?'':',dorm-10-3'),'book',1800);
   }else if(k===8){
    assert.equal(await p.evaluate(()=>marketSnapshot().pid),'cup');
    await actions('pickup',incomplete?'[data-st="site"][data-site="B"]':'[data-st="site"][data-site="A"]','book');
    if(incomplete){
      await p.waitForFunction(()=>marketSnapshot().db.orders.cup.stage==='change');
      assert.match(await p.locator('.st-view').innerText(),/23:00/);
      assert.equal(await p.locator('.st-ticket,[data-st=unlock],[data-mk=complete]').count(),0);
      assert.ok(await p.locator('.st-view [data-mk=pickup]').isVisible());
    }else await actions('[data-st=unlock]','complete');
   }else if(k===9){
    if(incomplete){
      await actions('inventory','change:text-74');
      assert.equal(await p.locator('#mk-fair-price').isVisible(),false);
      await actions('#mk-event',['fair-price','24'],['fair-day','30'],'preview','confirmPublish');
    }else await actions('graduation','inventory','fairListing:text-74',['fair-price','24'],['fair-day','29'],'saveFair');
   }else if(k===10){
    if(incomplete)await actions('wishes','editWish:seed-tennis');
    else await actions('wishes','newWish',['keyword','网球拍'],['budget','100'],'saveWish');
    await actions(['budget','150'],'saveWish','matches:seed-tennis');
    if(!incomplete)await click('favorite:sport-7-1');
   }else if(k===11){
    await actions('chat:headphones','report','[name="ncReason"][value="0"]');if(!incomplete)await click('#nc-do');await click('fileReport');
   }else throw Error('unknown task '+k);
   await success(k,true);
 };
 try{
  await p.addInitScript(bridge,bit);await p.goto(target);
  await actions('.m-study','@consent','#qConsent');
  await p.selectOption('#qExperience',{index:2});
  for(const id of ['qPlatform','qRole','qAlertExp','qLockerExp'])await p.selectOption('#'+id,{index:1});
  await actions('@start','@first','wishes','@tourEnd','@tourNext');
  const order=[];
  for(let n=0;n<11;n++){
    const k=await enter();order.push(k);
    if(k<=3){
      if(k===1)await actions('search',['query','高等数学'],'detail:book','trust','back','meet','time:20:00','book');
      if(k===2)await actions('publish','sample','generate','phrase:有笔记',['price','26'],'preview','confirmPublish');
      if(k===3){
        assert.equal(await p.locator('.q-spot').count(),1);
        assert.equal(await p.locator('.q-cloud').count(),0);
        await actions('wishes','newWish','keyword:羽毛球拍','saveWish');
        assert.ok((await p.innerText('.q-cloud')).includes('35'));
        await click('@undo');
        assert.equal(await p.locator('.q-cloud').count(),0);
        await actions(['budget','35'],'saveWish',4350);await match('羽毛球拍');await click('detail:single')}
      await success(k,false);
    }else await formal(k);
  }
  for(let i=1;i<=10;i++)if(bit||i!==7)await click('[data-sus="'+i+'"][data-answer="'+(i%2?5:1)+'"]');
  await click('@susNext');
  if(await p.isVisible('#qProbe0')){await p.fill('#qProbe0','核对改期信息');await click('@probeNext');}
  const recorded=await logs();
  assert.equal(JSON.parse(recorded.find(x=>x[0]==='SUS作答')[2]).score,bit?100:null);
  for(const type of ['异常发生','开始恢复','恢复完成'])assert.equal(recorded.filter(x=>x[0]===type).length,2);
  assert.equal(await p.locator('[data-ref]').count(),8);
  await actions('[data-feat="摊主信誉"]','[data-feat="约面交"]','[data-write="C2"]');
  await p.fill('#note-C2','仅文本');
  await actions('@save','@folder');
  const notes=(await logs()).filter(r=>r[0]==='功能反馈').map(r=>JSON.parse(r[2]));
  assert.equal(notes.length,8);
  assert.deepEqual(notes[0].features,['摊主信誉','约面交']);
  assert.equal(notes[4].note,'仅文本');
  const res=await logs();
  const successLog=res.filter(e=>e[0]==='任务成功');
  const orders=await p.evaluate(()=>studyProtocol.orders);
  const slot=Object.keys(orders).find(k=>orders[k].join()===order.join());
  console.log('RESULT',bit,slot,JSON.stringify(order),'achieved',successLog.length,'notMet',JSON.stringify(res.filter(e=>e[0]==='提交未达标')));
  assert.ok(slot);assert.equal(successLog.length,incomplete?3:11);assert.ok(await p.evaluate(()=>window.didOpen));assert.deepEqual(errors,[]);
  return slot;
 }catch(e){
  console.error('FAIL',bit,e.stack,await p.evaluate(()=>({task:window.marketSnapshot?.().task,page:window.marketSnapshot?.().page,visible:document.body.innerText.slice(-420),events:window.testLog?.slice(-10),commands:[...document.querySelectorAll('[data-q]')].map(x=>x.dataset.q)})));
  return false;
 }finally{await p.close()}
}
// A single stall, two products and one persistent appointment.
async function checkStall(b){
 const p=await b.newPage({viewport:{width:390,height:835},isMobile:true,hasTouch:true});
 p.on('pageerror',err=>console.error('PAGEERR',err.message));p.setDefaultTimeout(4000);
 await p.goto(target);
 const click=async act=>p.locator('[data-mk="'+act+'"]').first().click();
 const snap=async n=>{assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),n+' overflow')};
 const ids=['dorm-0-3','dorm-10-3'];
 const check=async (stage,time)=>{const rows=await p.evaluate(ids=>ids.map(id=>window.marketSnapshot().db.orders[id]),ids);
 for(const row of rows){assert.equal(row.stage,stage); assert.equal(row.time,time);assert.deepEqual(row.ids,ids);assert.equal(row.ticket,rows[0].ticket)}console.log('paired',stage,time)};
 const enter=async()=>{await click('graduation');if(await p.isVisible('#gf-query')){await p.fill('#gf-query','今天撤摊 风扇');await click('fair:focus:A01')}}
 const pick=async()=>{await click('fair:pick:'+ids[0]);await click('fair:pick:'+ids[1]);await click('bundle:'+ids.join(','));};
 const inbox=async()=>{await click('home');await click('inbox');await click('inboxAt:orders');assert.equal(await p.locator('[data-mk="order:dorm-0-3"]').count(),1);assert.equal(await p.locator('[data-mk="order:dorm-10-3"]').count(),0);await snap('inbox');await click('order:dorm-0-3')};
 await enter();await pick();await snap('bundle');await p.click('.q-choose');for(let i=0;i<3;i++)await p.press('#qHour','ArrowDown');
 assert.ok(await p.isDisabled('[data-q="picker-time"]'));
 await p.click('[data-q="picker-close"]');
 // A stale form must still be rejected independently of the picker.
 await p.locator('#mk-time').evaluate(el=>{el.value='21:30'});
 await click('book');assert.match(await p.innerText('#mk-error'),/撤摊/);
 await click('time:19:00');await click('book');await check('pending','19:00');await p.waitForFunction(()=>marketSnapshot().db.orders['dorm-0-3'].stage==='ready');await check('ready','19:00');await inbox();
 await click('meet');await click('time:20:00');await click('book');await check('pending','20:00');await p.waitForFunction(()=>marketSnapshot().db.orders['dorm-0-3'].stage==='ready');await check('ready','20:00');await snap('reschedule');
 await click('home');await enter();assert.equal(await p.locator('.gf-in-use').count(),2);assert.equal(await p.locator('[data-mk="fair:pick:dorm-0-3"]').count(),0);await click('order:dorm-10-3');await click('cancel');await snap('cancel');await click('doCancel');await snap('canceled');
 const state=await p.evaluate(ids=>ids.map(id=>window.marketSnapshot().db.orders[id]),ids);
 assert.equal(state[0].stage,'canceled');assert(!state[1]||state[1].stage==='canceled');
 await click('revisitStall');await snap('reopen');assert.equal(await p.locator('.gf-focus .gf-id').innerText(),'A01');assert.equal(await p.locator('.gf-selected').count(),0);await pick();await click('time:19:00');await click('book');await check('pending','19:00');await p.waitForFunction(()=>marketSnapshot().db.orders['dorm-0-3'].stage==='ready');await check('ready','19:00');
 await p.reload();await inbox();await click('verify');await p.fill('#mk-code','0000');await click('checkCode');assert.match(await p.innerText('#mk-error'),/交接码/);await p.fill('#mk-code','4268');await click('checkCode');await check('done','19:00');await snap('done');
 await click('home');await enter();assert.equal(await p.locator('[data-mk="detail:dorm-0-3"]').count(),0);assert.equal(await p.locator('[data-mk="detail:dorm-10-3"]').count(),0);

 await p.close();
}
async function checkDeadlines(b){
 const p=await b.newPage({viewport:{width:375,height:800},isMobile:true,hasTouch:true});
 try{
  await p.addInitScript(bridge,1);
  await p.goto(target);
  await p.evaluate(()=>{Experiment.elapsedNet=()=>window.testNet||0});
  p.setDefaultTimeout(5000);
  for(const el of ['.m-study','[data-q=consent]','#qConsent','[data-q=start]','[data-q=first]'])await p.click(el);
  const advance=async time=>p.evaluate(ms=>{window.testNet=ms},time);
  await advance(60200);
  await p.click('[data-q=tourNext]');await p.click('[data-q=do]');
  await advance(1500100);await p.waitForSelector('#qDeadline:not([hidden])');
  assert.match(await p.innerText('#qDeadline'),/进入问卷/);
  await advance(1560100);await p.click('[data-sus="1"][data-answer="4"]');
  await advance(1800100);await p.waitForSelector('#qCover[data-phase=saved]');
  const rows=await p.evaluate(()=>testLog);
  assert.equal(rows.filter(r=>r[0]==='任务限时').length,1);
  assert.equal(JSON.parse(rows.find(r=>r[0]==='SUS作答')[2]).score,null);
  assert.deepEqual(rows.filter(r=>r[0]==='finish'),[['finish','限时中止']]);
  console.log('OK free exploration and deadlines');
 }finally{await p.close();}
}
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
 const slots=await Promise.all([assess(b,0),assess(b,1),checkStall(b),checkDeadlines(b)]);assert.deepEqual(slots.slice(0,2),['X','X']);
 await require('./feedback.cjs')(b,target,bridge);
 await require('./trade-lifecycle.cjs')(b,target,bridge);
 await require('./fair-and-alerts.cjs')(b,target);
 await require('./navigation.cjs')(b,target);
 await require('./feed.cjs')(b,target);
 await require('./market-flows.cjs')(b,target);
 await require('./pickup-notices.cjs')(b,target);
 console.log('ALL PASSED');
}finally{await b.close()}})().catch(e=>{console.error(e.toString());process.exitCode=1});
