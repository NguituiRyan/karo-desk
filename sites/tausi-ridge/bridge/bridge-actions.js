// The actions this site shares through its action bridge. The bridge frame has no school
// page, so this module imports only the school's data code.
//
// verify_admission confirms a parent's admission letter for the fee-check site the parent
// chose. The parent typed the admission number and the letter check code into that site's
// page; they reach this frame as private context (sly_data), and the school's record goes
// back the same way. No AI model sees either.
import { SchoolState } from "../js/school-state.js";

class BridgeActions {
  /** The fee-check site allowed to verify a letter: Karo Desk. */
  static CALLERS = ["https://karo-desk.vercel.app"];

  /**
   * Karo Desk's local dev server (scripts/dev.mjs). Allowed only when this bridge is itself
   * served from this machine, as by scripts/dev.mjs, so the deployed bridge never accepts
   * a local origin.
   */
  static DEV_CALLERS = ["http://127.0.0.1:8092"];

  /**
   * The origins that may call verify_admission from where this bridge is served.
   *
   * :param host: The bridge page's host name; the current page's by default.
   * :return: The production callers, plus the dev server's on localhost or 127.0.0.1.
   */
  static callers(host = globalThis.location?.hostname) {
    const local = host === "localhost" || host === "127.0.0.1";
    return local ? [...BridgeActions.CALLERS, ...BridgeActions.DEV_CALLERS] : [...BridgeActions.CALLERS];
  }

  static registerActions(actions) {
    actions.register({
      name: "verify_admission",
      description: "Verify the Grade 10 admission letter whose admission number and letter check code reached Tausi Ridge Senior School as private context. It takes no arguments: the codes arrive privately, so never ask for them. Returns whether the letter is genuine and the school's category; the school's official fee structure, payment account and reporting date go back to the fee-check site as private context that no model reads.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.callers(),
      slyData: {
        reads: ["admission_check"],
        writes: ["school_record"],
      },
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: (args, context) => SchoolState.verify(context?.slyData?.admission_check),
    });
    actions.register({
      name: "get_reporting_info",
      description: "Read Tausi Ridge Senior School's public Grade 10 reporting details for 2027: the reporting day, what to bring, the yearly fee structure by vote head, the term split, and the only official payment account. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: ["*"],
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => SchoolState.reportingInfo(),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
