// The lookout's guard. The board asks the cloud about its tasks through a one-shot `claude -p` run whose only tool is
// RemoteTrigger (board.mjs, "The lookout"). That tool can also create, change and start cloud tasks, and the run reads
// logs that can quote anything a cloud session read. So Claude Code runs this before every tool call of that run
// (a PreToolUse hook, given on the run's own command line), and it lets through two read-only actions and nothing else.
// Exit code 2 refuses the call; the words on stderr go back to the run.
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
