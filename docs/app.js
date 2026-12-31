(() => {
  const $ = id => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const key = new URLSearchParams(location.hash.slice(1)).get("key");
  const bot = Boolean(plan.endpoint && key);
  const form = $("answer"), sound = $("sound"), send = $("send");
  const music = $("music"), piano = $("piano");
  const tap = $("tap"), dodge = $("dodge"), woof = $("bark"), kiss = $("kiss");
  const pastaWindow = $("pastaWindow"), pastaVideo = $("pastaVideo"), pastaToggle = $("pastaToggle");
  document.title=plan.name+" · Для моего любимого Лисёнка ♥";
  const lines = [
    ["Арсений", "УРА УРА, Я ТАК СОСКУЧИЛСЯ!", 0],
    ["Олеся", "И я очень соскучилась)", 1],
    ["Арсений", "Наконец то все подарки упакованы, можно найти время и на нас)", 1],
    ["Олеся", "Согласна! Какой у нас план?", 1],
    ["Арсений", "Я тут накидал интересные варианты) Давай вместе выберем куда пойдем на свидание?", 2],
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

  function effect(clip) {
    if (muted || document.hidden) return;
    clip.currentTime = 0;
    clip.play().catch(() => {});
  }
  // Одно нажатие, даже если внутри кнопки есть картинка или SVG.
  document.addEventListener("click", event => {
    const control = event.target.closest("button, input, textarea, #hello, #moment");
    if (!control || control.disabled || control === sound || control.id === "no") return;
    if (control.closest(".flying, .entering, .turning") || (control.id === "moment" && $("speech").disabled)) return;
    effect(tap);
  }, true);

  function bark() {
    effect(woof);
    if (!reduced.matches && current()==="loading") {
      $("puppy").animate([{rotate:"0deg"},{rotate:"-10deg",translate:"0 -14px"},{rotate:"0deg"}],260);
    }
  }
  $("puppy").onclick = $("pet").onclick = bark;
  let foot = 0;
  scene.setSound((kind) => {
    if (muted || document.hidden) return;
    if (kind === "kiss") return effect(kiss);
    const sound = steps[foot++ % steps.length];
    sound.preservesPitch = false;
    sound.playbackRate = kind==="walk" ? .79 : kind==="land" ? .87 : 1.07;
    sound.volume = kind==="land" ? .98 : kind==="walk" ? .73 : .58;
    effect(sound);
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
      music.pause(); piano.pause();
      [woof, tap, dodge, kiss, ...steps].forEach(clip => clip.pause());
      soundIcon();
      return;
    }
    const next = quiet ? piano : music;
    const prev = quiet ? music : piano;
    const target = (quiet ? .32 : .38) * .7;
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
    effect(tap);
  };
  let pastaActive = false, pastaPaused = false;
  function syncPasta() {
    pastaWindow.hidden = !pastaActive || document.hidden;
    if (pastaWindow.hidden || pastaPaused) {
      pastaVideo.pause();
      return;
    }
    pastaVideo.play().catch(() => {
      // При запрете автозапуска остаётся кнопка воспроизведения.
      if (!pastaWindow.hidden && pastaVideo.paused) pastaPaused = true;
    });
  }
  function closePasta() {
    if (pastaWindow.contains(document.activeElement)) $("room").focus({preventScroll:true});
    pastaActive = false;
    syncPasta();
  }
  pastaToggle.onclick = () => {
    pastaPaused = !pastaVideo.paused;
    syncPasta();
  };
  pastaVideo.onplaying = pastaVideo.onpause = () => {
    pastaToggle.classList.toggle("playing", !pastaVideo.paused);
    pastaToggle.setAttribute("aria-label", pastaVideo.paused ? "Воспроизвести видео" : "Приостановить видео");
  };
  pastaVideo.onended = $("closePasta").onclick = closePasta;
  pastaVideo.onerror = () => {
    if (pastaActive) {
      closePasta();
      notice("Не удалось загрузить видео со щенком");
    }
  };
  document.addEventListener("visibilitychange", () => {
    score();
    syncPasta();
  });

  function later(ms,fn){
    clearTimeout(timer);
    timer=setTimeout(fn,ms);
  }
  function show(id,options={}) {
    clearTimeout(timer);
    if(current()==="room") closePasta();
    if(current()==="park") kiss.pause();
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
    if (!$("fold").hidden) return;
    if(event.key==="Escape" && !pastaWindow.hidden) return $("closePasta").click();
    if(event.key==="Escape" && !$("back").hidden) $("back").click();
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
    later(10000, () => {
      pastaActive = true;
      pastaPaused = false;
      if (pastaVideo.error) pastaVideo.load();
      pastaVideo.currentTime = 0;
      syncPasta();
    });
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
    clearTimeout(timer);
    closePasta();
    bed.classList.add("entering");
    $("back").hidden = true;
    back=null;
    if(reduced.matches)return city();
    const flash=scene.dive();
    flash.onfinish=()=>{
      city();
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
    $("speech").disabled=i===4;
    $("replies").hidden=i!==4;
    $("no").style.transform="";
    $("flip").hidden=i!==6;
    $("flip").classList.remove("turning");
    $("moment").style.backgroundImage="url(assets/"+pictures[picture]+".webp)";
    $("story").classList.toggle("bench",i>=5);
    show("story",{back:()=>i===0?bedroom():i===5?choosePlace():dialog(i-1)});
  }
  function nextLine(){
    if(index===1)return park("kiss",6200,()=>dialog(2));
    if(index===4)return;
    if(index===6)return turn();
    dialog(index+1);
  }
  $("speech").onclick=nextLine;
  $("moment").onclick=nextLine;
  $("yes").onclick=()=>park("unfold",3000,()=>foldMap(false));
  let lastDodge = -Infinity;
  function evade(event){
    event.preventDefault();
    const now=performance.now();
    if(now-lastDodge<160)return;
    lastDodge=now;
    effect(dodge);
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
  // Нажатие пальцем уже обработано на pointerdown, click оставляем для клавиатуры.
  $("no").onclick=e=>{if(e.detail===0)evade(e);};

  async function foldMap(reverse){
    const done=()=>reverse?dialog(5):choosePlace();
    const fold=$("fold");
    if(!fold.hidden)return;
    clearTimeout(timer);
    if(reduced.matches)return done();
    skip=back=null;
    $("skip").hidden=$("back").hidden=true;
    const source=$(current());
    source.inert=true;
    fold.hidden=false;
    // Меняем сцену, когда карта полностью закрывает экран.
    const expand=[
      {transform:"translateY(9%) scale(.22) rotate(-4deg)",opacity:0},
      {transform:"translateY(2%) scale(.54) rotate(-1deg)",opacity:1,offset:.4},
      {transform:"none",opacity:1}
    ];
    const fade=[{opacity:1},{opacity:0}];
    const play=(frames,duration)=>fold.firstElementChild.animate(frames,{
      duration,direction:reverse?"reverse":"normal",easing:"ease-in-out"
    }).finished;
    try{
      await (reverse?play(fade,240):play(expand,850));
      done();
      await (reverse?play(expand,850):play(fade,240));
    }finally{
      fold.hidden=true;
      source.inert=false;
    }
  }

  function choosePlace(){
    show("ideas",{back:()=>editing?reply():dialog(4)});
  }
  function setArt(node,i) {
    node.style.setProperty("--x",(0.5+(i%3)*49.5)+"%");
    node.style.setProperty("--y",(0.5+Math.floor(i/3)*49.5)+"%");
    // В широких карточках оставляем лица в кадре.
    const crop = {tavern:84.5, capybara:87}[plan.ideas[i].id];
    node.style.setProperty("--cy",(crop ?? 9.2+Math.floor(i/3)*40.8)+"%");
    node.style.setProperty("--compact-y",(5+Math.floor(i/3)*45)+"%");
  }
  const extraPlaces=plan.ideas.map(idea=>{
    const label=document.createElement("label");
    const input=document.createElement("input");
    input.type="checkbox";
    input.value=idea.id;
    label.append(input,idea.title);
    $("morePlaces").append(label);
    return input;
  });
  function updatePlaces(){
    const count=extraPlaces.filter(input=>input.checked).length;
    $("extras").querySelector("summary").textContent=count?"Дополнительные места ("+count+")":"Добавить ещё места";
    $("confirm").textContent=count?"Выбираю эти места":"Выбираю это место";
  }
  $("morePlaces").onchange=updatePlaces;
  plan.ideas.forEach((idea,i)=>{
    const button=document.createElement("button");
    const art=document.createElement("div");
    art.className="art";
    setArt(art,i);
    const label=document.createElement("span");
    label.textContent=idea.title;
    if(idea.id==="cocoa")label.className="long-title";
    button.style.setProperty("--delay",i*48+"ms");
    button.style.setProperty("--tilt",[-3,1,-1.7,1.8,-1.5,2.4,-1.6,2,-2.8][i]+"deg");
    button.append(art,label);
    button.onclick=()=>{
      choice=idea;
      for(const input of extraPlaces){
        input.parentElement.hidden=input.value===idea.id;
        if(input.parentElement.hidden)input.checked=false;
      }
      $("extras").open=extraPlaces.some(input=>input.checked);
      updatePlaces();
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
    selection.extraIds=extraPlaces.filter(input=>input.checked).map(input=>input.value);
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
    $("summary").textContent=meeting.titles(answer).join("\n")+"\n"+meeting.when(answer);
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
    for(const input of extraPlaces)input.checked=answer.extraIds.includes(input.value);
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
  for(const name of [matchMedia("(max-aspect-ratio:5/4)").matches?"room-tall":"room","moscow",...pictures,"map","places"]){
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
