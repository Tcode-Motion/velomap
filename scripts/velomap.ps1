param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$ArgsList
)
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$CliPath = Join-Path (Split-Path -Parent $ScriptDir) "bin\velomap.js"
if (-not $ArgsList -or $ArgsList.Count -eq 0) {
    $ArgsList = @("scan", ".")
}
& node $CliPath @ArgsList
