// Registers this example page's one action with the agent runtime. agent-manifest.json
// loads this module through "actions.module"; "actions.agentTools" makes get_fee_letter
// the agent's website_get_fee_letter tool. The fee check itself happens on Karo Desk,
// through ke_school_fees.

/** Karo Desk's public fee checker, as the agent's tools list names it. */
export const FEE_CHECKER = {
  name: "Karo Desk school fee checker",
  network: "https://karo-desk.vercel.app/ke_school_fees",
  link: "https://karo-desk.vercel.app/ke_school_fees",
};

/**
 * Read the fee lines typed on the page: one vote head and its yearly amount per line,
 * such as "Boarding equipment and stores 30,385". A line whose amount can't be read for
 * sure (a minus sign, dots or "k" for thousands, or two amounts) is listed in "unread"
 * and left out, so the agent never sends a guess.
 *
 * :param text: The text box's value.
 * :return: {lines: [{wording, amount}], unread: [line]}
 */
export function readFeeLines(text) {
  const lines = [];
  const unread = [];
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    // The amount is the last number on the line, written as 30,385 or 30385, with an
    // optional "KES" before it and ".00" or "/=" after it.
    const match = line.match(/^(.*?)\s*(?:KES|Kshs?\.?)?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.00)?\s*(?:\/=)?$/i);
    const wording = match ? match[1].replace(/[\s:=\u2013\u2014-]+$/, "").trim() : "";
    const amount = match ? Number(match[2].replace(/,/g, "")) : NaN;
    const unclear = !match
      || !/[A-Za-z]/.test(wording)
      // A minus sign right before the amount ("Activity -500"), not a dash between words
      // and amount ("Activity - 500").
      || (/(^|[\s:=])[-\u2212]$/.test(match[1]) && !/^\s/.test(line.slice(match[1].length)))
      || /\d\.\d{3}(?!\d)/.test(line)
      || /\d\s?k\b/i.test(line)
      || /\d{3,}|\d,\d{3}/.test(wording)
      || amount > 10000000;
    if (unclear) {
      unread.push(line);
      continue;
    }
    lines.push({ wording: wording.slice(0, 120), amount });
  }
  return { lines, unread };
}

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_fee_letter",
      description: "Read the fee letter on this page: the school's category id and label, and each fee line's wording with its yearly amount in KES, plus any line the page could not read and the fee checker's name and link. Changes nothing. Call it first in each turn.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => {
        const select = document.querySelector("#category");
        const { lines, unread } = readFeeLines(document.querySelector("#fee-lines")?.value);
        const category = select?.value || "";
        if (!category) return { ok: false, reason: "Choose the school's category on the page first." };
        if (!lines.length) return { ok: false, reason: "Add the fee lines on the page first: one vote head and its yearly amount per line." };
        return {
          ok: true,
          category,
          categoryLabel: select.selectedOptions[0]?.textContent.trim() || category,
          lines,
          unread,
          checker: FEE_CHECKER,
        };
      },
    });
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
