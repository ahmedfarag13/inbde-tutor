// Builds data/questions/bank.json from the authored source files in data/src/*.txt
// Format per question:
//   ### <id> | <FK> | <CC> | <difficulty 1-3> | <skill>
//   P: age=.. | sex=.. | cc=.. | hx=.. | meds=.. | vitals=.. | find=..     (optional patient box)
//   S: stem
//   A: option text ;; why this option is right/wrong   (prefix * for the correct option)
//   PEARL: takeaway (optional)
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const srcDir = path.join(root, "data/src");
const FK = new Set(["FK1", "FK2", "FK3", "FK4", "FK5", "FK6", "FK7", "FK8", "FK9", "FK10"]);
const CC = new Set(["DTP", "OHM", "PP"]);
const SKILLS = new Set(["recall", "application", "terminology", "calculation"]);
const PKEYS = { age: "age", sex: "sex", cc: "chiefComplaint", hx: "history", meds: "meds", vitals: "vitals", find: "findings" };

const errors = [];
const bank = [];
const ids = new Set();

for (const file of fs.readdirSync(srcDir).filter((f) => f.endsWith(".txt")).sort()) {
  const topic = file.replace(/\.txt$/, "");
  const text = fs.readFileSync(path.join(srcDir, file), "utf8");
  const blocks = text.split(/^###\s+/m).slice(1);
  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    const [id, fk, cc, diff, skill] = lines[0].split("|").map((s) => s.trim());
    const q = { id: `${topic}:${id}`, topic, fk, cc, difficulty: Number(diff), skill, stem: "", options: [], why: [], answer: -1 };
    for (const l of lines.slice(1)) {
      if (l.startsWith("P:")) {
        q.patient = {};
        for (const part of l.slice(2).split(" | ")) {
          const i = part.indexOf("=");
          const k = part.slice(0, i).trim();
          if (!PKEYS[k]) errors.push(`${q.id}: bad patient key ${k}`);
          q.patient[PKEYS[k]] = part.slice(i + 1).trim();
        }
      } else if (l.startsWith("S:")) q.stem = l.slice(2).trim();
      else if (l.startsWith("PEARL:")) q.pearl = l.slice(6).trim();
      else if (/^\*?[A-E]:/.test(l)) {
        const correct = l.startsWith("*");
        const body = l.replace(/^\*?[A-E]:\s*/, "");
        const [opt, why] = body.split(";;").map((s) => s?.trim());
        if (correct) q.answer = q.options.length;
        q.options.push(opt);
        q.why.push(why || "");
      } else errors.push(`${q.id}: unparsed line: ${l.slice(0, 60)}`);
    }
    if (ids.has(q.id)) errors.push(`${q.id}: duplicate id`);
    ids.add(q.id);
    if (!FK.has(fk)) errors.push(`${q.id}: bad FK ${fk}`);
    if (!CC.has(cc)) errors.push(`${q.id}: bad CC ${cc}`);
    if (![1, 2, 3].includes(q.difficulty)) errors.push(`${q.id}: bad difficulty`);
    if (!SKILLS.has(skill)) errors.push(`${q.id}: bad skill ${skill}`);
    if (!q.stem) errors.push(`${q.id}: no stem`);
    if (q.options.length < 4) errors.push(`${q.id}: ${q.options.length} options`);
    if (q.answer < 0) errors.push(`${q.id}: no correct answer marked`);
    if (q.why.some((w) => !w)) errors.push(`${q.id}: missing explanation`);
    if (new Set(q.options).size !== q.options.length) errors.push(`${q.id}: duplicate options`);
    bank.push(q);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
// Deterministic shuffle per question id so the correct answer is spread evenly over A-E,
// while ids and order stay stable between builds (saved attempts keep pointing at the same option).
function seeded(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    return (h >>> 0) / 4294967296;
  };
}
for (const q of bank) {
  const rnd = seeded(q.id);
  const idx = q.options.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  q.options = idx.map((i) => q.options[i]);
  q.why = idx.map((i) => q.why[i]);
  q.answer = idx.indexOf(q.answer);
}
fs.mkdirSync(path.join(root, "data/questions"), { recursive: true });
fs.writeFileSync(path.join(root, "data/questions/bank.json"), JSON.stringify(bank));
const byTopic = {};
const pos = [0, 0, 0, 0, 0];
for (const q of bank) {
  byTopic[q.topic] = (byTopic[q.topic] || 0) + 1;
  pos[q.answer]++;
}
console.log(`bank: ${bank.length} questions, ${bank.filter((q) => q.patient).length} case-based`);
console.log("answer positions:", pos.join(" "));
console.log(Object.entries(byTopic).map(([k, v]) => `${k}:${v}`).join("  "));
