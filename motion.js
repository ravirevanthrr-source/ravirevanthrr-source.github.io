// Measure before the overview leaves the document flow. The clicked cover may
// already be scaled, partially covered by the next sticky card, or below the fold.
function measureCard(link) {
  if (!link) return null;
  const frame = link.closest('.project') || link;
  const rect = frame.getBoundingClientRect();
  const sibling = frame.matches('.project') && frame.nextElementSibling;
  const bottom = sibling ? Math.min(rect.bottom, sibling.getBoundingClientRect().top) : rect.bottom;
  if (bottom <= 0 || rect.top >= innerHeight || !rect.width) return null;
  const model = link.querySelector('.model-art:has(svg)');
  return {
    link, rect, bottom,
    radius: parseFloat(getComputedStyle(frame).borderRadius) || 18,
    art: model?.getBoundingClientRect(),
    poses: model && Array.from(model.querySelectorAll('.model-layer'), layer => {
      const {transform, opacity} = getComputedStyle(layer);
      return {transform, opacity};
    }),
    labels: model && getComputedStyle(model.querySelector('.leader')).opacity
  };
}

// Keep the outgoing scene at its actual scroll position behind the unfolding
// study. It has no active controls, copied IDs, or influence on document height.
function pinScene(scene) {
  const top = scrollY;
  scene.classList.toggle('keyboard-stack', !!scene.querySelector('.cover:focus-visible'));
  scene.classList.add('departing');
  scene.inert = true;
  scene.scrollTop = top;
}

function blendStudy(scene, study, card, returning) {
  const animations = [];
  const glide = 'cubic-bezier(.55,.04,.16,1)';
  const settle = 'cubic-bezier(.18,.8,.16,1)';
  const play = (el, frames, duration, delay = 0, easing = settle) => {
    const a = el.animate(frames, {duration, delay, easing, fill:'both'});
    animations.push(a);
    return a;
  };
  const width = document.documentElement.clientWidth, height = innerHeight;
  const rect = card?.rect;
  // Clip the first viewport only. The study can be several thousand pixels tall.
  const edge = (t, r, b, l, radius) =>
    'inset('+t+'px '+r+'px calc(100% - '+b+'px) '+l+'px round '+radius+'px)';
  const start = card
    ? edge(rect.top, width-rect.right, card.bottom, rect.left, card.radius)
    : edge(height*.28, width*.1, height*.84, width*.1, 32);
  const full = edge(0, 0, height, 0, 0);

  if (returning) {
    play(scene, [
      {clipPath:full, opacity:1},
      {clipPath:start, opacity:0}
    ], 710, 0, glide);
    if (card) play(overview.querySelector('.stack'), [{scale:'.975'}, {scale:'1'}], 710);
  } else {
    study.classList.add('arriving');
    play(study, [{clipPath:start}, {clipPath:full}], 890, 0, glide);
    // Hand off the model in a single frame. Only the background cross-fades,
    // preventing a double outline when the card is tilted or partly obscured.
    card?.link.classList.add('transferred');
    for (const block of study.querySelectorAll('.file-body > :not(.record-hero)')) {
      play(block, [{opacity:0}, {opacity:1}], 410, 405);
    }
    play(scene, [{opacity:1}, {opacity:.22}], 720, 120, glide);
    const model = study.querySelector('.hero-model .model-art');
    const box = model.getBoundingClientRect();
    const from = card?.art || rect;
    const dx = from ? from.x + from.width/2 - box.x - box.width/2 : 0;
    const dy = from ? from.y + from.height/2 - box.y - box.height/2 : 55;
    const scale = card?.art ? Math.min(from.width/box.width, from.height/box.height) : .46;
    const pose = 'translate('+dx+'px,'+dy+'px) scale('+scale+')';
    // Scale the whole drawing uniformly. Inside it, separate the actual SVG
    // components from the position reached during hover, even mid-assembly.
    play(model.querySelector('svg') || model, [
      {transform:pose, offset:0, easing:glide},
      {transform:'translateY(-2%) scale(1.16)', offset:.64, easing:settle},
      {transform:'translateY(0) scale(1)'}
    ], 1130, 0, 'linear');
    model.querySelectorAll('.model-layer').forEach((layer, i) => {
      const gathered = 'translateY('+layer.style.getPropertyValue('--gather')+')';
      play(layer, [
        card?.poses?.[i] || {transform:gathered, opacity:1},
        {transform:gathered, opacity:1, offset:.32},
        {transform:'translateY(0px)', opacity:1}
      ], 970, i*37, glide);
    });
    for (const leader of model.querySelectorAll('.leader')) {
      play(leader, [{opacity:card?.labels || 0}, {opacity:0,offset:.55}, {opacity:1}], 1130, 0, 'linear');
    }
    const reveal = (selector, delay, distance) => {
      for (const el of study.querySelectorAll(selector)) {
        play(el, [
          {opacity:0, transform:'translateY('+distance+')', clipPath:'inset(-10% -10% 100%)'},
          {opacity:1, transform:'translateY(0)', clipPath:'inset(-10% -10% -15%)'}
        ], 655, delay);
      }
    };
    reveal('.file-index', 315, '22px');
    reveal('h1 span:first-child', 365, '.68em');
    reveal('h1 span:last-child', 442, '.68em');
    reveal('.lead', 518, '30px');
    reveal('.case-back,.hero-model figcaption', 562, '14px');
  }

  // Navigation is already live. A second navigation, scroll, focus traversal
  // or motion preference change can finish the swap without waiting for a timer.
  const y = scrollY;
  let finished = false;
  function cancel() {
    if (finished) return;
    finished = true;
    for (const a of animations) a.cancel();
    scene.hidden = true;
    scene.inert = false;
    card?.link.classList.remove('transferred');
    scene.classList.remove('departing','keyboard-stack');
    study?.classList.remove('arriving');
  }
  Promise.all(animations.map(a=>a.finished)).then(cancel, cancel);
  return {
    cancel,
    checkScroll() {
      if (!finished && (Math.abs(scrollY-y)>3 || width!==document.documentElement.clientWidth)) cancel();
    }
  };
}
