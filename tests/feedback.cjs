// Local test bridge only. No device permissions, recordings or participant data.
const assert = require('node:assert/strict');

module.exports = async function checkFeedback(browser,target,bridge){
  const p=await browser.newPage({viewport:{width:320,height:670},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(4500);
  p.on('pageerror',e=>errors.push(e.message));
  const tap=s=>p.locator(s).filter({visible:true}).first().tap();
  const click=a=>tap('[data-mk="'+a+'"]');
  const study=a=>tap('[data-q="'+a+'"]');
  const error=p.locator('#mk-error');
  async function inline(selector){
    await p.waitForFunction(s=>{
      const field=document.querySelector(s),note=document.querySelector('#mk-error');
      const r=field.getBoundingClientRect(),n=note.getBoundingClientRect();
      const label=field.closest('.m-field')||field;
      const header=document.querySelector('.m-header')?.getBoundingClientRect().bottom||0;
      const bottom=document.querySelector('#mk-bottom>*')?.getBoundingClientRect().top||innerHeight;
      return !note.hidden && field.getAttribute('aria-invalid')==='true' &&
        field.getAttribute('aria-describedby')===note.id && label.getBoundingClientRect().top>=header-1 &&
        n.top>=r.bottom-1 && n.top-r.bottom<24 && n.bottom<=bottom+1;
    },selector);
    assert.equal(await p.locator('#mk-error').count(),1);
  }
  try{
    await p.addInitScript(bridge,1);
    await p.goto(target);
    await click('publish');
    await click('preview');
    await inline('.m-upload');
    await click('sampleData');
    await click('preview');
    await inline('#mk-description');
    await p.fill('#mk-price','26');
    assert.ok(await error.isVisible(),'editing price cleared a description error');
    await click('phrase:有笔记');
    assert.ok(await error.isHidden());
    await tap('#mk-event');
    await p.fill('#mk-fair-price','35');
    await click('preview');
    await inline('#mk-fair-price');
    await p.fill('#mk-price','36');
    assert.ok(await error.isHidden());
    await click('home');
    await click('detail:lamp');
    await click('meet');
    await p.fill('#mk-point','');
    await click('book');
    await inline('#mk-point');
    await p.fill('#mk-point','第一食堂南门');
    assert.ok(await error.isHidden());
    await click('back');
    await click('chat');
    await click('send');
    await inline('#mk-msg');
    await click('report');
    await click('fileReport');
    await inline('.nc-reasons');
    await tap('[name=ncReason]');
    assert.ok(await error.isHidden());
    await click('wishes');
    await click('newWish');
    await click('saveWish');
    await inline('#mk-keyword');
    await click('keyword:羽毛球拍');
    assert.ok(await error.isHidden());
    await click('saveWish');
    await inline('#mk-budget');
    await click('back');
    await click('home');
    await click('browse:open/max');
    await click('browse:apply');
    assert.ok(await p.isVisible('#br-error'));
    await p.fill('#br-max','30');
    assert.equal(await p.locator('#br-error').count(),0);
    await click('browse:grade');
    assert.equal(await p.locator('#br-max').inputValue(),'30','an unrelated filter lost the edited budget');
    assert.equal(await p.locator('#br-error').count(),0,'an unrelated filter restored a stale warning');
    await click('browse:close');
    await click('graduation');
    await click('fair:options');
    await p.fill('#gf-max','-5');
    await click('fair:edit');
    assert.ok(await p.isVisible('#gf-error'));
    await p.fill('#gf-max','50');
    assert.ok(await p.isHidden('#gf-error'));

    for(const [screen,audio,pilot] of [[false,false,false],[true,false,false],[false,true,true],[true,true,false]]){
      await p.reload();
      await tap('.m-study');
      await study('consent');
      assert.deepEqual(await p.locator('.q-check input').evaluateAll(list=>list.map(e=>[e.id,e.required,e.checked])),
        [['qConsent',true,false],['qScreen',false,false],['qAudio',false,false],['qPilot',false,false]]);
      assert.deepEqual(await p.locator('.q-check-title em').allTextContents(),['必选','可选','可选']);
      assert.match(await p.locator('#qPilot+span').innerText(),/如果你是正式参与测试的同学，请不要勾选本框/);
      if(screen)await tap('#qScreen');
      if(audio)await tap('#qAudio');
      if(pilot)await tap('#qPilot');
      await study('start');
      assert.equal(await p.evaluate(()=>testLog.length),0,'started without consent');
      assert.ok(await p.locator('#qConsent').evaluate(e=>e.getBoundingClientRect().top>=0 && e.getBoundingClientRect().bottom<=innerHeight));
      assert.ok(await p.locator('label:has(#qConsent)+#qError').isVisible());
      assert.equal(await p.locator('#qConsent').getAttribute('aria-invalid'),'true');
      await tap('#qConsent');
      assert.ok(await p.locator('#qError').isHidden());
      assert.equal(await p.locator('[data-q=start]').innerText(),screen&&audio?'开启录屏录音并开始':'开始测试');
      await study('start');
      const config=await p.evaluate(()=>testLog.find(x=>x[0]==='config')[1]);
      assert.equal(config.version,require('../package.json').version);
      assert.deepEqual([config.consent,config.screen,config.audio,config.batch],[true,screen,audio,pilot?'预测试':'正式测试']);
      assert.equal(await p.isVisible('#qNudges'),screen&&audio);
      if(!screen&&!audio){
        await study('first');
        await study('pause');
        await study('resume');
        assert.ok(await p.locator('label:has(#qHelp)+#qHelpError').isVisible());
        await tap('#qModal .q-choose');
        await p.locator('#qOptions').getByRole('button',{name:'未获帮助',exact:true}).tap();
        assert.ok(await p.locator('#qHelpError').isHidden());
        await study('resume');
        assert.ok(await p.isHidden('#qModal'));
      }
    }
    assert.deepEqual(errors,[]);
    console.log('OK inline errors, required consent, recording choices, pilot status and pause');
  }finally{await p.close()}
};
