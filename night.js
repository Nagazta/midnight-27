(() => {
  'use strict';
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const stage = document.querySelector('main');
  const sky = document.querySelector('#sky');
  const motion = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, PI, round, min, max, exp, pow, random } = Math;
  const tau = 2 * PI;
  const between = (a,b) => a + random() * (b-a);
  const pick = list => list[Math.floor(random()*list.length)];
  const clip = (x, a=0, b=1) => min(b,max(a,x));
  let w, h, narrow, phone, stars, fireflies, petals, head, horizon;
  let bursts = [], kisses = [], clock = 0, next = 0, seq = 0;
  let paused = reduced.matches, frame, last;
  const fireworks = [
    ['#ff47a9','#ff76cf','#ffc2dc','#fff4dd'],
    ['#9f62ff','#be89ff','#e3b3ff','#fff2fc'],
    ['#ff7968','#ffa568','#ffda89','#fffde7'],
    ['#596dff','#9da8ff','#95e0ff','#fff4fd'],
    ['#f448d1','#f594ed','#ffd8fd','#fff2fe']
  ];

  function box(x, y, color, opacity=1, width=1, height=width) {
    if (opacity < .01) return;
    ctx.globalAlpha = min(1, opacity);
    ctx.fillStyle = color;
    ctx.fillRect(round(x), round(y), width, height);
  }
  function light(x,y,r,color,strength) {
    if (strength < .01) return;
    const glow = ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,color);
    glow.addColorStop(1,color+'00');
    ctx.globalAlpha = min(strength,1);
    ctx.fillStyle = glow;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }

  // Tiny sprites share the same pixel grid as the sparks.
  const heart = [
    '..333...333..',
    '.32223.32223.',
    '3244223222223',
    '3242222222223',
    '3222222222223',
    '.12222222221.',
    '..122222221..',
    '...1222221...',
    '....12221....',
    '.....121.....',
    '......1......'
  ];
  function valentine(x,y,alpha=1) {
    light(x,y,13,'#ff409a',.44*alpha);
    const shades = ['','#c92d6d','#ff548c','#ff9cbe','#fff4de'];
    heart.forEach((line,j)=>{
      for(let i=0;i<line.length;i++) {
        if (line[i]!=='.') box(x+i-6,y+j-5,shades[line[i]],alpha);
      }
    });
  }
  function moon() {
    const mx = round(w*(phone? 0.135:.086)), my = round(h*(phone? 0.094:.115));
    const r = round(min(w*.05,h*.033));
    light(mx,my,3.7*r,'#dc6bff',.14);
    light(mx,my,1.65*r,'#ffb977',.26);
    for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) {
      const d = i*i+j*j;
      if (d>r*r || (i-r*.41)**2+(j+r*.34)**2 < (.89*r)**2) continue;
      const color = d>(r-.9)**2 ? '#ffb597' : j>r*.50?'#ffda9f':'#fff1be';
      box(mx+i,my+j,color);
    }
  }

  // The framing changes with the aspect ratio. Keep the lake and
  // the floating heart aligned with the art even as phone toolbars move.
  function resize() {
    const width = stage.clientWidth, height = stage.clientHeight;
    const grid = max(1, height/420, width/815);
    w = canvas.width = round(width/grid);
    h = canvas.height = round(height/grid);
    phone = width/height<=2/3;
    narrow = width/height<1.26;
    const artH = phone?max(h,w*1823/863):h;
    head = phone?artH*.71-(artH-h)*.94:h*.632;
    horizon = phone?artH*.697-(artH-h)*.94:h*.677;
    stars = Array.from({length:round(w*h/(narrow?505:740))},()=>({
      x:random()*w, y:random()*h*.56, freq:between(.7,2.5), offset:random()*tau,
      color:pick(['#ffdbc7','#ffd5f4','#b7aeff','#e6d8ff']), bright:random()
    }));
    fireflies = Array.from({length:round(w/11)},()=>({
      x:random()*w, y:between(.8,1)*h, a:random()*tau, speed:between(.55,1.5)
    }));
    petals = Array.from({length:round(w/34)},()=>({
      x:random()*w, y:random()*h, a:random()*tau, speed:between(4,12)
    }));
    bursts=[]; kisses=[];
    // Begin in mid-bloom, even for a static reduced-motion view.
    seq=0;
    auto(.51);
    auto(.34);
    next=clock+.36;
    draw();
  }
  function skyDetails() {
    for(const s of stars) {
      const a = (.52+.38*sin(s.freq*clock+s.offset))*(.2+.8*s.bright);
      box(s.x,s.y,s.color,a);
      if(s.bright>.946) {
        light(s.x,s.y,4,s.color,a*.42);
        if(a>.47) {
          box(s.x-1,s.y,s.color,a*.57,3,1);
          box(s.x,s.y-1,s.color,a*.57,1,3);
        }
      }
    }
    moon();
    const t=clock%13-5;
    if(t>0 && t<1.4) {
      for(let j=0;j<36;j++) {
        const u=t-j*.009;
        box(w*.65-h*.32*u,h*(.012+.135*u),'#ffe7ef',sin(PI*t/1.4)*(1-j/36));
      }
    }
  }
  function meadow() {
    for(const f of fireflies) {
      const angle=f.a+clock*f.speed;
      const alpha=pow(max(0,sin(angle)),3);
      const x=f.x+sin(angle*.7)*4, y=f.y+cos(angle*.32)*6;
      light(x,y,5,'#ff9868',alpha*.6);
      box(x,y,'#fff5a5',alpha);
    }
    for(const p of petals) {
      const u=clock*p.speed, sway=sin(p.a+clock*1.55);
      const y=((p.y+u)%(h*.7))+h*.34;
      const x=(p.x+u*.58+cos(p.a+clock*.85)*7+w)%w;
      const a=.8*clip((y/h-.34)*5)*clip((1.04-y/h)*7);
      box(x,y,'#ff81bd',a,2,1);
      if(sway>-.6)box(x+1,y-1,'#ffbfda',a,2,1);
      if(sway>.2)box(x,y-1,'#ffa2e1',a);
    }
    const x=w*(phone? 0.497:.494), y=head-h*.039+sin(clock*2.4)*1.65;
    valentine(x,y);
    for(const k of kisses) {
      const t=clock-k.birth;
      if(t>0) valentine(x+k.dx*t+sin(t*6)*3,y-31*t,clip(2-t*1.4));
    }
    kisses=kisses.filter(k=>clock-k.birth<1.5);
  }

  // Sparks follow curved, slowing paths. Reconstruct the trails from
  // elapsed time instead of accumulating frames on slower phones.
  function launch(x,y,size,palette,isHeart=false,age=-.6) {
    const sparks=[];
    const count=isHeart?58:46;
    const rotate=random()*tau;
    for(let i=0;i<count;i++) {
      const a=tau*i/count;
      const v=between(.72,1.06);
      const dx=isHeart?pow(sin(a),3):cos(a+rotate)*v;
      const dy=isHeart?-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)+2)/16:sin(a+rotate)*v;
      sparks.push({dx,dy,life:between(1.38,2.15),offset:random()*tau});
      if(!isHeart && i%2===0) {
        const u=between(.34,.61);
        sparks.push({dx:u*cos(a),dy:u*sin(a),life:between(1,1.55),offset:random()*tau});
      }
    }
    bursts.push({x,y,size,palette,sparks,isHeart,birth:clock-age,wind:between(-6,6)});
    if(bursts.length>9)bursts.shift();
  }
  function auto(age) {
    const i=seq++%8;
    const left=i%2===0;
    const big=i===0||i===3||i===4||i===7;
    const pattern=[0,2,1,4,2,0,3,0];
    let x,y,r;
    // Above and below the lettering in portrait, on the sides in landscape.
    if (phone || w/h<.94) {
      const upper = i===1 || i===4 || i===6;
      const short = phone && w/h>=.55;
      if (upper) {
        x=between(.54,.72);
        y=short ? .08 : .106;
        r=min(w*.16,h*(short ? .057 : .078));
      } else {
        x=left ? between(.18,.31) : between(.68,.82);
        y=phone ? .505 : .51;
        r=min(w*.178,h*(big ? .089 : .069),phone ? h : .069*h);
      }
    } else if (narrow) {
      x=left ? .145 : .84;
      y=left ? .415 : .143;
      r=h*(big ? .107 : .082);
    } else {
      x=left ? between(.126,.158) : between(.843,.879);
      y=left ? between(.27,.32) : between(.17,.295);
      r=min(h*(big ? .157 : .109),w*.107);
    }
    launch(w*x,h*y,r,fireworks[pattern[i]],i===3||i===7,age);
  }
  const spread = t=>1-exp(-3.2*t);
  function paintFirework(b) {
    const {x,y,size:r,palette:c,isHeart,wind}=b;
    const t=clock-b.birth;
    if(t<0) {
      for(let i=0;i<19;i++) {
        const u=(-t+.009*i)/.6;
        if(u>1)break;
        const px=x+wind*u+sin(5*u)*.68, py=y+(horizon-y)*u*u;
        box(px,py,i<2?c[3]:c[1],(1-i/19)*.96);
        if(!i)light(px,py,4,c[0],.76);
      }
      return;
    }
    const grow=spread(t);
    const strength=clip(1-t*.57);
    const centerY=y+r*.094*t*t;
    light(x,centerY,r*1.24,c[0],.3*strength);
    light(x,y,r*.55,c[2],.54*exp(-5*t));
    for(const s of b.sparks) {
      const flicker=.75+.25*sin(t*18+s.offset);
      const a=clip((s.life-t)*1.65)*(t>.7?flicker:1);
      if(a<=0) continue;
      const px=x+s.dx*r*grow;
      const py=centerY+s.dy*r*grow;
      const steps=isHeart?6:21;
      for(let i=steps;i>0;i--) {
        const u=t-i*(isHeart? 0.017:.028);
        if(u<=0)continue;
        const fraction=1-i/(steps+1);
        const d=spread(u);
        if(t>.85 && sin(s.offset+i*83+t*7)<-.26)continue;
        box(x+s.dx*r*d,y+s.dy*r*d+r*.094*u*u,c[i>5?0:1],a*fraction*(isHeart? 0.54:.92));
      }
      if(t<1.3) light(px,py,2.8,c[1],a*.53);
      box(px,py,c[flicker>.77?3:2],a);
      if(flicker>.97 && t<1.06) {
        box(px-1,py,c[2],a*.59,3,1);
        box(px,py-1,c[2],a*.59,1,3);
      }
      if(!isHeart && s.life>1.84) {
        box(x+s.dx*r*grow*.9,y+s.dy*r*grow*.9+r*.17*t*t,c[2],a*flicker);
      }
    }
    // Short slices of light reflected on the lake, clear of the cats.
    if(Math.abs(x-w*.5)>.17*w && !narrow) {
      for(let i=0;i<15;i++) {
        box(x+sin(i*14+clock*2)*r*.24,horizon+i*2,c[2],
          strength*(.28-.014*i),round(r*(.14+.085*sin(i*7+clock*3))),1);
      }
    }
  }
  function draw() {
    ctx.clearRect(0,0,w,h);
    skyDetails();
    ctx.globalCompositeOperation='lighter';
    bursts=bursts.filter(b=>clock-b.birth<2.2);
    bursts.forEach(paintFirework);
    ctx.globalCompositeOperation='source-over';
    meadow();
  }
  function tick(ms) {
    const delta=ms-last;
    if(delta>=1000/36) {
      clock+=min(.075,delta*.001); last=ms;
      if(clock>=next) {
        auto(-.6);
        next=clock+between(.83,1.08);
      }
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    stage.classList.toggle('still',paused);
    const label=paused?'Play animation':'Pause animation';
    motion.title=label;
    motion.setAttribute('aria-label',label);
    if(!paused && !document.hidden) {
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  sky.addEventListener('click', e=>{
    const keyboard=e.detail===0;
    const x=keyboard?w*.71:w*e.clientX/stage.clientWidth;
    let y=keyboard?h*.135:h*e.clientY/stage.clientHeight;
    if(y>h*.56) {
      kisses=[-17,15,0].map((dx,i)=>({dx,birth:clock+i*.18}));
      y=.497*h;
    }
    const size=min(w*.147,h*(y>.43*h ? .074 : narrow ? .09 : .128));
    if(paused) bursts=bursts.slice(-1);
    launch(clip(x,size,w-size),clip(y,size,h*.52),size,fireworks[0],true,paused? 0.67:0);
    draw();
  });
  motion.hidden=false;
  motion.addEventListener('click',()=>{ paused=!paused; sync() });
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('resize', resize);
  reduced.addEventListener('change',e=>{ paused=e.matches; sync() });
  resize();
  sync();
})();
