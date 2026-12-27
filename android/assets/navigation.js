(() => {
  'use strict';
  const market = document.getElementById('market');
  const view = document.getElementById('mk-view');
  const dock = document.getElementById('mk-bottom');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const durations = { tab: 170, forward: 210, back: 180, card: 280, photo: 280 };
  const easing = 'cubic-bezier(.28,.1,.22,1)';
  const px = n => n + 'px';
  const bounds = ({left,top,width,height}) => ({left:px(left), top:px(top), width:px(width), height:px(height)});
  const box = el => el?.getBoundingClientRect();
  let active;

  function finish() {
    if (!active) return;
    const {animations, layers, hidden} = active;
    active = null;
    animations.forEach(a => a.cancel());
    layers.forEach(el => el.remove());
    hidden.forEach(el => el.classList.remove('nav-covered'));
  }
  function layer(name) {
    const el = document.createElement('div');
    el.className = 'nav-layer ' + name;
    el.inert = true;
    el.setAttribute('aria-hidden','true');
    active.layers.push(el);
    market.append(el);
    return el;
  }
  function child(parent, className) {
    const el = document.createElement('div');
    el.className = className;
    parent.append(el);
    return el;
  }
  function play(el, frames, curve = easing, pseudoElement) {
    const animation = el.animate(frames, {
      duration:active.duration, easing:curve, fill:'both', pseudoElement,
      direction:active.reverse ? 'reverse' : 'normal',
    });
    if (active.seek != null) animation.currentTime = active.seek;
    active.animations.push(animation);
  }
  function settle(run) {
    const clear = () => { if (active === run) finish(); };
    Promise.all(run.animations.map(a => a.finished)).then(clear, clear);
  }
  function ordered(a, b) {
    return active.reverse ? [b,a] : [a,b];
  }
  function hide(el) {
    el.classList.add('nav-covered');
    active.hidden.push(el);
  }

  // Only match the same product, and only at a visible destination. Message
  // thumbnails and off-screen or magnified images use the ordinary page motion.
  function measure(role, id) {
    let card;
    if (role === 'product') card = view.querySelector('.x-product');
    if (role === 'gallery') card = view.querySelector('.x-viewer');
    if (role === 'tile') {
      const selector = '[data-mk="detail:' + CSS.escape(id) + '"]';
      card = view.querySelector('.m-tile ' + selector + ', .gf-product ' + selector)?.closest('.m-tile,.gf-product');
    }
    if (!card || card.querySelector('.x-magnified')) return null;
    const img = card.querySelector('.m-img,.gf-pic');
    if (!img) return null;
    const image = box(img), frame = box(card);
    const header = view.querySelector('.m-header');
    const top = header && getComputedStyle(header).position === 'sticky' ? box(header).bottom : 0;
    const bottom = box(dock.firstElementChild)?.top ?? innerHeight;
    const strip = box(card.closest('.x-related'));
    const left = strip?.left ?? 0, right = strip?.right ?? innerWidth;
    if (!image.width || !image.height ||
        Math.min(bottom,image.bottom) - Math.max(top,image.top) < image.height / 3 ||
        Math.min(right,image.right) - Math.max(left,image.left) < image.width / 2) return null;

    // The image itself often has zero radius. Its visible corners are clipped
    // by the parent, inside the border, and only the gallery has round lower corners.
    const style = getComputedStyle(card);
    const radii = ['TopLeft','TopRight','BottomRight','BottomLeft'].map(k => parseFloat(style['border'+k+'Radius']) || 0);
    const border = parseFloat(style.borderTopWidth) || 0;
    const mask = role === 'gallery' ? radii : radii.map((r,i) => i < 2 ? Math.max(0,r-border) : 0);
    const caption = card.querySelector('.m-details,.x-intro,.gf-copy');
    return {
      role, card, img, frame, image, radii, mask, shadow:style.boxShadow,
      caption, captionRect:box(caption),
      badges:card.querySelectorAll('.m-fav,.x-enlarge,.gf-when'),
      clip:'inset(' + [top,innerWidth-right,innerHeight-bottom,left].map(px).join(' ') + ')',
    };
  }

  function expand(start, end, wholeCard) {
    const clip = layer('nav-mask');
    const shell = child(clip,'nav-card');
    const photo = child(shell,'nav-photo');
    const pair = [start,end];
    const rect = m => wholeCard ? m.frame : m.image;
    play(clip, pair.map(m => ({clipPath:m.clip})));
    play(shell, pair.map(m => ({
      ...bounds(rect(m)),
      borderRadius:(wholeCard ? m.radii : m.mask).map(px).join(' '),
      boxShadow:wholeCard ? m.shadow : 'none',
    })));
    play(photo, pair.map(m => bounds({
      left:m.image.left-rect(m).left, top:m.image.top-rect(m).top,
      width:m.image.width, height:m.image.height,
    })));

    // Use one image throughout. The existing cover/sprite rules change the crop,
    // without stretching pixels or blending two differently cropped snapshots.
    const product = start.role === 'product' ? start : end;
    const media = product.img.cloneNode(true);
    const file = media.querySelector('img');
    if (file) { file.loading = 'eager'; file.decoding = 'sync'; }
    photo.append(media);
    const outgoing = [{opacity:1},{opacity:.65,offset:.18},{opacity:0,offset:.30},{opacity:0}];
    const incoming = [{opacity:0},{opacity:0,offset:.30},{opacity:1,offset:.68},{opacity:1}];
    for (const m of pair) {
      const fade = m === start ? outgoing : incoming;
      const layout = m.card.classList.contains('gf-product') ? 'gf-product' : m.role === 'tile' ? 'm-tile' : 'x-product';
      hide(wholeCard ? m.card : m.img);
      if (m.badges.length) {
        const group = child(photo, 'nav-badges ' + layout);
        for (const badge of m.badges) {
          const copy = badge.cloneNode(true);
          copy.removeAttribute('data-mk');
          group.append(copy);
          hide(badge);
        }
        play(group, fade, 'linear');
      }
      if (!wholeCard || !m.caption) continue;
      // Fixed text layouts avoid rewrapping titles as the card changes width.
      const text = child(shell,'nav-caption ' + layout);
      text.style.width = px(m.captionRect.width);
      text.style.height = px(m.captionRect.height);
      text.append(m.caption.cloneNode(true));
      play(text, pair.map(p => ({
        top:px(p.image.bottom-p.frame.top + m.captionRect.top-m.image.bottom),
        left:px(p.image.left-p.frame.left + m.captionRect.left-m.image.left),
        transform:'scale(' + Math.min(1,p.image.width/m.image.width) + ')',
      })));
      play(text, fade, 'linear');
    }
  }

  function backdrop(prev) {
    // render() has already detached these nodes. Reuse them briefly behind
    // the moving card, outside the live view and without duplicate action targets.
    const old = layer('nav-old');
    for (const node of prev.content) {
      for (const el of node.querySelectorAll('[id]:not(svg *),[data-mk],[data-st],[data-phase],[name]')) {
        for (const name of ['id','name','data-mk','data-st','data-phase']) el.removeAttribute(name);
      }
      old.append(node);
    }
    old.scrollTop = prev.scroll;
    const next = dock.firstElementChild;
    if (prev.bar && next && !(prev.bar.matches('.m-nav') && next.matches('.m-nav'))) {
      const bar = layer('nav-bar');
      for (const button of prev.bar.querySelectorAll('[data-mk]')) button.removeAttribute('data-mk');
      bar.append(prev.bar);
      const [outgoing,incoming] = ordered(bar, next);
      play(outgoing, [{opacity:1},{opacity:0,offset:.34},{opacity:0}], 'linear');
      play(incoming, [{opacity:0},{opacity:0,offset:.34},{opacity:1,offset:.8},{opacity:1}], 'linear');
    }
    return old;
  }

  function canAnimate() {
    return !reduced.matches && !!Element.prototype.animate && !document.hidden
      && !window.studyActive && !window.marketSnapshot().task;
  }
  const scrollBehavior = () => canAnimate() ? 'smooth' : 'instant';

  // Keep the form live. Only the facets and the list below them change in place.
  function resultLayout(typing) {
    const list = view.querySelector('.m-grid,.m-empty,.gf-grid,.gf-stalls,.gf-empty');
    const panel = !typing && view.querySelector('.br-browser,.gf-filters');
    const tab = panel && panel.querySelector('.br-tabs .m-on,.gf-cats [aria-pressed=true]');
    const count = view.querySelector('.br-status b,.x-result-count b,.gf-count span');
    const suggestions = view.querySelector('.x-suggestions');
    const level = panel && panel.querySelector('.br-level');
    const choices = new Map();
    if (!typing) {
      for (const button of view.querySelectorAll('.x-sort,.x-grade,.br-toggle,.gf-quick button,.gf-tabs button')) {
        const {backgroundColor,color,borderColor} = getComputedStyle(button);
        const on = button.matches('[aria-pressed=true],[aria-expanded=true],.br-on');
        choices.set(button.dataset.mk,{button,on,style:{backgroundColor,color,borderColor}});
      }
    }
    return {
      list, panel, tab, choices, count, level, suggestions,
      items: list && [...list.querySelectorAll('[data-mk^="detail:"],.gf-link,.gf-example')].map(b => b.dataset.mk).join('|'),
      height: panel && panel.offsetHeight,
      center: tab && tab.offsetLeft + tab.offsetWidth / 2,
    };
  }
  function foldSuggestions(before, after) {
    if (before && after && before.textContent !== after.textContent) play(after,[{opacity:.4},{opacity:1}]);
    if (!!before === !!after) return;
    const el = after || before;
    const results = view.querySelector('#mk-results');
    if (!after) {
      // Let the previous suggestions fold away without leaving tappable chips.
      active.layers.push(el);
      el.inert = true;
      el.setAttribute('aria-hidden','true');
      for (const button of el.querySelectorAll('[data-mk]')) button.removeAttribute('data-mk');
      results.prepend(el);
    }
    const open = {height:px(el.getBoundingClientRect().height), margin:getComputedStyle(el).margin, opacity:1};
    const closed = {height:'0px', margin:'0 0 -' + getComputedStyle(results).rowGap, opacity:0};
    play(el, (after ? [closed,open] : [open,closed]).map(frame => ({
      ...frame, overflow:'clip', alignContent:'start',
    })));
  }
  function refresh(update, typing = false) {
    finish();
    if (!canAnimate()) return update();
    const before = resultLayout(typing);
    update();
    const {list, panel, tab, items, height, center, choices, count, level, suggestions} = resultLayout(typing);
    const run = active = {duration:typing ? 110 : 165, animations:[], layers:[], hidden:[]};
    try {
      if (panel && before.panel && height !== before.height) {
        // Reveal the panel at its natural width, so its last row doesn't push
        // every following control to a new position in a single frame.
        play(panel, [before.height,height].map(h => ({
          height:px(h), alignContent:'start', overflow:'clip', overflowClipMargin:'6px',
        })));
      }
      foldSuggestions(before.suggestions, suggestions);
      if (tab && before.tab && center !== before.center && 'pseudoElement' in (window.KeyframeEffect?.prototype || {})) {
        play(tab, [{transform:'translateX(calc(-50% + ' + px(before.center-center) + '))'},
          {transform:'translateX(-50%)'}], easing, '::after');
      }
      for (const [key, choice] of choices) {
        const old = before.choices.get(key);
        // Switch the label color halfway to avoid light text on a light fill.
        if (old && old.on !== choice.on) play(choice.button, [old.style,
          {color:old.style.color,offset:.5},{color:choice.style.color,offset:.51},choice.style]);
      }
      if (level && level.textContent !== before.level?.textContent) play(level, [{opacity:.45},{opacity:1}]);
      if (count && count.textContent !== before.count?.textContent) play(count, [{opacity:.55},{opacity:1}]);
      if (list && (items !== before.items || list.className !== before.list?.className)) {
        // Don't move the text on each keystroke, or replay an unchanged grid.
        play(list, typing ? [{opacity:.68},{opacity:1}] :
          [{opacity:.28,transform:'translateY(6px)'},{opacity:1,transform:'none'}]);
      }
      settle(run);
    } catch (error) {
      finish();
      console.warn('Filter transition skipped', error);
    }
  }

  // Keep the navigation, scroll restoration and focus changes synchronous.
  // Animation only decorates the already committed page, never defers an action.
  function navigate({kind, shared}, update) {
    // A quick Back should retrace the same frames from the current position.
    // Swap endpoints as well as playback direction to preserve easing and fades.
    const last = active?.shared;
    const retrace = shared && last && shared.id === last.id && shared.type === last.type
      && shared.from === last.to && shared.to === last.from;
    const seek = retrace ? active.duration - active.animations[0].currentTime : null;
    const reverse = retrace && !active.reverse;
    finish();
    if (!canAnimate()) return update();
    const prev = {content:[...view.children], bar:dock.firstElementChild, scroll:scrollY};
    const start = shared && measure(shared.from, shared.id);
    update();
    const end = start && measure(shared.to, shared.id);
    const type = end ? shared.type : kind;
    const run = active = {
      duration:durations[type], shared:end ? shared : null, reverse:!!end && reverse, seek:end ? seek : null,
      animations:[], layers:[], hidden:[],
    };
    try {
      const old = backdrop(prev);
      if (end) {
        const [outgoing,incoming] = ordered(old, view);
        expand(...ordered(start, end), type === 'card');
        play(outgoing, [{opacity:1},{opacity:0,offset:.39},{opacity:0}], 'linear');
        play(incoming, [{opacity:0},{opacity:0,offset:.33},{opacity:1,offset:.82},{opacity:1}], 'linear');
      } else if (kind === 'tab') {
        play(old, [{opacity:1},{opacity:0,offset:.44},{opacity:0}], 'ease-out');
        play(view, [{opacity:0,transform:'scale(.993)'},{opacity:0,offset:.19},{opacity:1,transform:'none'}], 'ease-out');
      } else {
        const back = kind === 'back';
        play(old, [{opacity:1,transform:'none'}, {opacity:0,transform:back?'translateX(28px)':'translateX(-14px)'}]);
        play(view, [{opacity:0,transform:back?'translateX(-14px)':'translateX(28px)'}, {opacity:1,transform:'none'}]);
      }
      settle(run);
    } catch (error) {
      finish();
      console.warn('Page transition skipped', error);
    }
  }

  for (const event of ['resize','wheel','touchmove','pagehide']) {
    window.addEventListener(event, finish, {passive:true});
  }
  reduced.addEventListener('change', finish);
  document.addEventListener('visibilitychange', finish);
  window.marketMotion = {navigate,refresh,scrollBehavior,finish};
})();
