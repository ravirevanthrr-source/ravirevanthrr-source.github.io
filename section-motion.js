(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const icons = document.querySelectorAll('.section-icon[data-motion]');
  const active = new Set();

  function play(icon, delay = 0) {
    if (reduced.matches || icon.getAnimations({subtree:true}).length) return;
    const [a,b,c,d] = icon.children;
    function animate(el, frames, duration, offset = 0) {
      const animation = el.animate(frames, {
        duration, delay: delay + offset, fill: 'backwards',
        easing: 'cubic-bezier(.32,0,.18,1)'
      });
      active.add(animation);
      animation.onfinish = animation.oncancel = () => active.delete(animation);
    }
    function move(el, origin, transform, duration, offset) {
      el.style.transformOrigin = origin;
      animate(el, {transform}, duration, offset);
    }
    function trace(el, offset, duration) {
      const length = el.getTotalLength();
      animate(el, {strokeDasharray:[String(length),String(length)],
        strokeDashoffset:[length,0]}, duration, offset);
    }
    const pop = ['scale(0)','scale(1.25)','scale(1)'];
    switch (icon.dataset.motion) {
      case 'tree':
        move(a,'12px 4px',pop,330);
        trace(b,150,460);
        move(c,'5px 19px',pop,370,390);
        move(d,'19px 19px',pop,370,530);
        break;
      case 'cube':
        move(icon,'center',['perspective(70px) rotateY(-115deg) scale(.8)',
          'perspective(70px) rotateY(14deg) scale(1.12)','perspective(70px) rotateY(0deg) scale(1)'],1000);
        break;
      case 'profile':
        move(b,'12px 21px',['scaleY(.35)','scaleY(1.08)','scaleY(1)'],550);
        move(a,'12px 7px',['translateY(4px)','translateY(-2px)','translateY(1px)','translateY(0)'],850);
        break;
      case 'resume':
        trace(a,0,630);
        trace(b,470,270);
        trace(c,680,270);
        break;
      case 'wrench':
        move(icon,'17px 7px',[0,-32,8,-21,0].map(n => 'rotate('+n+'deg)'),1100);
        break;
      case 'cap':
        move(icon,'center',['none','translateY(-7px) rotate(-14deg)','translateY(1px) rotate(4deg)','none'],950);
        move(b,'22px 10px',['rotate(0deg)','rotate(48deg)','rotate(-12deg)','rotate(0deg)'],1050);
        break;
      case 'chat':
        move(icon,'3px 21px',pop,550);
        trace(b,340,300);
        trace(c,590,300);
        break;
      case 'network':
        move(a,'5px 12px',['scale(1)','scale(1.45)','scale(1)'],460);
        trace(d,120,470);
        move(b,'18px 5px',pop,480,440);
        move(c,'18px 19px',pop,480,520);
        break;
    }
  }

  const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) play(entry.target,250);
    }
  }, {rootMargin:'0px 0px -7% 0px', threshold:.65});
  for (const icon of icons) {
    icon.style.overflow = 'visible';
    if (observer) observer.observe(icon);
    icon.parentElement.addEventListener('pointerenter', () => play(icon));
  }
  reduced.addEventListener('change', () => {
    if (reduced.matches) active.forEach(animation => animation.cancel());
  });
})();
