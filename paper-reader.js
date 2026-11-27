"use strict";

window.PaperReader = (() => {
  const courses = {ep: "전자출판기능사", press: "인쇄기능사"};
  const libraryUrl = new URL("vendor/pdfjs/pdf.min.mjs", document.currentScript.src).href;
  const cache = new Map();
  const pages = new Map();
  let connection;

  function paperKey(course, date) {
    if (!Object.hasOwn(courses, course) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error("종목과 시행일을 먼저 선택해 주세요.");
    }
    return course + "/" + date;
  }

  function database() {
    if (!connection) {
      connection = new Promise((resolve, reject) => {
        const request = indexedDB.open("panmyeon-personal-papers", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("papers");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }
    return connection;
  }

  async function read(course, date) {
    const key = paperKey(course, date);
    if (cache.has(key)) return cache.get(key);
    try {
      const db = await database();
      const record = await new Promise((resolve, reject) => {
        const request = db.transaction("papers").objectStore("papers").get(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      if (record) cache.set(key, record);
      return record || null;
    } catch {
      return null;
    }
  }

  function meta(record) {
    return record ? {kind: record.kind, name: record.name, count: record.count,
      provider: record.provider || null, persistent: record.persistent !== false} : null;
  }

  function verifyIdentity(label, course, date) {
    const foundCourse = Object.values(courses).find(name => label.includes(name));
    const match = label.match(/((?:19|20)\d\d)\s*(?:년\s*|[-._ ]\s*)?(\d{1,2})\s*(?:월\s*|[-._ ]\s*)?(\d{1,2})(?!\d)/);
    const foundDate = match && Number(match[2]) > 0 && Number(match[2]) <= 12 && Number(match[3]) > 0 && Number(match[3]) <= 31
      ? [match[1], match[2].padStart(2, "0"), match[3].padStart(2, "0")].join("-") : null;
    if (foundCourse && foundCourse !== courses[course]) {
      throw new Error("선택한 종목과 파일의 종목이 다릅니다. " + foundCourse + " 학습실을 열어 주세요.");
    }
    if (foundDate && foundDate !== date) {
      throw new Error("파일 시행일은 " + foundDate + "입니다. 해당 회차에서 불러와 주세요.");
    }
    return Boolean(foundCourse && foundDate);
  }

  function validateQuestions(questions) {
    if (!Array.isArray(questions) || !questions.length || questions.length > 60) {
      throw new Error("1~60번 사이의 문항이 들어 있는 파일을 선택해 주세요.");
    }
    const numbers = new Set();
    for (const q of questions) {
      if (!q || !Number.isInteger(q.n) || q.n < 1 || q.n > 60 || numbers.has(q.n) ||
          typeof q.stem !== "string" || !q.stem.trim() || !Array.isArray(q.choices) ||
          q.choices.length !== 4 || q.choices.some(c => typeof c !== "string" || !c.trim())) {
        throw new Error("각 문항에는 고유한 번호, 질문, 네 개의 보기가 필요합니다.");
      }
      numbers.add(q.n);
    }
  }

  function readJson(content, course, date) {
    let value;
    try { value = JSON.parse(content); }
    catch { throw new Error("JSON 형식을 읽을 수 없습니다. 괄호와 따옴표를 확인해 주세요."); }
    if (!value || value.date !== date) throw new Error("JSON의 date와 선택한 회차의 시행일이 일치해야 합니다.");
    const aliases = {publishing: "ep", printing: "press", 전자출판기능사: "ep", 인쇄기능사: "press"};
    if (value.course && (aliases[value.course] || value.course) !== course) {
      throw new Error("JSON의 course와 선택한 종목이 다릅니다.");
    }
    validateQuestions(value.questions);
    return value.questions.map(({n, stem, choices}) => ({
      n, stem: stem.trim(), choices: choices.map(c => c.trim()), images: [], missingImages: false
    }));
  }

  function fieldText(node) {
    if (!node) return "";
    if (node.nodeType === Node.TEXT_NODE) return node.nodeValue;
    if (node.nodeType !== Node.ELEMENT_NODE || /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|IMG|INPUT|BUTTON|IFRAME|OBJECT)$/.test(node.tagName)) return "";
    if (node.tagName === "BR") return "\n";
    const value = Array.from(node.childNodes, fieldText).join("");
    return /^(DIV|P|TR)$/.test(node.tagName) ? "\n" + value + "\n" : value;
  }

  function cleanText(node) {
    return fieldText(node).replace(/[^\S\n]+/g, " ").replace(/ *\n+ */g, "\n").trim();
  }

  function collectImages(root, q, choice) {
    const images = root.matches("img") ? [root] : root.querySelectorAll("img");
    for (const image of images) {
      const src = (image.getAttribute("src") || "").trim();
      if (/^data:image\/(?:png|gif|jpeg|webp);base64,[a-z0-9+/=\s]+$/i.test(src)) {
        const item = {src, alt: image.getAttribute("alt") || (choice === undefined ? "문제 도판" : (choice + 1) + "번 보기 그림")};
        if (choice !== undefined) item.choice = choice;
        q.images.push(item);
      } else {
        q.missingImages = true;
      }
    }
    return images.length > 0;
  }

  function readHtml(content, course, date) {
    // A template keeps even remote image and frame URLs inert. Imported DOM never enters the page.
    const template = document.createElement("template");
    template.innerHTML = content;
    const doc = template.content;
    const label = [doc.querySelector("title"), doc.querySelector("h1")].map(cleanText).join(" ");
    if (!verifyIdentity(label, course, date)) {
      throw new Error("종목과 시행일이 있는 CBT 회차 문제 페이지를 HTML로 저장해 주세요.");
    }
    const questions = Array.from(doc.querySelectorAll(".grid-box"), box => {
      const main = box.querySelector("table")?.rows[0]?.cells[0];
      const tables = main ? Array.from(main.children).filter(child => child.tagName === "TABLE") : [];
      const stem = tables[0]?.rows[0]?.cells;
      const q = {n: Number(cleanText(stem?.[0]).replace(/\.$/, "")), stem: cleanText(stem?.[1]),
        choices: [], images: [], missingImages: false};
      // CBT sometimes appends grading and correction notices directly to the prompt.
      q.stem = q.stem.replace(/\s*[（(](?:문제\s*오류|오류\s*신고|관련\s*규정\s*개정전|정답지를?\s*찾지|임시\s*(?:정답|답안))[^）)]*(?:[）)]|$)/g, "").trim();
      if (stem?.[1]) collectImages(stem[1], q);
      for (let el = tables[0]?.nextElementSibling; el && el !== tables[1]; el = el.nextElementSibling) {
        collectImages(el, q);
      }
      for (let i = 0; i < 4; i++) {
        const cells = tables[i + 1]?.rows[0]?.cells;
        if (!cells?.[1] || cleanText(cells[0]) !== (i + 1) + ".") break;
        const containsImage = collectImages(cells[1], q, i);
        q.choices.push(cleanText(cells[1]) || (containsImage ? "그림 보기" : ""));
      }
      return q;
    });
    validateQuestions(questions);
    return questions;
  }

  async function importFile(course, date, file) {
    const key = paperKey(course, date);
    if (!(file instanceof Blob) || !file.size || file.size > 64 * 1024 * 1024) {
      throw new Error("64MB 이하의 시험지 파일을 선택해 주세요.");
    }
    const name = String(file.name || "시험지");
    verifyIdentity(name, course, date);
    const record = {name, persistent: true};
    if (/\.pdf$/i.test(name)) {
      const header = await file.slice(0, 1024).text();
      if (!header.includes("%PDF-")) throw new Error("올바른 PDF 시험지 파일을 선택해 주세요.");
      Object.assign(record, {kind: "pdf", count: null, file: file.slice(0, file.size, "application/pdf")});
      let info;
      try { info = await openPdf(record.file, record.file, null); }
      catch (error) {
        if (error?.name === "InvalidPDFException") throw new Error("PDF 내용을 읽을 수 없습니다. 파일이 정상적으로 열리는지 확인해 주세요.");
      }
      if (info?.header) {
        verifyIdentity(info.header, course, date);
        if (/건시스템|gunsys\.com|도타비/i.test(info.header)) record.provider = "gunsys";
      }
    } else {
      let questions;
      if (/\.json$/i.test(name)) questions = readJson(await file.text(), course, date);
      else if (/\.html?$/i.test(name)) {
        const buffer = await file.arrayBuffer();
        const header = new TextDecoder().decode(buffer.slice(0, 8192));
        const charset = /charset\s*=\s*["']?\s*(?:euc-?kr|ks_c_5601-1987|windows-949|cp949)/i.test(header) ? "euc-kr" : "utf-8";
        questions = readHtml(new TextDecoder(charset).decode(buffer), course, date);
      } else {
        throw new Error("회차 HTML, JSON 또는 PDF 파일을 선택해 주세요.");
      }
      Object.assign(record, {kind: "questions", count: questions.length, questions});
    }
    try {
      const db = await database();
      await new Promise((resolve, reject) => {
        const tx = db.transaction("papers", "readwrite");
        tx.oncomplete = resolve;
        tx.onabort = tx.onerror = () => reject(tx.error);
        tx.objectStore("papers").put(record, key);
      });
    } catch {
      record.persistent = false;
    }
    cache.set(key, record);
    pages.delete(key);
    return meta(record);
  }

  function button(label, action) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = "btn small";
    element.textContent = label;
    element.addEventListener("click", action);
    return element;
  }

  function setVisible(element, visible) {
    element.hidden = !visible;
    element.style.display = visible ? "" : "none";
  }

  function answerGridTop(lines) {
    const rows = new Map();
    for (const line of lines) {
      if (!/^\s*\d+(?:\s+\d+)*\s*$/.test(line.text)) continue;
      const y = Math.round(line.y / 2);
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push(line);
    }
    for (const row of rows.values()) {
      row.sort((a, b) => a.x - b.x);
      const labels = row.map(l => l.text.trim()).join(" ").replace(/\s+/g, " ");
      if (/(?:^| )1 2 3 4 5 6(?: |$)/.test(labels)) {
        return Math.min(...row.map(l => l.y - 2 * l.h - 2));
      }
    }
    return Infinity;
  }

  async function questionPositions(pdf) {
    const locations = new Map();
    if (pdf.numPages > 65) return locations;
    const candidates = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const view = page.getViewport({scale: 1});
      const content = await page.getTextContent();
      const lines = content.items.filter(item => item.str?.trim()).map(item => {
        const [x, y] = view.convertToViewportPoint(item.transform[4], item.transform[5]);
        return {text: item.str, x, y, h: Math.max(4, item.height || 0)};
      });
      for (const line of lines) {
        const match = line.text.trim().match(/^(\d{1,2})[.．](?!\d)/);
        if (!match || Number(match[1]) < 1 || Number(match[1]) > 60) continue;
        const side = line.x / view.width;
        if (!(side < 0.20 || (side > 0.43 && side < 0.66))) continue;
        candidates.push({...line, n: Number(match[1]), page: number, col: side > 0.43 ? 1 : 0,
          width: view.width, height: view.height, lines});
      }
    }
    // Pick the common left edge of the actual question labels within each column.
    const margins = [0, 1].map(col => {
      const list = candidates.filter(a => a.col === col);
      let edge = null, best = 0;
      for (const a of list) {
        const count = new Set(list.filter(b => Math.abs(a.x - b.x) < 5).map(b => b.n)).size;
        if (count > best) { best = count; edge = a.x; }
      }
      return edge;
    });
    const ordered = candidates.filter(a => Math.abs(a.x - margins[a.col]) < 6)
      .sort((a, b) => a.page - b.page || a.col - b.col || a.y - b.y);
    // A partial or ambiguous index must not associate someone else's question with an answer.
    if (ordered.length !== 60 || ordered.some((a, i) => a.n !== i + 1)) return locations;
    for (let i = 0; i < ordered.length; i++) {
      const a = ordered[i], next = ordered[i + 1];
      const sameColumn = next && a.page === next.page && a.col === next.col;
      const gutter = margins[1] === null ? a.width : margins[1] - 4;
      const x1 = Math.max(0, a.x - 5);
      const x2 = a.col === 0 ? gutter : a.width;
      const top = Math.max(0, a.y - a.h * 1.25 - 1);
      let bottom = sameColumn ? next.y - next.h * 1.25 - 1 : a.height - 7;
      const lines = a.lines.filter(l => l.x >= x1 && l.x < x2 && l.y >= a.y - 1 && l.y < bottom);
      if (!sameColumn) {
        const footer = lines.find(l => /^\s*(?:-\s*\d+\s*-|최강\s*자격증|전자문제집\s*CBT|정답표|정답\s*및\s*해설)/.test(l.text));
        if (footer) bottom = Math.min(bottom, footer.y - footer.h * 1.25 - 1);
        if (!next) bottom = Math.min(bottom, answerGridTop(lines));
      }
      // If an item may continue on another page or column, start at its page in full-page mode.
      const complete = sameColumn || /[④❹]|(?:^|\s)라[.)]/.test(lines.map(l => l.text).join(" "));
      const text = lines.filter(l => l.y < bottom).map(l => l.text).join(" ").replace(/\s+/g, " ").trim();
      locations.set(a.n, {page: a.page, text, openEnd: !sameColumn, rect: complete && bottom > a.y + a.h
        ? {x: x1, y: top, w: x2 - x1, h: bottom - top} : null});
    }
    return locations;
  }

  let activeDocument;
  function openPdf(identity, file, source) {
    if (activeDocument?.identity === identity) return activeDocument.pending;
    const previous = activeDocument;
    const pending = (async () => {
      const pdfjs = await import(libraryUrl);
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdf.worker.min.mjs", libraryUrl).href;
      let bytes;
      if (file) bytes = await file.arrayBuffer();
      else {
        const response = await fetch(source, {cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(20000)});
        if (!response.ok || Number(response.headers.get("content-length")) > 64 * 1024 * 1024) {
          throw new Error("원본 PDF를 읽을 수 없습니다.");
        }
        bytes = await response.arrayBuffer();
      }
      const pdf = await pdfjs.getDocument({data: new Uint8Array(bytes), isEvalSupported: false, useWasm: false}).promise;
      let locations, header = "";
      try {
        const first = await pdf.getPage(1);
        const firstText = await first.getTextContent();
        header = firstText.items.map(item => item.str || "").join(" ").slice(0, 260);
      } catch { /* A scanned paper has no readable text layer. */ }
      try { locations = await questionPositions(pdf); } catch { locations = new Map(); }
      return {pdf, locations, header};
    })();
    activeDocument = {identity, pending};
    previous?.pending.then(({pdf}) => pdf.destroy()).catch(() => {});
    pending.catch(() => { if (activeDocument?.pending === pending) activeDocument = null; });
    return pending;
  }

  function trimBottom(canvas) {
    const ctx = canvas.getContext("2d");
    const width = canvas.width, height = canvas.height;
    const pixels = ctx.getImageData(0, 0, width, height).data;
    let end = height;
    while (end > 1) {
      const start = (end - 1) * width * 4;
      let ink = false;
      for (let offset = start; offset < start + width * 4; offset += 4) {
        if (pixels[offset] < 230 || pixels[offset + 1] < 230 || pixels[offset + 2] < 230) { ink = true; break; }
      }
      if (ink) break;
      end--;
    }
    const cut = Math.min(height, end + 10);
    if (cut < height - 15) {
      const content = ctx.getImageData(0, 0, width, cut);
      canvas.height = cut;
      ctx.putImageData(content, 0, 0);
    }
  }

  async function showPdf(container, course, date, n, record, source) {
    const key = paperKey(course, date) + (source || "/local");
    const viewer = document.createElement("section");
    viewer.className = "paper-viewer";
    container.replaceChildren(viewer);
    const status = document.createElement("p");
    status.className = "meta";
    status.setAttribute("role", "status");
    status.textContent = "시험지에서 문항을 찾는 중입니다.";
    viewer.append(status);
    const controls = document.createElement("div");
    controls.className = "actions";
    const pageInput = document.createElement("input");
    pageInput.type = "number";
    pageInput.min = "1";
    pageInput.style.width = "5em";
    pageInput.setAttribute("aria-label", "시험지 PDF 페이지");
    const display = document.createElement("div");
    const url = source || URL.createObjectURL(record.file);
    const native = document.createElement("a");
    native.textContent = source ? "원본 PDF 크게 보기" : "PDF 크게 보기";
    native.target = "_blank";
    native.rel = "noopener noreferrer";
    let documentInfo, location, sequence = 0;
    let cropped = false;
    function showNative(page) {
      const iframe = document.createElement("iframe");
      iframe.title = courses[course] + " " + date + " 시험지";
      iframe.style.cssText = "width:100%;height:clamp(320px,55vh,700px);border:0";
      iframe.src = url + "#page=" + page;
      display.replaceChildren(iframe);
    }
    async function go(value, crop = false) {
      const version = ++sequence;
      const page = Math.min(documentInfo?.pdf.numPages || 999, Math.max(1, Math.trunc(Number(value)) || 1));
      pages.set(key, page);
      pageInput.value = String(page);
      prev.disabled = page === 1;
      next.disabled = page === documentInfo?.pdf.numPages;
      native.href = url + "#page=" + page;
      cropped = Boolean(crop && location?.rect);
      toggle.textContent = cropped ? "전체 쪽 보기" : "이 문항만 보기";
      setVisible(toggle, Boolean(location?.rect));
      const marked = /교사용|해설집|해설용/.test(record?.name || "") ? " · 정답 표시가 있는 파일" : "";
      status.textContent = (cropped ? n + "번 문항 · " : "시험지 전체 쪽 · ") + page + "쪽"
        + (documentInfo ? " / " + documentInfo.pdf.numPages + "쪽" : "") + marked;
      if (!documentInfo) { showNative(page); return true; }
      try {
        const pdfPage = await documentInfo.pdf.getPage(page);
        const view = pdfPage.getViewport({scale: 1});
        const rect = cropped ? location.rect : {x: 0, y: 0, w: view.width, h: view.height};
        const cssWidth = Math.min(960, container.clientWidth || 680);
        const scale = Math.min(4, Math.max(1, cssWidth * Math.min(devicePixelRatio || 1, 2) / rect.w));
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(rect.w * scale);
        canvas.height = Math.ceil(rect.h * scale);
        canvas.style.cssText = "display:block;width:100%;height:auto;max-width:960px;background:#fff;margin:0 auto";
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", cropped ? (location.text || n + "번 문제와 네 보기") : "시험지 " + page + "쪽");
        await pdfPage.render({canvas, viewport: pdfPage.getViewport({scale}),
          transform: [1, 0, 0, 1, -rect.x * scale, -rect.y * scale]}).promise;
        if (version === sequence && viewer.isConnected) {
          if (cropped && location.openEnd) trimBottom(canvas);
          display.replaceChildren(canvas);
          return true;
        }
      } catch {
        if (version !== sequence || !viewer.isConnected) return;
        if (source) {
          status.textContent = "원본 PDF의 문항을 표시할 수 없습니다. 가지고 있는 원문 파일을 불러오거나 기출 응용 문제를 풀어 주세요.";
          display.replaceChildren();
          setVisible(controls, false);
          return false;
        }
        status.textContent = "시험지 " + page + "쪽 · 브라우저 PDF 뷰어" + marked;
        setVisible(toggle, false);
        showNative(page);
        return true;
      }
      return false;
    }
    const prev = button("이전 쪽", () => go(pages.get(key) - 1));
    const next = button("다음 쪽", () => go(pages.get(key) + 1));
    const toggle = button("이 문항만 보기", () => go(location.page, !cropped));
    pageInput.addEventListener("change", () => go(pageInput.value));
    controls.append(toggle, prev, pageInput, next, native);
    native.href = url;
    setVisible(toggle, false);
    setVisible(controls, false);
    viewer.append(controls, display);
    const observer = new MutationObserver(() => {
      if (!viewer.isConnected) {
        if (!source) URL.revokeObjectURL(url);
        observer.disconnect();
      }
    });
    observer.observe(document.body, {childList: true, subtree: true});
    try { documentInfo = await openPdf(record?.file || url, record?.file, source); }
    catch { /* The browser's own PDF viewer also supports files opened from disk. */ }
    if (!viewer.isConnected) return false;
    if (source && !documentInfo?.locations.has(n)) {
      status.textContent = "원본 PDF에서 이 문항을 확인할 수 없습니다. 가지고 있는 원문 파일을 불러오거나 기출 응용 문제를 풀어 주세요.";
      return false;
    }
    setVisible(controls, true);
    if (documentInfo) pageInput.max = String(documentInfo.pdf.numPages);
    location = documentInfo?.locations.get(n);
    return go(location?.page || pages.get(key) || (source && /-m\.pdf$/i.test(source) ? 2 : 1), true);
  }

  async function mountPdf(container, course, date, n) {
    const record = await read(course, date);
    return record?.file ? showPdf(container, course, date, n, record, null) : false;
  }

  function mountRemotePdf(container, course, date, n, source) {
    const url = new URL(source);
    if (url.origin !== "https://www.gunsys.com" || !/^\/backup\/ans_pilgi\/[a-z0-9_/-]+\.pdf$/i.test(url.pathname)) {
      throw new Error("원본 PDF 주소를 확인해 주세요.");
    }
    return showPdf(container, course, date, n, null, url.href);
  }

  return {
    load: async (course, date) => meta(await read(course, date)),
    async question(course, date, n) {
      const record = await read(course, date);
      return record?.questions?.find(q => q.n === n) || null;
    },
    importFile, mountPdf, mountRemotePdf
  };
})();
