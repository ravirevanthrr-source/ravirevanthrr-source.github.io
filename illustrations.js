// Orthographic studies. All dimensions here describe illustrative geometry in SVG units.
(() => {
  const repeat = (count, draw) => Array.from({length: count}, (_, n) => draw(n * Math.PI * 2 / count, n)).join('');
  const ellipse = (r, y = 0, attr = '') => `<ellipse cy="${y}" rx="${r}" ry="${r * .39}" ${attr}/>`;
  const line = (d, attr='') => `<path d="${d}" fill="none" ${attr}/>`;
  const pin = (x,y,r=2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
  const ticks = (r, count) => repeat(count, (a,i) => {
    const x = Math.cos(a), y = Math.sin(a)*.39, length = i%5 ? 4 : 10;
    return line(`M${r*x} ${r*y}l${x*length} ${y*length}`);
  });
  function leader(x,y,x2,y2,text) {
    const sign = x2>x ? 1 : -1;
    return `<g class="leader">${line(`M${x} ${y}H${x2-(y-y2)*sign}L${x2} ${y2}`)}${pin(x,y,3)}
      <text x="${x2}" y="${y2-8}" text-anchor="${sign>0?'end':'start'}">${text}</text></g>`;
  }
  const layers = (y, travel, svg) => `<g transform="translate(0 ${y})"><g class="model-layer" style="--gather:${travel}px">${svg}</g></g>`;
  const axis = '<g class="guides">' + line('M0 -228V225M-234 0H234M-204 -80 204 80M-204 80 204 -80') + '</g>';
  const plinth = `<g transform="translate(0 116)" stroke="currentColor" fill="none">
    <ellipse rx="192" ry="75" opacity=".26"/>${ellipse(204,0,'opacity=".38" stroke-dasharray="3 8"')}
    <g class="orbit" opacity=".7">${ellipse(205,0,'stroke-width="2" stroke-dasharray="52 410"')}</g>
    <g opacity=".45">${ticks(211,120)}</g></g>`;

  function draw(holder, index) {
    const model = holder.dataset.model;
    const small = holder.classList.contains('lid-art');
    const id = 'cad' + index;
    const fill = name => `fill="url(#${id}-${name})"`;
    const gradient = (name, colors, direction='') =>
      `<linearGradient id="${id}-${name}" ${direction}>${colors.map((entry,i) => {
        const [c,opacity] = entry.split('/');
        return `<stop offset="${i/(colors.length-1)}" stop-color="${c}" stop-opacity="${opacity||1}"/>`;
      }).join('')}</linearGradient>`;
    const defs = `<defs>
      ${gradient('side',['#0b131e','#8994a2','#192630','#0a0e18','#223748','#526275','#a1b6c4','#46556c','#102334','#10141f','#738396','#162634'])}
      ${gradient('face',['#2d3b4b','#8798a9','#1f2a36','#141d2b','#485763','#b2c0ca','#354450'],'x1="0" y1="0" x2="1" y2=".54"')}
      ${gradient('color',['currentColor/.4','currentColor/.08','currentColor/.3','currentColor/.8','currentColor/.12'],'x1="1" x2="0" y2=".5"')}
      ${gradient('glass',['currentColor/.55','currentColor/.2','#070e1d/.94','currentColor/.45'],'x1="0" y1="0" x2=".8" y2="1"')}
      <radialGradient id="${id}-ball" cx="36%" cy="22%" r="82%"><stop stop-color="white"/><stop offset=".16" stop-color="currentColor"/><stop offset=".47" stop-color="#2a4151"/><stop offset=".75" stop-color="#07101d"/><stop offset="1" stop-color="currentColor"/></radialGradient>
      </defs>`;
    function ring(r,hole,depth,holes = 0,lit = false) {
      const face = radius => `M-${radius} 0a${radius} ${radius*.39} 0 1 0 ${2*radius} 0a${radius} ${radius*.39} 0 1 0 -${2*radius} 0Z`;
      const lip = `M-${r} 0a${r} ${r*.39} 0 0 0 ${r*2} 0v${depth}a${r} ${r*.39} 0 0 1 -${r*2} 0Z`;
      const top = face(r) + face(hole);
      const bore = `M-${hole} 0a${hole} ${hole*.39} 0 0 1 ${2*hole} 0l-3 ${depth*.52}a${hole-3} ${hole*.39-depth*.43} 0 0 0 -${2*hole-6} 0Z`;
      return `<g stroke="currentColor" stroke-width=".7" stroke-opacity=".64">
        <path d="${bore}" ${fill('side')}/><path d="${lip}" ${fill('side')}/>
        <path d="${lip}" ${fill('color')} opacity="${lit?1:.35}"/>
        ${line(`M-${r} ${depth-4}a${r} ${r*.39} 0 0 0 ${r*2} 0`,`stroke="${lit?'currentColor':'#0b101a'}" stroke-width="3"`)}
        <path d="${top}" fill-rule="evenodd" ${fill('face')}/>
        <path d="${top}" fill-rule="evenodd" ${fill('color')} opacity="${lit?1:.42}"/>
        ${ellipse(r-4,0,'fill="none" stroke="#fff" stroke-opacity=".6"')}${ellipse(hole+6,0,'fill="none" stroke-width="2"')}
        ${ellipse(hole+10,0,'fill="none"')}${small?'':ticks(r-14,90)}
        ${repeat(holes, a=>`<g transform="translate(${(r+hole)*.5*Math.cos(a)} ${(r+hole)*.195*Math.sin(a)})">${ellipse(10,0,'fill="#07111e"')}${ellipse(13,0,'fill="none"')}${ellipse(6,1,fill('side'))}</g>`)}
        </g>`;
    }
    function bearing() {
      const balls = repeat(small ? 10 : 16, a => `<circle cx="${105*Math.cos(a)}" cy="${41*Math.sin(a)}" r="15" ${fill('ball')} stroke="currentColor" stroke-width=".6"/>`);
      return layers(98,-62,ring(155,62,27,10)) +
        layers(53,-36,ring(130,78,13,0,true)) +
        layers(-5,0,ellipse(105,0,'fill="none" stroke="currentColor" stroke-dasharray="3 6"') + balls) +
        layers(-70,39,ring(132,77,15,0,true)) +
        layers(-133,76,ring(152,62,25,10)) +
        leader(118,-131,245,-172,'RACE') + leader(-117,-4,-242,-64,'BALLS') + leader(127,92,238,47,'BASE');
    }
    const iso = '<g transform="matrix(.94 .39 -.94 .39 0 0)">';
    function plate(revised) {
      const cutouts = [-1,1].flatMap(x => [-1,1].map(y => {
        const slot = revised && x===1 && y===-1;
        return `<rect x="${x*85-(slot?32:13)}" y="${y*56-13}" width="${slot?64:26}" height="26" rx="13" fill="#0b101b" stroke="${slot?'currentColor':'#c1c7c8'}" stroke-width="${slot?4:1}"/>`;
      })).join('');
      const blank = '<rect x="-121" y="-87" width="242" height="174" rx="18" ';
      return `<g stroke="currentColor" stroke-width="1">
        ${[22,17,12,7,2].map((y,n)=>`<g transform="translate(0 ${y})">${iso}${blank} ${fill('side')} stroke-opacity="${n===0?.75:.2}"/></g></g>`).join('')}
        ${iso}${blank}${fill('face')}/>${blank}${fill('color')} opacity=".5"/>
        <rect x="-116" y="-82" width="232" height="164" rx="16" fill="none"/>
        ${cutouts}<circle r="42" fill="#121822" stroke-width="3"/><circle r="50" fill="none"/>
        ${line('M-145 0H145M0 -106V106','stroke-dasharray="5 6"')}</g></g>`;
    }
    function change() {
      return layers(88,-65,plate(false)) + layers(-88,78,plate(true)).replace('model-layer', 'model-layer revision-layer') +
        leader(-122,96,-234,40,'REV A') + leader(-122,-80,-234,-142,'REV B') + leader(139,-76,224,-134,'SLOT') +
        '<g class="guides">'+line('M133 -75v176M-133 -98V76M27 -34v174M-27 -146V31')+'</g>';
    }
    function chip(n) {
      const wires = repeat(4,(_,i)=>`<g transform="rotate(${i*90})">${line('M-66 -92v37l25 25v30M-42 -92v28l19 19M-18 -92v21l23 23M15 -92v28l22 22v11')}
      ${pin(-41,0,3)}${pin(-23,-45,3)}${pin(5,-48,3)}${pin(37,-31,3)}</g>`);
      return `${iso}<g stroke="currentColor"><rect x="-88" y="-78" width="188" height="188" rx="11" fill="#0c1726" stroke-opacity=".5"/>
        <rect x="-94" y="-94" width="188" height="188" rx="11" ${fill('glass')} stroke-width="2"/>
        <rect x="-85" y="-85" width="170" height="170" rx="6" fill="none" opacity=".45"/>
        <g class="circuit" opacity=".72">${wires}</g>
        <rect x="-28" y="-28" width="56" height="56" rx="5" fill="#121d30"/>
        ${n===0?line('M-17 -12H17M-17 0H17M-17 12H17','stroke-width="4"'):pin(0,0,10)}</g></g>`;
    }
    function data() {
      return [2,1,0].map(n=>layers((n-1)*104,(1-n)*78,chip(n))).join('') +
        leader(128,-108,236,-161,'ITEMS') + leader(-139,7,-244,-51,'BOM') + leader(139,115,243,54,'RELEASE');
    }
    const art = model==='change' ? change() : model==='systems' ? data() : model==='resume' ?
      '<g fill="none" stroke="currentColor" stroke-width="4">'+line('M-148 -147H74l71 68v244h-293z M74 -147v68h71 M-96 -56H18 M-96 0H89 M-96 47H89 M-96 94H28')+'</g>' : bearing();
    holder.innerHTML = `<svg viewBox="-265 -225 530 450" focusable="false">${defs}${axis}${plinth}<g class="floating-model">${art}</g></svg>`;
  }
  document.querySelectorAll('[data-model]').forEach(draw);
  document.querySelectorAll('.model-toggle').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      const figure = button.closest('figure');
      figure.classList.add('inspected');
      const closed = figure.classList.toggle('gathered');
      button.querySelector('span').textContent = closed ? button.dataset.open : button.dataset.close;
    });
  });

  // Small, deterministic points of light, composited in two layers.
  const particles = document.querySelector('.particles');
  for (let n=0; n<2; n++) {
    const light = document.createElement('i');
    light.style.boxShadow = Array.from({length:40}, (_,i) =>
      `${(i*37.5+n*12)%146-24}cqw ${(i*i*7.3+n*4.65)%100-8}cqw ${i%3}px ${i%4===0?.6:0}px rgba(174,226,255,${.16+(i%5)*.1})`).join(',');
    particles.append(light);
  }
})();
