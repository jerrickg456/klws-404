# Generates the walkthrough voiceover with a built-in Windows voice (offline).
#   powershell -ExecutionPolicy Bypass -File scripts/video/voice.ps1
# Reads scripts/video/voiceover.json, writes video-out/voice/NN.wav + durations.json.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$cfg = Get-Content (Join-Path $PSScriptRoot 'voiceover.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$out = Join-Path $root 'video-out\voice'
New-Item -ItemType Directory -Force $out | Out-Null

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() |
  Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } |
  Select-Object -First 1
function Wait-WinRT($op, [Type]$type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait() | Out-Null
  $task.Result
}

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -eq $cfg.voice } | Select-Object -First 1
if (-not $voice) { throw "Voice '$($cfg.voice)' is not installed." }
$synth.Voice = $voice

$durations = @()
for ($i = 0; $i -lt $cfg.lines.Count; $i++) {
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='$($voice.Language)'><prosody rate='$($cfg.rate)'>$($cfg.lines[$i])</prosody></speak>"
  $stream = Wait-WinRT ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $size = [uint32]$stream.Size
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $null = Wait-WinRT ($reader.LoadAsync($size)) ([uint32])
  $bytes = New-Object byte[] $size
  $reader.ReadBytes($bytes)
  $file = Join-Path $out ('{0:D2}.wav' -f $i)
  [IO.File]::WriteAllBytes($file, $bytes)
  $byteRate = [BitConverter]::ToUInt32($bytes, 28)
  $secs = [math]::Round(($size - 44) / $byteRate, 2)
  $durations += $secs
  Write-Output ('{0:D2}.wav  {1,5}s  {2}' -f $i, $secs, ($cfg.lines[$i] -replace '<[^>]+>', ''))
}
($durations | ConvertTo-Json -Compress) | Set-Content (Join-Path $out 'durations.json') -Encoding ASCII
Write-Output ("total speech: {0}s" -f [math]::Round(($durations | Measure-Object -Sum).Sum, 1))
