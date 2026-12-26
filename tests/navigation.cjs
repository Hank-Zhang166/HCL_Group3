// Exercise the shipped assets directly. No preview controls or study bridge.
const assert = require('node:assert/strict');

module.exports = async function checkNavigation(browser, target) {
  const p = await browser.newPage({isMobile:true, hasTouch:true, reducedMotion:'no-preference'});
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.text().includes('transition skipped')) errors.push(m.text()); });
  p.setDefaultTimeout(4000);
  try {
    await p.goto(target);
    for (const [width,height] of [[320,670],[390,844],[412,915]]) {
      await p.setViewportSize({width,height});
      await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await p.evaluate(() => {
        const check = (pass,reason) => { if (!pass) throw Error(reason); };
        const btn = name => document.querySelector('[data-mk="'+name+'"]');
        const rect = el => {
          const r = el.getBoundingClientRect();
          return [r.x,r.y,r.width,r.height];
        };
        const near = (a,b) => a.every((n,i)=>Math.abs(n-b[i])<.1);
        // Sample all animations in one JS turn to avoid depending on machine speed.
        function transition(action, from, to, reverse) {
          const start = rect(from);
          action();
          const card = document.querySelector('.nav-card');
          check(card && card.closest('[inert]'), 'missing or interactive transition layer');
          const animations = document.getAnimations().filter(a => a.effect.target?.closest('.nav-layer'));
          let radius = reverse ? 24 : 18;
          for (const progress of [0,.2,.5,.8,1]) {
            for (const a of animations) {
              a.pause();
              a.currentTime = progress*a.effect.getTiming().duration;
            }
            const css = getComputedStyle(card);
            const r = parseFloat(css.borderTopLeftRadius);
            check(r === parseFloat(css.borderBottomRightRadius), 'corners disagree');
            check(reverse ? r<=radius : r>=radius, 'corner radius reversed');
            if (!progress) check(near(rect(card),start) && r===radius, 'first frame mismatch');
            radius = r;
          }
          check(radius===(reverse?18:24) && near(rect(card),rect(to())), 'last frame mismatch');
          window.marketMotion.finish();
          check(!document.querySelector('.nav-layer,.nav-covered'), 'motion leaked');
        }
        for (const id of ['lamp','bike','tech-2-0']) {
          const button = () => btn('detail:'+id);
          const tile = () => button().closest('.m-tile');
          const hero = () => document.querySelector('#mk-view .x-product');
          tile().scrollIntoView({block:'center'});
          const y = scrollY;
          transition(()=>button().click(),tile(),hero,false);
          // Android's system back and the in-app button must use the same path.
          transition(()=>id==='bike'?btn('back').click():window.marketBack(),hero(),tile,true);
          check(scrollY===y,'list scroll lost');
        }
        btn('detail:tech-2-0').click();
        for (const a of document.getAnimations().filter(a=>a.effect.target?.closest('.nav-layer'))) {
          a.pause();
          a.currentTime = .30*a.effect.getTiming().duration;
        }
        const before = document.querySelector('.nav-card');
        const frame = rect(before), radius = getComputedStyle(before).borderTopLeftRadius;
        window.marketBack();
        const after = document.querySelector('.nav-card');
        check(near(frame,rect(after)) && radius===getComputedStyle(after).borderTopLeftRadius,
          'interrupted card jumped on back');
        window.marketMotion.finish();
      });
    }

    const click = name => p.locator('[data-mk="'+name+'"]').first().tap();
    const idle = () => p.waitForFunction(()=>!document.querySelector('.nav-layer,.nav-covered'));
    const page = () => p.evaluate(()=>marketSnapshot().page);
    await p.evaluate(()=>scrollTo(0,0));
    await click('detail:lamp');
    await idle();
    await click('gallery');
    await idle();
    assert.equal(await page(),'gallery');
    await p.evaluate(()=>{window.marketBack();window.marketBack()});
    await idle();
    assert.equal(await page(),'home');
    await click('search');
    assert.equal(await p.evaluate(()=>document.activeElement.id),'mk-query');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await idle();
    await p.evaluate(() => {
      const check = (ok,label) => { if (!ok) throw Error(label); };
      const el = s => document.querySelector('#mk-view '+s);
      const tap = name => el('[data-mk="'+name+'"]').click();
      const animated = selector => document.getAnimations().some(a => a.constructor.name==='Animation'
        && a.effect.target.matches(selector));
      const q = el('#mk-query');
      const countY = () => el('.x-result-count').getBoundingClientRect().top;
      const y = countY();
      q.value = 'feng';
      q.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));
      q.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,isComposing:true,key:'Enter'}));
      check(!marketSnapshot().filter.q && document.activeElement===q,'IME submitted partial query');
      q.value = '风扇';
      q.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));
      q.dispatchEvent(new InputEvent('input',{bubbles:true}));
      check(marketSnapshot().filter.q==='风扇' && document.activeElement===q,'IME lost committed query or focus');
      check(animated('.m-grid') && !animated('#mk-query') && countY()===y,'live search jumped');
      check(!el('[data-mk="query:0"]'),'retired suggestion still active');
      marketMotion.finish();
      check(countY()<y && !el('.x-suggestions'),'suggestions failed to fold');
      const set = (name,value) => {
        const field = el('#mk-'+name);
        field.value = value;
        field.dispatchEvent(new Event('input',{bubbles:true}));
      };
      set('max','1');
      check(animated('.m-empty'),'no transition to empty results');
      set('max','30');
      check(animated('.m-grid') && !el('.m-empty'),'no transition from empty results');
      set('dist','300');
      check(animated('.m-grid') && marketSnapshot().filter.dist===300,'distance filter');
      tap('resetFilter');
      check(animated('.m-grid') && animated('.x-suggestions'),'reset search');
      tap('sort:价格最低');
      check(animated('.m-grid') && animated('.m-picked'),'sort motion missing');
      tap('sort:价格最低');
      check(!animated('.m-grid'),'replayed unchanged grid');
      tap('grade');
      check(animated('[data-mk="grade"]') && animated('.x-result-count b'),'grade feedback missing');
      tap('browse:go/运动');
      check(animated('.br-browser') && animated('.br-tabs .m-on'),'missing category motion');
      tap('browse:go/运动/装备');
      check(animated('.br-level') && animated('.m-grid'),'subcategory transition');
      tap('resetFilter');
      tap('query:0');
      tap('sort:距离最近');
      check(marketSnapshot().filter.sort==='距离最近','fast filter lost');
      check(!document.querySelector('.nav-layer,.nav-covered'),'filter created a full-page layer');
    });
    await p.waitForTimeout(500);
    assert.equal(await p.evaluate(()=>scrollY),0,'obsolete query pulled the page away');
    assert.equal(await p.locator('.x-adjust').innerText(),'调整筛选');
    await click('topFilters');
    await click('resetFilter');
    await p.fill('#mk-query','台灯');
    await click('detail:lamp');
    await idle();
    await click('back');
    await idle();
    assert.equal(await p.inputValue('#mk-query'),'台灯');

    await p.evaluate(()=>window.marketBack());
    await idle();
    await p.evaluate(()=>{
      const tap = name => document.querySelector('#mk-view [data-mk="'+name+'"]').click();
      const expectMotion = selector => {
        if (!document.getAnimations().some(a=>a.constructor.name==='Animation' && a.effect.target.matches(selector)))
          throw Error('missing motion for '+selector);
        if (document.querySelector('.nav-layer')) throw Error('filter replaced page');
      };
      tap('browse:open/max');
      expectMotion('.br-browser');
      tap('browse:max/30');
      expectMotion('.m-grid');
      tap('browse:remove/max');
      expectMotion('.m-grid');
      tap('graduation');
      marketMotion.finish();
      tap('fair:change:items');
      expectMotion('.gf-grid');
      tap('fair:today');
      expectMotion('.gf-grid');
      tap('fair:options');
      expectMotion('.gf-filters');
      tap('fair:sort:1');
      expectMotion('.gf-grid');
      tap('fair:change:stalls');
      expectMotion('.gf-stalls');
      const q = document.querySelector('#gf-query');
      q.focus();
      q.value = '风扇';
      q.dispatchEvent(new Event('input',{bubbles:true}));
      expectMotion('.gf-stalls');
      if (document.activeElement!==q) throw Error('fair search lost focus');
      window.marketBack();
    });
    await idle();
    const noMotion = async name => {
      const layers = await p.evaluate(a=>{
        document.querySelector('[data-mk="'+a+'"]').click();
        return document.querySelectorAll('.nav-layer,.nav-covered').length;
      },name);
      assert.equal(layers,0,name);
    };
    await noMotion('favorite:lamp');
    await p.emulateMedia({reducedMotion:'reduce'});
    await noMotion('search');
    await noMotion('sort:价格最低');
    await noMotion('browse:go/教材');
    assert.equal(await p.evaluate(()=>document.getAnimations().some(a=>a.constructor.name==='Animation')),false);
    await noMotion('back');
    await noMotion('wishes');
    await noMotion('home');
    await noMotion('detail:lamp');
    await noMotion('back');
    assert.equal(await page(),'home');
    assert.deepEqual(errors,[]);
    console.log('OK card bounds and corners, back, IME, search, filters, fair, reduced motion');
  } finally {
    await p.close();
  }
};
