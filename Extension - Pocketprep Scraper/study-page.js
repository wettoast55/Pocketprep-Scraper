"use strict";
// Builds a single, self-contained HTML page for reading a bank outside the
// extension: every question, its choices, the correct answer and explanation.
// Opens in any browser, works offline, and prints cleanly.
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
    const correct = new Set(q.answer);
    const isOrder = q.type === "order";
    const choices = isOrder
      ? "<ol class=\"choices\">" +
        q.options
          .map((o) => "<li><span>" + this.esc(o.text) + "</span></li>")
          .join("") +
        "</ol>"
      : "<ol class=\"choices\" type=\"A\">" +
        q.options
          .map(
            (o) =>
              '<li class="' +
              (correct.has(o.key) ? "correct" : "") +
              '"><span>' +
              this.esc(o.text) +
              "</span></li>",
          )
          .join("") +
        "</ol>";
    const answer = isOrder
      ? "<p><b>Correct order:</b></p><ol>" +
        q.answer
          .map(
            (key) =>
              "<li>" +
              this.esc(q.options.find((o) => o.key === key)?.text) +
              "</li>",
          )
          .join("") +
        "</ol>"
      : "<p><b>Correct answer" +
        (q.answer.length > 1 ? "s" : "") +
        ":</b> " +
        q.answer
          .map(
            (key) =>
              key +
              ". " +
              this.esc(q.options.find((o) => o.key === key)?.text),
          )
          .join("; ") +
        "</p>";
    return (
      '<article class="q" id="q' +
      q.id +
      '"><h2>Question ' +
      number +
      (isOrder ? ' <small>(put in order)</small>' : "") +
      "</h2>" +
      '<div class="stem">' +
      this.text(q.stem) +
      "</div>" +
      (q.images || []).map((src) => this.image(src)).join("") +
      choices +
      '<details><summary>Show answer &amp; explanation</summary><div class="answer">' +
      answer +
      '<div class="explanation">' +
      this.text(q.explanation) +
      "</div></div></details></article>"
    );
  },
  build(exam) {
    const title =
      exam.name + (exam.version ? " · Version " + exam.version : "");
    const questions = [...exam.questions].sort((a, b) => a.id - b.id);
    return (
      "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">" +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      "<title>" +
      this.esc(title) +
      "</title><style>" +
      ":root{color-scheme:light}*{box-sizing:border-box}" +
      "body{margin:0;background:#f3f5f8;color:#172b40;font:16px/1.55 Arial,sans-serif}" +
      "header{background:#173a5e;color:#fff;padding:20px 24px;position:sticky;top:0;z-index:1}" +
      "header h1{margin:0 0 4px;font-size:24px}header p{margin:0;opacity:.85}" +
      ".bar{margin-top:12px;display:flex;gap:16px;flex-wrap:wrap;align-items:center}" +
      ".bar label{cursor:pointer;user-select:none}" +
      "main{max-width:900px;margin:24px auto;padding:0 16px}" +
      ".q{background:#fff;border:1px solid #ced7e0;border-top:4px solid #25659a;border-radius:8px;padding:20px 24px;margin:0 0 18px;break-inside:avoid}" +
      ".q h2{font-size:15px;color:#506273;margin:0 0 8px;text-transform:uppercase;letter-spacing:.04em}" +
      ".stem p{margin:0 0 10px;font-weight:600}.q img{max-width:100%;border:1px solid #ced7e0;margin:8px 0}" +
      ".choices{padding-left:28px}.choices li{margin:6px 0;padding:6px 10px;border-radius:4px}" +
      "summary{cursor:pointer;color:#205985;font-weight:600;margin-top:6px}" +
      ".answer{margin-top:10px;padding:12px 14px;background:#eef6ee;border-left:4px solid #2e7d32;border-radius:4px}" +
      ".explanation p{margin:8px 0 0}" +
      // Reveal-all mode: highlight correct choices and open every explanation.
      "#reveal:checked~main .correct{background:#e3f2e3;outline:2px solid #2e7d32}" +
      "#reveal{position:absolute;opacity:0}" +
      "@media print{header{position:static}details>summary{display:none}.correct{background:#e3f2e3;outline:1px solid #2e7d32}.q{border-color:#999}}" +
      "</style></head><body>" +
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
      '</p><div class="bar"><label for="reveal">☑ Show all answers</label>' +
      "<span>Or open one at a time with “Show answer”. Printing shows every answer.</span></div></header>" +
      "<main>" +
      questions.map((q, i) => this.question(q, i + 1)).join("") +
      "</main><script>" +
      // Open or close every explanation with the toggle, and open all for printing.
      "var r=document.getElementById('reveal'),d=document.querySelectorAll('details');" +
      "r.addEventListener('change',function(){d.forEach(function(x){x.open=r.checked})});" +
      "addEventListener('beforeprint',function(){d.forEach(function(x){x.open=true})});" +
      "</script></body></html>"
    );
  },
};
