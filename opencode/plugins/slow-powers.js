import fs from "node:fs";

export const SlowPowersPlugin = async () => {
  const file = new URL("../../bootstrap.md", import.meta.url);
  const bootstrap = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;

  return {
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
