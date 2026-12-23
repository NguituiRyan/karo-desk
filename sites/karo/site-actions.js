// Registers Karo Desk's operations with the agent runtime. agent-manifest.json loads this
// module through "actions.module"; only the names in "actions.agentTools" become
// website_<name> tools. Each action wraps a method of the page object (js/app.js), so the
// assistant and the page's own buttons share one set of rules. Operations refuse bad
// input with {ok: false, reason} before changing anything.
import { App } from "./js/app.js";
import { Bursaries } from "./js/bursaries.js";
import { FeeRules } from "./js/fee-rules.js";
import { SampleData } from "./js/sample-data.js";
import { SharedActions } from "./js/shared-actions.js";

const NO_INPUT = { type: "object", properties: {}, additionalProperties: false };

// What the assistant is told when the parent kept the old figures in the page's dialog.
const KEPT = "The parent chose Keep the old figures in the page's own dialog, so nothing changed. Say so in one line. Change a figure only when the parent asks for it in their own words, and do not try this change again unless they do.";

// Added to the description of each write below: the page, not the model, decides.
const ASKS = " The page first shows the parent each figure it would change, old and new, and changes nothing unless they agree; if they keep the old figures, the result says so.";
const GUARDED = ["load_sample", "set_school", "set_fee_lines", "set_items", "apply_school_record"];

class SiteActions {
  static registerActions(actions) {
    for (const definition of SiteActions.definitions()) {
      actions.register(definition);
    }
  }

  static definitions() {
    const definitions = SiteActions.allDefinitions();
    for (const definition of definitions) {
      if (GUARDED.includes(definition.name)) {
        definition.description += ASKS;
      }
    }
    return definitions;
  }

  /**
   * Run one of the assistant's writes only after the parent has seen what it changes.
   * The operation first runs on a copy of the desk; when it would change any figure, the
   * page's own dialog lists each one, old and new, and the write runs only if the parent
   * agrees. So text that claims to be a system order, a letter's wording or the school's
   * reply can never change a figure by itself, whatever the model makes of it.
   *
   * :param operation: Runs the write on a DeskState (the copy first, then the desk).
   * :param apply: Runs the write on the page, after the parent agreed.
   * :param signal: From the runtime; closes the dialog if it gives up on the action.
   * :param options: {askWhenEmpty: false} lets a sample load onto an empty desk unasked.
   * :return: The write's result, the desk's refusal, or {ok: false, keptOldFigures}.
   */
  static async guarded(operation, apply, signal, { askWhenEmpty = true } = {}) {
    const preview = App.page.preview(operation);
    if (!preview.ok) {
      return preview;
    }
    const quiet = preview.changes.length === 0 || (!askWhenEmpty && App.page.state.isEmpty());
    if (!quiet && !await App.page.askChange(preview.changes, signal)) {
      return { ok: false, keptOldFigures: true, reason: KEPT };
    }
    return apply();
  }

  static allDefinitions() {
    return [
      SiteActions.readState(),
      SharedActions.rules(),
      SiteActions.loadSample(),
      SiteActions.setSchool(),
      SiteActions.setFeeLines(),
      SiteActions.checkFees(),
      SiteActions.budget(),
      SiteActions.setItems(),
      SiteActions.schoolCheck(),
      SiteActions.applySchoolRecord(),
      SiteActions.bursaries(),
      SiteActions.draftLetter(),
      SiteActions.finaliseReport(),
      SharedActions.checkFeeStructure(),
    ];
  }

  static readState() {
    return {
      name: "get_desk_state",
      description: "Read the desk: the school (from the page's own list) and its category, the fee lines as vote heads and yearly amounts, the latest fee check (verdict, totals, each line's status and findings), whether the letter was checked with the school and what that found, the reporting-day budget, the family situations ticked, the final report if made, whether the admission number and check code are typed in, the sample families, official links, and what the desk cannot do. Never contains names, admission numbers, check codes or account numbers. Changes nothing. Call it first in each turn: the visitor can also change the page.",
      effect: "read",
      inputSchema: NO_INPUT,
      execute: () => App.page.readState(),
    };
  }

  static loadSample() {
    return {
      name: "load_sample",
      description: "Replace the desk with a made-up sample family's admission letter: 'achieng' (a Category A boarding school letter with extra levies and a payment account that is not the school's, from Tausi Ridge, a fictional school with its own agentic site) or 'baraka' (a day school letter). Call it only when the visitor asks to try a sample or a demo. Returns the sample's story. Then call check_fees.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["sample"],
        properties: {
          sample: { type: "string", enum: SampleData.FAMILIES.map((family) => family.id), description: "The sample the visitor chose." },
        },
      },
      // A sample replaces the whole desk, so it asks unless the desk is empty.
      execute: (args, context) => SiteActions.guarded((desk) => desk.loadSample(args.sample), () => App.page.loadSample(args.sample), context?.signal, { askWhenEmpty: false }),
    };
  }

  static setSchool() {
    return {
      name: "set_school",
      description: "Set the school's category on the page, as the visitor gave it from the letter or the placement. Returns the category and its yearly maximum, or ok false with the list of categories.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["category"],
        properties: {
          category: { type: "string", enum: FeeRules.CATEGORIES.map((entry) => entry.id), description: "The school's category." },
        },
      },
      execute: (args, context) => SiteActions.guarded((desk) => desk.setSchool(args), () => App.page.setSchool(args), context?.signal),
    };
  }

  static setFeeLines() {
    return {
      name: "set_fee_lines",
      description: "Put fee lines the visitor gave in the chat into the page's fee structure: each a vote head and its yearly amount in KES. With replace true the lines replace the page's lines; otherwise they are added, and a line for a vote head already there changes its amount. Then call check_fees. Returns the lines now on the page, or ok false with the reason. The visitor can correct any line on the page.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["lines"],
        properties: {
          replace: { type: "boolean", description: "True to replace every line on the page." },
          lines: {
            type: "array",
            minItems: 1,
            maxItems: 24,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["head", "amount"],
              properties: {
                head: { type: "string", enum: FeeRules.headIds(), description: "The vote head; 'other' for a charge not in the list." },
                amount: { type: "number", minimum: 0, maximum: 10000000, description: "The yearly amount in KES, as the visitor gave it." },
              },
            },
          },
        },
      },
      execute: (args, context) => SiteActions.guarded((desk) => desk.setFeeLines(args), () => App.page.setFeeLines(args), context?.signal),
    };
  }

  static checkFees() {
    return {
      name: "check_fees",
      description: "Check the fee structure on the page against the Ministry's rules for the school's category with the site's own code, and show the result on the page: the verdict (within, review or over), the letter total, the maximum, the amount above it, the amount the rules support, Term 1 by the rules, each line's status with its rule, and findings. It also uses the school's own record if the letter was checked with the school. Report its numbers exactly; never do the sums yourself.",
      effect: "write",
      inputSchema: NO_INPUT,
      execute: () => App.page.checkFees(),
    };
  }

  static budget() {
    return {
      name: "get_budget",
      description: "Read the cash needed by reporting day: Term 1 fees by the rules, the items on the letter the family does not have yet with their prices, and the fare, with notes such as uniforms being buyable from any shop. Changes nothing. Returns ok false when there is no fee check yet.",
      effect: "read",
      inputSchema: NO_INPUT,
      execute: () => App.page.budget(),
    };
  }

  static setItems() {
    return {
      name: "set_items",
      description: "Mark items on the letter's list as already owned or still needed, or set the one-way fare, as the visitor said. Item ids come from get_budget. Returns the new budget.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          owned: { type: "array", maxItems: 30, items: { type: "string", maxLength: 40 }, description: "Ids of items the family already has." },
          needed: { type: "array", maxItems: 30, items: { type: "string", maxLength: 40 }, description: "Ids of items the family still needs." },
          fare: { type: "number", minimum: 0, maximum: 100000, description: "The one-way fare to school in KES." },
        },
      },
      execute: (args, context) => SiteActions.guarded((desk) => desk.setItems(args), () => App.page.setItems(args), context?.signal),
    };
  }

  static schoolCheck() {
    return {
      name: "get_school_check",
      description: "Get ready to check the admission letter with the school's own agentic site. Reads the school chosen on the page and the admission number and letter check code the visitor typed in step 2, and passes the codes on as private context: you never see them, so never ask for them in the chat. Returns the school site's name and the partner tool to ask, or ok false with what the visitor must do first. Changes nothing.",
      effect: "read",
      slyData: { writes: ["admission_check"] },
      inputSchema: NO_INPUT,
      execute: () => App.page.schoolCheck(),
    };
  }

  static applySchoolRecord() {
    return {
      name: "apply_school_record",
      description: "Compare the letter on the page with the school's own record, which the school's site sent back as private context after the partner answered: whether the letter is genuine, the school's category, its official fee structure and its official payment account. The page shows whether the letter's account matches. You see only the outcome, never account numbers. Then call check_fees. Returns ok false when no record has arrived.",
      effect: "write",
      slyData: { reads: ["school_record"] },
      inputSchema: NO_INPUT,
      execute: (args, context) => SiteActions.guarded((desk) => desk.applySchoolRecord(context?.slyData?.school_record), () => App.page.applySchoolRecord(context?.slyData?.school_record), context?.signal),
    };
  }

  static bursaries() {
    return {
      name: "get_bursaries",
      description: "List the official bursaries and scholarships for public senior school learners in Kenya, marking those that fit the family's situation, with who runs each, who qualifies, how to apply and the official link. Pass only the situations the visitor described; they are also ticked on the page. Never pass names.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          situations: { type: "array", maxItems: 10, items: { type: "string", enum: Bursaries.SITUATIONS.map((entry) => entry.id) }, description: "The family situations the visitor described." },
        },
      },
      execute: (args) => App.page.bursaries(args.situations),
    };
  }

  static draftLetter() {
    return {
      name: "draft_bursary_letter",
      description: "Draft a bursary request letter on the page for one option, from the fee check and the budget, with blanks the parent fills in on the page, such as names. The letter stays on the page; nothing is sent. Returns the option and where the letter is.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["option"],
        properties: {
          option: { type: "string", enum: Bursaries.OPTIONS.map((entry) => entry.id), description: "The bursary to write to." },
        },
      },
      execute: (args) => App.page.draftLetter(args.option),
    };
  }

  static finaliseReport() {
    return {
      name: "finalise_report",
      description: "Make the parent's fee report final: lock the fee check, the school check, the budget and the findings under a reference to show the school's board or a bursary committee. It cannot be undone; a change needs a new check. Nothing is paid or sent. Call it only when the visitor asks to finalise or lock the report. Pass the letter total from the latest check_fees. The browser asks the visitor to confirm. Returns the reference, or ok false with the reason, such as the fees having changed.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["expectedTotal"],
        properties: {
          expectedTotal: { type: "number", minimum: 0, maximum: 10000000, description: "The letter total from the latest check_fees or get_desk_state." },
        },
      },
      execute: (args) => App.page.finaliseReport(args.expectedTotal),
    };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
