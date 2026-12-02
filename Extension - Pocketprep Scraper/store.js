"use strict";
// IndexedDB holds large question banks and embedded images; progress lives separately.
globalThis.ExamStore = {
  db() {
    return new Promise((resolve, reject) => {
      const r = indexedDB.open("exam-library", 1);
      r.onupgradeneeded = () =>
        r.result.createObjectStore("exams", { keyPath: "id" });
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  },
  async run(mode, action) {
    const db = await this.db();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("exams", mode);
      const r = action(tx.objectStore("exams"));
      tx.oncomplete = () => {
        db.close();
        resolve(r.result);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error || new Error("Storage operation cancelled"));
      };
    });
  },
  all() {
    return this.run("readonly", (s) => s.getAll());
  },
  get(id) {
    return this.run("readonly", (s) => s.get(id));
  },
  put(exam) {
    return this.run("readwrite", (s) => s.put(exam));
  },
  // A library restore commits every bank together, or none if a write fails.
  putMany(exams) {
    return this.run("readwrite", (store) => {
      for (const exam of exams) store.put(exam);
      return { result: exams.length };
    });
  },
  // Combine two validated banks for the same exam. Existing question numbers,
  // and therefore saved progress, are kept. Incoming questions that are not
  // already present are appended with new numbers after the current highest one.
  // Returns { bank, added, duplicates }.
  merge(existing, incoming) {
    if (existing.id !== incoming.id)
      throw new Error("Only banks for the same exam can be merged.");
    const base = QuestionIdentity.deduplicate(existing);
    const byKey = new Map(
      base.questions.map((q) => [QuestionIdentity.key(q), q]),
    );
    let nextId = base.questions.reduce((max, q) => Math.max(max, q.id), 0) + 1;
    const questions = [...base.questions];
    const remap = {}; // incoming question number -> merged question number
    let added = 0,
      duplicates = 0;
    for (const q of incoming.questions) {
      const match = byKey.get(QuestionIdentity.key(q));
      if (match) {
        if (QuestionIdentity.solution(match) !== QuestionIdentity.solution(q))
          throw new Error(
            "Both files contain the same question with different answers. Review question " +
              q.id +
              " in the imported file.",
          );
        remap[q.id] = match.id;
        // Fill in a subject the existing copy is missing.
        if (q.subject && !match.subject) {
          const i = questions.indexOf(match);
          const tagged = { ...match, subject: q.subject };
          questions[i] = tagged;
          byKey.set(QuestionIdentity.key(tagged), tagged);
        }
        duplicates++;
        continue;
      }
      const copy = { ...q, id: nextId++ };
      questions.push(copy);
      byKey.set(QuestionIdentity.key(copy), copy);
      remap[q.id] = copy.id;
      added++;
    }
    // Keep source identifiers from both files so the collector recognizes
    // questions captured in either session.
    const serials = { ...base.serials };
    for (const [serial, id] of Object.entries(incoming.serials || {}))
      if (!(serial in serials) && remap[id]) serials[serial] = remap[id];
    const pick = (a, b) => a || b || "";
    return {
      bank: {
        ...base,
        name: pick(base.name, incoming.name),
        version: pick(base.version, incoming.version),
        versionDate: pick(base.versionDate, incoming.versionDate),
        expectedCount: Math.max(
          base.expectedCount || 0,
          incoming.expectedCount || 0,
          questions.length,
        ),
        questions,
        serials,
        updatedAt: new Date().toISOString(),
      },
      added,
      duplicates,
    };
  },
  // Reject unsupported question types and remote image URLs before persisting imports.
  validate(raw) {
    const fail = (m) => {
      throw new Error(m);
    };
    const str = (v, label) =>
      typeof v === "string" && v.trim() && v.length <= 100000
        ? v
        : fail("Missing or invalid " + label);
    if (!raw || !/^[-a-z0-9]{1,80}$/.test(raw.id))
      fail(
        "Use a unique exam id containing lowercase letters, numbers and hyphens.",
      );
    if (
      !Array.isArray(raw.questions) ||
      !raw.questions.length ||
      raw.questions.length > 20000
    )
      fail("Provide 1–20,000 questions.");
    const ids = new Set();
    const questions = raw.questions.map((q, i) => {
      if (!Number.isSafeInteger(q.id) || q.id < 1 || ids.has(q.id))
        fail("Duplicate or invalid question number at item " + (i + 1));
      ids.add(q.id);
      if (q.type && !["mcq", "order"].includes(q.type))
        fail("Imported questions support multiple choice and ordering.");
      if (
        !Array.isArray(q.options) ||
        q.options.length < 2 ||
        q.options.length > 100
      )
        fail("Question " + q.id + " needs 2–100 choices.");
      const keys = new Set();
      const options = q.options.map((o) => {
        if (!/^[A-Z]{1,2}$/.test(o.key) || keys.has(o.key))
          fail("Invalid or duplicate choice in question " + q.id);
        keys.add(o.key);
        return { key: o.key, text: str(o.text, "choice text") };
      });
      if (
        !Array.isArray(q.answer) ||
        !q.answer.length ||
        new Set(q.answer).size !== q.answer.length ||
        q.answer.some((k) => !keys.has(k))
      )
        fail("Missing or invalid answer for question " + q.id);
      if (q.type === "order" && q.answer.length !== options.length)
        fail("An ordering answer must contain every item exactly once.");
      const explanation = str(
        q.explanation,
        "explanation for question " + q.id,
      );
      const optionExplanations = {};
      for (const o of options)
        optionExplanations[o.key] = q.optionExplanations?.[o.key]
          ? str(q.optionExplanations[o.key], "choice explanation")
          : "The source provides a shared explanation: " + explanation;
      const images = (q.images || []).map((im) => {
        if (
          typeof im !== "string" ||
          !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(im)
        )
          fail(
            "Images must be embedded PNG, JPEG, WebP or GIF data URLs for offline use.",
          );
        return im;
      });
      return {
        id: q.id,
        type: q.type || "mcq",
        stem: str(q.stem, "question text"),
        options,
        answer: [...q.answer],
        explanation,
        optionExplanations,
        images,
        // Optional Pocket Prep subject (e.g. "Security Operations").
        ...(typeof q.subject === "string" && q.subject.trim()
          ? { subject: q.subject.trim().slice(0, 200) }
          : {}),
      };
    });
    if (
      raw.expectedCount !== undefined &&
      (!Number.isSafeInteger(raw.expectedCount) || raw.expectedCount < 1)
    )
      fail("Expected total must be at least the number imported.");
    const serials = {};
    if (raw.serials !== undefined) {
      if (
        !raw.serials ||
        typeof raw.serials !== "object" ||
        Array.isArray(raw.serials)
      )
        fail("Invalid source question identifiers.");
      for (const [serial, id] of Object.entries(raw.serials)) {
        if (!serial || serial.length > 500 || !ids.has(id))
          fail("Invalid source question identifier.");
        Object.defineProperty(serials, serial, { value: id, enumerable: true });
      }
    }
    const duplicateIds = {};
    for (const [oldId, alias] of Object.entries(raw.duplicateIds || {})) {
      if (
        !/^[1-9]\d*$/.test(oldId) ||
        !alias ||
        !ids.has(alias.id) ||
        !alias.keys ||
        typeof alias.keys !== "object"
      )
        fail("Invalid duplicate question mapping.");
      const target = questions.find((question) => question.id === alias.id);
      for (const [key, value] of Object.entries(alias.keys))
        if (
          !/^[A-Z]{1,2}$/.test(key) ||
          !target.options.some((option) => option.key === value)
        )
          fail("Invalid duplicate choice mapping.");
      duplicateIds[oldId] = { id: alias.id, keys: { ...alias.keys } };
    }
    const bank = QuestionIdentity.deduplicate({
      id: raw.id,
      name: str(raw.name, "exam name").slice(0, 200),
      expectedCount: raw.expectedCount || questions.length,
      questions,
      serials,
      ...(typeof raw.source === "string"
        ? { source: raw.source.slice(0, 500) }
        : {}),
      version: typeof raw.version === "string" ? raw.version.slice(0, 200) : "",
      versionDate:
        typeof raw.versionDate === "string"
          ? raw.versionDate.slice(0, 200)
          : "",
      duplicateIds,
      updatedAt: new Date().toISOString(),
    });
    if (bank.questions.length > bank.expectedCount)
      fail("Expected total must be at least the unique question count.");
    return bank;
  },
};
