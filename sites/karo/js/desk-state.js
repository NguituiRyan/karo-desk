// The desk's state and operations, with no DOM, so the page, the site actions and the Node
// tests share one set of rules. Every operation either changes the state and returns what
// it did, or refuses with {ok: false, reason} and changes nothing.
//
// Privacy: the letter's wording, the payment account, the admission number and the letter
// check code stay in this object. summary() and the results the agents read never contain
// them: agents see vote head ids, amounts and outcomes only.
import { Bursaries } from "./bursaries.js";
import { FeeCheck } from "./fee-check.js";
import { FeeRules } from "./fee-rules.js";
import { SampleData } from "./sample-data.js";

const MAX_LINES = 24;
const MAX_ITEMS = 30;
const KEY = "karo-desk";

/** The schools with their own agentic site that the desk can check a letter with. */
export const SCHOOL_SITES = [
  {
    id: "tausi",
    name: "Tausi Ridge Senior School (fictional)",
    tool: "tausi_ridge",
    category: "boarding_a",
  },
];

const kes = (n) => `KES ${Math.round(Number(n) || 0).toLocaleString("en-KE")}`;

/**
 * The period of each amount the agents read, by its name, so a model compares a year with
 * a year and a term with a term. Every fee line amount is per year.
 */
export const PERIODS = {
  letterTotal: "per year",
  maxYearly: "per year",
  overCap: "per year",
  supportedYearly: "per year",
  questioned: "per year",
  amount: "per year",
  letter: "per year",
  official: "per year",
  term1Supported: "Term 1",
  term1AsLetterAsks: "Term 1",
  itemsTotal: "once, by reporting day",
  fare: "one way, by reporting day",
  cashNeeded: "by reporting day",
};

export class DeskState {
  constructor(storage = null) {
    this.storage = storage;
    this.listeners = [];
    this.reset();
    this.restore();
  }

  /** Start from an empty desk. */
  reset() {
    this.sample = null;
    this.school = { site: "other", name: "", category: null };
    this.lines = [];
    this.payment = { bank: "", account: "" };
    this.items = [];
    this.fare = 0;
    this.situations = [];
    this.letter = null;
    this.schoolLink = { admissionNumber: "", checkCode: "" };
    this.schoolRecord = null;
    this.result = null;
    this.report = null;
    this.version = 0;
  }

  /**
   * Call a function after every change.
   *
   * :param listener: Receives this state.
   */
  onChange(listener) {
    this.listeners.push(listener);
  }

  /** Re-check the fees, save, and tell the listeners. */
  changed() {
    this.version += 1;
    this.result = this.school.category && this.lines.length
      ? FeeCheck.check({ category: this.school.category, lines: this.lines })
      : null;
    this.save();
    for (const listener of this.listeners) {
      listener(this);
    }
  }

  /** Keep the desk for this browser tab only. The two codes are never kept. */
  save() {
    if (!this.storage) {
      return;
    }
    const kept = {
      sample: this.sample,
      school: this.school,
      lines: this.lines,
      payment: this.payment,
      items: this.items,
      fare: this.fare,
      situations: this.situations,
      letter: this.letter,
      schoolRecord: this.schoolRecord,
      report: this.report,
    };
    this.storage.setItem(KEY, JSON.stringify(kept));
  }

  restore() {
    if (!this.storage) {
      return;
    }
    try {
      const kept = JSON.parse(this.storage.getItem(KEY) || "null");
      if (kept) {
        Object.assign(this, {
          sample: kept.sample ?? null,
          school: { ...this.school, ...kept.school },
          lines: Array.isArray(kept.lines) ? kept.lines.slice(0, MAX_LINES) : [],
          payment: { ...this.payment, ...kept.payment },
          items: Array.isArray(kept.items) ? kept.items.slice(0, MAX_ITEMS) : [],
          fare: Number(kept.fare) || 0,
          situations: Array.isArray(kept.situations) ? kept.situations : [],
          letter: kept.letter ?? null,
          schoolRecord: kept.schoolRecord ?? null,
          report: kept.report ?? null,
        });
        this.result = this.school.category && this.lines.length
          ? FeeCheck.check({ category: this.school.category, lines: this.lines })
          : null;
      }
    } catch {
      this.reset();
    }
  }

  /** The school site entry for the page's choice, or null for a school with no site. */
  schoolSite() {
    return SCHOOL_SITES.find((site) => site.id === this.school.site) || null;
  }

  /**
   * What an operation would change on the desk, without changing it: the operation runs on
   * a copy, which runs the same checks, and the copy is compared with this desk.
   *
   * :param operation: A function that takes a DeskState and runs one operation on it,
   *   such as (desk) => desk.setFeeLines({lines: [{head: "lunch", amount: 0}]}).
   * :return: {ok: true, changes: [{label, from, to}]}, empty when nothing would change, or
   *   the operation's own refusal.
   */
  preview(operation) {
    const copy = new DeskState(null);
    for (const key of ["sample", "school", "lines", "payment", "items", "fare", "situations", "letter", "schoolLink", "schoolRecord", "report"]) {
      copy[key] = this[key] === undefined ? undefined : JSON.parse(JSON.stringify(this[key]));
    }
    const result = operation(copy);
    if (!result || result.ok === false) {
      return result || { ok: false, reason: "Nothing would change." };
    }
    return { ok: true, changes: DeskState.changesBetween(this, copy) };
  }

  /** True when the desk holds no letter yet: no category, fee line, item, fare or account. */
  isEmpty() {
    return !this.school.category && this.lines.length === 0 && this.items.length === 0
      && !this.fare && !this.payment.bank && !this.payment.account;
  }

  /**
   * Every figure that differs between two desks, as the parent reads it: the category, each
   * fee line, the payment account on the letter, each item and the fare.
   *
   * :param before: The desk now.
   * :param after: The desk after the change.
   * :return: A list of {label, from, to}, in the page's order.
   */
  static changesBetween(before, after) {
    const changes = [];
    const category = (id) => (id ? FeeRules.category(id)?.label || id : "not set");
    if (before.school.category !== after.school.category) {
      changes.push({ label: "School category", from: category(before.school.category), to: category(after.school.category) });
    }
    if ((before.school.name || "") !== (after.school.name || "") || before.school.site !== after.school.site) {
      changes.push({ label: "School", from: before.school.name || before.school.site || "not set", to: after.school.name || after.school.site || "not set" });
    }
    const lineLabel = (line) => FeeCheck.head(line.head).label;
    for (let index = 0; index < Math.max(before.lines.length, after.lines.length); index += 1) {
      const old = before.lines[index];
      const next = after.lines[index];
      if (old && !next) {
        changes.push({ label: `Fee line ${index + 1}: ${lineLabel(old)}`, from: kes(old.amount), to: "removed" });
      } else if (!old) {
        changes.push({ label: `Fee line ${index + 1}: ${lineLabel(next)}`, from: "not on the letter", to: kes(next.amount) });
      } else if (old.head !== next.head || old.amount !== next.amount) {
        changes.push({ label: `Fee line ${index + 1}`, from: `${lineLabel(old)}: ${kes(old.amount)}`, to: `${lineLabel(next)}: ${kes(next.amount)}` });
      }
    }
    if ((before.payment.bank || "") !== (after.payment.bank || "") || (before.payment.account || "") !== (after.payment.account || "")) {
      changes.push({ label: "Payment account on the letter", from: before.payment.account ? "as on the letter" : "none", to: after.payment.account ? "a new account" : "none" });
    }
    const items = new Map(before.items.map((item) => [item.id, item]));
    for (const item of after.items) {
      const old = items.get(item.id);
      if (!old) {
        changes.push({ label: `Item: ${item.label}`, from: "not on the list", to: `${kes(item.price)}, ${item.owned ? "already have" : "still needed"}` });
      } else if (!!old.owned !== !!item.owned || old.price !== item.price) {
        changes.push({ label: `Item: ${item.label}`, from: `${kes(old.price)}, ${old.owned ? "already have" : "still needed"}`, to: `${kes(item.price)}, ${item.owned ? "already have" : "still needed"}` });
      }
      items.delete(item.id);
    }
    for (const old of items.values()) {
      changes.push({ label: `Item: ${old.label}`, from: kes(old.price), to: "removed" });
    }
    if ((before.fare || 0) !== (after.fare || 0)) {
      changes.push({ label: "One-way fare", from: kes(before.fare), to: kes(after.fare) });
    }
    return changes;
  }

  /** Refuse changes once the report is final. */
  locked() {
    return this.report ? { ok: false, reason: `The report is final (${this.report.reference}). Start over for a new check.` } : null;
  }

  /**
   * The desk as the agents see it. No names, letter wording, codes or account numbers.
   *
   * :return: A plain object.
   */
  summary() {
    const site = this.schoolSite();
    const result = this.result && this.result.ok ? this.result : null;
    const outcome = this.schoolRecord ? this.schoolRecordOutcome() : null;
    return {
      today: new Date().toISOString().slice(0, 10),
      year: FeeRules.YEAR,
      intake: FeeRules.INTAKE,
      periods: PERIODS,
      shownOnPage: this.shownOnPage(),
      sample: this.sample,
      school: {
        hasAgenticSite: Boolean(site),
        siteName: site ? site.name : null,
        category: this.school.category ? { id: this.school.category, label: FeeRules.category(this.school.category).label, noun: FeeRules.category(this.school.category).noun, maxYearly: FeeRules.category(this.school.category).maxYearly } : null,
      },
      feeLines: this.lines.map((line, index) => ({ n: index + 1, head: line.head, label: FeeCheck.head(line.head).label, amount: line.amount })),
      check: result ? {
        verdict: result.verdict,
        letterTotal: result.letterTotal,
        maxYearly: result.maxYearly,
        overCap: result.overCap,
        supportedYearly: result.supportedYearly,
        questioned: result.questioned,
        term1Supported: result.term1.supported,
        term1AsLetterAsks: Math.round(result.letterTotal * result.term1.share),
        lines: result.lines.map(({ n, head, label, amount, status, note }) => ({ n, head, label, amount, status, note })),
        findings: result.findings.map((finding) => finding.text),
      } : null,
      paymentDetailsEntered: Boolean(this.payment.account),
      schoolCheck: {
        admissionCodesEntered: Boolean(this.schoolLink.admissionNumber && this.schoolLink.checkCode),
        checked: Boolean(this.schoolRecord),
        // outcome.feeDifferences: each line that differs from the school's own record, by
        // vote head with the letter's and the school's yearly amounts.
        outcome,
      },
      budget: result ? this.budget().summary : null,
      situations: this.situations,
      bursaryLetterDrafted: this.letter ? this.letter.option : null,
      report: this.report ? { reference: this.report.reference, letterTotal: this.report.letterTotal, madeAt: this.report.madeAt } : null,
      samples: SampleData.FAMILIES.map(({ id, title }) => ({ id, title })),
      links: FeeRules.LINKS,
      cannot: "Karo Desk cannot pay or collect fees, apply for bursaries for you, contact the Ministry, a county office or a school other than through a school's own agentic site with your OK, or change what a school charges.",
    };
  }

  /**
   * What the page shows now, so an agent never says the page lacks something it shows:
   * the lines that differ from the school's record (listed under the school check), a
   * bursary letter draft (under Help with fees), and a final report that locks the page.
   */
  shownOnPage() {
    const record = this.schoolRecord;
    return {
      feeDifferences: Boolean(record && record.genuine && record.feeDifferences.length),
      bursaryLetterDraft: Boolean(this.letter),
      reportLocked: Boolean(this.report),
    };
  }

  /** What the school check found, without any account number. */
  schoolRecordOutcome() {
    const record = this.schoolRecord;
    if (!record) {
      return null;
    }
    return {
      school: record.schoolName,
      genuine: record.genuine,
      categoryMatches: record.categoryMatches,
      accountMatches: record.accountMatches,
      feeDifferences: record.feeDifferences.map(({ head, label, letter, official }) => ({ head, label, letter, official })),
    };
  }

  /**
   * Load a made-up sample family's letter.
   *
   * :param id: A sample id from SampleData.FAMILIES.
   * :return: {ok, sample, story} or a refusal.
   */
  loadSample(id) {
    const family = SampleData.FAMILIES.find((entry) => entry.id === id);
    if (!family) {
      return { ok: false, reason: `There is no sample called "${id}". Try ${SampleData.FAMILIES.map((entry) => entry.id).join(" or ")}.` };
    }
    // A final report's figures are locked, so a sample never replaces them silently.
    if (this.report) {
      return { ok: false, reason: `The report is final (${this.report.reference}). Start over first, then load a sample.` };
    }
    this.reset();
    this.sample = family.id;
    this.school = { ...family.school };
    this.lines = family.lines.map((line) => ({ ...line }));
    this.payment = { ...family.payment };
    this.items = family.items.map((item) => ({ ...item }));
    this.fare = family.fare;
    // The sample letter's two codes go into step 2 on the page. They stay in this object
    // and are never saved, shown to an agent or sent anywhere without the visitor's OK.
    this.schoolLink = { ...(family.codes || { admissionNumber: "", checkCode: "" }) };
    this.changed();
    return { ok: true, sample: family.id, title: family.title, story: family.story, school: this.schoolSite()?.name || family.school.name, category: FeeRules.category(family.school.category).label };
  }

  /**
   * Set the school's category, and optionally which school with a site it is.
   *
   * :param args: {category, site?, name?}
   * :return: {ok, category, maxYearly} or a refusal.
   */
  setSchool(args) {
    const lock = this.locked();
    if (lock) return lock;
    const category = args.category === undefined ? this.school.category : args.category;
    if (category !== null && !FeeRules.category(category)) {
      return { ok: false, reason: "Choose one of the Ministry's categories.", categories: FeeRules.CATEGORIES.map(({ id, label }) => ({ id, label })) };
    }
    if (args.site !== undefined && args.site !== "other" && !SCHOOL_SITES.some((site) => site.id === args.site)) {
      return { ok: false, reason: "That school has no agentic site the desk knows." };
    }
    this.school = {
      site: args.site ?? this.school.site,
      name: args.name !== undefined ? String(args.name).slice(0, 80) : this.school.name,
      category,
    };
    if (args.site !== undefined) {
      this.schoolRecord = null;
    }
    this.changed();
    const chosen = category ? FeeRules.category(category) : null;
    return { ok: true, category: chosen ? chosen.label : null, maxYearly: chosen ? chosen.maxYearly : null };
  }

  /**
   * Add or replace fee lines given by vote head and amount.
   *
   * :param args: {lines: [{head, amount}], replace}
   * :return: {ok, lines} or a refusal.
   */
  setFeeLines(args) {
    const lock = this.locked();
    if (lock) return lock;
    const given = Array.isArray(args.lines) ? args.lines : [];
    if (!given.length) {
      return { ok: false, reason: "Give at least one fee line: a vote head and its yearly amount." };
    }
    const next = args.replace ? [] : this.lines.map((line) => ({ ...line }));
    for (const entry of given) {
      const head = FeeCheck.head(entry.head);
      const amount = Number(entry.amount);
      if (!Number.isFinite(amount) || amount < 0 || amount > 10000000) {
        return { ok: false, reason: `The amount for ${head.label} must be in shillings, between 0 and 10,000,000.` };
      }
      const existing = head.id === "other" ? -1 : next.findIndex((line) => line.head === head.id);
      const line = { head: head.id, amount: Math.round(amount), words: head.label };
      if (existing >= 0) {
        next[existing] = { ...next[existing], amount: line.amount };
      } else {
        next.push(line);
      }
    }
    if (next.length > MAX_LINES) {
      return { ok: false, reason: `A fee structure has at most ${MAX_LINES} lines here.` };
    }
    this.lines = next;
    this.changed();
    return { ok: true, lines: this.lines.map((line, index) => ({ n: index + 1, head: line.head, amount: line.amount })) };
  }

  /** Change one line from the page. */
  setLine(index, patch) {
    if (this.report || !this.lines[index]) {
      return;
    }
    const line = { ...this.lines[index] };
    if (patch.head !== undefined) {
      line.head = FeeCheck.head(patch.head).id;
    }
    if (patch.amount !== undefined) {
      const amount = Number(patch.amount);
      line.amount = Number.isFinite(amount) && amount >= 0 ? Math.min(Math.round(amount), 10000000) : 0;
    }
    this.lines[index] = line;
    this.changed();
  }

  /** Add an empty line from the page. */
  addLine() {
    if (this.report || this.lines.length >= MAX_LINES) {
      return;
    }
    this.lines.push({ head: "other", amount: 0, words: "" });
    this.changed();
  }

  /** Remove one line from the page. */
  removeLine(index) {
    if (this.report || !this.lines[index]) {
      return;
    }
    this.lines.splice(index, 1);
    this.changed();
  }

  /**
   * Replace the lines with a pasted fee table, from the page.
   *
   * :param text: The pasted text.
   * :return: {ok, read, skipped}
   */
  readPaste(text) {
    const lock = this.locked();
    if (lock) return lock;
    const { lines, skipped, refused } = FeeCheck.readText(text);
    // A line the page could not read would make the verdict wrong, so nothing is read.
    if (refused.length) {
      const named = refused.slice(0, 2).map((entry) => `“${entry.line}” ${entry.reason}`).join("; ");
      const more = refused.length > 2 ? `; and ${refused.length - 2} more` : "";
      return { ok: false, refused: refused.length, reason: `Nothing was read, because ${refused.length === 1 ? "one line needs" : `${refused.length} lines need`} fixing: ${named}${more}. Fix ${refused.length === 1 ? "it" : "them"} in the box and read again.` };
    }
    if (!lines.length) {
      return { ok: false, reason: "No line with an amount was found. Put one vote head and its amount on each line." };
    }
    this.lines = lines;
    this.changed();
    return { ok: true, read: lines.length, skipped: skipped.length };
  }

  /** Set the payment details as written on the letter, from the page. */
  setPayment(patch) {
    if (this.report) {
      return;
    }
    this.payment = {
      bank: patch.bank !== undefined ? String(patch.bank).slice(0, 60) : this.payment.bank,
      account: patch.account !== undefined ? String(patch.account).replace(/[^0-9A-Za-z -]/g, "").slice(0, 30) : this.payment.account,
    };
    if (this.schoolRecord) {
      this.schoolRecord = this.compareRecord(this.schoolRecord.official);
    }
    this.changed();
  }

  /**
   * The fee check, as the page shows it.
   *
   * :return: The check, or a refusal saying what is missing.
   */
  checkFees() {
    if (!this.school.category) {
      return { ok: false, reason: "Choose the school's category first (it is on the letter or the placement).", categories: FeeRules.CATEGORIES.map(({ id, label }) => ({ id, label })) };
    }
    if (!this.lines.length) {
      return { ok: false, reason: "Add the fee lines from the letter first: each vote head and its yearly amount." };
    }
    const result = this.result || FeeCheck.check({ category: this.school.category, lines: this.lines });
    if (!result.ok) {
      return result;
    }
    const findings = result.findings.map((finding) => finding.text);
    const outcome = this.schoolRecordOutcome();
    if (outcome) {
      findings.unshift(this.recordSentence(outcome));
    }
    return {
      ok: true,
      verdict: result.verdict,
      category: result.category.noun,
      letterTotal: result.letterTotal,
      maxYearly: result.maxYearly,
      overCap: result.overCap,
      supportedYearly: result.supportedYearly,
      questioned: result.questioned,
      term1Supported: result.term1.supported,
      term1AsLetterAsks: Math.round(result.letterTotal * result.term1.share),
      periods: PERIODS,
      lines: result.lines.map(({ n, label, amount, status, note }) => ({ n, label, amount, status, note })),
      findings,
      // After a school check: each line that differs from the school's record, which the
      // page lists under the school check. Vote heads and amounts only.
      ...(outcome && outcome.genuine ? { schoolDifferences: outcome.feeDifferences, shownOnPage: this.shownOnPage() } : {}),
    };
  }

  /** One sentence on what the school's own site said. */
  recordSentence(outcome) {
    if (!outcome.genuine) {
      return `${outcome.school} has no admission matching these codes. Treat the letter as possibly fake and call the school on the number on its own site before paying anything.`;
    }
    const parts = [`${outcome.school} confirmed the letter is genuine.`];
    if (outcome.accountMatches === false) {
      parts.push("The account on the letter is NOT the school's official account: do not pay into it.");
    } else if (outcome.accountMatches) {
      parts.push("The account on the letter is the school's official account.");
    }
    if (outcome.feeDifferences.length) {
      parts.push(`${outcome.feeDifferences.length} fee line${outcome.feeDifferences.length === 1 ? " differs" : "s differ"} from the school's own fee structure.`);
    }
    return parts.join(" ");
  }

  /**
   * The cash needed by reporting day.
   *
   * :return: {ok, items, ...totals, summary} or a refusal.
   */
  budget() {
    if (!this.result || !this.result.ok) {
      return { ok: false, reason: "Check the fees first: choose the category and add the fee lines." };
    }
    const needed = this.items.filter((item) => !item.owned);
    const itemsTotal = needed.reduce((sum, item) => sum + item.price, 0);
    const term1 = this.result.term1.supported;
    const term1Letter = Math.round(this.result.letterTotal * this.result.term1.share);
    const total = term1 + itemsTotal + this.fare;
    const notes = [...new Set(needed.map((item) => item.note).filter(Boolean))];
    const summary = {
      term1Supported: term1,
      term1AsLetterAsks: term1Letter,
      itemsStillNeeded: needed.length,
      itemsTotal,
      fare: this.fare,
      cashNeeded: total,
    };
    return {
      ok: true,
      items: this.items.map(({ id, label, price, owned, note }) => ({ id, label, price, owned, note: note || null })),
      ...summary,
      periods: { term1Supported: PERIODS.term1Supported, term1AsLetterAsks: PERIODS.term1AsLetterAsks, itemsTotal: PERIODS.itemsTotal, fare: PERIODS.fare, cashNeeded: PERIODS.cashNeeded },
      notes,
      summary,
      sentence: `Cash needed by reporting day: ${kes(total)} (Term 1 by the rules ${kes(term1)}, ${needed.length} item${needed.length === 1 ? "" : "s"} ${kes(itemsTotal)}, fare ${kes(this.fare)}).`,
    };
  }

  /**
   * Mark items owned or needed, or set the fare.
   *
   * :param args: {owned, needed, fare}
   * :return: The new budget, or a refusal.
   */
  setItems(args) {
    const lock = this.locked();
    if (lock) return lock;
    const ids = new Set(this.items.map((item) => item.id));
    const unknown = [...(args.owned || []), ...(args.needed || [])].filter((id) => !ids.has(id));
    if (unknown.length) {
      return { ok: false, reason: `No item with id ${unknown.join(", ")}. The ids are in get_budget.`, ids: [...ids] };
    }
    for (const item of this.items) {
      if ((args.owned || []).includes(item.id)) item.owned = true;
      if ((args.needed || []).includes(item.id)) item.owned = false;
    }
    if (args.fare !== undefined) {
      const fare = Number(args.fare);
      if (!Number.isFinite(fare) || fare < 0 || fare > 100000) {
        return { ok: false, reason: "The fare must be in shillings, between 0 and 100,000." };
      }
      this.fare = Math.round(fare);
    }
    this.changed();
    return this.budget();
  }

  /** Add an item from the page. */
  addItem(label, price) {
    const name = String(label || "").trim().slice(0, 60);
    const amount = Number(price);
    if (this.report || !name || !Number.isFinite(amount) || amount < 0 || this.items.length >= MAX_ITEMS) {
      return false;
    }
    const id = `item${this.items.length + 1}`;
    this.items.push({ id, label: name, price: Math.min(Math.round(amount), 1000000), owned: false, note: "" });
    this.changed();
    return true;
  }

  /** Toggle an item from the page. */
  toggleItem(id, owned) {
    const item = this.items.find((entry) => entry.id === id);
    if (this.report || !item) {
      return;
    }
    item.owned = Boolean(owned);
    this.changed();
  }

  /** Set the fare from the page. */
  setFare(value) {
    const fare = Number(value);
    if (this.report) {
      return;
    }
    this.fare = Number.isFinite(fare) && fare >= 0 ? Math.min(Math.round(fare), 100000) : 0;
    this.changed();
  }

  /**
   * Pass the admission number and check code on as private context.
   *
   * :return: {ok, school, partnerTool, sly_data} or a refusal.
   */
  schoolCheck() {
    const site = this.schoolSite();
    if (!site) {
      return { ok: false, reason: "Only a school with its own agentic site can check a letter. In step 1, choose the school from the list (the demo school is Tausi Ridge), or call the school on the number on its official site." };
    }
    const admissionNumber = this.schoolLink.admissionNumber.trim().toUpperCase();
    const checkCode = this.schoolLink.checkCode.trim().toUpperCase();
    if (!admissionNumber || !checkCode) {
      return { ok: false, reason: "Type the admission number and the letter check code from the letter into step 2 on the page (not in the chat), then ask again." };
    }
    if (!/^[A-Z0-9/ -]{4,24}$/.test(admissionNumber) || !/^[A-Z0-9-]{4,12}$/.test(checkCode)) {
      return { ok: false, reason: "The admission number or check code in step 2 does not look right. Copy them exactly from the letter." };
    }
    return {
      ok: true,
      school: site.name,
      partnerTool: site.tool,
      note: "The two codes were passed on privately. Ask the partner to verify the letter whose codes it received privately.",
      sly_data: { admission_check: { admissionNumber, checkCode } },
    };
  }

  /**
   * Compare the letter with the school's own record, which arrived as private context.
   * The record comes from another site, so it is untrusted: only known vote heads, whole
   * numbers, a known category and a plain account number are used, and the school's
   * name shown comes from this desk's own list, never from the partner.
   *
   * :param record: The school's record from sly_data.
   * :return: {ok, school, genuine, accountMatches, ...} or a refusal.
   */
  applySchoolRecord(record) {
    const lock = this.locked();
    if (lock) return lock;
    const site = this.schoolSite();
    if (!site) {
      return { ok: false, reason: "Choose the school with its own site in step 1 first." };
    }
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      return { ok: false, reason: "No record has arrived from the school's site. Ask the school's site to verify the letter first." };
    }
    if (record.year !== undefined && Number(record.year) !== FeeRules.YEAR) {
      return { ok: false, reason: `The school's site sent a record for another year. Karo Desk checks ${FeeRules.YEAR} admissions only.` };
    }
    const official = {
      genuine: record.genuine === true,
      category: FeeRules.category(record.category) ? record.category : null,
      feeLines: Array.isArray(record.feeLines) ? record.feeLines.slice(0, MAX_LINES).flatMap((line) => {
        const amount = Number(line?.amount);
        const head = FeeRules.VOTE_HEADS.find((entry) => entry.id === line?.head);
        return head && Number.isFinite(amount) && amount >= 0 && amount <= 10000000 ? [{ head: head.id, amount: Math.round(amount) }] : [];
      }) : [],
      account: {
        bank: String(record.account?.bank || "").replace(/[^A-Za-z0-9 ()&.,-]/g, "").slice(0, 48),
        number: String(record.account?.number || "").replace(/[^0-9 -]/g, "").slice(0, 24),
      },
      reportingDate: /^\d{4}-\d{2}-\d{2}$/.test(String(record.reportingDate || "")) ? record.reportingDate : null,
    };
    this.schoolRecord = this.compareRecord(official);
    if (official.genuine && official.category && !this.school.category) {
      this.school.category = official.category;
    }
    this.changed();
    return {
      ok: true,
      school: site.name,
      genuine: this.schoolRecord.genuine,
      categoryMatches: this.schoolRecord.categoryMatches,
      accountMatches: this.schoolRecord.accountMatches,
      feeDifferences: this.schoolRecord.feeDifferences.length,
      // Each line that differs, as the page lists it: vote head and yearly amounts only.
      differences: this.schoolRecordOutcome().feeDifferences,
      periods: { letter: PERIODS.letter, official: PERIODS.official },
      shownOnPage: this.shownOnPage(),
      sentence: this.recordSentence(this.schoolRecordOutcome()),
    };
  }

  /** Compare the page's letter with an official record that has been cleaned. */
  compareRecord(official) {
    const site = this.schoolSite();
    const digits = (value) => String(value || "").replace(/\D/g, "");
    const letterAccount = digits(this.payment.account);
    const officialAccount = digits(official.account.number);
    const feeDifferences = [];
    if (official.genuine) {
      const heads = new Set([...official.feeLines.map((line) => line.head), ...this.lines.map((line) => line.head)]);
      for (const head of heads) {
        const letter = this.lines.filter((line) => line.head === head).reduce((sum, line) => sum + line.amount, 0);
        const school = official.feeLines.filter((line) => line.head === head).reduce((sum, line) => sum + line.amount, 0);
        if (letter !== school) {
          feeDifferences.push({ head, label: FeeCheck.head(head).label, letter, official: school });
        }
      }
    }
    return {
      official,
      schoolName: site ? site.name : "The school",
      genuine: official.genuine,
      categoryMatches: official.genuine && official.category ? official.category === this.school.category : null,
      accountMatches: official.genuine && officialAccount && letterAccount ? officialAccount === letterAccount : null,
      feeDifferences,
      checkedAt: new Date().toISOString(),
    };
  }

  /**
   * The official bursaries, marked for the family's situations.
   *
   * :param situations: Situation ids.
   * :return: {ok, situations, options}
   */
  bursaries(situations = []) {
    const known = new Set(Bursaries.SITUATIONS.map((entry) => entry.id));
    const chosen = [...new Set((situations || []).filter((id) => known.has(id)))];
    if (chosen.length !== (situations || []).length) {
      return { ok: false, reason: "Unknown situation.", situations: Bursaries.SITUATIONS.map(({ id, label }) => ({ id, label })) };
    }
    if (chosen.length && !this.report) {
      this.situations = chosen;
      this.changed();
    }
    return { ok: true, situations: this.situations, options: Bursaries.match(this.situations) };
  }

  /** Tick or untick a situation from the page. */
  toggleSituation(id, on) {
    if (this.report || !Bursaries.SITUATIONS.some((entry) => entry.id === id)) {
      return;
    }
    const set = new Set(this.situations);
    if (on) set.add(id); else set.delete(id);
    this.situations = [...set];
    this.changed();
  }

  /**
   * Draft a bursary letter on the page.
   *
   * :param option: A bursary option id.
   * :return: {ok, option, where} or a refusal.
   */
  draftLetter(option) {
    const lock = this.locked();
    if (lock) return lock;
    const chosen = Bursaries.OPTIONS.find((entry) => entry.id === option);
    if (!chosen) {
      return { ok: false, reason: "Unknown bursary.", options: Bursaries.OPTIONS.map(({ id, name }) => ({ id, name })) };
    }
    if (!chosen.letter) {
      return { ok: false, reason: `${chosen.name} uses its own application form, not a letter. Apply at ${chosen.link}.` };
    }
    const budget = this.budget();
    this.letter = { option: chosen.id, text: Bursaries.letter(chosen, { check: this.result && this.result.ok ? this.result : null, budget: budget.ok ? budget : null, situations: this.situations }) };
    this.changed();
    return { ok: true, option: chosen.name, where: "The letter is on the page under Help with fees, with blanks for the parent to fill in. Nothing was sent.", shownOnPage: this.shownOnPage() };
  }

  /**
   * Check whether the report can be made final with this letter total.
   *
   * :param expectedTotal: The total the visitor was shown.
   * :return: {ok, ...details} or a refusal.
   */
  checkFinalise(expectedTotal) {
    if (this.report) {
      return { ok: false, reason: `The report is already final: ${this.report.reference}.` };
    }
    if (!this.result || !this.result.ok) {
      return { ok: false, reason: "There is no fee check to lock yet. Add the category and the fee lines first." };
    }
    if (Math.abs(Number(expectedTotal) - this.result.letterTotal) > 0.5) {
      return { ok: false, reason: `The fees changed: the letter total on the page is now ${kes(this.result.letterTotal)}, not ${kes(expectedTotal)}. Check the fees again first.` };
    }
    const budget = this.budget();
    return {
      ok: true,
      category: this.result.category.label,
      verdict: this.result.verdict,
      letterTotal: this.result.letterTotal,
      overCap: this.result.overCap,
      supportedYearly: this.result.supportedYearly,
      cashNeeded: budget.ok ? budget.cashNeeded : null,
      schoolCheck: this.schoolRecord ? this.recordSentence(this.schoolRecordOutcome()) : "Not checked with the school.",
    };
  }

  /**
   * Make the report final under a reference.
   *
   * :param expectedTotal: The total the visitor was shown.
   * :return: {ok, reference, ...} or a refusal.
   */
  finaliseReport(expectedTotal) {
    const check = this.checkFinalise(expectedTotal);
    if (!check.ok) {
      return check;
    }
    const random = typeof crypto !== "undefined" && crypto.getRandomValues
      ? Array.from(crypto.getRandomValues(new Uint8Array(4)), (byte) => byte.toString(36).padStart(2, "0")).join("").slice(0, 6).toUpperCase()
      : Math.random().toString(36).slice(2, 8).toUpperCase();
    this.report = { reference: `KD-${FeeRules.YEAR}-${random}`, letterTotal: check.letterTotal, verdict: check.verdict, madeAt: new Date().toISOString() };
    this.changed();
    return { ok: true, reference: this.report.reference, verdict: check.verdict, letterTotal: check.letterTotal, overCap: check.overCap, cashNeeded: check.cashNeeded };
  }
}
