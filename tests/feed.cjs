// Exercise short and long lists at the three phone sizes used in the local preview.
const assert=require('node:assert/strict');

module.exports=async function checkFeed(browser,target){
  const p=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4500);
  const button=id=>p.locator('#mk-view [data-mk="'+id+'"], #mk-bottom [data-mk="'+id+'"]').first();
  const click=id=>button(id).click();
  const scroll=y=>p.evaluate(value=>{
    scrollTo(0,value);
    dispatchEvent(new Event('scroll'));
    return document.querySelector('.feed-bar').dataset.pin;
  },y);
  try{
    for(const [width,height] of [[320,670],[390,844],[412,915]]){
      await p.setViewportSize({width,height});
      await p.goto(target);
      assert.ok(await p.evaluate(()=>{
        const mine=new Set(marketSnapshot().db.listings.map(item=>'detail:'+item.id));
        const cards=[...document.querySelectorAll('.m-tile .m-mainlink')];
        return mine.size && cards.length && cards.every(card=>!mine.has(card.dataset.mk));
      }),'own listing in home recommendations');
      assert.equal(await p.locator('.feed-end').count(),0);
      for(const [mode,down,up] of [['auto','hidden','full'],['compact','compact','compact'],['both','compact','full']]){
        await p.evaluate(mode=>marketFeed.setMode(mode),mode);
        await scroll(0);
        assert.equal(await scroll(900),down);
        assert.equal(await scroll(800),up);
      }
      await scroll(0);
      for(const path of ['宿舍','宿舍/桌面学习','宿舍/桌面学习/书架'])await click('browse:go/'+path);
      assert.equal(await p.locator('.br-count').innerText(),'4 件');
      assert.equal(await p.locator('.m-tile').count(),4);
      assert.equal(await p.locator('.feed-end').innerText(),'已显示全部 4 件商品');
      await scroll(10000);
      const layout=await p.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect();
        return {
          path:[...document.querySelector('.br-crumbs').children].map(x=>x.textContent).filter(Boolean),
          trail:rect('.br-summary').top,tools:rect('.br-tools').top,
          borders:['.br-level','.br-summary','.br-tools'].map(s=>{
            const style=getComputedStyle(document.querySelector(s));
            return parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth);
          }),
          clipped:[...document.querySelectorAll('.br-tabs,.br-option')].some(button=>{
            const edge=button.matches('.br-tabs')?0:rect('.br-summary').bottom;
            const row=button.getBoundingClientRect();
            return row.top<edge-1 && row.bottom>edge+1;
          }),
          gap:rect('.m-grid').top-rect('.br-tools').bottom,
          end:rect('.m-nav').top-rect('.feed-end').bottom,
          overflow:document.documentElement.scrollWidth-innerWidth
        };
      });
      assert.deepEqual(layout.path,['宿舍','桌面学习','书架']);
      assert.deepEqual(layout.borders,[0,0,0]);
      assert.ok(!layout.clipped && layout.trail>=0 && layout.tools>=layout.trail+36 && layout.gap<=55 &&
        layout.end>=0 && layout.end<65 && layout.overflow<=1,JSON.stringify(layout));
      await p.locator('.br-crumbs .br-ancestor').last().click();
      assert.equal(await p.locator('.br-crumbs strong').innerText(),'桌面学习');
      assert.ok(await p.locator('.m-tile').count()>4);
    }
    await click('browse:go/宿舍/桌面学习/书架');
    await click('browse:open/max');
    await click('browse:max/30');
    assert.equal(await button('browse:open/max').getAttribute('aria-expanded'),'true');
    await click('browse:close');
    assert.equal(await p.locator('.feed-end').count(),0);
    assert.match(await button('relax:max').innerText(),/4 件商品/);
    await click('relax:max');
    assert.equal(await p.locator('.m-tile').count(),4);
    await click('browse:open/max');
    await p.fill('#br-max','35');
    await click('browse:apply');
    assert.equal(await p.locator('.m-tile').count(),1);
    assert.equal(await p.locator('.feed-end').innerText(),'已显示全部 1 件商品');
    await click('home');
    await click('residence');
    await click('reside:2');
    assert.equal(await button('reside:2').getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('.nc-place[aria-pressed=true]').count(),1);
    await p.getByRole('button',{name:'完成',exact:true}).click();
    assert.equal(await button('residence').innerText(),'红杉公寓');
    await click('wishes');
    assert.match(await p.locator('.nc-alert b').first().innerText(),/^已找到\d+件匹配商品$/);
    await click('home');
    await click('search');
    await p.locator('#mk-query').blur();
    for(const y of [40,49,46,50,90]){
      await scroll(y);
      assert.equal(await button('topFilters').innerText(),'收起筛选');
    }
    await scroll(700);
    assert.equal(await button('topFilters').innerText(),'调整筛选');
    await click('topFilters');
    assert.equal(await button('topFilters').getAttribute('aria-expanded'),'true');
    // Changing a preset must leave the user's open panel and viewport in place.
    await click('home');
    await scroll(960);
    const position=selector=>p.locator(selector).evaluate(el=>[scrollY,el.getBoundingClientRect().top,el.scrollTop]);
    for(const [mode,options] of [['max',['50','30']],['dist',['1000','500']],['sort',['距离最近','价格最低']]]){
      await click('browse:open/'+mode);
      const before=await position('.br-drawer');
      for(const value of options){
        const choice='browse:'+mode+'/'+value;
        await click(choice);
        assert.deepEqual(await position('.br-drawer'),before,choice);
        assert.equal(await button(choice).getAttribute('aria-pressed'),'true');
        assert.equal(await button('browse:open/'+mode).getAttribute('aria-expanded'),'true');
        if(mode==='max')assert.equal(await p.inputValue('#br-max'),value);
        assert.ok(await p.locator('#mk-shortcuts').evaluate(el=>el.getBoundingClientRect().bottom<=0));
      }
    }
    await click('browse:open/sort');
    assert.equal(await p.locator('.br-drawer').count(),0);
    await scroll(0);
    await click('graduation');
    await click('fair:change:items');
    await scroll(960);
    await click('fair:options');
    const fairPanel=await position('.gf-options');
    for(const choice of ['fair:sort:1','fair:sort:2','fair:today']){
      await click(choice);
      assert.deepEqual(await position('.gf-options'),fairPanel,choice);
    }
    await click('fair:options');
    assert.equal(await p.locator('.gf-options').count(),0);
    assert.deepEqual(errors,[]);
    console.log('OK pinned filters, category paths, short lists, location and home recommendations');
  }finally{await p.close()}
};
