# Puts the branch's newest version into the copy Briggsy plays (C:\wt\gary, port 8787) and brings his room back.
#   powershell -ExecutionPolicy Bypass -File scripts\swap.ps1 -Room CTZD    his room, with its round, seats and cards
#   powershell -ExecutionPolicy Bypass -File scripts\swap.ps1               a new room
#   ... -Phones 1                                                           one phone, for playing alone with the computer players
# He always plays the latest: run it for every version that passed all its checks, without asking, once nobody is playing.
# It stops nothing until it has found exactly one game window, and it copies the saved rooms first.
param([ValidatePattern('^([BCDFGHJKLMNPQRSTVWXZ]{4})?$')][string]$Room = '', [int]$Phones = 4)
$ErrorActionPreference = 'Stop'
$repo = 'C:\wt\gary'
$root = "$repo\projects\something-ate-gary"
$branch = 'origin/claude/werewolf-ultimate-clone-cfpjrh'
$Room = $Room.ToUpper() # the page takes no small letters, and would open a new room

$game = @(Get-CimInstance Win32_Process -Filter "Name='cmd.exe'" | Where-Object { $_.CommandLine -match '/k title Something Ate Gary && pnpm start' })
if ($game.Count -gt 1) { throw "found $($game.Count) game windows" }
if (-not $game -and (Get-NetTCPConnection -LocalPort 8787 -State Listen -ErrorAction SilentlyContinue)) { throw 'the game runs, but not in its own window' }
# The Chrome of this copy's every-seat page, with every window it has: the TV by itself is a second one.
$page = @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -match [regex]::Escape("$root\.chrome-solo") -and $_.CommandLine -notmatch '--type=' } | ForEach-Object { Get-Process -Id $_.ProcessId })

$ErrorActionPreference = 'Continue' # git talks on stderr
git -C $repo fetch -q
if ($LASTEXITCODE) { throw 'git could not fetch' }
if (git -C $repo status --porcelain --untracked-files=no) { throw "$repo has changes of its own" }
$old = git -C $repo log --oneline -1
$ErrorActionPreference = 'Stop'

foreach ($p in $page) { foreach ($i in 1..8) { $p.Refresh(); if ($p.HasExited) { break }; [void]$p.CloseMainWindow(); [void]$p.WaitForExit(1500) } }
if ($game) { taskkill /PID $game[0].ProcessId /T /F | Out-Null; Start-Sleep -Milliseconds 700 }
$busy = Get-NetTCPConnection -LocalPort 8787 -State Listen -ErrorAction SilentlyContinue
if ($busy) { throw "port 8787 is still held by process $($busy[0].OwningProcess)" }
# A folder for each swap: when a version loses a round, the next swap must not delete the only good copy.
$saved = Join-Path $env:TEMP "gary-rooms-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
Copy-Item "$root\.wrangler\state" $saved -Recurse

$ErrorActionPreference = 'Continue'
git -C $repo checkout -q --detach $branch
if ($LASTEXITCODE) { throw 'git could not switch versions' }
Write-Output "version: $(git -C $repo log --oneline -1)", "before:  $old"
# The narrator and the effects are not in this public repo. Without them the game is silent, and otherwise the same.
# Only the clips: that folder also holds notes, scripts and auditions.
New-Item -ItemType Directory -Force "$root\public\sound" | Out-Null
foreach ($kind in 'effect', 'hum', 'line') { if (Test-Path "C:\wt\gary-sounds\$kind") { Copy-Item "C:\wt\gary-sounds\$kind" "$root\public\sound" -Recurse -Force } }
Push-Location $root; pnpm install --frozen-lockfile | Out-Null; $failed = $LASTEXITCODE; Pop-Location
if ($failed) { throw 'pnpm install failed, and the game is stopped' }

# A window opened from a tool ignores Ctrl+C unless this flag is cleared first.
Add-Type -Namespace Win -Name Console -MemberDefinition '[DllImport("kernel32.dll")] public static extern bool SetConsoleCtrlHandler(System.IntPtr h, bool add);'
[void][Win.Console]::SetConsoleCtrlHandler([IntPtr]::Zero, $false)
Remove-Item Env:GARY_BUILT, Env:GARY_STATE, Env:GARY_CARD -ErrorAction SilentlyContinue
Start-Process cmd.exe -ArgumentList '/k title Something Ate Gary && pnpm start' -WorkingDirectory $root
$up = $false
foreach ($i in 1..120) {
  try { if ((Invoke-WebRequest 'http://127.0.0.1:8787/tv' -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200) { $up = $true; break } } catch { }
  Start-Sleep -Milliseconds 500
}
if (-not $up) { throw 'the game did not come up in a minute: look at its window' }

$url = "file:///$($root -replace '\\', '/')/scripts/solo.html?phones=$Phones&port=8787"
if ($Room) { $url += "#$Room" }
Start-Process 'C:\Program Files\Google\Chrome\Application\chrome.exe' -ArgumentList "--user-data-dir=$root\.chrome-solo", '--no-first-run', '--no-default-browser-check', '--start-maximized', '--autoplay-policy=no-user-gesture-required', "--app=`"$url`""
Start-Sleep -Seconds 4
$open = @(Get-Process chrome | Where-Object { $_.MainWindowTitle -match '^Something Ate Gary: every seat' }).Count
Write-Output "game up, every-seat pages open: $open, rooms as they were: $saved"
