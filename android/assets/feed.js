// Reuse the live filter controls so that focus and input values survive scrolling.
(() => {
  'use strict';
  const view=document.getElementById('mk-view');
  const config={
    home:['.br-browser','.br-tools'],
    search:['.x-search-head','.x-sorts'],
    graduation:['.gf-filters','.gf-quick']
  };
  let bar, shortList, fairSearch, page, last=0, lift=0, up=false, mode='both';

  function bind(){
    const next=view.dataset.screen;
    if(next!==page){up=false;last=scrollY}
    page=next;
    const selectors=config[page];
    bar=selectors && view.querySelector(selectors[0]);
    if(!bar)return;
    const row=bar.querySelector(selectors[1]);
    fairSearch=page==='graduation' && view.querySelector('.gf-search');
    bar.classList.add('feed-bar');
    // Keep the breadcrumb and the space between it and the tools visible.
    const level=bar.querySelector('.br-level');
    shortList=level && (view.querySelector('.m-grid')?.offsetHeight || 0)<innerHeight;
    const trail=level?.querySelector('.br-summary');
    const keep=trail ? trail.offsetHeight+parseFloat(getComputedStyle(bar).rowGap) : 0;
    const gap=fairSearch?fairSearch.offsetHeight+6:0;
    lift=Math.max(0,row.offsetTop+gap-keep);
    bar.style.setProperty('--feed-gap',gap+'px');
    bar.style.setProperty('--feed-lift',lift+'px');
    bar.style.setProperty('--feed-hide',(-bar.offsetHeight-8)+'px');
    if(page==='home')fitEnd(trail);
    sync();
  }

  function naturalTop(){
    const next=bar.nextElementSibling;
    const gap=parseFloat(getComputedStyle(bar.parentElement).rowGap)+parseFloat(getComputedStyle(next).marginTop);
    return next.getBoundingClientRect().top-bar.offsetHeight-gap;
  }

  // At the end of a short feed, give the end note up to one row of extra
  // space so the sticky breadcrumb never cuts a category label in half.
  function fitEnd(trail){
    const note=view.querySelector('.feed-end');
    if(!note)return;
    note.style.removeProperty('--end-room');
    if(!shortList || innerHeight<=530 || bar.querySelector('.br-drawer'))return;
    const origin=scrollY+naturalTop();
    const cut=document.documentElement.scrollHeight-innerHeight-origin+
      (document.getElementById('qBar')?.getBoundingClientRect().bottom||0);
    if(cut<=0 || cut>=lift)return;
    for(const part of bar.querySelectorAll('.br-tabs,.br-option')){
      const start=part.offsetTop-(part.classList.contains('br-tabs')?0:trail.offsetHeight);
      const left=start+part.offsetHeight-cut;
      if(left>0 && left<part.offsetHeight){
        note.style.setProperty('--end-room',Math.ceil(left)+'px');
        break;
      }
    }
  }

  function sync(){
    if(!bar?.isConnected)return;
    const y=Math.max(0,scrollY);
    // Require a deliberate change in direction, ignoring trackpad jitter.
    if(y>last+24 || y<last-16){up=y<last;last=y}
    const header=fairSearch?view.querySelector('.m-header').offsetHeight:0;
    const top=(document.getElementById('qBar')?.getBoundingClientRect().bottom||0)+header;
    const gap=fairSearch?fairSearch.offsetHeight+6:0;
    const open=!!bar.querySelector('.br-drawer,.gf-options');
    const editing=bar.querySelector('input:focus,button:focus-visible') || (fairSearch && fairSearch.matches(':focus-within'));
    // Measure the following content, which never translates with the sticky bar.
    const below=bar.nextElementSibling.getBoundingClientRect().top;
    const passed=page==='search' ? document.getElementById('mk-filters').getBoundingClientRect().bottom<=top+2 && y>bar.offsetHeight :
      below<top+gap+bar.offsetHeight+12;
    let state='normal';
    if(innerHeight>530 && passed && (open || !editing)){
      if(open)state='open';
      else if(up && mode!=='compact' && !shortList)state='full';
      else state=mode==='auto'?'hidden':'compact';
    }
    if(state===bar.dataset.pin)return;
    bar.dataset.pin=state;
    if(fairSearch)fairSearch.dataset.pin=state;
  }

  // Keep the current row in place while the user compares successive choices.
  // If fewer products fit, only reserve enough room to keep the banner offscreen.
  function refine(update){
    if(!bar?.isConnected)return update();
    const y=scrollY, pinned=bar.dataset.pin!=='normal', reveal=up;
    const picker=bar.querySelector('.br-drawer,.gf-options');
    const offset=picker?.scrollTop;
    update();
    if(!bar?.isConnected)return;
    const current=bar.querySelector('.br-drawer,.gf-options');
    if(picker && current && picker.dataset.mode===current.dataset.mode){
      current.classList.add('br-continuing');
      current.scrollTop=offset;
    }
    if(pinned && page!=='search'){
      const header=fairSearch?view.querySelector('.m-header').offsetHeight+fairSearch.offsetHeight+6:0;
      const inset=(document.getElementById('qBar')?.getBoundingClientRect().bottom||0)+header;
      const minY=Math.min(y,scrollY+naturalTop()+lift-inset);
      const extra=Math.ceil(minY+innerHeight-document.documentElement.scrollHeight);
      if(extra>0){
        const main=view.querySelector('.m-stack');
        main.style.paddingBottom=parseFloat(getComputedStyle(main).paddingBottom)+extra+'px';
      }
    }
    if(scrollY!==y)window.scrollTo({top:y,behavior:'instant'});
    last=scrollY;
    up=reveal;
    sync();
  }

  // Navigate to the start only on explicit category or view changes.
  function firstResults(choosingCategory=false){
    if(!bar?.isConnected||page==='search')return;
    const leaf=choosingCategory && page==='home' && bar.querySelector('.br-selected') && innerHeight>530;
    if(!leaf && bar.dataset.pin==='normal')return;
    const top=(document.getElementById('qBar')?.getBoundingClientRect().bottom||0)
      +(fairSearch?view.querySelector('.m-header').offsetHeight+fairSearch.offsetHeight+6:0);
    const delta=naturalTop()-top+(leaf?lift:0);
    if(delta<0 || leaf){
      last=Math.max(0,scrollY+delta);
      up=!leaf;
      window.scrollTo({top:last,behavior:leaf && delta>0?window.marketMotion.scrollBehavior():'instant'});
      sync();
    }
  }
  window.addEventListener('scroll',sync,{passive:true});
  window.addEventListener('resize',bind);
  view.addEventListener('focusin',sync);
  view.addEventListener('focusout',()=>requestAnimationFrame(sync));
  window.marketFeed={bind,sync,refine,firstResults,setMode(value){
    mode=value;
    up=false;
    last=scrollY;
    sync();
  }};
})();
