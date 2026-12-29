(() => {
  const $ = id => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const key = new URLSearchParams(location.hash.slice(1)).get("key");
  const bot = Boolean(plan.endpoint && key);
  const form = $("answer"), sound = $("sound"), send = $("send");
  const music = $("music"), piano = $("piano");
  document.title=plan.name+" · Для моего любимого Лисёнка ♥";
  const lines = [
    ["Арсений", "УРА УРА, Я ТАК СОСКУЧИЛСЯ!", 0],
    ["Олеся", "И я очень соскучилась)", 1],
    ["Олеся", "Ну что? Какой у нас план на каникулы?", 1],
    ["Арсений", "Я тут кое-что придумал… Пойдёшь со мной на свидание?", 2],
    ["Арсений", "Давай выберем вместе?", 2],
    ["Арсений", "Лесь…", 3],
    ["Арсений", "Посмотри, что там с другой стороны.", 3],
  ];
  let timer, toast, skip, back, index, choice, answer, editing = false, sent = false;
  let muted = false, started = false, fade;
  const steps = [0,1,2,3].map(n => new Audio("assets/step"+n+".wav"));
  const pictures = ["snow-kiss", "her-kiss", "invitation", "bench"];
  const current = () => document.body.dataset.screen;

  function notice(message) {
    clearTimeout(toast);
    $("notice").textContent = message;
    toast = setTimeout(() => { $("notice").textContent = ""; }, 3200);
  }

  function bark() {
    if (muted) return;
    $("bark").currentTime = 0;
    $("bark").play().catch(() => {});
    if (!reduced.matches && current()==="loading") {
      $("puppy").animate([{rotate:"0deg"},{rotate:"-10deg",translate:"0 -14px"},{rotate:"0deg"}],260);
    }
  }
  $("puppy").onclick = $("pet").onclick = bark;
  let foot = 0;
  scene.setFootsteps((kind) => {
    if (muted || document.hidden) return;
    const sound = steps[foot++ % steps.length];
    sound.currentTime = 0;
    sound.preservesPitch = false;
    sound.playbackRate = kind==="walk" ? .79 : kind==="land" ? .87 : 1.07;
    sound.volume = kind==="land" ? .98 : kind==="walk" ? .73 : .58;
    sound.play().catch(() => {});
  });

  function soundIcon() {
    const on = !muted && (!music.paused || !piano.paused);
    sound.setAttribute("aria-pressed", String(on));
    sound.title = on ? "Выключить звук" : "Включить звук";
    sound.setAttribute("aria-label", sound.title);
  }
  function score(quiet = ["letter","reply"].includes(current())) {
    clearInterval(fade);
    if (!started || muted || document.hidden) {
      music.pause(); piano.pause(); $("bark").pause();
      steps.forEach(step => step.pause());
      soundIcon();
      return;
    }
    const next = quiet ? piano : music;
    const prev = quiet ? music : piano;
    const target = quiet ? .32 : .38;
    if(next.paused){
      next.volume = 0;
      next.play().then(soundIcon).catch(() => {
        if(!muted && !document.hidden && next.paused && prev.paused){
          muted = true;
          soundIcon();
          notice("Коснись динамика, чтобы включить музыку");
        }
      });
    }
    const from = next.volume, was = prev.volume;
    let i=0;
    fade = setInterval(() => {
      i++;
      next.volume = from+(target-from)*i/28;
      prev.volume = Math.max(0,was*(1-i/28));
      if(i===28) {
        clearInterval(fade);
        prev.pause();
        soundIcon();
      }
    },45);
  }
  sound.onclick = () => {
    muted = started ? !muted : false;
    started = true;
    score();
  };
  document.addEventListener("visibilitychange", () => score());

  function later(ms,fn){
    clearTimeout(timer);
    timer=setTimeout(fn,ms);
  }
  function show(id,options={}) {
    clearTimeout(timer);
    if(current()==="city" && id!=="park") $("tree").getAnimations().forEach(animation=>animation.cancel());
    $(current()).hidden=true;
    document.body.dataset.screen=id;
    const node=$(id);
    node.hidden=false;
    node.scrollTop=0;
    back=options.back;
    skip=options.skip;
    $("back").hidden=!back;
    $("skip").hidden=!skip;
    $("atlas").hidden=!["ideas","schedule","reply"].includes(id);
    sound.hidden=id==="loading";
    scene.enter(id,options.part);
    node.tabIndex=-1;
    node.focus({preventScroll:true});
  }
  $("back").onclick=()=>back?.();
  $("skip").onclick=()=>skip?.();
  document.addEventListener("keydown", event=>{
    if(event.key==="Escape" && !$("back").disabled) back?.();
    if(event.target.nodeName!=="SECTION" || event.repeat) return;
    if(!["Enter"," ","ArrowRight"].includes(event.key)) return;
    const primary = {hello:"start",room:"globe",story:$("flip").hidden?"speech":"flip"};
    if(primary[current()]){
      event.preventDefault();
      $(primary[current()]).click();
    }
  });

  function cover(){
    $("hello").classList.remove("flying");
    show("hello");
  }
  function bedroom(){
    $("bedroom").classList.remove("entering");
    show("room",{back:cover});
  }
  $("hello").onclick=()=>{
    if($("hello").classList.contains("flying"))return;
    if(!started){
      started=true;
      score();
    }
    if(reduced.matches)return bedroom();
    $("hello").classList.add("flying");
    scene.takeOff();
    later(1030,bedroom);
  };

  function travel(){
    const bed = $("bedroom");
    if(bed.classList.contains("entering"))return;
    bed.classList.add("entering");
    $("back").hidden = true;
    back=null;
    if(reduced.matches)return city();
    const dive=scene.dive();
    const flash=$("white").animate([{opacity:0},{opacity:1}],{
      delay:1240,duration:620,easing:"ease-in",fill:"forwards"
    });
    flash.onfinish=()=>{
      city();
      dive.cancel();
      flash.cancel();
      $("white").animate([{opacity:1},{opacity:0}],{duration:760,easing:"ease-out"});
    };
  }
  $("globe").onclick=$("hint").onclick=travel;
  function city(){
    show("city",{skip:()=>dialog(0)});
    if(!reduced.matches){
      $("tree").animate([{transform:"translateX(110%)"},{transform:"translateX(0)",offset:.48},
        {transform:"translateX(0)",offset:.52},{transform:"translateX(-110%)"}],
        {duration:1150,delay:4050,easing:"ease-in-out"});
    }
    later(reduced.matches?1500:4625,()=>park("chase",15150,()=>dialog(0)));
  }
  function park(part,ms,after) {
    if(reduced.matches && part==="chase")return after();
    show("park",{part,skip:after});
    $("park").querySelector(".location").hidden=part!=="chase";
    $("action").setAttribute("aria-label",{
      chase:"Пошик бежит от Арсения через Липовую Рощу и находит Олесю",
      kiss:"Арсений и Олеся целуются. Пошик бегает вокруг них.",
      unfold:"Арсений и Олеся разворачивают карту Москвы. Пошик заглядывает в неё."
    }[part]);
    later(reduced.matches?950:ms,after);
  }

  function dialog(i){
    index=i;
    const [speaker,line,picture]=lines[i];
    $("speaker").textContent=speaker;
    $("line").textContent=line;
    $("speech").disabled=i===3;
    $("replies").hidden=i!==3;
    $("no").style.transform="";
    $("flip").hidden=i!==6;
    $("flip").classList.remove("turning");
    $("moment").style.backgroundImage="url(assets/"+pictures[picture]+".webp)";
    $("story").classList.toggle("bench",i>=5);
    show("story",{back:()=>i===0?bedroom():i===5?choosePlace():dialog(i-1)});
  }
  function nextLine(){
    if(index===1)return park("kiss",6200,()=>dialog(2));
    if(index===4)return park("unfold",3000,()=>foldMap(false));
    if(index===6)return turn();
    if(index!==3 && index!==6)dialog(index+1);
  }
  $("speech").onclick=nextLine;
  $("moment").onclick=nextLine;
  $("yes").onclick=()=>dialog(4);
  function evade(event){
    event.preventDefault();
    const no=$("no"), yes=$("yes").getBoundingClientRect();
    const rect=no.getBoundingClientRect();
    const transform=getComputedStyle(no).transform;
    const delta=transform==="none" ? {e:0,f:0} : new DOMMatrix(transform);
    const x=rect.left+rect.width/2>innerWidth/2 ? (innerWidth-rect.width)*.14 : (innerWidth-rect.width)*.82;
    const y=Math.max(70,Math.min(yes.top-rect.height-18,innerHeight*.15+Math.random()*innerHeight*.4));
    no.style.transform="translate("+(x-rect.left+delta.e)+"px,"+(y-rect.top+delta.f)+"px)";
  }
  $("no").onpointerenter=e=>{if(e.pointerType==="mouse"&&!reduced.matches)evade(e);};
  $("no").onpointerdown=evade;
  $("no").onclick=evade;

  function foldMap(reverse){
    const done=()=>reverse?dialog(5):choosePlace();
    if(reduced.matches)return done();
    const fold=$("fold");
    skip=back=null;
    $("skip").hidden=$("back").hidden=true;
    fold.hidden=false;
    fold.style.pointerEvents="auto";
    const map=fold.firstElementChild;
    const k=4*Math.max(innerWidth,innerHeight)/map.offsetWidth;
    const frames=[
      {transform:"scale(.15) rotateY(88deg)",opacity:0},
      {transform:"scale(1) rotateY(0)",opacity:1,offset:.36},
      {transform:"scale(1.13) rotateY(-12deg)",opacity:1,offset:.54},
      {transform:"scale("+k+")",opacity:1}
    ];
    map.animate(frames,{duration:1370,direction:reverse?"reverse":"normal",easing:"ease-in-out"});
    later(reverse?160:1200,done);
    setTimeout(()=>{fold.hidden=true;fold.style.pointerEvents="";},1370);
  }

  function choosePlace(){
    show("ideas",{back:()=>editing?reply():dialog(4)});
  }
  function setArt(node,i) {
    node.style.setProperty("--x",(0.5+(i%3)*49.5)+"%");
    node.style.setProperty("--y",(0.5+Math.floor(i/3)*49.5)+"%");
    node.style.setProperty("--cy",(9.2+Math.floor(i/3)*40.8)+"%");
  }
  plan.ideas.forEach((idea,i)=>{
    const button=document.createElement("button");
    const art=document.createElement("div");
    art.className="art";
    setArt(art,i);
    const label=document.createElement("span");
    label.textContent=idea.title;
    button.style.setProperty("--delay",i*48+"ms");
    button.style.setProperty("--tilt",[-3,1,-1.7,1.8,-1.5,2.4,-1.6,2,-2.8][i]+"deg");
    button.append(art,label);
    button.onclick=()=>{
      choice=idea;
      $("choice").textContent=idea.title;
      $("detail").textContent=idea.detail;
      $("date").min=meeting.today();
      $("error").hidden=true;
      setArt(form.querySelector(".art"),i);
      show("schedule",{back:choosePlace});
    };
    $("options").append(button);
  });
  $("change").onclick=choosePlace;
  form.oninput=()=>{$("error").hidden=true;};
  form.onsubmit=event=>{
    event.preventDefault();
    const selection={id:choice.id,date:$("date").value,time:$("time").value};
    const issue=meeting.check(selection);
    if(issue){
      $("error").textContent=issue;
      $("error").hidden=false;
      return;
    }
    answer=selection;
    if(editing)return reply();
    foldMap(true);
  };

  const paragraphs=document.querySelectorAll("article p");
  const reader=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting){
        entry.target.classList.remove("waiting");
        reader.unobserve(entry.target);
      }
    }
  },{root:$("letter")});
  function letter(){
    show("letter",{back:()=>{dialog(6);score();}});
    if(piano.paused)score();
    paragraphs.forEach((p,i)=>{
      p.classList.toggle("waiting",!reduced.matches);
      p.style.transitionDelay=Math.min(i,3)*.18+"s";
      reader.observe(p);
    });
  }
  function turn(){
    // На телефоне запуск аудио должен происходить в обработчике касания.
    score(true);
    if(reduced.matches)return letter();
    $("flip").classList.add("turning");
    later(460,letter);
  }
  $("flip").onclick=turn;
  $("toReply").onclick=()=>reply();
  function reply(){
    editing=false;
    const i=plan.ideas.findIndex(idea=>idea.id===answer.id);
    setArt($("reply").querySelector(".art"),i);
    $("summary").textContent=plan.ideas[i].title+"\n"+meeting.when(answer);
    $("sending").hidden=sent;
    $("thanks").textContent=sent?"Ответ отправлен!":"Наше свидание";
    $("manual").hidden=$("sendError").hidden=true;
    show("reply",{back:letter});
  }
  $("again").onclick=()=>{
    started=false;
    muted=false;
    score();
    sent=editing=false;
    music.currentTime=piano.currentTime=0;
    form.reset();
    soundIcon();
    cover();
  };
  $("edit").onclick=()=>{
    editing=true;
    $("date").value=answer.date;
    $("time").value=answer.time;
    choosePlace();
  };

  const label=bot?"Отправить ответ":"Открыть Telegram";
  send.textContent=label;
  $("method").textContent=bot ? "Ответ придёт мне в Telegram." : plan.telegram ?
    "Откроется наш чат. Останется нажать «Отправить»." : "Выбери наш чат в Telegram и нажми «Отправить».";
  $("copy").onclick=async()=>{
    const text=meeting.message(answer);
    try {
      await navigator.clipboard.writeText(text);
      notice("Ответ скопирован");
    } catch {
      const manual=$("manual");
      manual.value=text;
      manual.hidden=false;
      manual.select();
      notice("Скопируй выделенный текст");
    }
  };
  function openTelegram(){
    const link=new URL("https://t.me/"+(plan.telegram.replace(/^@/,"")||"share/url"));
    if(!plan.telegram)link.searchParams.set("url",location.protocol==="https:" ?
      location.origin+location.pathname : "https://arsuno.github.io/ForLesya/");
    link.searchParams.set("text",meeting.message(answer));
    window.open(link.href,"_blank","noopener,noreferrer");
  }
  function fail(text){
    $("sendError").textContent=text;
    $("sendError").hidden=false;
  }
  send.onclick=async()=>{
    if(send.disabled || sent)return;
    const issue=meeting.check(answer);
    if(issue)return fail(issue);
    if(!bot)return openTelegram();
    const controls=[send,$("back"),$("copy"),$("edit"),$("again")];
    controls.forEach(control=>{control.disabled=true;});
    send.textContent="Отправляю…";
    $("sendError").hidden=true;
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),14000);
    try{
      const response=await fetch(plan.endpoint,{
        method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},
        body:JSON.stringify(answer),signal:controller.signal,redirect:"error"
      });
      if(!response.ok || (await response.json()).ok!==true)throw new Error();
      sent=true;
      reply();
    }catch{
      fail("Не удалось подтвердить отправку. Попробуй ещё раз или скопируй ответ и пришли мне в чат.");
    }finally{
      clearTimeout(timeout);
      controls.forEach(control=>{control.disabled=false;});
      send.textContent=label;
    }
  };

  // Длинным репликам оставляем дополнительное время для чтения.
  const captions=[
    [1550,"Наряжаем ёлочку…"],[3100,"Наряжаем Пошика…"],
    [5650,"Шлём поцелуйчики одной рыженькой девочке…"],
    [6950,"Почти готово!"],[9400,"РАБОТАЙ МОЙ РОДНЕНЬКИЙ ЧАТ ДЖБТ"],
    [11000,"Ура! Кажется, готово!"],[12300,"Начинаем!"]
  ];
  const duration=captions.at(-1)[0];
  scene.enter("loading");
  for(const name of [innerWidth<=innerHeight?"room-tall":"room","moscow",...pictures,"map","places"]){
    const image=new Image();
    image.fetchPriority="low";
    image.src="assets/"+name+".webp";
  }
  const created=performance.now();
  function loading(now){
    const elapsed=Math.max(0,now-created);
    const progress=Math.min(1,elapsed/duration);
    const caption=captions.find(([end])=>elapsed<end);
    if(caption && $("status").textContent!==caption[1]) $("status").textContent=caption[1];
    document.querySelector(".track div").style.width=Math.round(progress*100)+"%";
    if(progress<1)requestAnimationFrame(loading);
    else cover();
  }
  requestAnimationFrame(loading);
})();
