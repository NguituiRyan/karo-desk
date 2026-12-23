/**
 * Keeps an admission number, a letter check code or a PIN typed in the chat away from
 * the AI model. The page's own boxes in step 2 send the codes as private context; a code
 * typed in the chat would otherwise go to the model with the message.
 */
export class PrivateCodes {
  /** What each kind of code looks like, and what the model sees in its place. */
  static PATTERNS = [
    // An admission number such as TRS/G10/1180/2027.
    { pattern: /\b[A-Z]{2,5}\s*\/\s*G\s?\d{1,2}\s*\/\s*\d{1,6}\s*\/\s*\d{2,4}\b/gi, label: "[admission number removed]" },
    // A letter check code such as TR-K7Q4.
    { pattern: /\bTR-[A-Z0-9]{4}\b/gi, label: "[check code removed]" },
    // A PIN or password with its digits, in English, Kiswahili or both: "PIN 4321", "my
    // M-Pesa PIN is 4321", "pin: 4321", "PIN yangu ni 4321", "pin ya M-Pesa ni 4321",
    // "nambari ya siri ni 4321", "namba yangu ya siri 4321", "siri yangu ni 4321". Only
    // these short words may stand between the key word and the digits, so an amount such
    // as "KES 4,321" or "4321 shillings" is never touched.
    { pattern: /\b(pini?|password|passcode|siri)(?![a-z])((?:\s+(?:is|was|number|no|code|my|of|yangu|wangu|ya|la|ni|namba|nambari|m-?pesa)\b\.?)*\s*[:=#-]?\s*)\d[\d ]{2,9}\d\b/gi, label: "$1$2[removed]" },
  ];

  /**
   * The message with every such code replaced by a label.
   *
   * :param text: What the visitor typed.
   * :return: {text, removed}: the message to send, and how many codes were removed.
   */
  static redact(text) {
    let removed = 0;
    let clean = String(text ?? "");
    for (const { pattern, label } of PrivateCodes.PATTERNS) {
      clean = clean.replace(pattern, (...match) => {
        removed += 1;
        return label.replace(/\$(\d)/g, (_, index) => match[Number(index)] ?? "");
      });
    }
    return { text: clean, removed };
  }

  /**
   * Make an engine remove the codes from each message and each mid-turn note before any
   * model reads them. The chat bubble still shows what the visitor typed.
   *
   * :param engine: The runtime engine from boot().
   * :return: The same engine.
   */
  static guard(engine) {
    const streamTurn = engine.streamTurn.bind(engine);
    engine.streamTurn = (text, options) => {
      const stream = streamTurn(PrivateCodes.redact(text).text, options);
      if (typeof stream?.steer === "function") {
        const steer = stream.steer.bind(stream);
        stream.steer = (note) => steer(PrivateCodes.redact(note).text);
      }
      return stream;
    };
    return engine;
  }
}
