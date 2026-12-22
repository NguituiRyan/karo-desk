// Boots the open agentic web's reference runtime on this example page. Load it with:
//   <script type="module" src="site.js"></script>
// This example borrows the host site's copy of the runtime, two folders up. On your own site,
// copy the runtime folder from the agentify-website skill next to this file and change
// the two "../../runtime/" paths below to "./runtime/".
const status = document.querySelector("#assistant-status");
const siteBase = new URL("./", import.meta.url).href;

try {
  // Load the runtime here, so a missing or broken runtime is reported too.
  const { boot } = await import("../../runtime/index.js");
  // The runtime reads agent-manifest.json in this folder, then fees_caller.network.json
  // and site-actions.js. The fee check itself runs on Karo Desk, through ke_school_fees.
  await boot("#agent-app", {
    originUrl: siteBase,
    sandboxWorkerUrl: new URL("../../runtime/sandbox-worker.js", siteBase).href,
  });
  status.textContent = "Demo mode: with no key, this host's scripted demo model plays the AI. Ask: Check these fees with Karo Desk. Add your own key in AI model settings to use a real model.";
} catch (error) {
  status.textContent = `The assistant could not load: ${error.message}`;
}
