"use strict";
// Builds a single, self-contained HTML page for studying a bank outside the
// extension. Choices are clickable: a pick is graded at once (green/correct,
// red/incorrect) and the right answer is highlighted; the explanation stays
// hidden until "Show answer & explanation" is clicked.
// Works offline in any browser and prints with every answer shown.
globalThis.StudyPage = {
  esc(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
          c
        ],
    );
  },
  // Keep paragraph breaks from the source text.
  text(value) {
    return this.esc(value)
      .split(/\n{2,}/)
      .map((p) => "<p>" + p.replace(/\n/g, "<br>") + "</p>")
      .join("");
  },
  image(src) {
    return /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(src)
      ? '<img alt="Question exhibit" src="' + src + '">'
      : "";
  },
  question(q, number) {
    const isOrder = q.type === "order";
    const optionText = (key) => q.options.find((o) => o.key === key)?.text;
    const need = q.answer.length;
    const choices = isOrder
      ? '<ol class="items">' +
        q.options
          .map((o) => "<li>" + this.esc(o.text) + "</li>")
          .join("") +
        "</ol>"
      : '<div class="choices">' +
        q.options
          .map(
            (o) =>
              '<button type="button" class="choice' +
              (q.answer.includes(o.key) ? " correct" : "") +
              '" data-key="' +
              this.esc(o.key) +
              '"><span class="key">' +
              this.esc(o.key) +
              '</span><span class="txt">' +
              this.esc(o.text) +
              '</span><span class="tag"></span></button>',
          )
          .join("") +
        "</div>";
    const answer = isOrder
      ? "<p><b>Correct order:</b></p><ol>" +
        q.answer.map((key) => "<li>" + this.esc(optionText(key)) + "</li>").join("") +
        "</ol>"
      : "<p><b>Correct answer" +
        (need > 1 ? "s" : "") +
        ":</b> " +
        q.answer.map((key) => key + ". " + this.esc(optionText(key))).join("; ") +
        "</p>";
    return (
      '<article class="q" id="q' +
      q.id +
      '"' +
      (isOrder ? "" : ' data-answer="' + this.esc(q.answer.join(",")) + '"') +
      '><h2>Question <span class="num">' +
      number +
      "</span>" +
      (isOrder ? " <small>(put in order)</small>" : "") +
      '<span class="verdict"></span></h2>' +
      '<div class="stem">' +
      this.text(q.stem) +
      "</div>" +
      (q.images || []).map((src) => this.image(src)).join("") +
      (need > 1 && !isOrder
        ? '<p class="hint">Select ' + need + " answers.</p>"
        : "") +
      choices +
      "<details><summary>" +
      (isOrder ? "Show correct order &amp; explanation" : "Show answer &amp; explanation") +
      '</summary><div class="answer">' +
      answer +
      '<div class="explanation">' +
      this.text(q.explanation) +
      "</div></div></details></article>"
    );
  },
  css:
    ":root{color-scheme:light}*{box-sizing:border-box}" +
    "body{margin:0;background:#f3f5f8;color:#172b40;font:16px/1.55 Arial,sans-serif}" +
    "header{background:#173a5e;color:#fff;padding:18px 24px;position:sticky;top:0;z-index:1}" +
    "header h1{margin:0 0 4px;font-size:22px}header p{margin:0;opacity:.85}" +
    ".bar{margin-top:10px;display:flex;gap:10px 18px;flex-wrap:wrap;align-items:center}" +
    ".bar label,.bar button{cursor:pointer;user-select:none}" +
    ".bar button{background:#fff;color:#173a5e;border:0;border-radius:4px;padding:5px 12px;font:inherit}" +
    ".modes{margin-top:12px;gap:8px}" +
    ".bar button.mode{background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.55);font-weight:600}" +
    ".bar button.mode.active{background:#fff;color:#173a5e;border-color:#fff}" +
    "#modeinfo{max-width:868px;margin:18px auto 0;padding:12px 16px;background:#e6f1f7;border-left:4px solid #205985;border-radius:4px}" +
    "#modeinfo button{margin-left:8px;background:#fff;border:1px solid #9fb3c6;border-radius:4px;padding:2px 10px;font:inherit;cursor:pointer}" +
    "#score{font-weight:700;background:rgba(255,255,255,.14);padding:4px 10px;border-radius:4px}" +
    "main{max-width:900px;margin:24px auto;padding:0 16px}" +
    ".q{background:#fff;border:1px solid #ced7e0;border-top:4px solid #25659a;border-radius:8px;padding:20px 24px;margin:0 0 18px;break-inside:avoid;scroll-margin-top:130px}" +
    ".q.right{border-top-color:#2e7d32}.q.wrong{border-top-color:#c62828}" +
    ".q h2{font-size:14px;color:#506273;margin:0 0 8px;text-transform:uppercase;letter-spacing:.04em;display:flex;gap:10px;align-items:center}" +
    ".verdict{font-size:13px;letter-spacing:0;text-transform:none;padding:2px 10px;border-radius:12px}" +
    ".q.right .verdict{background:#2e7d32;color:#fff}.q.wrong .verdict{background:#c62828;color:#fff}" +
    ".stem p{margin:0 0 10px;font-weight:600}.q img{max-width:100%;border:1px solid #ced7e0;margin:8px 0}" +
    ".hint{margin:0 0 6px;color:#506273;font-size:14px}" +
    ".choices{display:grid;gap:8px;margin:10px 0}" +
    ".choice{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;font:inherit;color:inherit;background:#fff;border:1.5px solid #ced7e0;border-radius:6px;padding:10px 12px;cursor:pointer}" +
    ".choice:hover{border-color:#25659a;background:#f5f9fc}" +
    ".key{font-weight:700;color:#506273;min-width:1.2em}.txt{flex:1}" +
    ".tag{font-size:13px;font-weight:700;white-space:nowrap}" +
    ".choice.picked{border-color:#25659a;background:#e8f1f8}" +
    ".done .choice{cursor:default}.done .choice:hover{background:#fff;border-color:#ced7e0}" +
    // After grading: your right pick, your wrong pick, and a right answer you missed.
    ".done .choice.is-right,.done .choice.is-right:hover{background:#e3f2e3;border-color:#2e7d32}" +
    ".done .choice.is-right .tag{color:#2e7d32}" +
    ".done .choice.is-wrong,.done .choice.is-wrong:hover{background:#fdecea;border-color:#c62828}" +
    ".done .choice.is-wrong .tag{color:#c62828}" +
    ".done .choice.is-missed,.done .choice.is-missed:hover{border:2px dashed #2e7d32}" +
    ".done .choice.is-missed .tag{color:#2e7d32}" +
    ".items{padding-left:28px}.items li{margin:6px 0}" +
    "summary{cursor:pointer;color:#205985;font-weight:600;margin-top:8px}" +
    ".answer{margin-top:10px;padding:12px 14px;background:#eef6ee;border-left:4px solid #2e7d32;border-radius:4px}" +
    ".explanation p{margin:8px 0 0}" +
    "#reveal{position:absolute;opacity:0}" +
    "#reveal:checked~main .choice.correct{background:#e3f2e3;border-color:#2e7d32}" +
    "@media print{header{position:static}.bar,#modeinfo{display:none}details>summary{display:none}.choice.correct{background:#e3f2e3;border-color:#2e7d32}.q{border-color:#999}}",
  // Plain ES5 so the page runs in any browser, including older ones.
  // Modes: all questions, Quick 10 (10 random), and Missed (wrong Quick 10
  // answers, kept in this browser's storage between visits).
  script:
    "(function(){" +
    "var KEY='study-missed:'+document.body.getAttribute('data-exam');" +
    "var right=0,done=0,mode='all',current=[];" +
    "var main=document.querySelector('main'),info=document.getElementById('modeinfo');" +
    "var score=document.getElementById('score'),r=document.getElementById('reveal'),d=document.querySelectorAll('details');" +
    "var all=Array.prototype.slice.call(document.querySelectorAll('.q'));" +
    "var gradable=all.filter(function(q){return q.hasAttribute('data-answer');});" +
    "var missed=[];try{missed=JSON.parse(localStorage.getItem(KEY))||[];}catch(e){}" +
    "function save(){try{localStorage.setItem(KEY,JSON.stringify(missed));}catch(e){}}" +
    "function shuffled(list){var a=list.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}" +
    "function visible(){return Array.prototype.filter.call(main.querySelectorAll('.q'),function(q){return q.style.display!=='none';});}" +
    "function number(){var n=0;visible().forEach(function(q){q.querySelector('.num').textContent=++n;});}" +
    "function missBtn(){document.getElementById('m-missed').textContent='Missed questions ('+missed.length+')';}" +
    "function describe(){" +
    "if(mode==='all'){info.hidden=true;return;}info.hidden=false;" +
    "var n=visible().filter(function(q){return q.hasAttribute('data-answer');}).length,fin=n&&done===n;" +
    "if(mode==='quick')info.innerHTML='<b>Quick 10</b> · '+(fin?'Finished: '+right+' / '+n+' correct. Click <b>Quick 10</b> for a new set.':'10 random questions. Wrong answers go to <b>Missed questions</b>.');" +
    "else if(!missed.length&&!n)info.innerHTML='<b>Missed questions</b> · Nothing here yet. Take a <b>Quick 10</b>; anything you get wrong shows up here.';" +
    "else info.innerHTML='<b>Missed questions</b> · '+(fin?'Finished: '+right+' / '+n+' correct. ':'')+'Answer one correctly and it leaves this list. '+missed.length+' left. <button type=\"button\" id=\"clear-missed\">Clear list</button>';}" +
    "function show(){score.textContent='Score: '+right+' / '+done+' answered'+(done?' ('+Math.round(100*right/done)+'%)':'');describe();}" +
    "function clearQ(q){" +
    "q.classList.remove('done','right','wrong');var v=q.querySelector('.verdict');if(v)v.textContent='';" +
    "if(q._reset)q._reset();q.querySelector('details').open=false;" +
    "q.querySelectorAll('.choice').forEach(function(b){b.classList.remove('picked','is-right','is-wrong','is-missed');b.querySelector('.tag').textContent='';});}" +
    "function setMode(m,list){" +
    "mode=m;current=list;all.forEach(clearQ);right=0;done=0;r.checked=false;" +
    "var keep={};list.forEach(function(q){keep[q.id]=1;});" +
    "all.forEach(function(q){q.style.display=keep[q.id]?'':'none';});" +
    "list.forEach(function(q){main.appendChild(q);});" +
    "['all','quick','missed'].forEach(function(k){document.getElementById('m-'+k).classList.toggle('active',k===m);});" +
    "number();show();scrollTo(0,0);}" +
    "function grade(q,picked){" +
    "var ans=q.getAttribute('data-answer').split(','),ok=picked.length===ans.length;" +
    "picked.forEach(function(k){if(ans.indexOf(k)<0)ok=false;});" +
    "q.querySelectorAll('.choice').forEach(function(b){" +
    "var k=b.getAttribute('data-key'),isAns=ans.indexOf(k)>=0,isPick=picked.indexOf(k)>=0,t=b.querySelector('.tag');" +
    "b.classList.remove('picked');" +
    "if(isPick&&isAns){b.classList.add('is-right');t.textContent='✓ Correct';}" +
    "else if(isPick){b.classList.add('is-wrong');t.textContent='✗ Incorrect';}" +
    "else if(isAns){b.classList.add('is-missed');t.textContent='Correct answer';}" +
    "});" +
    "q.classList.add('done',ok?'right':'wrong');" +
    "q.querySelector('.verdict').textContent=ok?'✓ Correct':'✗ Incorrect';" +
    "var at=missed.indexOf(q.id);" +
    "if(mode==='quick'&&!ok&&at<0){missed.push(q.id);save();missBtn();}" +
    "if(mode==='missed'&&ok&&at>=0){missed.splice(at,1);save();missBtn();}" +
    "done++;if(ok)right++;show();}" +
    "gradable.forEach(function(q){" +
    "var need=q.getAttribute('data-answer').split(',').length,picked=[];" +
    "q._reset=function(){picked=[];};" +
    "q.querySelectorAll('.choice').forEach(function(b){b.addEventListener('click',function(){" +
    "if(q.classList.contains('done'))return;" +
    "var k=b.getAttribute('data-key'),i=picked.indexOf(k);" +
    "if(i>=0){picked.splice(i,1);b.classList.remove('picked');return;}" +
    "picked.push(k);b.classList.add('picked');" +
    "if(picked.length>=need)grade(q,picked.slice());" +
    "});});});" +
    "document.getElementById('m-all').addEventListener('click',function(){setMode('all',all);});" +
    "document.getElementById('m-quick').addEventListener('click',function(){setMode('quick',shuffled(gradable).slice(0,10));});" +
    "document.getElementById('m-missed').addEventListener('click',function(){" +
    "setMode('missed',shuffled(gradable.filter(function(q){return missed.indexOf(q.id)>=0;})));});" +
    "info.addEventListener('click',function(e){" +
    "if(e.target.id!=='clear-missed'||!confirm('Clear your missed questions list?'))return;" +
    "missed=[];save();missBtn();setMode('missed',[]);});" +
    "document.getElementById('shuffle').addEventListener('click',function(){" +
    "shuffled(visible()).forEach(function(q){main.appendChild(q);});number();scrollTo(0,0);});" +
    "document.getElementById('reset').addEventListener('click',function(){" +
    "if(confirm('Clear your answers on these questions and start over?'))setMode(mode,current);});" +
    "r.addEventListener('change',function(){d.forEach(function(x){x.open=r.checked;});});" +
    "addEventListener('beforeprint',function(){d.forEach(function(x){x.open=true;});});" +
    "missBtn();setMode('all',all);})();",
  build(exam) {
    const title =
      exam.name + (exam.version ? " · Version " + exam.version : "");
    const questions = [...exam.questions].sort((a, b) => a.id - b.id);
    return (
      '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      "<title>" +
      this.esc(title) +
      "</title><style>" +
      this.css +
      '</style></head><body data-exam="' +
      this.esc(exam.id) +
      '">' +
      '<input type="checkbox" id="reveal">' +
      "<header><h1>" +
      this.esc(title) +
      "</h1><p>" +
      questions.length +
      " questions" +
      (exam.expectedCount ? " of " + exam.expectedCount : "") +
      (exam.versionDate ? " · " + this.esc(exam.versionDate) : "") +
      " · exported " +
      new Date().toLocaleDateString() +
      '</p><div class="bar modes">' +
      '<button type="button" id="m-all" class="mode active">All questions</button>' +
      '<button type="button" id="m-quick" class="mode">Quick 10</button>' +
      '<button type="button" id="m-missed" class="mode">Missed questions (0)</button></div>' +
      '<div class="bar"><span id="score"></span>' +
      '<label for="reveal">☑ Show all answers</label>' +
      '<button type="button" id="shuffle">Randomize</button>' +
      '<button type="button" id="reset">Start over</button></div></header>' +
      '<p id="modeinfo" hidden></p>' +
      "<main>" +
      questions.map((q, i) => this.question(q, i + 1)).join("") +
      "</main><script>" +
      this.script +
      "</script></body></html>"
    );
  },
};
