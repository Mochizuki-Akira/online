// ===============================================================
// common/script.js — teacher auth, print button, global nav buttons
// ===============================================================

(function(){
  const TEACHER_HASH = "748af7710781fcc365ace7e0ae5a9c15f030c83a3e42308982ae970c24e97f1b";
  // Keep the password flow in place, but allow the whole site to bypass it for now.
  // Set this back to false later to restore password protection everywhere.
  const PASSWORD_BYPASS_ALL = true;

  // ------------------------------
  // modal HTML（你的原始代码保持不变）
  // ------------------------------
  const modalHTML = `
  <div id="pwd-modal" class="modal-backdrop" style="position:fixed;inset:0;background:rgba(0,0,0,.4);display:none;align-items:center;justify-content:center;z-index:10000">
    <div class="modal" role="dialog" aria-modal="true" style="background:#fff;padding:24px 28px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:320px;width:100%;">
      <h3 style="margin:0 0 10px;font-size:18px;">教師モードへ切り替え</h3>
      <label>请输入教师密码：</label>
      <input id="pwd-input" type="password" autocomplete="off" style="width:100%;padding:8px 10px;border:1px solid #ccc;border-radius:6px;font-size:15px;margin-top:6px;" />
      <div class="modal-buttons" style="margin-top:16px;text-align:right;">
        <button class="cancel" style="margin-left:8px;padding:6px 12px;border-radius:8px;border:1px solid #ccc;cursor:pointer;font-size:14px;background:#e2e8f0;">取消</button>
        <button class="ok" style="margin-left:8px;padding:6px 12px;border-radius:8px;border:1px solid #ccc;cursor:pointer;font-size:14px;background:#2563eb;color:#fff;border:none;">确定</button>
      </div>
    </div>
  </div>`;

  function ensureModal(){
    if(document.getElementById('pwd-modal')) return;
    const div=document.createElement('div');
    div.innerHTML=modalHTML.trim();
    document.body.appendChild(div.firstChild);
  }

  async function sha256Hex(s){
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
  }

  const authed = () => localStorage.getItem('teacher_auth')==='ok';
  const setAuthed = ok => ok ? localStorage.setItem('teacher_auth','ok') : localStorage.removeItem('teacher_auth');
  const isPasswordBypassed = () => PASSWORD_BYPASS_ALL;

  function isOnlineChemistryChapterPage(){
    return isChemistryChapterPage();
  }

  function getCourseHomeUrl(){
    return new URL("../../../index.html", window.location.href).href;
  }

  function getOnlineChapterKey(){
    const match = window.location.pathname.match(/\/(ch\d{2})\//);
    return match ? match[1] : null;
  }

  function getTeacherModeUnlockTime(){
    const chapterKey = getOnlineChapterKey();
    const unlockMap = {
      ch01: "2026-04-09T17:30:00+09:00",
      ch02: "2026-04-16T17:30:00+09:00",
      ch03: "2026-04-16T17:30:00+09:00",
      ch04: "2026-04-23T17:30:00+09:00",
      ch05: "2026-05-14T17:30:00+09:00",
      ch06: "2026-05-21T17:30:00+09:00",
      ch07: "2026-06-04T17:30:00+09:00",
      ch08: "2026-06-11T17:30:00+09:00",
      ch09: "2026-06-18T17:30:00+09:00"
    };
    return chapterKey && unlockMap[chapterKey] ? new Date(unlockMap[chapterKey]) : null;
  }

  function isTeacherModeUnlocked(){
    if(!isOnlineChemistryChapterPage()) return true;
    const unlockTime = getTeacherModeUnlockTime();
    if(!unlockTime) return true;
    return Date.now() >= unlockTime.getTime();
  }

  function applyTeacherToggleAvailability(){
    const toggleBtn = document.getElementById('btn-teacher');
    if(!toggleBtn || !isOnlineChemistryChapterPage()) return;

    if(isTeacherModeUnlocked()){
      toggleBtn.disabled = false;
      toggleBtn.style.opacity = '';
      toggleBtn.style.cursor = '';
      toggleBtn.removeAttribute('title');
      return;
    }

    toggleBtn.style.opacity = '0.45';
    toggleBtn.style.cursor = 'pointer';
    toggleBtn.title = '课后会整理并上传完整版内容';
  }

  function renderCourseWatermark(){
    if (!isOnlineChemistryChapterPage() &&
        !/\/math\/(science|arts)\/ch\d{2}\//.test(location.pathname)) return;
    if (document.querySelector('.online-watermark-layer')) return;
    const style = document.createElement('style');
    style.textContent = `
      body > .online-watermark-layer {
        position: fixed; inset: 0; z-index: 999;
        display: grid; grid-template-columns: repeat(3, 1fr);
        grid-template-rows: repeat(5, 1fr); place-items: center;
        pointer-events: none; user-select: none; overflow: hidden;
        color: rgba(54,92,131,.105); font: bold 21px Arial, sans-serif;
        letter-spacing: 2px;
      }
      .online-watermark-layer > span { transform: rotate(-24deg); }
      @media screen and (max-width: 650px) {
        body > .online-watermark-layer { grid-template-columns: repeat(2,1fr); font-size: 16px; }
        .online-watermark-layer > span:nth-child(n+11) { display: none; }
      }
      @media print {
        body > .online-watermark-layer {
          display: grid !important; position: fixed !important;
          print-color-adjust: exact; -webkit-print-color-adjust: exact;
          font-size: 16pt;
        }
      }`;
    document.head.appendChild(style);
    const layer = document.createElement('div');
    layer.className = 'online-watermark-layer';
    layer.setAttribute('aria-hidden','true');
    for(let i = 0; i < 15; i++){
      const item = document.createElement('span');
      item.textContent = 'WANG';
      layer.appendChild(item);
    }
    document.body.appendChild(layer);
  }

  function setView(mode){
    const isTeacher = (mode === 'teacher');
    const body = document.body;
    body.classList.toggle('teacher', isTeacher);
    body.classList.toggle('teacher-mode', isTeacher);
    body.classList.toggle('student', !isTeacher);
    // 显式控制 teacher-only / student-only，防止各章样式不一致
    document.querySelectorAll('.teacher-only').forEach(e=>{
      e.style.display = isTeacher ? '' : 'none';
      e.hidden = !isTeacher;
    });
    document.querySelectorAll('.student-only').forEach(e=>{
      e.style.display = isTeacher ? 'none' : '';
      e.hidden = isTeacher;
    });
    const toggleBtn = document.getElementById('btn-teacher');
    if(toggleBtn){
      toggleBtn.setAttribute('aria-pressed', isTeacher ? 'true' : 'false');
    }
  }

  function bindButtons(){
    const t=document.getElementById('btn-teacher');
    const p=document.getElementById('btn-print');
    if(t) t.addEventListener('click', handleToggleClick);
    if(p) p.addEventListener('click', handlePrintClick);
  }

  function handlePrintClick(e){
    if(e){
      e.preventDefault();
      e.stopPropagation();
    }
    const body = document.body;
    const isTeacher = body.classList.contains('teacher-mode') || body.classList.contains('teacher');
    body.classList.toggle('print-teacher', isTeacher);
    body.classList.toggle('print-student', !isTeacher);

    requestAnimationFrame(function(){
      window.print();
      setTimeout(function(){
        body.classList.remove('print-teacher','print-student');
      }, 1200);
    });
  }

  function handleToggleClick(){
    if(!isTeacherModeUnlocked()){
      alert('课后会整理并上传完整版内容。');
      return;
    }
    if(isPasswordBypassed() || authed()){
      const isTeacher = document.body.classList.contains('teacher-mode') || document.body.classList.contains('teacher');
      setView(isTeacher ? 'student' : 'teacher');
      return;
    }
    openAuthModal();
  }

  function openAuthModal(){
    ensureModal();
    const modal=document.getElementById('pwd-modal');
    const input=modal.querySelector('#pwd-input');
    const okBtn=modal.querySelector('.ok');
    const cancelBtn=modal.querySelector('.cancel');
    modal.style.display='flex';
    input.value=''; input.focus();
    const close=()=>modal.style.display='none';

    async function verify(){
      const val=input.value.trim();
      try{
        const hex = await sha256Hex(val);
        if(hex===TEACHER_HASH){ setAuthed(true); setView('teacher'); close(); return; }
      }catch(e){}
      alert('密码不正确');
      setAuthed(false); setView('student'); close();
    }
    okBtn.onclick=verify;
    cancelBtn.onclick=()=>{ setAuthed(false); setView('student'); close(); };
    input.onkeydown=(e)=>{ if(e.key==='Enter')verify(); if(e.key==='Escape')close(); };
  }

  function injectGlobalNavButtons(){
    // 如果之前有固定悬浮按钮，先移除，改为放入页眉
    const oldBox = document.getElementById("global-nav-buttons");
    if(oldBox) oldBox.remove();

    const headerRight = document.querySelector("header.site > div:last-child");
    if(headerRight){
      // 避免重复插入
      if(!headerRight.querySelector("#btn-back")){
        const backBtn = document.createElement("button");
        backBtn.id = "btn-back";
        backBtn.className = "btn";
        backBtn.type = "button";
        backBtn.textContent = "上一页";
        backBtn.onclick = ()=>history.back();
        headerRight.appendChild(backBtn);
      }
      if(!headerRight.querySelector("#btn-home")){
        const homeBtn = document.createElement("button");
        homeBtn.id = "btn-home";
        homeBtn.className = "btn";
        homeBtn.type = "button";
        homeBtn.textContent = "主页面";
        homeBtn.onclick = ()=>{
          window.location.href = isOnlineChemistryChapterPage()
            ? getCourseHomeUrl()
            : new URL("../../index.html", window.location.href).href;
        };
        headerRight.appendChild(homeBtn);
      }
      return;
    }

    // 如果没有页眉，退化为旧的悬浮按钮
    if(document.getElementById("global-nav-buttons")) return;
    const box = document.createElement("div");
    box.id = "global-nav-buttons";
    box.innerHTML = `
      <button class="nav-btn" id="btn-back">← 上一页</button>
      <button class="nav-btn" id="btn-home">🏠 主页面</button>
    `;
    document.body.appendChild(box);
    document.getElementById("btn-back").onclick = ()=>history.back();
    document.getElementById("btn-home").onclick = ()=>{
      window.location.href = isOnlineChemistryChapterPage()
        ? getCourseHomeUrl()
        : new URL("../../index.html", window.location.href).href;
    };
  }

  function isChemistryChapterPage(){
    const path = window.location.pathname;
    return path.includes('/chemistry/chapters/') && !path.includes('/chemistry/chapters/final-review/');
  }

  function normalizeClozeAnswer(text){
    return (text || '')
      .replace(/\s+/g, ' ')
      .replace(/^(答え?|解答)\s*[:：]\s*/i, '')
      .trim();
  }

  function createClozeHost(answer){
    const host = document.createElement('span');
    host.className = 'blank-inline has-cloze student-only';
    const cloze = document.createElement('span');
    cloze.className = 'cloze';
    cloze.setAttribute('data-answer', answer);
    cloze.textContent = answer;
    host.appendChild(cloze);
    return host;
  }

  function bindChemistryClozeClicks(){
    if(document.documentElement.dataset.chemClozeClicksBound === '1') return;
    document.documentElement.dataset.chemClozeClicksBound = '1';
    document.addEventListener('click', function(e){
      if(!isChemistryChapterPage()) return;
      if(isOnlineChemistryChapterPage()) return;
      let cloze = e.target.closest('.cloze');
      if(!cloze){
        const host = e.target.closest('.blank-inline.has-cloze');
        if(host) cloze = host.querySelector('.cloze');
      }
      if(!cloze) return;
      cloze.classList.toggle('revealed');
    });
  }

  function initChemistryCloze(){
    if(!isChemistryChapterPage()) return;

    document.querySelectorAll('.blank-inline').forEach(function(blank){
      if(blank.dataset.clozeBound === '1') return;
      const source = blank.querySelector('.teacher-only');
      if(!source) return;
      const answer = normalizeClozeAnswer(source.textContent);
      if(!answer) return;
      blank.dataset.clozeBound = '1';
      blank.classList.add('has-cloze');
      if(!blank.querySelector('.student-only.cloze')){
        const cloze = document.createElement('span');
        cloze.className = 'cloze student-only';
        cloze.setAttribute('data-answer', answer);
        cloze.textContent = answer;
        blank.appendChild(cloze);
      }
    });

    document.querySelectorAll('span.teacher-only').forEach(function(source){
      if(source.dataset.clozeBound === '1') return;
      if(source.closest('.blank-inline, .teacher-note-blank, .eq-area, header.site')) return;
      if(source.previousElementSibling && source.previousElementSibling.classList.contains('blank-inline')) return;
      if(source.classList.contains('teacher-underline')) return;
      const answer = normalizeClozeAnswer(source.textContent);
      if(!answer || answer.length > 80) return;
      source.dataset.clozeBound = '1';
      source.insertAdjacentElement('beforebegin', createClozeHost(answer));
    });

    document.querySelectorAll('p.teacher-only, div.teacher-only').forEach(function(source){
      if(source.dataset.clozeBound === '1') return;
      if(source.closest('.blank-inline, .teacher-note-blank, .eq-area, header.site')) return;
      if(source.previousElementSibling && source.previousElementSibling.classList.contains('auto-cloze-line')) return;
      if(source.classList.contains('teacher-underline') || source.querySelector('a')) return;
      const answer = normalizeClozeAnswer(source.textContent);
      if(!answer || answer.length > 120) return;
      source.dataset.clozeBound = '1';
      const line = document.createElement(source.tagName.toLowerCase() === 'div' ? 'div' : 'p');
      line.className = 'student-only auto-cloze-line';
      line.appendChild(createClozeHost(answer));
      source.insertAdjacentElement('afterend', line);
    });

    bindChemistryClozeClicks();
  }

  function init(){
    renderCourseWatermark();
    // Always start in student mode on page load.
    // Teacher mode must be enabled explicitly via the toggle + password flow.
    setAuthed(false);
    setView('student');
    bindButtons();
    applyTeacherToggleAvailability();
    injectGlobalNavButtons();   // ← 新增：全站统一按钮
    initChemistryCloze();
  }

  if(document.readyState==='loading')
    document.addEventListener('DOMContentLoaded', init);
  else
    init();
})();
