$ErrorActionPreference = 'Stop'
& node (Join-Path $PSScriptRoot 'publish-stage03-checklist.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
