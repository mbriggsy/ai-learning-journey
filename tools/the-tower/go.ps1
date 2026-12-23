# The Tower's one action: bring a session's terminal tab to the front.
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File go.ps1 -Name "b9-155" -SessionPid 9276
#
# board.mjs runs this when a lamp is double-clicked. It walks up from the session's process to the Windows Terminal
# that hosts it, finds the tab whose title is the session's name (Claude Code puts a status mark in front of it),
# selects that tab, and raises its window. It changes nothing else. Prints one line: "ok", or why not.
param([string]$Name, [int]$SessionPid)
$ErrorActionPreference = 'Stop'
try {
  Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes

  # the terminal that hosts this session: the first Windows Terminal among its process's parents
  $procs = @{}
  foreach ($p in Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, Name) { $procs[[int]$p.ProcessId] = $p }
  $hostPid = 0; $cur = $SessionPid
  for ($i = 0; $i -lt 10 -and $procs.ContainsKey($cur); $i++) {
    if ($procs[$cur].Name -eq 'WindowsTerminal.exe') { $hostPid = $cur; break }
    $cur = [int]$procs[$cur].ParentProcessId
  }
  if (-not $hostPid) { 'not in Windows Terminal'; exit 2 }

  # every window of that terminal, and in each the tab named for the session
  $auto = [System.Windows.Automation.AutomationElement]
  $ofHost = New-Object System.Windows.Automation.PropertyCondition($auto::ProcessIdProperty, $hostPid)
  $isTab = New-Object System.Windows.Automation.PropertyCondition($auto::ControlTypeProperty, [System.Windows.Automation.ControlType]::TabItem)
  $window = $null; $tab = $null
  foreach ($w in $auto::RootElement.FindAll([System.Windows.Automation.TreeScope]::Children, $ofHost)) {
    foreach ($t in $w.FindAll([System.Windows.Automation.TreeScope]::Descendants, $isTab)) {
      $title = $t.Current.Name
      if ($title -eq $Name -or $title.EndsWith(' ' + $Name)) { $window = $w; $tab = $t; break }
    }
    if ($tab) { break }
  }
  if (-not $tab) { 'no tab has that name'; exit 3 }

  $tab.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern).Select()

  Add-Type -Namespace Tower -Name Win -MemberDefinition @'
[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int how);
[DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
[DllImport("user32.dll")] public static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
'@
  $h = [IntPtr]$window.Current.NativeWindowHandle
  if ([Tower.Win]::IsIconic($h)) { [void][Tower.Win]::ShowWindow($h, 9) } # restore it if it is minimised
  [void][Tower.Win]::SetForegroundWindow($h)
  if ([Tower.Win]::GetForegroundWindow() -ne $h) {
    # Windows lets a background program raise a window only right after a key press: a tap of Alt is the usual one
    [Tower.Win]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [Tower.Win]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
    [void][Tower.Win]::SetForegroundWindow($h)
  }
  if ([Tower.Win]::GetForegroundWindow() -ne $h) { 'the tab is selected, but Windows kept the window behind'; exit 4 }
  'ok'; exit 0
} catch {
  'failed: ' + $_.Exception.Message; exit 1
}
