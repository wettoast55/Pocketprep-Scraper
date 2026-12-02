// Run with: node scripts/test-merge.cjs  (from the extension folder)
const fs = require("fs"),
  vm = require("vm"),
  assert = require("assert/strict");
const context = { structuredClone };
vm.createContext(context);
for (const file of ["question-identity.js", "store.js"])
  vm.runInContext(fs.readFileSync("./" + file, "utf8"), context);
const { ExamStore } = context;

const q = (id, stem, answer = "A", opts = ["Yes", "No"]) => ({
  id,
  stem,
  options: opts.map((text, i) => ({ key: "AB"[i], text })),
  answer: [answer],
  explanation: "Because.",
});
const bank = (questions, extra = {}) =>
  ExamStore.validate({
    id: "pp-test",
    name: "Test",
    expectedCount: 1200,
    questions,
    ...extra,
  });

// Session 1: questions 1-3. Session 2 (other browser): 2 overlap, 2 new,
// numbered from 1 again and with choices shuffled on one overlap.
const first = bank([q(1, "Q one"), q(2, "Q two"), q(3, "Q three")], {
  serials: { s1: 1, s2: 2, s3: 3 },
});
const second = bank(
  [
    q(1, "Q two"),
    q(2, "Q three", "B", ["No", "Yes"]),
    q(3, "Q four"),
    q(4, "Q five"),
  ],
  { serials: { s2: 1, s4: 3, s5: 4 } },
);
const { bank: merged, added, duplicates } = ExamStore.merge(first, second);
assert.equal(added, 2);
assert.equal(duplicates, 2);
assert.deepEqual(
  JSON.parse(JSON.stringify(merged.questions.map((x) => [x.id, x.stem]))),
  [
    [1, "Q one"],
    [2, "Q two"],
    [3, "Q three"],
    [4, "Q four"],
    [5, "Q five"],
  ],
);
assert.equal(merged.serials.s4, 4);
assert.equal(merged.serials.s5, 5);
assert.equal(merged.serials.s2, 2);
assert.equal(merged.expectedCount, 1200);
// Merged result must still pass import validation.
assert.equal(ExamStore.validate(JSON.parse(JSON.stringify(merged))).questions.length, 5);

// Same question, different answer -> refuse to merge.
assert.throws(
  () => ExamStore.merge(first, bank([q(1, "Q one", "B")])),
  /different answers/,
);
// Different exams -> refuse.
assert.throws(() =>
  ExamStore.merge(first, { ...second, id: "pp-other" }),
);
console.log("merge tests passed");
