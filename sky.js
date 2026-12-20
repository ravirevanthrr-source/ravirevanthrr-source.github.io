// A small repeatable cloud field. Paint once, then let the compositor drift it.
(() => {
  const surface = document.querySelector('#vapor');
  const pen = surface.getContext('2d');
  if (!pen) return;
  let seed = 219;
  function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  const field = Float32Array.from({ length: 65536 }, random);
  const ease = t => t*t*(3-2*t);
  function noise(x,y) {
    const i=Math.floor(x), j=Math.floor(y), a=ease(x-i), b=ease(y-j);
    const p=(i&255)+((j&255)<<8), q=(p+256)&65535;
    return (1-b)*(field[p]*(1-a)+field[(p+1)&65535]*a) + b*(field[q]*(1-a)+field[(q+1)&65535]*a);
  }
  function mist(x,y,steps) {
    let v=0, amp=.52;
    for(let i=0;i<steps;i++) {
      v += amp*noise(x,y);
      const next=x*1.74+y*1.01+8;
      y=y*1.74-x*1.01+3;
      x=next; amp*=.51;
    }
    return v;
  }
  const w=surface.width, h=surface.height;
  const pixels=pen.createImageData(w,h);
  const masses=[
    [.02,.14,.18,.09,.65],[.11,.10,.10,.08,.34],
    [.47,.32,.105,.092,.68],[.52,.25,.063,.12,.79],[.63,.33,.12,.075,.84],
    [.92,.15,.115,.10,.85],[.98,.20,.12,.11,.90],
    [.83,.55,.16,.16,.96],[.96,.46,.125,.16,1.08],[.54,.69,.16,.14,1],
    [.22,.91,.21,.19,1.08],[.03,.81,.18,.14,1.05],[.68,.82,.31,.19,1.1],
    [.12,.47,.22,.029,.35],[.36,.52,.22,.023,.32],[.72,.09,.17,.024,.25]
  ];
  function paint() {
    for(let row=0;row<h;row++) for(let col=0;col<w;col++) {
      const u=col/w,v=row/h;
      const x=u*11,y=v*5;
      const n=mist(x+14,y+22,5)-.5;
      const m=mist(x-5,y-22,5)-.5;
      const a=u+n*.12, b=v+m*.21;
      let d=0;
      for (let k=0;k<masses.length;k++) {
        const cloud=masses[k],dx=(a-cloud[0])/cloud[2],dy=(b-cloud[1])/cloud[3];
        d=Math.max(d,(1-.44*(dx*dx+dy*dy))*cloud[4]);
      }
      const texture=mist(x*2+n*.7,y*2+m,6);
      const body=Math.min(1,Math.max(0,d+(texture-.6)*.66-.085));
      const streak=Math.max(0, mist(x*.48,y*3-x*.44,4)-.43)*.43;
      const i=4*(row*w+col);
      const shade=1-Math.max(0,.72-texture)*.35;
      pixels.data[i]=255*shade; pixels.data[i+1]=255*shade+6; pixels.data[i+2]=255;
      pixels.data[i+3]=255*(body*.99+streak);
    }
    pen.putImageData(pixels,0,0);
    surface.classList.add('painted');
  }
  requestAnimationFrame(()=>requestAnimationFrame(paint));
})();
