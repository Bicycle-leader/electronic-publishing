"use strict";

(() => {
  const courses = {ep:window.EP_PRACTICAL, press:window.PRESS_PRACTICAL};
  const sections = {lessons:"기본 학습", papers:"공개문제 풀이", drills:"창작 실습"};
  const kits = {
    ep:{file:"ep-layout-kit.zip",title:"느린빛 산책 · A5 소책자",description:"공개문제의 B5 8면 작업을 준비하는 짧은 창작 실습입니다. 원고와 표 데이터, 벡터 노선도를 조판 프로그램에 불러와 A5 4쪽 소책자를 만드세요."},
    press:{file:"print-proof-kit.zip",title:"교정쇄 판독 · 가늠·농도·스크린",description:"벡터 교정 표본과 모의 측정값을 대조해 가늠 편차와 농도 차이를 검수 기록지에 적으세요."}
  };
  const root = document.getElementById("main");
  const esc = v => String(v ?? "").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const address = (course,section,id) => "#"+[course,section,id].filter(v=>v!==undefined && v!=="").map(encodeURIComponent).join("/");
  const local = (course,section,id,label,style = "textlink") => '<a class="'+style+'" href="'+esc(address(course,section,id))+'">'+esc(label)+'</a>';
  const external = (url,label,style = "") => /^https?:\/\//i.test(url || "") ? '<a class="'+style+'" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'<span class="sr"> (새 창)</span></a>' : "";
  function route() {
    let parts;
    try { parts = location.hash.slice(1).split("/").map(decodeURIComponent); } catch { parts = []; }
    return {course:parts[0]==="press"?"press":"ep",section:Object.hasOwn(sections,parts[1])?parts[1]:"lessons",id:parts[2] || ""};
  }
  function panel(title,content) {return '<section class="work-section"><h3>'+esc(title)+'</h3>'+content+'</section>';}
  function steps(items) {return '<ol class="work-steps">'+items.map(i=>'<li>'+esc(i)+'</li>').join("")+'</ol>';}
  function resources(items) {return '<ul class="resource-list">'+items.map(s=>'<li>'+external(s.url,s.title)+'</li>').join("")+'</ul>';}
  function lessons(course,c,id) {
    const selected = c.lessons.findIndex((x,i)=>String(i+1)===id);
    const pos = selected===-1 ? 0 : selected;
    const entry = c.lessons[pos];
    const toc = c.lessons.map((v,i)=>'<a '+(i===pos?'aria-current="page" ':'')+'href="'+address(course,"lessons",i+1)+'"><span>'+String(i+1).padStart(2,"0")+'</span>'+esc(v.title)+'</a>').join("");
    const related = c.papers.filter(p=>(p.related || []).includes(pos)).slice(0,4);
    return '<div class="lesson-spread"><nav class="studio-menu" aria-label="기초 단원"><h2>기초 단원</h2>'+toc+'</nav><article class="work-article"><div class="kicker">기본 학습 '+(pos+1)+' / '+c.lessons.length+'</div><h2>'+esc(entry.title)+'</h2><p class="reading">'+esc(entry.text)+'</p>'
      +panel("직접 해 보기",'<p>'+esc(entry.task)+'</p>')+'<details class="answer-note"><summary>결과 확인하기</summary><p>'+esc(entry.check)+'</p></details>'
      +(related.length?panel("이 개념을 쓰는 공개문제",'<div class="related">'+related.map(p=>local(course,"papers",p.id,p.title)).join("")+'</div>'):"")
      +'<div class="actions">'+(pos+1<c.lessons.length?local(course,"lessons",pos+2,"다음 단원","btn primary"):"")+local(course,"papers","","공개문제 목록","btn")+'</div></article></div>'
      +'<details class="source-drawer"><summary>학습 자료 출처</summary>'+resources(c.sources)+'</details>';
  }
  const memory = new Map();
  let browserStorage = true;
  function recordFor(key) {
    if (!memory.has(key)) {
      let value = {};
      try { value = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch { browserStorage=false; }
      memory.set(key,{checks:Array.isArray(value.checks)?value.checks:[],note:typeof value.note==="string"?value.note:""});
    }
    return memory.get(key);
  }
  function persist(key) {
    try { localStorage.setItem(key,JSON.stringify(recordFor(key))); } catch { browserStorage=false; }
  }
  function checkPanel(course,section,item) {
    if (!item.checks?.length) return "";
    const key="panmyeon-practical-v1/"+course+"/"+section+"/"+item.id;
    const state=recordFor(key);
    const marked=item.checks.filter((v,i)=>state.checks.includes(i)).length;
    const fields=item.checks.map((v,i)=>'<label class="check-row"><input type="checkbox" data-check="'+i+'" '+(state.checks.includes(i)?"checked":"")+'><span>'+esc(v)+'</span></label>').join("");
    return '<section class="work-section record" data-record="'+esc(key)+'"><h3>내 작업 점검</h3><p class="small-note">각 항목을 결과물에서 확인한 뒤 표시하세요. <span data-score aria-live="polite">'+marked+' / '+item.checks.length+' 확인</span></p>'+fields+
      '<label class="work-note">다음 작업에서 고칠 점<textarea rows="2" maxlength="2400" placeholder="발견한 문제와 수정한 내용을 적어 두세요.">'+esc(state.note)+'</textarea></label><small data-save>'+saveMessage()+'</small></section>';
  }
  function saveMessage(){return browserStorage?"점검과 메모는 이 브라우저에 저장됩니다.":"점검과 메모는 현재 창에서만 유지됩니다.";}
  function onRecord(event) {
    const box=event.target.closest("[data-record]");
    if(!box) return;
    const key=box.dataset.record, state=recordFor(key);
    const checks=[...box.querySelectorAll("[data-check]")];
    if(event.target.matches("textarea")) state.note=event.target.value;
    else if(event.target.matches("[data-check]")) state.checks=checks.filter(x=>x.checked).map(x=>Number(x.dataset.check));
    else return;
    persist(key);
    box.querySelector("[data-score]").textContent=state.checks.length+" / "+checks.length+" 확인";
    box.querySelector("[data-save]").textContent=saveMessage();
  }
  function taskDetail(course,section,c,item) {
    const isPaper = section==="papers";
    const related = (item.related || []).filter(i=>c.lessons[i]).map(i=>local(course,"lessons",i+1,c.lessons[i].title));
    return '<div class="detail-outer">'+local(course,section,"",isPaper?"공개문제 목록으로":"창작 실습 목록으로")+
      '<article class="work-article detail-paper"><div class="kicker">'+esc(isPaper?item.kind:"창작 실습")+'</div><h2>'+esc(item.title)+'</h2><p class="reading">'+esc(isPaper?item.detail:item.brief)+'</p>'+
      (isPaper?'<p class="small-note source-label">'+esc(item.source)+'</p><div class="exam-links">'+external(item.url,"원문 게시글 열기","btn primary")+(item.downloads || []).map(d=>external(d.url,d.title,"btn")).join("")+'</div>':"")+
      panel(isPaper?"과제 풀이 순서":"작업 순서",steps(item.steps))+
      (!isPaper?'<details class="answer-note"><summary>예시 풀이 확인</summary><p>'+esc(item.solution)+'</p></details>':"")+
      checkPanel(course,section,item)+(related.length?panel("관련 기본 학습",'<div class="related">'+related.join("")+'</div>'):"")+
      '</article></div>';
  }
  function papers(course,c,id) {
    const item=c.papers.find(x=>x.id===id);
    if(item) return taskDetail(course,"papers",c,item);
    const description=course==="ep"?"CBT에 올라온 공통 요구사항 한 건과 Q-Net이 공개한 아홉 형별의 작업 순서·제출 조건을 함께 정리했습니다. 공통 지시서를 먼저 읽고 연습할 형을 고르세요.":"CBT에 올라온 오프셋과 스크린 두 유형을 Q-Net의 공개문제와 대조했습니다. 연습할 방식을 골라 문제지와 양품 선별 기준을 확인하세요.";
    return '<section><div class="section-head"><h2>원문으로 공부하기</h2><span class="small-note">자료 '+c.papers.length+'건</span></div><p class="intro-note">'+description+'</p><div class="paper-grid">'+c.papers.map(p=>
      '<article class="source-tile"><p class="tile-meta">'+esc(p.kind)+' · '+esc(p.source)+'</p><h3>'+local(course,"papers",p.id,p.title,"title-link")+'</h3><p>'+esc(p.detail)+'</p><div class="tile-links">'+local(course,"papers",p.id,"풀이·점검표 보기")+external(p.url,"원문 열기","textlink")+'</div></article>').join("")+'</div></section>';
  }
  function downloadKit(course) {
    const k=kits[course];
    return '<section class="kit-box"><div><h2>'+esc(k.title)+'</h2><p>'+esc(k.description)+'</p></div><a class="btn primary" href="kits/'+k.file+'" download>실습 파일 ZIP 내려받기</a></section>';
  }
  function interactive(course) {
    if(course==="ep") return '<section class="tool-panel"><h2>이미지 배치 해상도 확인</h2><p>폭 1,800px인 사진을 소책자에 넣습니다. 이 창작 과제의 목표는 300ppi 이상입니다. 배치할 폭을 바꿔 보고 결과를 비교하세요.</p><form id="ppi-form"><label for="photo-width">배치 폭 (mm)</label><input id="photo-width" type="number" step="any" min="1" max="1000" value="180" required><button class="btn small" type="submit">배치 결과 확인</button></form><p class="tool-result" id="ppi-result" role="status">현재 폭을 확인한 뒤 결과를 계산해 보세요.</p></section>';
    return '<section class="tool-panel"><h2>두 색판의 가늠 맞추기</h2><p>시안 십자표를 기준으로 마젠타판의 가로·세로 보정량을 바꾸세요. 두 선의 중심이 일치하면 가늠이 맞습니다. 화면의 변위는 읽기 쉽게 확대했습니다.</p><div class="register-lab"><div class="proof-window" role="img" aria-label="시안 기준 십자표와 마젠타 십자표"><i class="plate-cross cross-c"></i><i class="plate-cross cross-m"></i></div><form id="register-form"><label>가로 보정 (mm) <input type="number" step="0.1" min="-1" max="1" name="x" value="0.0" required></label><label>세로 보정 (mm) <input type="number" step="0.1" min="-1" max="1" name="y" value="0.0" required></label><button type="submit" class="btn small">보정 적용</button></form></div><p class="tool-result" id="register-result" role="status">초기 편차는 오른쪽 0.4mm, 위쪽 0.2mm입니다. 입력에서 오른쪽과 아래쪽이 양수입니다.</p></section>';
  }
  function drills(course,c,id) {
    const item=c.drills.find(x=>x.id===id);
    if(item) return taskDetail(course,"drills",c,item);
    return downloadKit(course)+interactive(course)+'<section class="drill-list"><h2>실습 과제</h2>'+c.drills.map(d=>'<article><div><h3>'+local(course,"drills",d.id,d.title,"title-link")+'</h3><p>'+esc(d.brief)+'</p></div>'+local(course,"drills",d.id,"과제 풀기","btn small")+'</article>').join("")+'</section>';
  }
  function render(focus=false) {
    const {course,section,id}=route(), c=courses[course];
    if(!c) {root.textContent="학습 자료를 불러오지 못했습니다. 페이지를 다시 열어 주세요.";return;}
    for(const a of document.querySelectorAll("[data-course]")){
      if(a.dataset.course===course)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
    }
    document.getElementById("brand").href=address(course);
    document.getElementById("foot-home").href=address(course);
    document.getElementById("sections").innerHTML=Object.entries(sections).map(([k,v])=>'<a '+(k===section?'aria-current="page" ':'')+'href="'+address(course,k)+'">'+v+'</a>').join("");
    document.title=c.title+" 실기 · "+sections[section]+" · 판면";
    const view=section==="lessons"?lessons(course,c,id):section==="papers"?papers(course,c,id):drills(course,c,id);
    const headline=section==="lessons"?c.title+" 실기":sections[section];
    const intro=section==="lessons"?c.summary:section==="papers"?"종목별 공개 자료를 열어 실제 요구사항과 제출물을 확인하세요.":"작업 파일을 받아 직접 만들고 결과를 검수하세요.";
    root.innerHTML='<header class="page-head studio-head"><div class="kicker">'+esc(section==="lessons"?"실기 기본 학습":c.title+" 실기")+'</div><h1>'+esc(headline)+'</h1><p>'+esc(intro)+'</p></header>'+view;
    if(focus){window.scrollTo(0,0);root.focus({preventScroll:true});}
  }
  root.addEventListener("input",onRecord);
  root.addEventListener("submit",event=>{
    event.preventDefault();
    const form=event.target;
    if(form.id==="ppi-form"){
      const w=form.querySelector("input").valueAsNumber;
      const ppi=1800*25.4/w;
      document.getElementById("ppi-result").textContent="1,800 ÷ ("+w+" ÷ 25.4) = "+ppi.toFixed(1)+"ppi. "+(ppi>=300?"목표를 충족합니다.":"목표보다 낮습니다. 같은 원본에서 300ppi를 확보하려면 폭을 152.4mm 이하로 줄이세요.");
    } else if(form.id==="register-form"){
      const dx=Math.round(4+Number(form.elements.x.value)*10),dy=Math.round(-2+Number(form.elements.y.value)*10);
      const cross=root.querySelector(".cross-m");
      cross.style.setProperty("--dx",dx*3+"px");cross.style.setProperty("--dy",dy*3+"px");
      const offset=(d,negative,positive)=>d===0?"일치":(d<0?negative:positive)+" "+(Math.abs(d)/10).toFixed(1)+"mm";
      document.getElementById("register-result").textContent=(!dx&&!dy?"두 색판의 중심이 일치합니다.":"남은 편차를 반대 방향으로 보정해 보세요.")+" 가로 "+offset(dx,"왼쪽","오른쪽")+", 세로 "+offset(dy,"위쪽","아래쪽")+".";
    }
  });
  document.querySelector(".skip").addEventListener("click",e=>{e.preventDefault();root.focus();});
  window.addEventListener("hashchange",()=>render(true));
  render();
})();
