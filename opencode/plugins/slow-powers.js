import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const slowPowersSkillsDir = path.resolve(__dirname, "../../skills");
export const SlowPowersPlugin = async () => {
  const file = new URL("../../bootstrap.md", import.meta.url);
  const bootstrap = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;

  return {
    // Inject skills path into live config so OpenCode discovers slow-powers skills
    // without requiring manual symlinks or config file edits.
    // This works because Config.get() returns a cached singleton — modifications
    // here are visible when skills are lazily discovered later.
    config: async (config) => {
      config.skills = config.skills || {};
      config.skills.paths = config.skills.paths || [];
      if (
        fs.existsSync(slowPowersSkillsDir) &&
        !config.skills.paths.includes(slowPowersSkillsDir)
      ) {
        config.skills.paths.push(slowPowersSkillsDir);
      }
    },

    // OpenCode can reload the original messages on each step or reuse an
    // already transformed array. Keep one copy in the first user message.
    "experimental.chat.messages.transform": async (_input, output) => {
      if (!bootstrap || !output.messages.length) return;
      const firstUser = output.messages.find((m) => m.info.role === "user");
      if (!firstUser?.parts.length) return;

      if (
        firstUser.parts[0]?.type === "text" &&
        firstUser.parts[0].text === bootstrap
      )
        return;

      firstUser.parts.unshift({ type: "text", text: bootstrap });
    },
  };
};
