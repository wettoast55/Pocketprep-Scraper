"use strict";
// The library is the entry point for exam selection and portable data files.
function download(value, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
// Password dialog for "Export locked study page".
const lockDialog = document.querySelector("#lock-dialog");
let lockExam = null;
function askLock(exam) {
  lockExam = exam;
  document.querySelector("#lock-form").reset();
  document.querySelector("#lock-error").textContent = "";
  lockDialog.showModal();
}
document.querySelector("#lock-cancel").onclick = () => lockDialog.close();
document.querySelector("#lock-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const pw = document.querySelector("#lock-pw").value;
  const error = document.querySelector("#lock-error");
  if (pw !== document.querySelector("#lock-pw2").value) {
    error.textContent = "The passwords don't match.";
    return;
  }
  const go = document.querySelector("#lock-go");
  go.disabled = true;
  error.textContent = "Encrypting…";
  try {
    const html = await StudyPage.buildLocked(lockExam, pw);
    downloadText(html, lockExam.id + "-locked.html", "text/html");
    lockDialog.close();
  } catch (err) {
    error.textContent = err.message;
  } finally {
    go.disabled = false;
    document.querySelector("#lock-form").reset();
  }
});
function downloadText(text, name, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
// The scraping sidebar reads this and adds new captures to the chosen exam.
const TARGET_KEY = "collector-target";
let target = null;
async function setTarget(exam) {
  if (exam) {
    target = {
      id: exam.id,
      name: exam.name,
      version: exam.version || "",
      versionDate: exam.versionDate || "",
      expectedCount: exam.expectedCount,
    };
    await chrome.storage.local.set({ [TARGET_KEY]: target });
    document.querySelector("#target-message").textContent =
      "New questions will be added to " +
      exam.name +
      " (" +
      exam.questions.length +
      " / " +
      exam.expectedCount +
      " saved). Go to Pocket Prep, open the extension and choose Start scraping. The exam details are filled in for you.";
  } else {
    target = null;
    await chrome.storage.local.remove(TARGET_KEY);
    document.querySelector("#target-message").textContent =
      "Scraping will no longer add to a saved exam. Enter exam details in the sidebar instead.";
  }
  await show();
}
async function show() {
  target = (await chrome.storage.local.get(TARGET_KEY))[TARGET_KEY] || null;
  const exams = [];
  for (const stored of await ExamStore.all()) {
    const exam = QuestionIdentity.deduplicate(stored);
    const key = "exam-progress:" + exam.id;
    const saved = localStorage.getItem(key);
    if (saved)
      localStorage.setItem(
        key,
        JSON.stringify(QuestionIdentity.remapProgress(JSON.parse(saved), exam)),
      );
    exams.push(exam);
  }
  const list = document.querySelector("#exams");
  list.replaceChildren();
  if (!exams.length)
    list.textContent =
      "No exams yet. Collect authorized questions or import a bank to begin.";
  for (const exam of exams) {
    const card = document.createElement("article");
    card.className = "exam";
    const h = document.createElement("h2");
    h.textContent = exam.name;
    const p = document.createElement("p");
    const count = exam.count || exam.questions.length;
    p.textContent =
      count +
      " / " +
      exam.expectedCount +
      " questions · " +
      (count === exam.expectedCount
        ? "Expected count reached"
        : "Partial bank");
    const a = document.createElement("a");
    a.className = "button";
    a.href = "quiz/index.html?exam=" + encodeURIComponent(exam.id);
    a.textContent = "Study / Resume";
    card.append(h, p, a);
    if (exam.version || exam.versionDate) {
      const detail = document.createElement("p");
      detail.textContent = [exam.version, exam.versionDate]
        .filter(Boolean)
        .join(" · ");
      card.append(detail);
    }
    if (exam.questions) {
      const page = document.createElement("button");
      page.className = "secondary";
      page.textContent = "Export as study page";
      page.title =
        "Readable page with every question, answer and explanation. Opens in any browser.";
      page.onclick = () =>
        downloadText(StudyPage.build(exam), exam.id + ".html", "text/html");
      const locked = document.createElement("button");
      locked.className = "secondary";
      locked.textContent = "Export locked study page";
      locked.title =
        "Same study page, encrypted and opened with a password you choose.";
      locked.onclick = () => askLock(exam);
      card.append(locked);
      const b = document.createElement("button");
      b.className = "secondary";
      b.textContent = "Export question bank";
      b.title = "JSON file for importing into Exam Study Library elsewhere.";
      b.onclick = () => download(exam, exam.id + ".json");
      card.append(page, b);
    }
    // Pocket Prep collection only writes to exams whose id starts with "pp-".
    if (/^pp-[a-z0-9-]{1,70}$/.test(exam.id)) {
      const add = document.createElement("button");
      const isTarget = target?.id === exam.id;
      add.textContent = isTarget ? "✓ Adding to this exam" : "Add to exam";
      add.title =
        "Scrape more questions from Pocket Prep into this exam instead of starting a new one.";
      add.onclick = () => setTarget(exam);
      card.append(add);
      if (isTarget) {
        const stop = document.createElement("button");
        stop.className = "secondary";
        stop.textContent = "Stop adding";
        stop.onclick = () => setTarget(null);
        card.append(stop);
      }
    }
    list.append(card);
  }
}
document.querySelector("#file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 100 * 1024 * 1024)
      throw new Error("Maximum import size is 100 MB.");
    let exam = ExamStore.validate(JSON.parse(await file.text()));
    const old = await ExamStore.get(exam.id);
    let summary = "Imported " + exam.questions.length + " distinct questions. ";
    if (old) {
      // Merging is the default: it adds new questions and keeps progress.
      // Cancel offers the old replace behaviour as a second, explicit choice.
      if (
        confirm(
          old.name +
            " is already in your library (" +
            old.questions.length +
            " questions).\n\nOK = Merge: add any new questions from this file and keep your progress.\nCancel = choose whether to replace it instead.",
        )
      ) {
        const merged = ExamStore.merge(old, exam);
        exam = merged.bank;
        summary =
          "Merged: " +
          merged.added +
          " new questions added, " +
          merged.duplicates +
          " already in your library. Progress kept. ";
      } else if (
        confirm(
          "Replace " +
            old.name +
            " with this file? Existing progress for this exam will be cleared. Export its progress first if needed.",
        )
      ) {
        localStorage.removeItem("exam-progress:" + exam.id);
      } else return;
    }
    await ExamStore.put(exam);
    document.querySelector("#message").textContent =
      summary +
      exam.questions.length +
      " / " +
      exam.expectedCount +
      " total. " +
      (exam.questions.length >= exam.expectedCount
        ? "Expected total reached."
        : exam.expectedCount - exam.questions.length + " questions remain.");
    await show();
  } catch (err) {
    document.querySelector("#message").textContent = err.message;
  } finally {
    e.target.value = "";
  }
};
show().catch(
  (e) => (document.querySelector("#message").textContent = e.message),
);

document.querySelector("#backup-export").onclick = async () => {
  try {
    download(await LibraryBackup.create(), "exam-study-library-backup.json");
    document.querySelector("#backup-message").textContent =
      "Backup downloaded. It includes imported exams and saved progress.";
  } catch (error) {
    document.querySelector("#backup-message").textContent = error.message;
  }
};
document.querySelector("#backup-import").onchange = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 100 * 1024 * 1024)
      throw new Error("Maximum backup size is 100 MB.");
    const backup = LibraryBackup.validate(JSON.parse(await file.text()));
    if (
      !confirm(
        "Restore " +
          backup.exams.length +
          " imported exams and the included progress? Matching exams and their progress, will be replaced. Other exams stay unchanged. Export a backup first if needed.",
      )
    )
      return;
    await LibraryBackup.restore(backup);
    await show();
    document.querySelector("#backup-message").textContent =
      "Library restored. Close and reopen any quiz tabs to use the restored progress.";
  } catch (error) {
    document.querySelector("#backup-message").textContent = error.message;
  } finally {
    event.target.value = "";
  }
};
