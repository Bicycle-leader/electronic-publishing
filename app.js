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
  const trying = new Set();
  const pending = new Map();
  let recovered = "";
  const esc = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt = n => Number(n).toLocaleString("ko-KR");
  const symbols = ["①","②","③","④"];
  const labels = {home:"학습 홈",book:"단원별 기본서",archive:"기출 아카이브",practice:"연습문제",review:"오답노트"};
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
  function itemView(item) {
    const e = examByDate.get(item.date);
    const chapter = chapterById.get(item.chapter);
    const where = e?.problemBase ? e.problemBase+item.n+"/" : null;
    const archiveKey = (item.sourceProvisional ? "CBT 임시 표시 " : "CBT 채점 번호 ")+symbols[item.sourceAnswer];
    const key = item.acceptedAnswers ? "인정 정답 "+item.acceptedAnswers.map(i=>symbols[i]).join("·")+" / "+archiveKey
      : item.answer === null ? "단일 정답 판단 보류 / "+archiveKey
      : item.sourceProvisional || item.answer !== item.sourceAnswer ? "개념상 정답 "+symbols[item.answer]+" / "+archiveKey : "정답 "+symbols[item.answer];
    const source = external(item.url || where || e?.quiz || e?.url,(item.url || where) ? "문제·보기 열기" : "회차 원문","textlink");
    const marked = markedItems.has(itemKey(item));
    const markButton = printing ? '<button type="button" class="btn small" data-archive-review="'+esc(itemKey(item))+'" aria-pressed="'+marked+'">'+(marked ? "기출 오답노트에서 빼기" : "기출 오답노트에 담기")+'</button>' : "";
    return '<article class="source-question"><div class="source-rail"><span>'+esc(dateLabel(item.date))+' · '+esc(item.n)+'번</span>'+source+'</div><details class="exam-detail"><summary><span class="qno">해설</span><strong>'+esc(item.topic || "기출 문항")+'</strong></summary><p class="meta">'+esc(chapter?.title || "단원 미분류")+' · '+esc(key)+'</p>'
      +(item.note ? '<p class="note">'+esc(item.note)+'</p>' : "")+reasonList(item)
      +(!fullWhy(item) ? '<p class="meta">보기별 해설 미수록</p>' : "")
      +'<div class="exam-links">'+(chapter ? textlink("book",{chapter:chapter.id},"관련 기본서") : "")+markButton+'</div></details></article>';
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
    const needsReview = item => item.answer === null || item.sourceProvisional || item.answer !== item.sourceAnswer || item.acceptedAnswers?.length > 1;
    const exams = archive.filter(e => !year || e.date.startsWith(year));
    const years = [...new Set([...archive.map(e => e.date.slice(0,4)),...unavailable.map(e => String(e.year))])].sort().reverse().map(v => [v,v+"년"]);
    const form = '<form class="filters" data-filter="archive">'
      +select("year","시행 연도",year,"전체 연도",years)
      +select("date","기출 회차",date,"전체 회차",exams.map(e => [e.date,dateLabel(e.date)]))
      +select("chapter","단원",chapter,"전체 단원",chapters.map(c => [c.id,c.title]))
      +select("why","해설 구분",scope,"전체 문항",[["notes","검토 메모가 있는 문항"],["issues",printing ? "답안 확인이 필요한 문항" : "복수 정답·판단 보류·답안 차이"],...(printing ? [["provisional","CBT가 임시 번호로 표시"],["held","단일 정답 판단 보류"],["marked","기출 오답노트에 담은 문항"]] : [])])
      +'<label class="search">출제 개념 검색<input type="search" name="q" value="'+esc(term)+'" placeholder="'+(printing ? "예: 유화, 스퀴지, 망점" : "예: 망점, 자간, EPUB")+'"></label><button class="btn primary small">찾기</button></form>';
    const showQuestions = Boolean(date || chapter || term || scope);
    const archiveDownload = printing ? '<p><a class="textlink" href="past-exam-commentary.pdf" download>기출 900문항 단원별 해설집 PDF 내려받기 ↓</a></p>' : "";
    const head = heading("archive","먼저 ‘문제·보기 열기’로 CBT 원문을 풀고, 돌아와 해설을 펼쳐 네 보기를 대조하세요.")+archiveDownload+form;
    if (!showQuestions) {
      const known = archive.every(e => Number.isInteger(e.count));
      const count = archive.reduce((total,e) => total+(e.count || 0),0);
      const coverage = '문제 공개 '+fmt(archive.length)+'회차'+(known ? ' · 원문 '+fmt(count)+'문항' : "")+' · 문항 색인 '+fmt(analysis.length)+'건 · 네 보기 해설 '+fmt(analysis.filter(fullWhy).length)+'건';
      const missing = unavailable.filter(e => !year || String(e.year) === year).map(e => '<p class="coverage">'+esc(e.year)+'년 '+esc(e.round)+'회는 CBT 게시판에 미복원으로 안내되어 있습니다. '+external(e.url,"게시글 확인","textlink")+'</p>').join("");
      const missingList = printing && missing ? '<details class="lab"><summary>게시판의 미복원 회차 확인</summary>'+missing+'</details>' : missing;
      const provisionalInfo = printing ? '<p class="coverage">CBT가 답안지를 구하지 못해 ①로 임시 표시한 '+analysis.filter(item=>item.sourceProvisional).length+'문항은 개념 풀이와 게시 번호를 구분해 표시합니다. '+textlink("archive",{why:"provisional"},"해당 문항 보기")+'</p>' : "";
      return head+'<p class="coverage">'+coverage+'</p>'+provisionalInfo+chapterSummary(analysis.filter(item=>!year || item.date.startsWith(year)),year)+'<div class="section-row"><h2>'+esc(year ? year+"년 기출" : "전체 기출 회차")+' <small>('+fmt(exams.length)+')</small></h2></div><div class="archive-grid">'+exams.map(examCard).join("")+'</div>'+missingList;
    }
    const filtered = (date ? byDate.get(date) || [] : chapter ? byChapter.get(chapter) || [] : analysis).filter(item =>
      (!year || item.date.startsWith(year)) && (!chapter || item.chapter === chapter) && (scope !== "notes" || item.note) && (scope !== "issues" || needsReview(item)) && (scope !== "provisional" || item.sourceProvisional) && (scope !== "held" || item.answer === null) && (scope !== "marked" || markedItems.has(itemKey(item)))
      && (!term || [item.topic,item.note,...(item.why || [])].some(v => String(v || "").toLowerCase().includes(term.toLowerCase()))));
    const e = examByDate.get(date);
    const perPage = 30;
    const pages = Math.max(1,Math.ceil(filtered.length/perPage));
    const page = Math.max(1,Math.min(pages,parseInt(p.get("page"),10) || 1));
    const start = (page-1)*perPage;
    const pageLink = n => href("archive",{...Object.fromEntries(p),page:n});
    const pager = pages > 1 ? '<nav class="actions" aria-label="결과 페이지">'+(page > 1 ? '<a class="btn small" href="'+esc(pageLink(page-1))+'">이전</a>' : "")+'<span>'+page+' / '+pages+'쪽</span>'+(page < pages ? '<a class="btn small" href="'+esc(pageLink(page+1))+'">다음</a>' : "")+'</nav>' : "";
    return head+'<div class="section-row"><h2>'+esc(e ? dateLabel(e.date)+" 시행" : "문항 검색 결과")+'</h2>'+textlink("archive",{},"회차 목록")+'</div>'
      +(e ? '<div class="exam-links">'+external(e.url,"CBT 원문 게시글")+external(e.quiz,"온라인 문제")+'</div>' : "")
      +'<p class="coverage">'+(e && Number.isInteger(e.count) ? '회차 전체 '+fmt(e.count)+'문항 · ' : "")+'현재 조건 '+fmt(filtered.length)+'건 · 네 보기 해설 '+fmt(filtered.filter(fullWhy).length)+'건</p>'
      +(filtered.length ? filtered.slice(start,start+perPage).map(itemView).join("") : '<p class="empty">현재 조건에 수록된 문항이 없습니다. 다른 단원이나 회차를 선택해 보세요.</p>')+pager;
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
  function practiceCard(e) {
    const {q,c,i,key} = e;
    const done = saved[key] !== undefined && !trying.has(key);
    const chosen = done ? saved[key] : pending.get(key);
    const options = q.choices.map((v,j) => {
      const status = done && j === q.answer ? " key" : done && j === chosen ? " miss" : "";
      return '<label class="choice'+(done ? " solved" : "")+status+'"><input type="radio" name="'+esc(key)+'" value="'+j+'" '+(chosen === j ? "checked " : "")+(done ? "disabled " : "")+'><span><span class="num">'+symbols[j]+'</span> '+esc(v)+'</span>'+(done ? choiceState(j,q.answer,chosen) : "")+'</label>';
    }).join("");
    const correct = chosen === q.answer;
    const result = done ? '<div class="quiz-result'+(correct ? "" : " wrong")+'" role="status"><strong>'+(correct ? "정답입니다." : "다시 살펴보세요.")+' 정답은 '+symbols[q.answer]+'입니다.</strong>'+reasonList(q)+'</div>' : "";
    return '<article class="practice-card" data-card="'+esc(key)+'"><div class="kicker">'+esc(c.title)+' · 연습 '+pad(i)+'</div><h3 id="stem-'+esc(key)+'">'+esc(q.stem)+'</h3><fieldset class="options" aria-labelledby="stem-'+esc(key)+'">'+options+'</fieldset>'+result
      +'<div class="quiz-actions">'+(done ? '<button class="btn small" data-retry="'+esc(key)+'">다시 풀기</button>' : '<button class="btn primary small" data-grade="'+esc(key)+'" '+(chosen === undefined ? "disabled" : "")+'>정답 확인</button>')+textlink("book",{chapter:c.id},"개념 다시 읽기")+'</div></article>';
  }
  function practiceView(p,review) {
    const chapter = p.get("chapter") || "";
    const all = review ? exercises.filter(isWrong) : exercises;
    const list = all.filter(e => !chapter || e.c.id === chapter);
    const selected = list.filter(e => saved[e.key] !== undefined).length;
    const correct = list.filter(e => saved[e.key] === e.q.answer).length;
    const reviewed = review && exerciseByKey.get(recovered);
    const recoveredCard = reviewed && (!chapter || reviewed.c.id === chapter) ? '<div class="section-row"><h2>방금 맞힌 문제</h2></div>'+practiceCard(reviewed) : "";
    const view = review ? "review" : "practice";
    const hint = review ? "틀렸던 연습문제를 다시 풀어 보세요. 다시 맞힌 문제는 오답노트에서 빠집니다." : "직접 만든 실전형 문제입니다. 답을 고르고 정답 확인을 누르면 네 보기의 풀이가 열립니다.";
    const archived = printing && review ? '<div class="coverage">기출 해설에서 직접 담은 문제 '+markedItems.size+'개 · '+textlink("archive",{why:"marked"},"기출 오답노트 열기")+'</div>' : "";
    return heading(view,hint)+archived+'<form class="filters" data-filter="'+view+'">'+select("chapter","단원",chapter,"전체 단원",chapters.map(c => [c.id,c.title]))+'<button class="btn small">적용</button></form>'
      +'<div class="section-row"><h2>'+esc(chapterById.get(chapter)?.title || (review ? "복습할 문제" : "전체 연습문제"))+' <small>('+fmt(list.length)+')</small></h2></div>'
      +'<div class="coverage">'+(review ? "학습 중 틀린 문제 "+fmt(all.length)+"개" : "푼 문제 "+fmt(selected)+" / "+fmt(list.length)+" · 정답 "+fmt(correct)+"개")+' · '+(storageAvailable ? "이 브라우저에 기록" : "현재 창에서만 기록")+'</div>'
      +(list.length ? list.map(practiceCard).join("") : '<div class="empty">'+(review ? '이 범위에는 복습할 오답이 없습니다.' : '이 단원에는 수록된 연습문제가 없습니다.')+' <a class="textlink" href="#practice">전체 연습문제 열기 '+arrow+'</a></div>')+recoveredCard;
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
    if (focus) {
      window.scrollTo(0,0);
      main.focus({preventScroll:true});
    }
  }
  function refreshExercise(key) {
    const y = window.scrollY;
    render();
    window.scrollTo(0,y);
    const card = [...main.querySelectorAll("[data-card]")].find(el => el.dataset.card === key);
    const target = card?.querySelector(".quiz-result, input:not([disabled])") || main.querySelector(".coverage");
    if (target) {
      if (!target.matches("input")) target.setAttribute("tabindex","-1");
      target.focus({preventScroll:true});
    }
  }
  function record(key,choice) {
    saved[key] = choice;
    try { localStorage.setItem(storageKey,JSON.stringify(saved)); }
    catch { storageAvailable = false; }
  }
  main.addEventListener("submit",e => {
    const form = e.target.closest("[data-filter]");
    if (!form) return;
    e.preventDefault();
    const params = Object.fromEntries(new FormData(form));
    if (params.year && params.date && !params.date.startsWith(params.year)) params.date = "";
    location.hash = href(form.dataset.filter,params);
  });
  main.addEventListener("change",event => {
    const el = event.target;
    if (el.matches("select")) {
      if (el.name === "year") el.form.elements.date.value = "";
      el.form.requestSubmit();
    } else if (el.name === "mock-choice" && !test.submitted) {
      const e = testItems[test.position];
      test.answers[e.key] = Number(el.value);
      persistTest();
      render();
      main.querySelector('input[name="mock-choice"]:checked')?.focus({preventScroll:true});
    } else if (el.matches('input[type="radio"]')) {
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
      recovered = locationState().view === "review" && !isWrong(exerciseByKey.get(key)) ? key : "";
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
  window.addEventListener("hashchange",() => { recovered = ""; render(true); });
  render();
})();
