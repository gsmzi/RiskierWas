param(
    [switch]$Check
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$sourcePath = Join-Path $repositoryRoot 'Data/questions.json'
$targetPath = Join-Path $repositoryRoot 'web/questions-data.js'

$json = [System.IO.File]::ReadAllText($sourcePath).TrimEnd()
$generated = "window.DEFAULT_QUESTIONS = $json;`n"

if ($Check) {
    if (-not [System.IO.File]::Exists($targetPath)) {
        throw "Generated file is missing: $targetPath"
    }

    $current = [System.IO.File]::ReadAllText($targetPath).Replace("`r`n", "`n")
    if ($current -ne $generated.Replace("`r`n", "`n")) {
        throw 'web/questions-data.js is out of date. Run scripts/Sync-QuestionData.ps1.'
    }

    Write-Host 'Question data is synchronized.'
    exit 0
}

[System.IO.File]::WriteAllText($targetPath, $generated, [System.Text.UTF8Encoding]::new($false))
Write-Host "Updated $targetPath from $sourcePath."
