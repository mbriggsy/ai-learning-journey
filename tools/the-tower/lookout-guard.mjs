// The lookout's guard. The board asks the cloud about its tasks through a one-shot `claude -p` run whose only tool is
// RemoteTrigger (board.mjs, "The lookout"). That tool can also create, change and start cloud tasks, and the run reads
// logs that can quote anything a cloud session read. So Claude Code runs this before every tool call of that run
// (a PreToolUse hook, given on the run's own command line). It lets the two actions that only read go through (exit
// code 0) and refuses everything else (exit code 2; the words on stderr go back to the run).
//
// It fails closed, measured 2026-12-23 on Claude Code 2.1.357:
//   - the board gives the hook as `node guard || exit 2`, so a guard that is missing or crashes is a refusal too
//     (without that wrap, a missing guard let the call through: a hook that fails any other way does not block);
//   - before each look the board runs this script against one forbidden call and one allowed call, and starts nothing
//     unless it answers 2 and 0 (`guardHolds` in board.mjs).
// Not covered: a Claude Code that ignored hooks given with --settings altogether. A permission rule cannot stand in
// for the hook: with RemoteTrigger under an "ask" rule, a hook's "allow" did not let the read-only calls through.
let text = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (d) => (text += d))
process.stdin.on('end', () => {
  let call
  try {
    call = JSON.parse(text)
  } catch {
    call = null
  }
  const action = call?.tool_input?.action
  if (call?.tool_name === 'RemoteTrigger' && (action === 'list_runs' || action === 'get_run_log')) process.exit(0)
  console.error('The lookout only reads: RemoteTrigger list_runs and get_run_log. This call is refused.')
  process.exit(2)
})
