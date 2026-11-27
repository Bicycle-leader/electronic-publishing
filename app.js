"use strict";

(() => {
  const printing = document.body.dataset.course === "printing";
  const courseTitle = printing ? "인쇄기능사" : "전자출판기능사";
  const chapters = Array.isArray(window.CHAPTERS) ? window.CHAPTERS : [];
  const records = Array.isArray(window.ARCHIVE) ? window.ARCHIVE : [];
  const archive = records.filter(e => e.date && e.status !== "unrestored").sort((a,b) => b.date.localeCompare(a.date));
  const unavailable = records.filter(e => !e.date || e.status === "unrestored");
  const analysis = Array.isArray(window.ANALYSIS) ? [...window.ANALYSIS].sort((a,b) => b.date.localeCompare(a.date) || a.n-b.n) : [];
  const chapterById = new Map(chapters.map(c => [c.id,c]));
  const examByDate = new Map(archive.map(e => [e.date,e]));
  const byDate = new Map();
  const byChapter = new Map();
  for (const item of analysis) {
    if (!byDate.has(item.date)) byDate.set(item.date,[]);
    byDate.get(item.date).push(item);
    if (!byChapter.has(item.chapter)) byChapter.set(item.chapter,[]);
    byChapter.get(item.chapter).push(item);
  }
  const exercises = chapters.flatMap(c => (c.questions || []).map((q,i) => ({q,c,i,key:c.id+"."+i})));
  const exerciseByKey = new Map(exercises.map(e => [e.key,e]));
  const testItems = printing ? [...exercises].sort((a,b) => a.i-b.i) : [];
  const main = document.getElementById("main");
  const storageKey = printing ? "panmyeon-printing-exercises-v1" : "panmyeon-study-exercises-v1";
  const testStorageKey = "panmyeon-printing-mock-v1";
  const archiveReviewKey = "panmyeon-printing-archive-review-v1";
  const markedItems = new Set();
  const itemKey = item => item.date+"."+item.n;
  const course = printing ? "press" : "ep";
  const archiveStorageKey = "panmyeon-"+course+"-archive-answers-v1";
  const archiveAnswers = {};
  const papers = new Map();
  const onlinePapers = window.ONLINE_PAPERS || {};
  const paperQuestions = new Map();
  const loadingPapers = new Map();
  const paperErrors = new Map();
  let drills;
  let uploadMessage = "";
  let test = {position:0, answers:{}, submitted:false};
  let storageAvailable = true;
  let saved = {};
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || "{}");
    if (stored && typeof stored === "object") {
      for (const [key,value] of Object.entries(stored)) {
        if (exerciseByKey.has(key) && Number.isInteger(value) && value >= 0 && value < exerciseByKey.get(key).q.choices.length) saved[key] = value;
      }
    }
    if (printing) {
      const marked = JSON.parse(localStorage.getItem(archiveReviewKey) || "[]");
      if (Array.isArray(marked)) {
        const storedKeys = new Set(marked);
        for (const item of analysis) if (storedKeys.has(itemKey(item))) markedItems.add(itemKey(item));
      }
      const previous = JSON.parse(localStorage.getItem(testStorageKey) || "null");
      if (previous && typeof previous.answers === "object" && previous.answers) {
        for (const e of testItems) {
          const v = previous.answers[e.key];
          if (Number.isInteger(v) && v >= 0 && v < e.q.choices.length) test.answers[e.key] = v;
        }
        if (Number.isInteger(previous.position) && testItems[previous.position]) test.position = previous.position;
        test.submitted = previous.submitted === true && Object.keys(test.answers).length === testItems.length;
      }
    }
  } catch { storageAvailable = false; }
  try {
    const stored = JSON.parse(localStorage.getItem(archiveStorageKey) || "{}");
    for (const [k,v] of Object.entries(stored || {})) {
      if (/^(drill|paper):\d{4}-\d{2}-\d{2}\.\d{1,2}$/.test(k) && Number.isInteger(v) && v>=0 && v<4) archiveAnswers[k]=v;
    }
  } catch { storageAvailable = false; }
  const trying = new Set();
  const pending = new Map();
  let reviewSnapshot = null;
  const esc = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt = n => Number(n).toLocaleString("ko-KR");
  const symbols = ["①","②","③","④"];
  const labels = {home:"학습 홈",book:"단원별 기본서",archive:"기출문제 풀기",practice:"연습문제",review:"오답노트"};
  if (printing) labels.mock = "실전 모의고사";
  const dateLabel = date => String(date).split("-").map((n,i) => i ? String(Number(n)) : n).join(". ")+".";
  const fullWhy = item => Array.isArray(item.why) && item.why.length === 4 && item.why.every(x => typeof x === "string" && x.trim());
  const pad = i => String(i+1).padStart(2,"0");
  const arrow = '<span class="arrow" aria-hidden="true">→</span>';
  function href(view,values = {}) {
    const params = new URLSearchParams();
    for (const [k,v] of Object.entries(values)) if (v !== null && v !== undefined && v !== "") params.set(k,v);
    return "#"+view+(params.size ? "?"+params.toString() : "");
  }
  function locationState() {
    const hash = location.hash.slice(1);
    const split = hash.indexOf("?");
    const view = (split === -1 ? hash : hash.slice(0,split)) || "home";
    return {view:Object.hasOwn(labels,view) ? view : "home",p:new URLSearchParams(split === -1 ? "" : hash.slice(split+1))};
  }
  function external(url,title,klass = "") {
    if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return "";
    return '<a class="'+esc(klass)+'" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+' <span aria-hidden="true">↗</span><span class="sr"> (새 창)</span></a>';
  }
  function action(view,params,title,primary = false) {
    return '<a class="btn'+(primary ? " primary" : "")+'" href="'+esc(href(view,params))+'">'+esc(title)+'</a>';
  }
  function textlink(view,params,title) {
    return '<a class="textlink" href="'+esc(href(view,params))+'">'+esc(title)+' '+arrow+'</a>';
  }
  function heading(view,description) {
    return '<header class="page-head"><div class="kicker">'+courseTitle+' 필기</div><h1>'+esc(labels[view])+'</h1><p>'+esc(description)+'</p></header>';
  }
  function stat(label,value,unit) {
    return '<div><dt>'+esc(label)+'</dt><dd>'+fmt(value)+'<span>'+esc(unit)+'</span></dd></div>';
  }
  function cover() {
    const src = printing ? "../assets/press-proof.webp" : "assets/studio-hero.webp";
    return '<figure class="written-photo"><img src="'+src+'" alt="" width="1200" height="800" fetchpriority="high"></figure>';
  }
  function home() {
    const chapterRows = chapters.map((c,i) => '<a class="contents-row" href="'+esc(href("book",{chapter:c.id}))+'"><span class="chapter-num">'+pad(i)+'</span><strong>'+esc(c.title)+'</strong><small>기출 '+fmt((byChapter.get(c.id) || []).length)+'문항</small>'+arrow+'</a>').join("");
    const examRows = archive.slice(0,5).map(e => '<a class="exam-row" href="'+esc(href("archive",{date:e.date}))+'">'+esc(dateLabel(e.date))+' <small>시행</small>'+arrow+'</a>').join("");
    const intro = printing ? "용지를 고르고, 색판을 맞추고, 인쇄 불량의 원인을 찾는 과정을 기출과 실습으로 익히세요." : "기출에서 만난 개념을 단원별로 익히고, 연습문제를 풀며 각 보기가 맞거나 틀린 이유를 확인하세요.";
    return '<section class="hero"><div><div class="kicker">'+(printing ? "재료 · 제판 · 인쇄 작업" : "출판 · 편집 · 인쇄")+'</div><h1>'+courseTitle+'<br> 필기 학습실</h1><p>'+intro+'</p><div class="actions">'+action("book",{},"기본서 펼치기",true)+action("archive",{},"기출 찾아보기")+(printing ? action("mock",{},"모의고사 풀기") : "")+'</div>'+(printing ? '<p><a class="textlink" href="printing-workbook.pdf" download>기본서·모의고사 PDF 내려받기 ↓</a></p>' : "")+'</div>'+cover()+'</section>'
      +'<dl class="counts">'+stat("기본서",chapters.length,"단원")+stat("공개 기출",archive.length,"회차")+stat("보기별 해설",analysis.filter(fullWhy).length,"문항")+stat("창작 연습문제",exercises.length,"문항")+'</dl>'
      +'<div class="home-lists"><section><div class="section-head"><h2>기본서 차례</h2>'+textlink("book",{},"읽기")+'</div>'+chapterRows+'</section><section><div class="section-head"><h2>최근 기출 회차</h2>'+textlink("archive",{},"전체 회차")+'</div>'+examRows+'</section></div>';
  }
  function book(p) {
    const c = chapterById.get(p.get("chapter")) || chapters[0];
    if (!c) return heading("book","단원별 기본서가 준비되면 이곳에서 읽을 수 있습니다.");
    const i = chapters.indexOf(c);
    const menu = chapters.map((ch,j) => '<a '+(c === ch ? 'aria-current="page" ' : "")+'href="'+esc(href("book",{chapter:ch.id}))+'"><span class="chapter-num">'+pad(j)+'</span>'+esc(ch.title)+'</a>').join("");
    const lessons = (c.lessons || []).map(v => '<section class="lesson"><h3>'+esc(v.title)+'</h3><p>'+esc(v.text)+'</p></section>').join("");
    const lab = c.lab ? '<aside class="lab"><h3>직접 해 보기</h3><p>'+esc(c.lab.task)+'</p><details><summary>풀이와 확인 방법</summary><p>'+esc(c.lab.solution)+'</p></details></aside>' : "";
    const sources = (c.sources || []).map(v => '<li>'+external(v.url,v.title)+'</li>').join("");
    const sourceList = sources ? '<aside class="sources"><h3>더 읽을 자료</h3><ul>'+sources+'</ul></aside>' : "";
    return heading("book","개념을 읽고 직접 해 본 뒤, 같은 단원의 문제로 이해도를 확인하세요.")
      +'<div class="book-layout"><nav class="book-menu" aria-label="기본서 차례"><h2>단원 차례</h2>'+menu+'</nav><article class="panel"><header><div class="kicker">제 '+pad(i)+' 단원</div><h2>'+esc(c.title)+'</h2><p>'+esc(c.summary)+'</p></header>'+lessons+lab
      +'<div class="actions">'+action("practice",{chapter:c.id},"단원 연습문제 풀기",true)+action("archive",{chapter:c.id},"이 단원의 기출")+(printing ? '<a class="btn" href="printing-workbook.pdf" download>기본서·모의고사 PDF ↓</a>' : "")+'</div>'+sourceList+'</article></div>';
  }
  function select(name,label,selected,all,entries) {
    const option = (value,title) => '<option value="'+esc(value)+'"'+(String(value) === selected ? " selected" : "")+'>'+esc(title)+'</option>';
    return '<label>'+esc(label)+'<select name="'+esc(name)+'">'+option("",all)+entries.map(x => option(x[0],x[1])).join("")+'</select></label>';
  }
  function examCard(e) {
    const items = byDate.get(e.date) || [];
    const count = Number.isInteger(e.count) ? fmt(e.count)+"문항" : "전체 문항 수 미확인";
    return '<article class="exam"><h3><a href="'+esc(href("archive",{date:e.date}))+'">'+esc(dateLabel(e.date))+' 시행</a></h3><p>'+count+' · 보기별 해설 '+fmt(items.filter(fullWhy).length)+'건</p><div class="exam-links">'+textlink("archive",{date:e.date},"문항 보기")+external(e.url,"원문 게시글")+'</div></article>';
  }
  function reasonList(item) {
    if (!fullWhy(item)) return "";
    const keys = item.acceptedAnswers || [item.answer];
    return '<ol aria-label="보기별 해설">'+item.why.map((x,j) => '<li class="explain '+(keys.includes(j) ? "correct" : "")+'"><strong>'+symbols[j]+(keys.includes(j) ? " 정답" : "")+'</strong><p>'+esc(x)+'</p></li>').join("")+'</ol>';
  }
  function archiveKeys(item) {
    if (item.acceptedAnswers?.length) return item.acceptedAnswers;
    return Number.isInteger(item.answer) ? [item.answer] : [];
  }
  function getDrills() {
    if (!drills) drills = window.buildArchiveDrills(analysis,chapters,window.CUSTOM_DRILLS || {});
    return drills;
  }
  function sourceDetail(item,original) {
    const e = examByDate.get(item.date);
    const keys = archiveKeys(item);
    const grading = keys.length ? "인정 답안 "+keys.map(i=>symbols[i]).join("·") : "단일 정답 판단 보류";
    const published = item.sourceProvisional ? " · CBT 임시 표시 "+symbols[item.sourceAnswer] :
      Number.isInteger(item.sourceAnswer) && (!keys.includes(item.sourceAnswer) || keys.length!==1) ? " · CBT 게시 답안 "+symbols[item.sourceAnswer] : "";
    const source = external(item.url || (e?.problemBase && e.problemBase+item.n+"/") || e?.url,"CBT 출처");
    const marked = markedItems.has(itemKey(item));
    const mark = printing ? '<button type="button" class="btn small" data-archive-review="'+esc(itemKey(item))+'" aria-pressed="'+marked+'">'+(marked ? "기출 오답노트에서 빼기" : "기출 오답노트에 담기")+'</button>' : "";
    return '<details class="original-notes"'+(original ? " open" : "")+'><summary>'+(original ? "출처와 원문 답안 기준" : "이 회차 원문 보기별 해설")+'</summary><p class="meta">'+esc(item.topic)+' · '+esc(grading+published)+'</p>'+(item.note ? '<p class="note">'+esc(item.note)+'</p>' : "")+(original ? "" : reasonList(item))+'<div class="exam-links">'+source+mark+'</div></details>';
  }
  function navigation(view,p,total,position) {
    const params = Object.fromEntries(p);
    const link = (step,label) => step<1 || step>total ? '<button type="button" class="btn" disabled>'+label+'</button>' : '<a class="btn" data-step href="'+esc(href(view,{...params,page:step}))+'">'+label+'</a>';
    return '<nav class="player-nav" aria-label="문제 이동">'+link(position-1,"← 이전 문제")+
      '<form data-page-jump><label><span class="sr">이동할 문제 번호</span><input type="number" name="page" min="1" max="'+total+'" required value="'+position+'" inputmode="numeric"> / '+fmt(total)+'</label><button type="submit" class="btn small">이동</button></form>'+
      link(position+1,"다음 문제 →")+'</nav>';
  }
  function positionOf(p,total) {
    const n = Number(p.get("page"));
    return Number.isSafeInteger(n) ? Math.max(1,Math.min(total,n)) : 1;
  }
  function meter(position,total) {
    return '<div class="player-position"><span>문제 <strong>'+fmt(position)+'</strong> / '+fmt(total)+'</span><progress aria-label="현재 문제 위치" value="'+position+'" max="'+total+'"></progress></div>';
  }
  function archiveWrong(item,mode) {
    const value=archiveAnswers[mode+":"+itemKey(item)];
    if (value===undefined) return false;
    const keys=mode==="paper" ? archiveKeys(item) : [getDrills().get(itemKey(item)).answer];
    return keys.length>0 && !keys.includes(value);
  }
  function snapshot(list) {
    const {view,p}=locationState();
    p.delete("page");
    const id=view+"?"+p;
    if (!reviewSnapshot || reviewSnapshot.id!==id) reviewSnapshot={id, list:list.slice()};
    return reviewSnapshot.list;
  }
  function chapterSummary(items, year) {
    const totals = new Map(chapters.map(c => [c.id,0]));
    for (const item of items) totals.set(item.chapter,(totals.get(item.chapter) || 0)+1);
    const ordered = [...chapters].sort((a,b)=>totals.get(b.id)-totals.get(a.id));
    const max = Math.max(1,...totals.values());
    const rows = ordered.map(c => {
      const total = totals.get(c.id);
      const percent = items.length ? (100*total/items.length).toFixed(1) : "0.0";
      return '<a href="'+esc(href("archive",{chapter:c.id,year}))+'"><span>'+esc(c.title)+'</span><i aria-hidden="true"><b style="width:'+Math.round(100*total/max)+'%"></b></i><strong>'+fmt(total)+'문항 <small>'+percent+'%</small></strong></a>';
    }).join("");
    return '<section class="distribution"><h2>단원별 출제 분포</h2><p>'+esc(year ? year+"년" : "공개된 전체 회차")+'의 '+fmt(items.length)+'문항을 주된 풀이 개념에 따라 한 단원씩 분류했습니다. 단원을 누르면 해당 기출을 볼 수 있습니다.</p>'+rows+'</section>';
  }
  function archiveView(p) {
    const year = p.get("year") || "";
    const date = p.get("date") || "";
    const chapter = p.get("chapter") || "";
    const term = (p.get("q") || "").trim();
    const scope = p.get("why") || "";
    const mode = p.get("mode")==="drill" ? "drill" : p.get("mode")==="paper" || Object.keys(onlinePapers).length ? "paper" : "drill";
    const needsReview = item => item.answer === null || item.sourceProvisional || item.answer !== item.sourceAnswer || item.acceptedAnswers?.length > 1;
    const exams = archive.filter(e => !year || e.date.startsWith(year));
    const years = [...new Set([...archive.map(e => e.date.slice(0,4)),...unavailable.map(e => String(e.year))])].sort().reverse().map(v => [v,v+"년"]);
    const form = '<form class="filters" data-filter="archive"><input type="hidden" name="play" value="1"><input type="hidden" name="mode" value="'+mode+'">'
      +select("year","시행 연도",year,"전체 연도",years)
      +select("date","기출 회차",date,"전체 회차",exams.map(e => [e.date,dateLabel(e.date)]))
      +select("chapter","단원",chapter,"전체 단원",chapters.map(c => [c.id,c.title]))
      +select("why","문항 범위",scope,"전체 문항",[["wrong","틀린 문제"],["notes","검토 메모가 있는 문항"],["issues","복수 정답·보류·답안 차이"],...(printing ? [["provisional","CBT 임시 답안"],["held","단일 정답 판단 보류"],["marked","오답노트에 직접 담은 기출"]] : [])])
      +'<label class="search">출제 개념 검색<input type="search" name="q" value="'+esc(term)+'" placeholder="예: 망점"></label><button class="btn primary small">문제 찾기</button></form>';
    const playing = Boolean(date || chapter || term || scope || p.get("play") || p.has("page") || p.has("mode"));
    if (!playing) {
      const list = analysis.filter(item=>!year || item.date.startsWith(year));
      const missing = unavailable.filter(e => !year || String(e.year)===year).map(e=>'<p>'+esc(e.year)+'년 '+esc(e.round)+'회 · '+external(e.url,"CBT 미복원 안내")+'</p>').join("");
      const download = printing ? '<a class="textlink" href="past-exam-commentary.pdf" download>기출 해설집 PDF ↓</a>' : "";
      return heading("archive","회차나 단원을 고르고 한 문제씩 풀어 보세요. 답을 확인하면 내가 고른 보기와 네 보기의 풀이를 함께 볼 수 있습니다.")
        +'<div class="archive-start">'+action("archive",{play:1,year,mode:"paper"},"원문 기출 풀기",true)+action("archive",{play:1,year,mode:"drill"},"기출 응용문제 풀기")+download+'</div>'+form
        +'<div class="section-row"><h2>'+esc(year ? year+"년 기출" : "회차 선택")+' <small>'+fmt(exams.length)+'회 · '+fmt(list.length)+'문항</small></h2></div><div class="archive-grid">'+exams.map(examCard).join("")+'</div>'+chapterSummary(list,year)+(missing ? '<details class="lab"><summary>미복원 회차</summary>'+missing+'</details>' : "");
    }
    let matches = (date ? byDate.get(date) || [] : chapter ? byChapter.get(chapter) || [] : analysis).filter(item =>
      (!year || item.date.startsWith(year)) && (!chapter || item.chapter===chapter) && (scope!=="wrong" || archiveWrong(item,mode)) &&
      (scope!=="notes" || item.note) && (scope!=="issues" || needsReview(item)) && (scope!=="provisional" || item.sourceProvisional) &&
      (scope!=="held" || !archiveKeys(item).length) && (scope!=="marked" || markedItems.has(itemKey(item))) &&
      (!term || [item.topic,item.note,...(item.why || [])].some(v=>String(v || "").toLowerCase().includes(term.toLowerCase()))));
    if (scope==="wrong") matches=snapshot(matches);
    const pos=positionOf(p,matches.length);
    const item=matches[pos-1];
    const params=Object.fromEntries(p);
    const tabs='<nav class="play-modes" aria-label="기출 풀이 방식">'+[["paper","원문 기출"],["drill","기출 응용"]].map(([v,t])=>'<a '+(v===mode ? 'aria-current="page" ' : "")+'href="'+esc(href("archive",{...params,play:1,mode:v}))+'">'+t+'</a>').join("")+'</nav>';
    const top=heading("archive",date ? dateLabel(date)+" 시행 · "+(chapterById.get(chapter)?.title || "전체 단원") : chapterById.get(chapter)?.title || (term ? "검색어 ‘"+term+"’" : year ? year+"년 기출" : scope==="wrong" ? "틀렸던 기출 다시 풀기" : "전체 회차"))
      +'<div class="player-toolbar">'+tabs+'<a class="textlink" href="#archive">전체 회차</a></div><details class="player-filters"><summary>회차·단원·검색 조건</summary>'+form+'</details>';
    if (!item) return top+'<p class="empty">이 조건에 해당하는 문제가 없습니다. 회차나 단원을 바꾸면 다른 문제를 풀 수 있습니다.</p>';
    const id=itemKey(item);
    const context=dateLabel(item.date)+" 시행 · "+item.n+"번";
    let card;
    if (mode==="paper") {
      card=paperCard(item,context);
    } else {
      const q=getDrills().get(id);
      card=questionCard({q,key:"drill:"+id,label:"기출 응용 · "+context,chapter:item.chapter,keys:[q.answer],item});
    }
    return top+'<section class="quiz-reader" aria-label="기출 한 문제 풀기">'+meter(pos,matches.length)+card+navigation("archive",p,matches.length,pos)+'</section>';
  }
  function paperCard(item,context) {
    const id=itemKey(item);
    const meta=papers.get(item.date);
    const resource=onlinePapers[item.date];
    const online=resource && !resource.unmatched?.includes(item.n) ? resource : null;
    const q=paperQuestions.get(id);
    const error=paperErrors.get(id);
    const file='<label class="paper-import">원문 시험지 불러오기 <input aria-label="원문 시험지 파일" type="file" multiple data-paper-file="'+esc(item.date)+'" accept=".html,.htm,.json,.pdf"></label>';
    const exam=examByDate.get(item.date);
    const help='<p class="meta">CBT 학생용 PDF, 저장한 CBT 회차 HTML 또는 문항 JSON을 선택하세요. 파일명에 시행일이 있으면 여러 회차를 한꺼번에 불러올 수 있습니다. 파일은 이 브라우저에 보관합니다.</p><div class="exam-links">'+external(exam?.url,"CBT 시험지 게시글","textlink")+'</div>';
    const tools=meta || online ? '<details class="file-options"><summary>'+(meta ? "내 시험지 · "+esc(meta.name) : "시험지 출처 · 내 파일 불러오기")+'</summary>'+(online ? '<p>'+external(online.source,"온라인 시험지 제공처","textlink")+'</p>' : "")+help+file+'</details>' : "";
    if ((!meta && !online) || (meta && meta.kind!=="pdf" && !q)) {
      const message=error || (meta ? "이 파일에는 해당 번호의 문항이 없습니다." : papers.has(item.date) ? "이 회차의 시험지를 선택하세요." : "저장된 시험지를 확인하고 있습니다.");
      return '<article class="practice-card file-card" data-paper-id="'+id+'"><div class="kicker">원문 시험지 · '+esc(context)+'</div><h2 tabindex="-1" data-player-heading>'+esc(message)+'</h2>'+help+file+'<div class="paper-status" role="status">'+esc(uploadMessage)+'</div></article>';
    }
    const pdf=!meta || meta.kind==="pdf";
    const providerCopy=meta?.kind==="pdf" && online?.url && (meta.provider==="gunsys" || new URL(online.url).pathname.split("/").pop()===meta.name);
    const usingProvider=online && (!meta || providerCopy);
    const shownNumber=usingProvider && online.numbers?.[item.n] || item.n;
    const optionMap=usingProvider && online.options?.[item.n];
    const video=!meta && online?.type==="video";
    const source=pdf ? {stem:(video ? "영상 속 " : "시험지 ")+shownNumber+"번의 답을 고르세요.",choices:["1번 보기","2번 보기","3번 보기","4번 보기"]} : q;
    const credit=!meta && online ? '<div class="provider-line">'+external(online.source,(video ? "원문 영상 제공 · " : "시험지 제공 · ")+(online.provider || (video ? "온씨비티" : "도타비 문제은행")))+'</div>' : "";
    const duplicateMarker=usingProvider && !printing && ["2008-10-05.45","2010-03-28.52"].includes(id);
    const printNote=duplicateMarker ? "이 시험지에는 보기 기호가 중복되어 있습니다. 위에서부터 ①~④ 순서로 선택하세요." : "";
    const figure=video && window.FIGURE_CLUES?.[id];
    return tools+questionCard({q:{...source,why:item.why}, key:"paper:"+id, label:"원문 기출 · "+context,chapter:item.chapter,keys:archiveKeys(item),item,pdf,optionMap,credit,printNote,figure})+'<div class="paper-status" role="status">'+esc(uploadMessage)+'</div>';
  }
  function hydratePaper() {
    const current=main.querySelector("[data-paper-id]");
    if (!current) return;
    const id=current.dataset.paperId;
    const [date,num]=id.split(".");
    if (current.querySelector("[data-local-pdf]")) {
      const container=current.querySelector("[data-local-pdf]");
      if (!papers.has(date)) {
        if (!loadingPapers.has(id)) {
          const task=window.PaperReader.load(course,date).then(meta=>papers.set(date,meta)).catch(()=>papers.set(date,null));
          loadingPapers.set(id,task);
          task.finally(()=>{loadingPapers.delete(id); if (current.isConnected) render();});
        }
        return;
      }
      const source=onlinePapers[date];
      const local=papers.get(date);
      const localIndex=source?.url && (local?.provider==="gunsys" || local?.name===new URL(source.url).pathname.split("/").pop()) ? source.numbers?.[num] : undefined;
      const index=source?.numbers?.[num] || Number(num);
      const mount=local?.kind==="pdf" ? window.PaperReader.mountPdf(container,course,date,localIndex || Number(num)) :
        source.type==="video" ? window.mountExamVideo(container,source,index) : window.PaperReader.mountRemotePdf(container,course,date,index,source.url);
      const unavailable=()=>{
        if (!current.isConnected || current.querySelector(".quiz-result")) return;
        for (const input of current.querySelectorAll('input[name="player-answer"], [data-grade]')) input.disabled=true;
      };
      mount.then(ok=>{if (ok===false) unavailable();}).catch(()=>{container.textContent="원문을 표시하지 못했습니다. 위에서 내 시험지를 불러오거나 기출 응용을 선택해 주세요."; unavailable();});
      return;
    }
    if (paperErrors.has(id) || loadingPapers.has(id) || (papers.has(date) && (!papers.get(date) || paperQuestions.has(id)))) return;
    const task=(async()=>{
      try {
        const meta=papers.has(date) ? papers.get(date) : await window.PaperReader.load(course,date);
        papers.set(date,meta);
        if (meta?.kind==="questions") paperQuestions.set(id,await window.PaperReader.question(course,date,Number(num)));
      } catch { paperErrors.set(id,"저장된 시험지를 읽지 못했습니다. 파일을 다시 선택해 주세요."); }
    })();
    loadingPapers.set(id,task);
    task.finally(()=>{loadingPapers.delete(id); if (main.querySelector("[data-paper-id]")?.dataset.paperId===id) render();});
  }
  function persistTest() {
    try { localStorage.setItem(testStorageKey,JSON.stringify(test)); } catch { storageAvailable = false; }
  }
  function choiceState(index,key,picked) {
    if (index === key) return '<small class="answer-state">'+(index===picked ? "내 답 · 정답" : "정답")+'</small>';
    if (index === picked) return '<small class="answer-state">내 답 · 오답</small>';
    return "";
  }
  function mockView() {
    const count = testItems.length;
    const e = testItems[test.position];
    const head = heading("mock","단원 연습문제 "+count+"개를 시험처럼 풀어 보세요. 실제 필기는 60문항을 60분 동안 풉니다. 전체 답안을 제출하면 점수와 보기별 해설을 확인할 수 있습니다.")
      +'<p>'+external("https://www.q-net.or.kr/crf005.do?gId=&gSite=Q&id=crf00503s02&jmCd=7524&jmInfoDivCcd=B0","Q-Net 인쇄기능사 시험 안내","textlink")+'</p>';
    if (!e) return head;
    const done = test.submitted;
    const answered = Object.keys(test.answers).length;
    const correct = testItems.filter(x=>x.q.answer===test.answers[x.key]).length;
    const mark = (x,i) => {
      const picked = test.answers[x.key] !== undefined;
      const state = done ? (test.answers[x.key] === x.q.answer ? "정답" : "오답") : (picked ? "응답" : "미응답");
      return '<button class="grid-key '+(done && state === "오답" ? "wrong" : picked ? "answered" : "")+'" type="button" data-jump="'+i+'" aria-label="'+(i+1)+'번 '+state+'" '+(test.position===i ? 'aria-current="step"' : "")+'>'+(i+1)+'</button>';
    };
    const picked = test.answers[e.key];
    const opts = e.q.choices.map((x,i) => {
      const status = done && i===e.q.answer ? " key" : done && i===picked ? " miss" : "";
      return '<label class="choice'+(done ? " solved" : "")+status+'"><input type="radio" name="mock-choice" value="'+i+'" '+(picked===i ? "checked " : "")+(done ? "disabled " : "")+'><span>'+symbols[i]+' '+esc(x)+'</span>'+(done ? choiceState(i,e.q.answer,picked) : "")+'</label>';
    }).join("");
    const btn = (i,label) => '<button class="btn small" data-jump="'+i+'" type="button">'+label+'</button>';
    const result = done ? '<div class="coverage" role="status"><strong>'+correct+' / '+count+' 정답 · '+Number((100*correct/count).toFixed(1))+'점</strong> · '+(correct/count>=0.6 ? "필기 합격 기준인 60점에 도달했습니다." : "필기 합격 기준인 60점까지 "+(Math.ceil(0.6*count)-correct)+"문항이 더 필요합니다.")+' 틀린 문제는 오답노트에서도 다시 풀 수 있습니다.</div>' : '<p class="coverage">'+answered+' / '+count+' 응답 · '+(storageAvailable ? "이 브라우저에 자동 저장됩니다." : "현재 창에서만 기록됩니다.")+'</p>';
    return head+result+'<div class="mock-layout"><article class="practice-card"><div class="kicker">'+(test.position+1)+'번 / '+count+'</div><h2 class="mock-stem" id="mock-stem">'+esc(e.q.stem)+'</h2><fieldset class="options" aria-labelledby="mock-stem">'+opts+'</fieldset>'
      +(done ? '<div class="quiz-result"><strong>선택 '+symbols[test.answers[e.key]]+' · 정답 '+symbols[e.q.answer]+'</strong>'+reasonList(e.q)+textlink("book",{chapter:e.c.id},"관련 기본서")+'</div>' : "")
      +'<div class="quiz-actions">'+(test.position>0 ? btn(test.position-1,"이전 문제") : "")+(test.position+1<count ? btn(test.position+1,"다음 문제") : "")+'</div></article><aside class="mock-nav"><div class="answer-count"><h2>답안표</h2><span>'+(done?correct:answered)+' / '+count+' '+(done?"정답":"응답")+'</span></div><progress class="exam-progress" aria-label="'+(done?"정답 수":"작성한 답안 수")+'" max="'+count+'" value="'+(done?correct:answered)+'"></progress><div class="mock-grid">'+testItems.map(mark).join("")+'</div>'
      +(done ? '<button class="btn small" type="button" data-test-action="restart">새로 풀기</button>' : '<button class="btn primary" type="button" data-test-action="submit" '+(answered===count ? "" : "disabled")+'>전체 답안 제출</button>')+'</aside></div>';
  }
  function isWrong(e) { return saved[e.key] !== undefined && saved[e.key] !== e.q.answer; }
  function gradeBook(key) { return key.includes(":") ? archiveAnswers : saved; }
  function questionCard({q,key,label,chapter,keys,item,pdf=false,optionMap,credit="",printNote="",figure}) {
    const original=key.startsWith("paper:");
    const value=gradeBook(key)[key];
    const done=value!==undefined && !trying.has(key);
    const chosen=done ? value : pending.get(key);
    const keysKnown=keys.length>0;
    const safeImages=Array.isArray(q.images) ? q.images.filter(img=>typeof img.src==="string" && /^(data:image\/(?:png|jpeg|gif|webp);base64,|blob:)/i.test(img.src)) : [];
    const images=choice=>safeImages.filter(img=>img.choice===choice).map(img=>'<img class="question-image" src="'+esc(img.src)+'" alt="'+esc(img.alt || "문항 자료")+'">').join("");
    const order=optionMap ? [0,1,2,3].sort((a,b)=>optionMap[a]-optionMap[b]) : [0,1,2,3];
    const options=order.map((j,display)=>{
      const v=q.choices[j];
      const right=keys.includes(j);
      const state=!done ? "" : right ? (chosen===j ? "내 답 · 정답" : "정답") : chosen===j ? (keysKnown ? "내 답 · 오답" : "내 답") : "";
      const color=done && right ? " key" : done && keysKnown && chosen===j ? " miss" : "";
      const choiceText=pdf ? '<span aria-hidden="true">'+symbols[display]+'</span><span class="sr">'+(display+1)+'번 보기</span>' : '<span><span class="num">'+symbols[j]+'</span> '+esc(v)+images(j)+'</span>';
      return '<label class="choice'+(done ? " solved" : "")+color+'"><input type="radio" name="player-answer" value="'+j+'" '+(chosen===j ? "checked " : "")+(done ? "disabled " : "")+'>'+choiceText+(state ? '<small class="answer-state">'+state+'</small>' : "")+'</label>';
    }).join("");
    const verdict=!keysKnown ? "정답 판단 보류" : keys.includes(chosen) ? "정답입니다." : "오답입니다.";
    const displayKeys=keys.map(i=>order.indexOf(i)).sort();
    const keyText=keysKnown ? "정답 "+displayKeys.map(i=>symbols[i]).join(" 또는 ") : "채점 집계에서 제외합니다.";
    const meta=done ? '<div class="quiz-result'+(keysKnown && !keys.includes(chosen) ? " wrong" : "")+'" role="status" tabindex="-1"><strong>'+verdict+'</strong><p class="feedback-key">내가 고른 답 '+symbols[order.indexOf(chosen)]+' · '+keyText+'</p><h3 class="why-heading">보기별 해설</h3>'+reasonList({why:order.map(i=>q.why[i]),acceptedAnswers:displayKeys})+(item ? sourceDetail(item,original) : "")+'</div>' : "";
    const imageHint=q.missingImages ? '<p class="note">이 파일에 빠진 그림이 있습니다. 해당 회차의 학생용 PDF를 불러오면 도판을 함께 볼 수 있습니다.</p>' : "";
    const figureText=figure ? '<aside class="figure-reading"><strong>그림을 글로 읽기</strong><p>'+esc(figure.prompt)+'</p>'+(figure.choices ? '<ul>'+figure.choices.map((v,i)=>'<li>'+symbols[i]+' '+esc(v)+'</li>').join("")+'</ul>' : "")+'</aside>' : "";
    return '<article class="practice-card player-card" data-card="'+esc(key)+'"'+(original ? ' data-paper-id="'+esc(itemKey(item))+'"' : "")+'><div class="kicker">'+esc(label)+'</div><h2 tabindex="-1" id="question-stem" data-player-heading>'+esc(q.stem)+'</h2>'+images(undefined)+imageHint+credit+(pdf ? '<div data-local-pdf></div>' : "")+figureText+(printNote ? '<p class="note">'+esc(printNote)+'</p>' : "")+'<fieldset class="options'+(pdf ? " pick-number" : "")+'" aria-labelledby="question-stem">'+options+'</fieldset>'
      +'<div class="quiz-actions">'+(done ? '<button type="button" class="btn small" data-retry="'+esc(key)+'">다시 풀기</button>' : '<button type="button" class="btn primary" data-grade="'+esc(key)+'" '+(chosen===undefined ? "disabled" : "")+'>정답 확인</button>')+(done ? textlink("book",{chapter},"관련 개념 읽기") : "")+'</div>'+meta+'</article>';
  }
  function practiceView(p,review) {
    const chapter=p.get("chapter") || "";
    let list=exercises.filter(e=>(!review || isWrong(e)) && (!chapter || e.c.id===chapter));
    if (review) list=snapshot(list);
    const position=positionOf(p,list.length);
    const e=list[position-1];
    const view=review ? "review" : "practice";
    const hint=review ? "틀렸던 문제를 다시 풀어 보세요. 맞힌 문제는 다음에 오답노트를 열 때 빠집니다." : "한 문제씩 답을 고른 뒤 정답 확인을 누르면 네 보기의 해설이 열립니다.";
    const misses=mode=>analysis.filter(item=>archiveWrong(item,mode)).length;
    const reviewLinks=review ? '<div class="review-links">'+textlink("archive",{why:"wrong",mode:"drill"},"기출 응용 오답 "+fmt(misses("drill"))+"문제")+textlink("archive",{why:"wrong",mode:"paper"},"원문 시험지 오답 "+fmt(misses("paper"))+"문제")+(printing ? textlink("archive",{why:"marked"},"직접 담은 기출 "+fmt(markedItems.size)+"문제") : "")+'</div>' : "";
    const count=list.filter(x=>saved[x.key]!==undefined).length;
    const right=list.filter(x=>saved[x.key]===x.q.answer).length;
    const head=heading(view,hint)+reviewLinks+'<div class="practice-tools"><form class="filters" data-filter="'+view+'">'+select("chapter","단원",chapter,"전체 단원",chapters.map(c=>[c.id,c.title]))+'<button class="btn small">적용</button></form><p class="meta">'+(review ? "연습문제 오답" : "연습문제")+" · "+(review ? fmt(list.length)+"문제" : "채점 "+fmt(count)+" / "+fmt(list.length)+" · 정답 "+fmt(right))+'<br>'+(storageAvailable ? "이 브라우저에 저장됩니다." : "현재 창에서만 기록됩니다.")+'</p></div>';
    if (!e) return head+'<p class="empty">이 범위에 '+(review ? "복습할 연습문제 오답이" : "연습문제가")+' 없습니다. '+textlink("practice",{},"전체 연습문제 풀기")+'</p>';
    return head+'<section class="quiz-reader" aria-label="연습 한 문제 풀기">'+meter(position,list.length)+questionCard({q:e.q,key:e.key,label:e.c.title+" · 연습 "+pad(e.i),chapter:e.c.id,keys:[e.q.answer]})+navigation(view,p,list.length,position)+'</section>';
  }
  function render(focus = false) {
    const {view,p} = locationState();
    main.dataset.view = view;
    for (const nav of document.querySelectorAll("[data-nav]")) {
      if (nav.dataset.nav === view) nav.setAttribute("aria-current","page");
      else nav.removeAttribute("aria-current");
    }
    document.title = labels[view]+" · "+courseTitle+" 필기 학습실";
    if (view === "book") main.innerHTML = book(p);
    else if (view === "archive") main.innerHTML = archiveView(p);
    else if (printing && view === "mock") main.innerHTML = mockView();
    else if (view === "practice" || view === "review") main.innerHTML = practiceView(p,view === "review");
    else main.innerHTML = home();
    if (view==="archive") hydratePaper();
    if (focus) {
      const target=p.has("page") && main.querySelector("[data-player-heading]");
      if (target) { target.focus({preventScroll:true}); target.scrollIntoView({block:"start"}); }
      else { window.scrollTo(0,0); main.focus({preventScroll:true}); }
    }
  }
  function refreshExercise(key) {
    const y = window.scrollY;
    const activeCard=main.querySelector("[data-card]");
    if (key.startsWith("paper:") && activeCard?.dataset.card===key && activeCard.querySelector("[data-local-pdf]")) {
      const [date,number]=activeCard.dataset.paperId.split(".");
      const item=byDate.get(date).find(q=>q.n===Number(number));
      const template=document.createElement("template");
      template.innerHTML=paperCard(item,dateLabel(date)+" 시행 · "+number+"번");
      const updated=template.content.querySelector("[data-card]");
      activeCard.querySelector(".options").replaceWith(updated.querySelector(".options"));
      activeCard.querySelector(".quiz-actions").replaceWith(updated.querySelector(".quiz-actions"));
      activeCard.querySelector(".quiz-result")?.remove();
      const result=updated.querySelector(".quiz-result");
      if (result) activeCard.append(result);
    } else render();
    window.scrollTo(0,y);
    const card = [...main.querySelectorAll("[data-card]")].find(el => el.dataset.card === key);
    const target = card?.querySelector(".quiz-result, input:not([disabled])") || main.querySelector(".coverage");
    if (target) {
      if (!target.matches("input")) target.setAttribute("tabindex","-1");
      target.focus({preventScroll:true});
    }
  }
  function record(key,choice) {
    const book = gradeBook(key);
    book[key] = choice;
    try { localStorage.setItem(book===saved ? storageKey : archiveStorageKey,JSON.stringify(book)); }
    catch { storageAvailable = false; }
  }
  main.addEventListener("submit",e => {
    if (e.target.matches("[data-page-jump]")) {
      e.preventDefault();
      const {view,p}=locationState();
      location.hash=href(view,{...Object.fromEntries(p),page:e.target.elements.page.value});
      return;
    }
    const form = e.target.closest("[data-filter]");
    if (!form) return;
    e.preventDefault();
    const params = Object.fromEntries(new FormData(form));
    if (params.year && params.date && !params.date.startsWith(params.year)) params.date = "";
    location.hash = href(form.dataset.filter,params);
  });
  main.addEventListener("change",async event => {
    const el = event.target;
    if (el.matches("[data-paper-file]")) {
      const files=Array.from(el.files || []);
      if (!files.length) return;
      const date=el.dataset.paperFile;
      const status=main.querySelector(".paper-status");
      if (status) status.textContent="시험지를 확인하고 있습니다.";
      el.disabled=true;
      let imported=0;
      let temporary=false;
      let error="";
      const batch=files.length>1;
      for (const file of files) {
        const stamp=file.name.match(/((?:19|20)\d{2})[년._\s-]*(\d{1,2})[월._\s-]*(\d{1,2})(?!\d)/);
        const fileDate=batch && stamp ? [stamp[1],stamp[2].padStart(2,"0"),stamp[3].padStart(2,"0")].join("-") : date;
        if (batch && (!stamp || !examByDate.has(fileDate) || /교사용|해설집/.test(file.name))) {
          error="파일명과 회차를 확인해 주세요."; continue;
        }
        try {
          const inFlight=[...loadingPapers].filter(([id])=>id.startsWith(fileDate+".")).map(([,task])=>task);
          await Promise.allSettled(inFlight);
          const info=await window.PaperReader.importFile(course,fileDate,file);
          papers.set(fileDate,info);
          for (const cache of [paperQuestions,paperErrors]) for (const k of cache.keys()) if(k.startsWith(fileDate+".")) cache.delete(k);
          temporary ||= info.persistent===false;
          imported++;
        } catch(err) {error=err?.message || "이 파일을 읽을 수 없습니다.";}
      }
      uploadMessage=(imported ? (batch ? imported+"개 시험지를" : "시험지를")+" 불러왔습니다. " : "")+(imported<files.length ? (batch ? (files.length-imported)+"개 파일 제외. " : "")+error : "")+(temporary ? " 이 창에서만 사용할 수 있습니다." : "");
      if (main.querySelector('[data-paper-id^="'+date+'."]')) render();
      return;
    } else if (el.matches("select") && el.form?.matches("[data-filter]")) {
      if (el.name === "year") {
        el.form.elements.date.value = "";
        if (!main.querySelector(".player-toolbar")) { location.hash=href("archive",{year:el.value}); return; }
      }
      el.form.requestSubmit();
    } else if (el.name === "mock-choice" && !test.submitted) {
      const e = testItems[test.position];
      test.answers[e.key] = Number(el.value);
      persistTest();
      render();
      main.querySelector('input[name="mock-choice"]:checked')?.focus({preventScroll:true});
    } else if (el.matches('input[name="player-answer"]')) {
      const card = el.closest("[data-card]");
      pending.set(card.dataset.card,Number(el.value));
      card.querySelector("[data-grade]").disabled = false;
    }
  });
  main.addEventListener("click",event => {
    const archiveButton = event.target.closest("[data-archive-review]");
    if (archiveButton) {
      const key = archiveButton.dataset.archiveReview;
      if (markedItems.has(key)) markedItems.delete(key);
      else markedItems.add(key);
      try { localStorage.setItem(archiveReviewKey,JSON.stringify([...markedItems])); } catch { storageAvailable = false; }
      if (locationState().p.get("why") === "marked") render();
      else {
        const marked = markedItems.has(key);
        archiveButton.setAttribute("aria-pressed",String(marked));
        archiveButton.textContent = marked ? "기출 오답노트에서 빼기" : "기출 오답노트에 담기";
      }
      return;
    }
    const jump = event.target.closest("[data-jump]");
    const testAction = event.target.closest("[data-test-action]")?.dataset.testAction;
    if (jump || testAction) {
      if (jump) {
        const index = Number(jump.dataset.jump);
        if (!Number.isInteger(index) || !testItems[index]) return;
        test.position = index;
      } else if (testAction === "submit" && !test.submitted && testItems.every(e=>test.answers[e.key] !== undefined)) {
        test.submitted = true;
        for (const e of testItems) saved[e.key] = test.answers[e.key];
        try { localStorage.setItem(storageKey,JSON.stringify(saved)); } catch { storageAvailable = false; }
        trying.clear();
        pending.clear();
        test.position = 0;
      } else if (testAction === "restart" && test.submitted) {
        test = {position:0,answers:{},submitted:false};
      }
      persistTest();
      render(true);
      return;
    }
    const grade = event.target.closest("[data-grade]");
    const retry = event.target.closest("[data-retry]");
    if (grade) {
      const key = grade.dataset.grade;
      if (!pending.has(key)) return;
      record(key,pending.get(key));
      trying.delete(key);
      pending.delete(key);
      refreshExercise(key);
    } else if (retry) {
      const key = retry.dataset.retry;
      trying.add(key);
      pending.delete(key);
      refreshExercise(key);
    }
  });
  document.querySelector(".skip").addEventListener("click",event => { event.preventDefault(); main.focus(); });
  window.addEventListener("hashchange",event => {
    uploadMessage="";
    const scope=url=>{const hash=new URL(url).hash; const [v,query]=hash.split("?"); const params=new URLSearchParams(query); params.delete("page"); return v+"?"+params;};
    if (scope(event.oldURL)!==scope(event.newURL)) reviewSnapshot=null;
    render(true);
  });
  render();
})();
