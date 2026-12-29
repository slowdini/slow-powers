import fs from "node:fs";

/** @type {import("@cline/sdk").AgentPlugin} */
const SlowPowersPlugin = {
  name: "slow-powers",
  manifest: { capabilities: ["rules"] },

  setup(api) {
    let content;
    try {
      content = fs.readFileSync(
        new URL("../../bootstrap.md", import.meta.url),
        "utf8",
      );
    } catch {
      return;
    }
    if (!content) return;
    api.registerRule({
      id: "slow-powers/bootstrap",
      source: "slow-powers",
      content,
    });
  },
};

export default SlowPowersPlugin;
