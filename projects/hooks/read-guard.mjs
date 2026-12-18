#!/usr/bin/env node
// read-guard.mjs: a PreToolUse hook on Read (~/.claude/settings.json). It refuses a Read that would pour more than
// MAX_CHARS of a text file into the MAIN window, and says how much was asked and what to do instead.
//
// Why (measured 2026-12-18, b9-135): a session reached 43% of its window before its first edit. Reading took about 370K
// tokens, and all the building, testing and measuring after it about 70K. Seven of the last fourteen sessions passed 30%
// within 20 calls. The context watch first spoke at 40%, after the reading was done.
//
// It never blocks: a helper's read (agent_id set: a helper's window is its own), an image, PDF or notebook, or a Read
// with allow_large set to true, the stated way past it when the whole file really is needed.
// Any failure (bad input, a missing file) exits 0 with no output, so the Read runs and reports its own error.
import { readFileSync, statSync } from "node:fs";
import { extname } from "node:path";

export const MAX_CHARS = 20_000; // about 8K tokens, under 1% of the window
const NOT_TEXT = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".pdf", ".ipynb"]);

/** Why this Read is refused, or null when it may run. */
export function refusal(input) {
  if (input.agent_id || input.tool_name !== "Read") return null;
  const { file_path, offset, limit, allow_large } = input.tool_input ?? {};
  if (!file_path || allow_large === true || NOT_TEXT.has(extname(file_path).toLowerCase())) return null;
  if (statSync(file_path).size <= MAX_CHARS) return null;
  const lines = readFileSync(file_path, "utf8").split("\n");
  const from = Math.max(0, (offset ?? 1) - 1);
  const asked = lines.slice(from, limit === undefined ? undefined : from + limit).join("\n").length;
  if (asked <= MAX_CHARS) return null;
  return (
    `This Read would put ${asked.toLocaleString("en-US")} characters in the main window (the limit is ${MAX_CHARS.toLocaleString("en-US")}). ` +
    "Find the lines with Grep and open only those (offset and limit). To understand a big file, send one helper to read it and " +
    "hand back a short map (the global CLAUDE.md, Session Protocol). If the whole text really is needed here, such as a file " +
    "the user asked to see, repeat the Read with allow_large: true. Don't fetch the same text through Bash instead."
  );
}

if (process.argv[1]?.endsWith("read-guard.mjs")) {
  try {
    const reason = refusal(JSON.parse(readFileSync(0, "utf8")));
    if (reason !== null) {
      process.stdout.write(
        JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } }),
      );
    }
  } catch {
    // Never in the way.
  }
}
