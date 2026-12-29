// Behavioral tests for the OpenCode plugin's bootstrap injection.
//
// OpenCode reruns `experimental.chat.messages.transform` on every agent step,
// sometimes over a message array the hook already transformed.
import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "../harness/spec";

const PLUGIN_PATH = path.join(REPO_ROOT, "opencode/plugins/slow-powers.js");
const bootstrap = fs.readFileSync(path.join(REPO_ROOT, "bootstrap.md"), "utf8");

interface Part {
  type: string;
  text?: string;
}

interface Message {
  info: { role: string };
  parts: Part[];
}

type Transform = (
  input: unknown,
  output: { messages: Message[] },
) => Promise<void>;

const loadTransform = async (): Promise<Transform> => {
  const { SlowPowersPlugin } = await import(PLUGIN_PATH);
  const hooks = await SlowPowersPlugin();
  return hooks["experimental.chat.messages.transform"];
};

const userRequest = "Fix the flaky pagination test.";

const conversation = (): Message[] => [
  { info: { role: "user" }, parts: [{ type: "text", text: userRequest }] },
];

describe("OpenCode bootstrap injection", () => {
  test("the plugin contributes only the message transform", async () => {
    const { SlowPowersPlugin } = await import(PLUGIN_PATH);
    expect(Object.keys(await SlowPowersPlugin())).toEqual([
      "experimental.chat.messages.transform",
    ]);
  });

  test("prepends bootstrap.md to the first user message", async () => {
    const transform = await loadTransform();
    const output = { messages: conversation() };

    await transform({}, output);

    expect(output.messages[0].parts.map((part) => part.text)).toEqual([
      bootstrap,
      userRequest,
    ]);
  });

  test("keeps the goals when the user quotes their opening line", async () => {
    const transform = await loadTransform();
    const quote = bootstrap.split("\n")[0];
    const output = { messages: conversation() };
    output.messages[0].parts[0].text = quote;

    await transform({}, output);

    expect(output.messages[0].parts.map((part) => part.text)).toEqual([
      bootstrap,
      quote,
    ]);
  });

  test("injects once when the transform reruns on its own output", async () => {
    const transform = await loadTransform();
    const output = { messages: conversation() };

    await transform({}, output);
    await transform({}, output);

    expect(output.messages[0].parts.map((part) => part.text)).toEqual([
      bootstrap,
      userRequest,
    ]);
  });
});
