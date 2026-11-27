# Starts a local LiveKit server in dev mode (key "devkey", secret "secret") reachable from phones on your Wi-Fi.
# Download livekit-server for Windows from https://github.com/livekit/livekit/releases/latest
# and put livekit-server.exe in tools\bin\ (that folder is git-ignored).
$exe = Join-Path $PSScriptRoot 'bin\livekit-server.exe'
if (-not (Test-Path $exe)) {
  Write-Error "Missing $exe. Download the Windows release from https://github.com/livekit/livekit/releases/latest"
  exit 1
}
& $exe --dev --bind 0.0.0.0
