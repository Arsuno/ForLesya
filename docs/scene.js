// Координаты спрайтов в атласах 1536 × 1024. Точка привязки — середина у ног.
const scene = (() => {
  const $ = id => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = $("weather"), fx = canvas.getContext("2d");
  const stage = $("action"), ctx = stage.getContext("2d");
  const puppy = $("puppy").firstElementChild, loader = puppy.getContext("2d");
  const people = [[173,1,190,487],[1147,15,243,473],[91,590,337,411],
    [596,505,298,505],[1094,506,348,505]];
  const dogs = [[25,105,467,254],[585,105,376,305],[1040,115,445,297],
    [54,546,357,408],[554,546,374,408],[1068,546,374,408]];
  const jumpFrames = [[44,48,355,425],[555,30,403,465],[1051,12,446,413],
    [11,525,479,487],[500,560,511,437],[1010,650,522,294]];
  const poses = [[151,7,201,486],[532,4,433,488],[1084,6,341,487],
    [84,513,315,497],[532,513,414,497]];
  const load = name => {
    const image = new Image();
    image.src = "assets/" + name + ".webp";
    return image;
  };
  const dog = load("adult"), actors = load("actors"), grove = load("grove");
  const jump = load("jump");
  const reunion = load("reunion"), linden = load("linden");
  const snow = Array.from({length:260}, () => [Math.random(),Math.random(),Math.random()]);
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = n => clamp(n) ** 2 * (3 - 2 * clamp(n));
  const mod = n => n - Math.floor(n);
  const stride = .56;
  const runFrame = t => [0, 2, 1][Math.floor(mod(t/stride)*3)];
  let screen, mode, start, last = 0, flight = 0, passage, lastCue;
  let w, h, room, ball, playSound = () => {};

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    const density = Math.min(2, devicePixelRatio, 2200 / Math.max(w,h));
    for (const c of [canvas, stage]) {
      c.width = Math.round(w * density);
      c.height = Math.round(h * density);
      c.getContext("2d").setTransform(density,0,0,density,0,0);
    }
    if (screen !== "room") return;
    const bed = $("bedroom");
    const vertical = matchMedia("(max-aspect-ratio:5/4)").matches;
    const strings = vertical ? [.105,.186,.266,.367,.448,.55,.613,.665] :
      [.135,.151,.209,.257,.303,.379,.387,.448,.481,.512,.544,.592];
    bed.querySelectorAll(".light").forEach(el => el.remove());
    strings.forEach((x,i) => {
      for (let j=0; j<5; j++) {
        const light = document.createElement("i");
        light.className = "light";
        light.style.left = x*100+"%";
        light.style.top = (vertical ? 16+j*8.6 : 12+j*10.6)+"%";
        light.style.animationDelay = -(i*2.7+j*.4)+"s";
        bed.append(light);
      }
    });
    room = bed.querySelector(".window").getBoundingClientRect();
    ball = $("globe").getBoundingClientRect();
  }
  addEventListener("resize", resize);

  function flake(x,y,size,alpha) {
    fx.globalAlpha = alpha;
    const r = Math.max(1,Math.round(size));
    fx.fillRect(Math.round(x),Math.round(y),r,r);
    if (size>3.9) {
      fx.fillRect(x+r*.34,y-r*.6,r*.34,r*2.2);
      fx.fillRect(x-r*.6,y+r*.34,r*2.2,r*.34);
    }
  }

  function snowfall(t) {
    fx.fillStyle = "#fff";
    const inside = screen==="room";
    const count = Math.min(260, Math.round(65+w*h/8500));
    const area = inside ? room : {x:0,y:0,width:w,height:h};
    if (inside) {
      fx.save();
      fx.beginPath();
      fx.rect(area.x,area.y,area.width,area.height);
      fx.clip();
    }
    for (let i=0; i<count; i++) {
      const [x,y,z] = snow[i];
      const px = mod(x + .03*Math.sin(t*.51+z*38) + t*.008);
      const py = mod(y + t*(.021+.075*z));
      flake(area.x+px*area.width,area.y+py*area.height,1+(inside?2.3:3.2)*z**3,.36+z*.51);
    }
    if (inside) {
      fx.restore();
      globeSnow(t);
    }
    fx.globalAlpha = 1;
  }

  function globeSnow(t) {
    // Комната неподвижна. Глубину создают снежинки и свет, расходящиеся из стекла.
    const p = passage?.effect.getComputedTiming().progress ?? 0;
    const x = ball.x+ball.width/2, y = ball.y+ball.height*.42;
    const r = ball.width*.46, spread = ease((p-.28)/.72);
    const reach = Math.hypot(Math.max(x,w-x),Math.max(y,h-y));
    const radius = r + spread*spread*reach;
    fx.save();
    if (p>0) {
      const glow = fx.createRadialGradient(x,y,0,x,y,1.35*radius);
      glow.addColorStop(0,"#fffde8");
      glow.addColorStop(.42,"#ffedc7a8");
      glow.addColorStop(.75,"#c0deff70");
      glow.addColorStop(1,"#c0deff00");
      fx.globalAlpha = ease(p/.65);
      fx.fillStyle = glow;
      fx.fillRect(0,0,w,h);
      fx.fillStyle = "#fff";
    }
    // Пока вихрь внутри, его нижний край скрыт подставкой.
    fx.beginPath();
    fx.rect(x-radius,y-radius,2*radius,radius+ball.height*.315+spread*reach);
    fx.clip();
    fx.beginPath();
    fx.arc(x,y,radius,0,Math.PI*2);
    fx.clip();
    for(let i=0;i<48+p*180;i++){
      const [u,v,z]=snow[i];
      const distance = Math.sqrt(v)*(r+(radius-r)*(.5+z*.5));
      const angle = 6.28*u+t*.48+p*p*(2.5+z*3);
      const alpha = clamp((48+p*180-i)/12);
      flake(x+Math.cos(angle)*distance,y+Math.sin(angle)*distance,1+z*1.6+spread*z*10,alpha*(.45+.54*z));
    }
    fx.restore();
  }

  function spark(x,y,r,alpha) {
    fx.globalAlpha = alpha;
    fx.fillStyle = "#ffca62";
    fx.fillRect(x-r*.17,y-r,r*.34,2*r);
    fx.fillRect(x-r,y-r*.17,r*2,r*.34);
    fx.fillStyle = "#fffad1";
    fx.fillRect(x-r*.38,y-r*.38,r*.76,r*.76);
  }
  function star(t) {
    const leaving = flight ? (performance.now()-flight)/1000 : 0;
    for(let i=27; i>=0; i--){
      const u = Math.max(0,t-i*.028), arc = ease(u/1.53);
      const v = ease((leaving-i*.02)/.95);
      const x = w*(.09+.41*arc+.15*Math.sin(arc*Math.PI*2)+.09*Math.sin(v*Math.PI));
      const y = h*(.58-.44*arc-.18*Math.sin(Math.PI*arc)+.009*Math.sin(u*2.8)-v*.24);
      if(arc===1 && !flight) break;
      const k = 1-i/28;
      fx.shadowColor = "#ffb638";fx.shadowBlur = i ? 6 : 18;
      spark(x+Math.sin(i*17)*i*.32,y+Math.sin(i*37)*i*.45,i ? k*4 : 15,k*(flight?1:1-ease((u-1.08)/.55)));
    }
    fx.shadowBlur=0;fx.globalAlpha=1;
  }

  function drawLoader(t) {
    loader.clearRect(0,0,320,240);
    if(!dog.naturalWidth)return;
    const f = reduced.matches ? 3 : runFrame(t), frame=dogs[f];
    const height=frame[3]*.53, width=frame[2]*.53;
    loader.fillStyle="#040f3699";
    loader.fillRect(61,218,191,9);
    loader.drawImage(dog,...frame,(320-width)/2,219-height-(f===0?36:4),width,height);
    if(!reduced.matches)for(let i=0;i<12;i++){
      const n=mod(i*.32+t*2);
      loader.fillStyle=i%2?"#afcbff":"#fff";
      loader.fillRect(120-119*n,215-Math.sin(n*Math.PI)*((i%3)*15+8),6,5);
    }
  }

  function sprite(img,frame,x,y,height,mirror=false,angle=0,pivot=0) {
    if(!img.naturalWidth) return;
    const width=height*frame[2]/frame[3];
    ctx.save();
    ctx.translate(x,y-height*pivot);
    ctx.rotate(angle);
    if(mirror)ctx.scale(-1,1);
    ctx.drawImage(img,...frame,-width/2,height*(pivot-1),width,height);
    ctx.restore();
  }
  function shadow(x,y,r) {
    ctx.fillStyle="#2e276455";
    ctx.beginPath();ctx.ellipse(x,y,r,r*.18,0,0,Math.PI*2);ctx.fill();
  }
  function heart(x,y,size) {
    const pixels = ["0110110","1111111","1111111","0111110","0011100","0001000"];
    ctx.fillStyle="#ff3459";ctx.shadowColor="#ff8982";ctx.shadowBlur=15;
    pixels.forEach((line,j)=>[...line].forEach((on,i)=>{
      if(on==="1")ctx.fillRect(x+(i-3.5)*size,y+j*size,size+.5,size+.5);
    }));
    ctx.shadowBlur=0;
    ctx.fillStyle="#ffdfc8";ctx.fillRect(x-2.5*size,y+size,size,size);
  }
  function snowPuff(x,y,time,span) {
    ctx.fillStyle="#f5f8ff";
    for(let i=0;i<42;i++){
      const [a,b,c]=snow[i],age=mod(time+a);
      ctx.globalAlpha=1-age;
      ctx.fillRect(x-span*age*c,y-4*age*(1-age)*span*.37*b,3+6*b,3+6*b);
    }
    ctx.globalAlpha=1;
  }
  function cue(id, kind) {
    if(lastCue===id) return;
    lastCue=id;
    if(kind) playSound(kind);
  }

  // Сугроб собран рядами по сетке в тех же оттенках, что и дорожка.
  function makeDrift(){
    const tile=document.createElement("canvas");
    tile.width=34;
    tile.height=8;
    const brush=tile.getContext("2d");
    brush.translate(15,6);
    const heights=[1,1,2,2,2,3,3,4,4,5,5,5,6,6,6,6,6,5,5,5,4,4,4,3,3,3,2,2,1,1];
    brush.fillStyle="#605bb0";
    brush.fillRect(-14,0,31,1);
    heights.forEach((rise,i)=>{
      const left=i-15;
      brush.fillStyle="#9298ed";
      brush.fillRect(left,-rise,1,rise);
      brush.fillStyle=i<15?"#e1e3ff":"#bfc4ff";
      brush.fillRect(left,-rise,1,Math.ceil(rise*.64));
      brush.fillStyle=i<18?"#fff1f4":"#e7e5ff";
      brush.fillRect(left,-rise,1,i%7<3 && rise>=4?2:1);
    });
    brush.fillStyle="#f8eeff";
    for (const [a,b] of [[-13,1],[-9,-1],[2,-3],[7,0],[11,-1],[17,0]]) brush.fillRect(a,b,2,1);
    return tile;
  }
  const snowbank=makeDrift();
  function drift(x,y,unit,mirror=false){
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate(Math.round(x),Math.round(y));
    ctx.scale(mirror?-unit:unit,unit);
    ctx.drawImage(snowbank,-15,-6);
    ctx.restore();
  }

  function runningHug(t, girl) {
    // Опора на одну ногу, отрыв и дуга полёта. Вращение вокруг корпуса.
    const launch=13.46, contact=14.02, landing=14.58;
    const u=(t-launch)/(contact-launch);
    const speed=740;
    const x=girl-273+(t-contact)*speed;
    if(t<launch){
      shadow(x,0,117);
      const pushing=t>launch-.14;
      const bounce=Math.abs(Math.sin((t-launch)*13))*26;
      sprite(jump,jumpFrames[pushing?1:0],x,-bounce,pushing?570:522);
    }else if(t<contact){
      const height=488;
      const lift=4*u*(1-u)*215+109*u;
      shadow(x,0,110-lift*.14);
      sprite(jump,jumpFrames[2],x,-lift,height,false,-.19+.83*u,.5);
    }else{
      // После столкновения пара движется по инерции и падает на бок.
      const p=clamp((t-contact)/(landing-contact));
      const cx=girl-153+150*p*(2-p);
      shadow(cx,10,224);
      if(p<.44){
        sprite(jump,jumpFrames[3],cx,-42*Math.sin(p*5),558,false,p*.48,.5);
      }else if(p<1){
        sprite(jump,jumpFrames[4],cx,-31+48*p*p,493,false,(p-.45)*.7,.5);
      }else{
        const settle=ease((t-landing)/.17);
        sprite(jump,jumpFrames[5],cx,24+settle*12,340);
        cue("landing","land");
        drift(cx-120,43,9);
        drift(cx+140,41,7,true);
        if(t-landing<.43){
          const age=(t-landing)/.43;
          for(let i=0;i<110;i++){
            const [a,b,c]=snow[i];
            ctx.globalAlpha=1-age*age;
            ctx.fillStyle=i%2?"#fffbff":"#c3d6ff";
            ctx.fillRect(cx+(a-.5)*(420+490*age),18-4*age*(1-age)*b*224,5+c*10,5+c*10);
          }
          ctx.globalAlpha=1;
        }
      }
    }
  }

  // Камера движется в координатах сцены высотой 1000 единиц.
  function park(t) {
    const chase = mode==="chase";
    const running = chase && t>=3 && t<8;
    const follow = chase ? ease((t-3)/1.35)*(1-ease((t-8.55)/2.05)) : 0;
    const boots = ease((t-7.5)/.5)*(1-ease((t-8.55)/1.7));
    const zoom = 1+follow*Math.min(1.7,w/h*1.15+boots*.62) +
      (mode==="kiss" ? ease((t-1.6)/2)*Math.min(.11,Math.max(0,w/h-.54)) : 0);
    const scale = h/1000*zoom;
    const width = w/scale;
    const ground = h*(.833-.09*follow);
    const distance = chase ? clamp((t-3)/5)*3900 : 3900;
    const bark = 1200;
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.translate(w/2,ground);
    ctx.scale(scale,scale);

    const span = Math.max(1777,w/h*1000);
    const offset = -distance/3900*span;
    if(grove.naturalWidth){
      for(let i=0;i<=1;i++) {
        ctx.save();
        ctx.translate(offset+span*i,0);ctx.scale(i?-1:1,1);
        ctx.drawImage(grove,-span/2-1,-836,span+2,1040);ctx.restore();
      }
    }
    if(chase){
      const pullback = ease((t-12.65)/.75);
      const framing = 1 - pullback*(1-Math.min(1,width/820));
      ctx.scale(framing,framing);
      const pan = ease((t-2.8)/1.5);
      const brake = ease((t-7.38)/.62);
      const px = Math.min(106,width*.22)*(1-pan) - Math.min(103,width*(.085+.08*brake))*pan;
      const girl = px+Math.min(169,width*.39)+3900-distance;
      const man = px-Math.min(185,width*.43)-distance;
      if(man>-width/2-170){
        shadow(man,0,112);
        if(t>2.91)sprite(reunion,poses[0],man,0,629);
        else sprite(actors,people[0],man,0,629+Math.sin(t*4)*2,false,.005*Math.sin(t*3));
        for(let i=0;i<18;i++){
          const k=mod(t*.64+i*.01);
          ctx.fillStyle="rgba(255,255,255,"+(.3*(1-k))+")";
          ctx.fillRect(man+46+77*k, -452-k*(35+snow[i][0]*41)+snow[i][1]*16,10+k*16,9+k*9);
        }
        if(t>1.3 && t<2.75)cue(Math.floor((t-1.3)*1.5),"walk");
      }
      if(girl<width/2+230 && t<14.02){
        const crouch = ease((t-10.85)/.55)*(1-ease((t-12.65)/.55));
        shadow(girl,0,123);
        sprite(actors,people[crouch>.5?2:1],girl,0,570-199*crouch);
      }

      if(distance>0){
        for(let i=1;i<=21;i++){
          const dx=distance%71+i*71;
          if(dx>distance)break;
          const x=px-dx,y=i%2?-6:4;
          ctx.fillStyle="#47457b66";ctx.fillRect(x,y,12,8);ctx.fillRect(x+14,y-2,5,4);ctx.fillRect(x+14,y+5,5,4);
        }
      }
      const leap = Math.max(0,1-((t-5.22)/.34)**2,1-((t-6.64)/.34)**2);
      if(running) {
        drift(px+780*(5.22-3)-distance,6,7);
        drift(px+780*(6.64-3)-distance,6,8,true);
      }
      // Перед прыжком Пошик отбегает в сторону и остаётся на переднем плане.
      const leaving = pullback>0 && pullback<1;
      const f = leaving ? runFrame(t-12.65) : running ? (leap>.3?0:runFrame(t-3))
        : t<1.6 ? 3 : t>11.2 ? 5 : 4;
      const y = leap*112+(f===0?28:0);
      const side = Math.min(516,width/framing*.5-100);
      const dogX = px*(1-pullback)-side*pullback;
      const dogY = 9+pullback*(123-88*ease((side-370)/140));
      const size = running || leaving ? dogs[f][3]*Math.min(.62,width*.765/467) : Math.min(202,width*.69);
      shadow(dogX,dogY,Math.min(110,width*.26));
      if(t>12.34)runningHug(t,girl);
      sprite(dog,dogs[f],dogX,dogY-y,size,leaving,t>1.7&&t<3?Math.sin(t*18)*.04:0);
      if(running) {
        const beat=Math.floor((t-3-stride/3)*2/stride);
        cue("paw"+beat,leap || f===0 ? null : "run");
        if(!leap && f!==0)snowPuff(px-45,3,t*3,135);
      }
      if(t>=8 && t<8.6)snowPuff(px+55,0,t*2,-108);
      if(t>11.25&&t<12.85)heart(dogX,-265-30*(t-11.25),7);
      if(running) {
        // Ближние стволы пересекают кадр быстрее деревьев на дальнем плане.
        const first=width/2-mod(distance*1.22/bark)*bark;
        for(let x=first+bark;x>-width/2-115;x-=bark){
          if(linden.naturalWidth)ctx.drawImage(linden,x-102,-850,204,1100);
        }
      }
    } else {
      const map=mode==="unfold", angle=5*t;
      const px=Math.sin(angle)*Math.min(284,width*.38);
      const py=Math.cos(angle)*72;
      function circle(){
        shadow(px,py,74);
        const f=runFrame(t);
        sprite(dog,dogs[f],px,py-(f===0?21:0),dogs[f][3]*.5,Math.cos(angle)<0);
      }
      if(!map && py<0)circle();
      shadow(0,0,181);
      const pose=map ? (t<1.38?4:null) :
        t<1.15?1:t<2.82?3:t<3.52||t>=5.4?2:null;
      const picture=pose===null ? people[map?4:3] : poses[pose];
      const height=Math.min(639,width*.97*picture[3]/picture[2]);
      sprite(pose===null ? actors : reunion,picture,0,0,height+Math.sin(t*4)*2);
      if(!map && py>=0)circle();
      if(map)sprite(dog,dogs[3],-Math.min(175,width*.34),20,186+Math.abs(Math.sin(t*4))*8);
      if (!map) {
        const heartAt=3.64;
        // Пик звука наступает через 0,28 с и совпадает с появлением сердца.
        if(t>=heartAt-.28 && t<4.2)cue("kiss","kiss");
        if(t>=heartAt && t<5.4)heart(0,-height-70-Math.sin(t*3)*11,10);
      }
    }
    ctx.restore();
  }

  function animate(now) {
    requestAnimationFrame(animate);
    if((!passage && now-last<30) || document.hidden)return;
    last=now;
    const t=Math.max(0,(now-start)/1000);
    fx.clearRect(0,0,w,h);
    if(screen==="loading")drawLoader(t);
    if(screen==="park")park(reduced.matches ? (mode==="kiss"?4:2) : t);
    if(!reduced.matches && !["letter","reply"].includes(screen)){
      snowfall(now/1000);
      if(screen==="hello")star(t);
    }
  }
  requestAnimationFrame(animate);
  return {
    enter(id,part){
      start=performance.now();
      screen=id;mode=part;flight=0;passage=null;lastCue=null;
      resize();
      if(id==="park")park(0);
    },
    setSound(fn){playSound=fn;},
    takeOff(){flight=performance.now();},
    dive(){
      passage=$("white").animate([
        {opacity:0},{opacity:0,offset:.46,easing:"ease-in-out"},{opacity:1}
      ],{duration:1480,fill:"forwards"});
      return passage;
    }
  };
})();
