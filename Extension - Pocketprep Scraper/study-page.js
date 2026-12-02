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
      (q.subject ? ' data-subject="' + this.esc(q.subject) + '"' : "") +
      '><h2>Question <span class="num">' +
      number +
      "</span>" +
      (isOrder ? " <small>(put in order)</small>" : "") +
      '<span class="verdict"></span>' +
      (q.subject ? '<span class="subject">' + this.esc(q.subject) + "</span>" : "") +
      "</h2>" +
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
    ".stats-mode .tools{display:none}" +
    "#stats{max-width:900px;margin:24px auto;padding:0 16px}" +
    "#stats .card{background:#fff;border:1px solid #ced7e0;border-radius:8px;padding:18px 22px;margin:0 0 16px}" +
    "#stats h2{font-size:15px;color:#506273;margin:0 0 12px;text-transform:uppercase;letter-spacing:.04em}" +
    "#stats .top{display:flex;align-items:center;justify-content:space-around;flex-wrap:wrap;gap:12px;background:#173a5e;color:#fff;border:0}" +
    "#stats .top text{fill:#fff}#stats .gauge{width:260px}" +
    ".big{text-align:center}.big b{display:block;font-size:30px}.big span{opacity:.85}" +
    ".tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin:0 0 16px}" +
    "#stats .tile{margin:0;text-align:center}.tile b{display:block;font-size:24px;color:#173a5e}.tile span{color:#506273;font-size:14px}" +
    ".trend{display:flex;align-items:flex-end;gap:6px;height:140px}" +
    ".trend .col{flex:1;max-width:36px;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}" +
    ".trend i{display:block;width:100%;border-radius:3px 3px 0 0}.trend span{font-size:11px;color:#506273}" +
    "#stats table{width:100%;border-collapse:collapse}#stats td,#stats th{text-align:left;padding:7px 8px;border-bottom:1px solid #e6ebf0}" +
    "#stats th{font-size:13px;color:#506273}" +
    "#clear-stats{margin-top:14px;background:#fff;border:1px solid #9fb3c6;border-radius:4px;padding:5px 12px;font:inherit;cursor:pointer}" +
    "#stats .empty{text-align:center}" +
    ".subject{margin-left:auto;font-size:12px;letter-spacing:0;text-transform:none;color:#205985;background:#e6f1f7;padding:2px 10px;border-radius:12px}" +
    ".subj td:nth-child(2){color:#506273}.subj .bar-cell{width:36%}" +
    ".meter{height:12px;background:#edf1f5;border:1px solid #ced7e0;border-radius:2px;overflow:hidden}.meter i{display:block;height:100%}" +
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
    // Quick 10 history: finished rounds and every question seen in a Quick 10.
    "var SKEY='study-stats:'+document.body.getAttribute('data-exam'),stats={rounds:[],seen:[]},recorded=false;" +
    "try{var st=JSON.parse(localStorage.getItem(SKEY));if(st&&st.rounds)stats=st;}catch(e){}" +
    "function saveStats(){try{localStorage.setItem(SKEY,JSON.stringify(stats));}catch(e){}}" +
    "function save(){try{localStorage.setItem(KEY,JSON.stringify(missed));}catch(e){}}" +
    "function shuffled(list){var a=list.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}" +
    "function visible(){return Array.prototype.filter.call(main.querySelectorAll('.q'),function(q){return q.style.display!=='none';});}" +
    "function number(){var n=0;visible().forEach(function(q){q.querySelector('.num').textContent=++n;});}" +
    "function missBtn(){document.getElementById('m-missed').textContent='Missed questions ('+missed.length+')';}" +
    "function describe(){" +
    "if(mode==='all'||mode==='stats'){info.hidden=true;return;}info.hidden=false;" +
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
    "['all','quick','missed','stats'].forEach(function(k){document.getElementById('m-'+k).classList.toggle('active',k===m);});" +
    "recorded=false;document.body.classList.toggle('stats-mode',m==='stats');var sv=document.getElementById('stats');sv.hidden=m!=='stats';if(m==='stats')renderStats();" +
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
    "done++;if(ok)right++;" +
    "if(mode==='quick'){if(stats.seen.indexOf(q.id)<0)stats.seen.push(q.id);" +
    "var sb=q.getAttribute('data-subject')||'',S=stats.subj=stats.subj||{},t=S[sb]=S[sb]||{c:0,a:0};t.a++;if(ok)t.c++;" +
    "var n=visible().filter(function(x){return x.hasAttribute('data-answer');}).length;" +
    "if(done===n&&!recorded){recorded=true;stats.rounds.push({t:Date.now(),r:right,n:n});}saveStats();}" +
    "show();}" +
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
    "function pctColor(p){return p>=75?'#2e7d32':p>=50?'#e09b16':'#c62828';}" +
    "function renderStats(){" +
    "var R=stats.rounds,el=document.getElementById('stats');" +
    "if(!R.length){el.innerHTML='<div class=\"card empty\"><h2>No Quick 10 results yet</h2><p>Finish a <b>Quick 10</b> and your results show up here.</p></div>';return;}" +
    "var c=0,a=0,best=0;R.forEach(function(x){c+=x.r;a+=x.n;best=Math.max(best,Math.round(100*x.r/x.n));});" +
    "var pct=Math.round(100*c/a),last=R.slice(-5),lc=0,la=0;last.forEach(function(x){lc+=x.r;la+=x.n;});" +
    "var recent=Math.round(100*lc/la),L=Math.PI*80,col=pctColor(pct);" +
    "var h='<div class=\"card top\"><div class=\"big\"><b>'+c+' / '+a+'</b><span>Answered correctly</span></div>'+" +
    "'<svg viewBox=\"0 0 200 115\" class=\"gauge\"><path d=\"M20 100 A80 80 0 0 1 180 100\" fill=\"none\" stroke=\"#dde4ea\" stroke-width=\"16\" stroke-linecap=\"round\"/>'+" +
    "'<path d=\"M20 100 A80 80 0 0 1 180 100\" fill=\"none\" stroke=\"'+col+'\" stroke-width=\"16\" stroke-linecap=\"round\" stroke-dasharray=\"'+(L*pct/100)+' '+L+'\"/>'+" +
    "'<text x=\"100\" y=\"96\" text-anchor=\"middle\" font-size=\"38\" font-weight=\"700\" fill=\"#172b40\">'+pct+'%</text></svg>'+" +
    "'<div class=\"big\"><b>'+R.length+'</b><span>Quick 10s finished</span></div></div>';" +
    "h+='<div class=\"tiles\">'+[['Last 5 rounds',recent+'%'],['Best round',best+'%'],['Questions covered',stats.seen.length+' / '+gradable.length],['Missed to review',missed.length]].map(function(t){return '<div class=\"card tile\"><b>'+t[1]+'</b><span>'+t[0]+'</span></div>';}).join('')+'</div>';" +
    "var S=stats.subj||{},names=Object.keys(S);" +
    "if(names.length){h+='<div class=\"card\"><h2>Subject scores</h2><table class=\"subj\"><thead><tr><th>Subject</th><th>Correct / Answered</th><th>Score</th><th></th></tr></thead><tbody>'+" +
    "names.map(function(k){var t=S[k];return {k:k,t:t,p:Math.round(100*t.c/t.a)};}).sort(function(x,y){return x.p-y.p;}).map(function(o){" +
    "return '<tr><td>'+(o.k?o.k.replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c];}):'<i>No subject recorded</i>')+'</td><td>'+o.t.c+' / '+o.t.a+'</td><td><b style=\"color:'+pctColor(o.p)+'\">'+o.p+'%</b></td><td class=\"bar-cell\"><div class=\"meter\"><i style=\"width:'+o.p+'%;background:'+pctColor(o.p)+'\"></i></div></td></tr>';}).join('')+'</tbody></table></div>';}" +
    "var tr=R.slice(-20);h+='<div class=\"card\"><h2>Recent rounds</h2><div class=\"trend\">'+tr.map(function(x,i){var p=Math.round(100*x.r/x.n);return '<div class=\"col\" title=\"Round '+(R.length-tr.length+i+1)+': '+x.r+' / '+x.n+'\"><i style=\"height:'+Math.max(p,3)+'%;background:'+pctColor(p)+'\"></i><span>'+p+'</span></div>';}).join('')+'</div></div>';" +
    "h+='<div class=\"card\"><h2>History</h2><table><thead><tr><th>#</th><th>Date</th><th>Score</th><th></th></tr></thead><tbody>'+R.map(function(x,i){var p=Math.round(100*x.r/x.n),d=new Date(x.t);return '<tr><td>'+(i+1)+'</td><td>'+d.toLocaleDateString()+' '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+'</td><td>'+x.r+' / '+x.n+'</td><td><b style=\"color:'+pctColor(p)+'\">'+p+'%</b></td></tr>';}).reverse().join('')+'</tbody></table>'+" +
    "'<button type=\"button\" id=\"clear-stats\">Reset stats</button></div>';" +
    "el.innerHTML=h;}" +
    "document.getElementById('m-stats').addEventListener('click',function(){setMode('stats',[]);});" +
    "document.getElementById('stats').addEventListener('click',function(e){" +
    "if(e.target.id!=='clear-stats'||!confirm('Erase all Quick 10 history? Your missed questions list is kept.'))return;" +
    "stats={rounds:[],seen:[],subj:{}};saveStats();renderStats();});" +
    "missBtn();setMode('all',all);})();",
  // Title and page content (everything inside <body> except the script).
  parts(exam) {
    const title =
      exam.name + (exam.version ? " · Version " + exam.version : "");
    const questions = [...exam.questions].sort((a, b) => a.id - b.id);
    const body =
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
      '<button type="button" id="m-missed" class="mode">Missed questions (0)</button>' +
      '<button type="button" id="m-stats" class="mode">Stats</button></div>' +
      '<div class="bar tools"><span id="score"></span>' +
      '<label for="reveal">☑ Show all answers</label>' +
      '<button type="button" id="shuffle">Randomize</button>' +
      '<button type="button" id="reset">Start over</button></div></header>' +
      '<p id="modeinfo" hidden></p><section id="stats" hidden></section>' +
      "<main>" +
      questions.map((q, i) => this.question(q, i + 1)).join("") +
      "</main>";
    return { title, body };
  },
  page(title, examId, css, body, script) {
    return (
      '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      "<title>" +
      this.esc(title) +
      "</title><style>" +
      css +
      '</style></head><body data-exam="' +
      this.esc(examId) +
      '">' +
      body +
      "<script>" +
      script +
      "</script></body></html>"
    );
  },
  build(exam) {
    const { title, body } = this.parts(exam);
    return this.page(title, exam.id, this.css, body, this.script);
  },
  // Password-locked version. The page content (questions, answers,
  // explanations, images) is encrypted with AES-256-GCM using a key derived
  // from the password (PBKDF2-SHA-256). Without the password the file holds
  // only ciphertext; nothing readable is left in it.
  ITERATIONS: 600000,
  base64(bytes) {
    let out = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      out += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(out);
  },
  async buildLocked(exam, password) {
    if (password.length < 8)
      throw new Error("Use a password of at least 8 characters.");
    const { body } = this.parts(exam);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const base = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveKey"],
    );
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: this.ITERATIONS, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"],
    );
    const cipher = new Uint8Array(
      await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        new TextEncoder().encode(body),
      ),
    );
    const data = JSON.stringify({
      s: this.base64(salt),
      i: this.base64(iv),
      n: this.ITERATIONS,
      c: this.base64(cipher),
      a: this.script,
    }).replace(/</g, "\\u003c");
    const lockCss =
      this.css +
      "#lock{max-width:380px;margin:12vh auto;background:#fff;border:1px solid #ced7e0;border-top:4px solid #25659a;border-radius:8px;padding:24px}" +
      "#lock h1{font-size:20px;margin:0 0 6px}#lock p{margin:0 0 14px;color:#506273}" +
      "#lock input{width:100%;font:inherit;padding:9px 10px;border:1.5px solid #ced7e0;border-radius:6px;margin-bottom:12px}" +
      "#lock button{width:100%;font:inherit;font-weight:700;padding:9px;border:0;border-radius:6px;background:#205985;color:#fff;cursor:pointer}" +
      "#lock-msg{color:#c62828;min-height:1.4em;margin:10px 0 0!important}";
    const lockBody =
      '<form id="lock"><h1>Locked study page</h1><p>Enter your password to open it.</p>' +
      '<input id="pw" type="password" autocomplete="current-password" aria-label="Password" autofocus>' +
      '<button type="submit">Unlock</button><p id="lock-msg" role="alert"></p></form>';
    const unlock =
      "(function(){var D=" +
      data +
      ";" +
      "function bin(b){var s=atob(b),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;}" +
      "var f=document.getElementById('lock'),m=document.getElementById('lock-msg');" +
      "if(!window.crypto||!crypto.subtle){m.textContent='This browser cannot unlock the page. Open it in Chrome, Edge or Firefox.';return;}" +
      "f.addEventListener('submit',function(e){e.preventDefault();" +
      "var pw=document.getElementById('pw').value;m.textContent='Unlocking…';" +
      "crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey'])" +
      ".then(function(k){return crypto.subtle.deriveKey({name:'PBKDF2',salt:bin(D.s),iterations:D.n,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt']);})" +
      ".then(function(k){return crypto.subtle.decrypt({name:'AES-GCM',iv:bin(D.i)},k,bin(D.c));})" +
      ".then(function(p){document.body.innerHTML=new TextDecoder().decode(p);" +
      "var s=document.createElement('script');s.textContent=D.a;document.body.appendChild(s);" +
      "document.title=document.querySelector('header h1').textContent;})" +
      ".catch(function(){m.textContent='Wrong password.';document.getElementById('pw').select();});" +
      "});})();";
    return this.page("Locked study page", exam.id, lockCss, lockBody, unlock);
  },
};
