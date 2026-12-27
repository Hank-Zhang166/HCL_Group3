const assert = require('node:assert/strict');

module.exports = async function checkPickupNotices(browser, target) {
  const p = await browser.newPage({viewport:{width:320,height:670},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors = [];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5000);
  const button = action=>p.locator('#mk-view [data-mk="'+action+'"], #mk-bottom [data-mk="'+action+'"]').first();
  const click = action=>button(action).click();
  const count = async (selector,n)=>assert.equal(await p.locator(selector).count(),n,selector);
  const code = action=>button(action).locator('.st-ticket strong').allTextContents();
  const advance = hours=>p.evaluate(h=>{
    const now=Date.now()+h*3600000;
    Date.now=()=>now;
    document.dispatchEvent(new Event('visibilitychange'));
  },hours);
  try {
    await p.goto(target);
    await count('.x-occupied',1);
    await click('inbox');
    await count('.mi-new',2);
    await count('.mi-tab[aria-selected=true]',1);
    await count('.mi-unread',1);
    await click('inboxAt:alerts');
    await count('[data-mk="matches:seed-mouse"] .mi-unread',1);
    await click('inboxAt:orders');
    await count('[data-mk="order:clock"] .mi-unread',1);
    await click('home');
    await click('station');
    assert.equal(await p.innerText('.st-locations h2'),'查看附近的自取柜');
    const clock=button('order:clock');
    assert.equal(await clock.locator('.st-place').innerText(),'紫荆自取柜');
    const ticket=await code('order:clock');
    assert.match(ticket[0],/^\d{4}$/);
    assert.equal(ticket[1],'A15');
    await count('.st-expired .st-ticket, .st-lobby [data-st=site]',0);
    await click('order:clock');
    assert.deepEqual(await p.locator('.st-ticket strong').allTextContents(),ticket);
    assert.equal(await p.innerText('.st-assigned .st-number'),ticket[1]);
    await p.reload();
    await count('.x-occupied',1);
    await count('.m-dot',1);
    assert.match(await button('inboxAt:orders').innerText(),/1 件待取/);
    await click('inbox');
    await count('.mi-unread',1);
    await click('matches:seed-mouse');
    await click('back');
    await count('.m-dot,.mi-unread,.mi-new,[data-mk=readAll]',0);
    assert.equal(await button('inboxAt:alerts').getAttribute('aria-selected'),'true');
    await p.reload();
    await count('.m-dot',0);
    await click('station');
    assert.deepEqual(await code('order:clock'),ticket);

    // Simulated reply after leaving a thread, then another while reading it.
    await click('inbox');
    await click('chat:headphones');
    await click('phraseChat:方便验货吗？');
    await click('back');
    await button('chat:headphones').locator('.mi-unread').waitFor();
    await click('chat:headphones');
    await count('.m-dot',0);
    await click('phraseChat:价格能商量吗？');
    await p.fill('#mk-msg','还在输入');
    await p.locator('.x-typing').waitFor({state:'detached'});
    assert.equal(await p.inputValue('#mk-msg'),'还在输入');
    await click('back');
    await count('.mi-unread,.m-dot',0);

    // A new pickup may arrive while editing a filter. Read-all keeps the goods available.
    await click('home');
    await click('detail:lamp');
    await click('pickup');
    await p.click('[data-st=site][data-site=A]');
    await click('book');
    assert.equal(await p.innerText('.m-pending strong'),'等待摊主确认');
    assert.match(await p.innerText('.st-now'),/待确认/);
    await p.waitForFunction(()=>marketSnapshot().db.orders.lamp.acceptedAt);
    assert.equal(await p.innerText('.m-pending strong'),'摊主正在存件');
    assert.match(await p.innerText('.st-now'),/待存件/);
    await count('.st-ticket',0);
    await click('home');
    await click('browse:open/max');
    await p.fill('#br-max','43');
    await p.waitForFunction(()=>marketSnapshot().db.orders.lamp.stage==='ready',null,{timeout:8000});
    await count('.x-occupied',1);
    assert.equal(await p.inputValue('#br-max'),'43');
    assert.equal(await p.evaluate(()=>document.activeElement.id),'br-max');
    await click('inbox');
    await count('[data-mk="order:lamp"] .mi-unread',1);
    await click('readAll');
    await count('.m-dot,.mi-new,.mi-unread',0);
    await p.reload();
    await count('.m-dot',0);
    await count('.x-occupied',1);
    assert.equal(await p.evaluate(()=>marketSnapshot().db.orders.lamp.stage),'ready');
    await click('station');
    assert.notEqual((await code('order:lamp'))[1],ticket[1]);

    // A site preview never changes the booking, even during a simulated deposit.
    await click('home');
    await click('detail:bike');
    await click('pickup');
    await p.click('[data-st=site][data-site=E]');
    await click('book');
    await click('home');
    await click('station');
    await count('.st-pending',1);
    await count('.st-pending .st-ticket',0);
    const site=p.locator('.st-nearby[data-selected=B]');
    await site.locator('.st-toggle').click();
    await site.locator('[data-st=route]').click();
    await site.locator('[data-st=ride]').click();
    await site.evaluate(el=>el.scrollIntoView({block:'start'}));
    await p.waitForFunction(()=>marketSnapshot().db.orders.bike.acceptedAt);
    await count('.st-pending .st-ticket',0);
    await button('order:bike').locator('.st-ticket').waitFor({timeout:8000});
    assert.match(await button('order:bike').innerText(),/车位/);
    assert.ok(await site.locator('[data-st=ride][aria-pressed=true]').isVisible());
    assert.equal(await p.evaluate(()=>marketSnapshot().db.orders.bike.point),'西操场东门');
    // A code that arrived above the visible map is still unread.
    await count('.m-dot',1);
    await button('order:bike').evaluate(el=>el.scrollIntoView({block:'center'}));
    await p.locator('.m-dot').waitFor({state:'detached'});
    await click('order:bike');
    await click('back');
    assert.ok(await site.locator('[data-st=ride][aria-pressed=true]').isVisible());
    await click('order:bike');
    await p.click('[data-st=unlock]');
    await click('complete');
    await click('home');
    await click('station');
    await count('.st-mine[data-mk="order:bike"]',0);
    await advance(25);
    await count('.st-mine .st-ticket',0);
    await click('order:clock');
    await count('.st-ticket,[data-st=unlock]',0);
    assert.match(await button('pickup').innerText(),/重新预约/);

    // Verify the other read path, plus expired alerts with no destination.
    await p.evaluate(()=>marketReset(1));
    await click('inbox');
    await click('order:clock');
    await click('home');
    await count('.x-occupied',1);
    await count('.m-dot',1);
    await advance(31*24);
    await count('.m-dot,.x-occupied',0);
    await p.evaluate(()=>marketReset(1));
    await click('inbox');
    await click('inboxAt:alerts');
    await click('matches:seed-mouse');
    await click('home');
    await count('.x-occupied',1);
    await advance(25);
    await count('.x-occupied,.m-dot',0);

    // An old unread order must remain reachable even when buried in a long list.
    await p.evaluate(()=>{
      marketReset(1);
      const db=marketSnapshot().db;
      for(const id of ['lamp','headphones','cup','bike','book','sport-7-2','text-12'])
        db.orders[id]={mode:'面交',point:'桃李园门口',stage:'ready',read:true};
    });
    await click('inbox');
    await click('inboxAt:orders');
    assert.ok(await button('order:clock').evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.top>document.querySelector('.mi-links').getBoundingClientRect().bottom && r.bottom<innerHeight-69;
    }));
    await click('profile');
    await count('[data-mk=resetDemo]',0);
    assert.equal(await p.evaluate(()=>marketResetDemo()),false);

    // Check application reset separately from the preview's browser controls.
    await p.reload();
    await click('profile');
    const dialog=p.locator('#mk-reset-demo');
    await click('resetDemo');
    await dialog.locator('[data-mk=cancelReset]').click();
    assert.equal(await dialog.isVisible(),false);
    await click('resetDemo');
    assert.equal(await p.evaluate(()=>marketBack()),true);
    assert.equal(await dialog.isVisible(),false);
    assert.equal(await p.evaluate(()=>marketSnapshot().db.orders.lamp.stage),'ready');
    await p.evaluate(()=>localStorage.setItem('unrelated','preserved'));
    await click('inbox');
    await click('inboxAt:orders');
    await click('order:lamp');
    await count('[data-mk=pickup],[data-mk=cancel]',0);
    // Start a fresh booking for the route transition. A stored parcel cannot move.
    await click('home');
    await click('detail:cup');
    await click('pickup');
    await p.click('[data-st=site][data-site=A]');
    await click('book');
    await p.click('[data-st=route]');
    await p.click('[data-st=ride]');
    await p.waitForSelector('.st-ticket',{timeout:8000});
    assert.ok(await p.isVisible('[data-st=ride][aria-pressed=true]'));
    await click('inbox');
    await click('inboxAt:threads');
    await click('chat:headphones');
    await click('phraseChat:方便验货吗？');
    await click('profile');
    await click('resetDemo');
    await dialog.locator('[data-mk=confirmReset]').click();
    assert.equal(await p.evaluate(()=>marketSnapshot().page),'home');
    await count('.x-occupied,.m-dot',2);
    await p.waitForTimeout(1100);
    assert.equal(await p.evaluate(()=>marketSnapshot().db.messages.headphones.length),2);
    await p.reload();
    assert.equal(await p.evaluate(()=>localStorage.getItem('unrelated')),'preserved');
    assert.equal(await p.evaluate(()=>marketSnapshot().db.orders.lamp),undefined);
    await count('.x-occupied,.m-dot',2);

    // Sample a reversal mid-fold with motion enabled, then close the route and site.
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.reload();
    await click('station');
    await p.waitForFunction(()=>!document.querySelector('.nav-layer'));
    const result=await site.evaluate(row=>{
      const toggle=row.querySelector('.st-toggle'),panel=row.querySelector('.st-site-info');
      const h=toggle.offsetHeight;
      toggle.click();
      const a=panel.getAnimations()[0];
      a.pause();
      a.currentTime=a.effect.getTiming().duration*.25;
      const mid=panel.getBoundingClientRect().height;
      const full=panel.scrollHeight;
      toggle.click();
      const reversed=panel.getBoundingClientRect().height;
      toggle.click();
      return mid>0 && mid<full && Math.abs(reversed-mid)<1 && toggle.offsetHeight===h;
    });
    assert.ok(result,'smooth reversal and stable site heading');
    await site.locator('.st-site-info').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
    await site.locator('[data-st=route]').click();
    await site.locator('[data-st=route]').click();
    await site.locator('.st-route-slot').waitFor({state:'hidden'});
    await site.locator('.st-toggle').click();
    await site.locator('.st-site-info').waitFor({state:'hidden'});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    console.log('OK pickup cards, station motion, unread, expiry and demo reset');
  } finally {
    await p.close();
  }
};
