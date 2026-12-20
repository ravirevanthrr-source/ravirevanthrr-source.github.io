// Joint positions are in the original rooftop illustration's 1254-unit viewBox.
// The hinge of the glasses travels with the skull. The eyelids move inside it.
function rooftopRig(svg) {
  const head = svg.querySelector('.head');
  const hand = svg.querySelector('.hand');
  const fingers = [...hand.querySelectorAll('.fingertip')];
  // The far fingers reach farther behind the oblique screen as they straighten.
  // Each row supplies the knuckle, maximum extension and forward reach.
  const knuckles = [[725, 567, 9.4, 10], [723, 572, 10, 8.5], [735, 578, 10.8, 4.8]];
  const lids = head.querySelectorAll('.lid');
  const lashes = head.querySelectorAll('.lash');
  let previousBlink, previousWrist;
  const previousLift = [];

  return function pose(nod, rise, blink, wrist, lift) {
    // The ear is just in front of the neck pivot. A downward glance moves the
    // chin forwards a fraction, without moving the collar or stretching the face.
    head.setAttribute('transform', 'translate(' + (nod * .58) + ' ' +
      (rise - nod * .7) + ') rotate(' + nod + ' 823 222)');

    if (blink !== previousBlink) {
      previousBlink = blink;
      const edge = 'M-9 0Q0 ' + (-8.4 + blink * 15) + ' 9 0';
      lids.forEach(lid => {
        lid.setAttribute('d', edge + 'Q0 -10.2 -9 0Z');
        lid.setAttribute('opacity', Math.min(1, blink * 4));
      });
      lashes.forEach(lash => {
        lash.setAttribute('d', edge);
        lash.setAttribute('opacity', Math.min(1, blink * 3));
      });
    }
    if (wrist !== previousWrist) {
      previousWrist = wrist;
      hand.setAttribute('transform', 'rotate(' + wrist + ' 807 581)');
    }
    fingers.forEach((finger, i) => {
      if (lift[i] === previousLift[i]) return;
      previousLift[i] = lift[i];
      const [x, y, angle, reach] = knuckles[i];
      finger.setAttribute('transform', 'translate(' + (-reach * lift[i]) + ' 0) rotate(' +
        (angle * lift[i]) + ' ' + x + ' ' + y + ')');
    });
  };
}

(() => {
  const svg = document.querySelector('.hero-photo');
  if (!svg) return;
  const root = document.documentElement;
  const pose = rooftopRig(svg);
  const body = svg.querySelector('.seated');
  const joints = svg.querySelector('.portrait-joints');
  const between = (min, max) => min + Math.random() * (max - min);
  function ease(v) {
    const t = Math.max(0, Math.min(1, v));
    return t*t*(3-2*t);
  }

  // Short, uneven clusters of keystrokes separated by a pause to read.
  // Adjacent fingers can prepare their next stroke before the last one lands.
  function phrase(start) {
    const taps = [];
    let time = start, last = -1;
    const length = Math.floor(between(7, 16));
    for (let i = 0; i < length; i++) {
      let finger = Math.floor(between(0, 3));
      if (finger === last) finger = (finger + 1) % 3;
      const contact = time + between(137, 189);
      taps.push({finger, time, contact, strength:between(.68, 1)});
      time += between(122, 218) + (i && i%5 === 0 ? between(80, 240) : 0);
      last = finger;
    }
    const end = taps[taps.length - 1].contact;
    return {start, end, taps, next:end + between(950, 2180),
      pitch:between(2.35, 3.85), read:between(.85, 1.9)};
  }

  let now = 0, lastFrame, frame;
  let burst = phrase(490), lastPitch = 0, blinkAt = 1620, double = false;
  const lift = [0, 0, 0];
  function showJoints(show) {
    if (show) {
      body.setAttribute('clip-path', 'url(#seated-body)');
      joints.removeAttribute('display');
    } else {
      joints.setAttribute('display', 'none');
      body.removeAttribute('clip-path');
    }
  }
  function tick(stamp) {
    // Keep local time across page visibility changes. Never catch up missed taps.
    if (lastFrame !== undefined) now += Math.min(55, stamp - lastFrame);
    lastFrame = stamp;
    if (now >= burst.next) {
      lastPitch = burst.read;
      burst = phrase(now + 320);
    }
    const {start, end, taps, pitch, read} = burst;
    const elapsed = now - blinkAt;
    const blink = ease(elapsed / 79) * (1 - ease((elapsed - 108) / 148));
    if (elapsed >= 256) {
      double = !double && Math.random() < .11;
      blinkAt += double ? between(330, 440) : between(2650, 5630);
    }

    let wrist = 0;
    lift.fill(0);
    for (const tap of taps) {
      if (now < tap.time || now > tap.contact + 80) continue;
      const t = (now - tap.time) / (tap.contact - tap.time);
      // Slow lift, quicker strike, brief rest against the keys.
      const flex = ease(t / .61) * (1 - ease((t - .61) / .39)) * tap.strength;
      lift[tap.finger] = flex;
      wrist += ease(t / .73) * (1 - ease((t - .73) / .69)) * tap.strength;
    }
    const typing = ease((now - start + 90) / 380) * (1 - ease((now - end + 80) / 380));
    const glance = ease((now - start + 300) / 730);
    const lookUp = ease((now - end + 100) / 820);
    const nod = lastPitch - (pitch + lastPitch) * glance + (pitch + read) * lookUp
      + .37 * Math.sin(now / 480) + .21 * Math.sin(now / 830);
    pose(nod, 1.35 * Math.sin(now / 708), blink, typing * .45 + wrist * .95, lift);
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    const still = root.hasAttribute('data-still');
    // A rapid resize can queue several intersection changes. Check the
    // current portrait bounds, independent of the extending SVG roof.
    const box = svg.getBoundingClientRect();
    const away = document.hidden || !box.height || box.bottom <= 0 || box.top >= innerHeight;
    if (still || away) {
      cancelAnimationFrame(frame);
      frame = lastFrame = undefined;
      if (still) showJoints(false);
    } else if (frame === undefined) {
      showJoints(true);
      frame = requestAnimationFrame(tick);
    }
  }
  new IntersectionObserver(sync).observe(svg);
  new MutationObserver(sync).observe(root, {attributes:true, attributeFilter:['data-still']});
  document.addEventListener('visibilitychange', sync);
})();
