# Erzeugt pro Eintrag in texte.json eine WAV in vertonung\windows (offline, Windows-Stimme).
# Aufruf: .\vertonung\sprechen.ps1 [-Stimme Stefan|Katja|Hedda] [-Quelle texte.json] [-Ziel windows]
param([string]$Stimme = 'Stefan', [string]$Quelle = 'texte.json', [string]$Ziel = 'windows')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media, ContentType = WindowsRuntime]
[void][Windows.Media.SpeechSynthesis.SpeechSynthesisStream, Windows.Media, ContentType = WindowsRuntime]

$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
$asTask = $asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])

$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices |
    Where-Object { $_.Language -eq 'de-DE' -and $_.DisplayName -like "*$Stimme*" } | Select-Object -First 1
if (-not $voice) { throw "Keine deutsche Stimme '$Stimme' gefunden." }
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$synth.Voice = $voice
"Stimme: $($voice.DisplayName)"

$out = Join-Path $PSScriptRoot $Ziel
[void](New-Item -ItemType Directory -Force $out)
$texte = Get-Content (Join-Path $PSScriptRoot $Quelle) -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($e in $texte) {
    $task = $asTask.Invoke($null, @($synth.SynthesizeTextToStreamAsync($e.text)))
    $task.Wait()
    $in = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($task.Result)
    $path = Join-Path $out ($e.id + '.wav')
    $fs = [System.IO.File]::Create($path)
    $in.CopyTo($fs); $fs.Close(); $in.Dispose()
    $b = [System.IO.File]::ReadAllBytes($path)
    $sec = ($b.Length - 44) / [BitConverter]::ToInt32($b, 28)
    '{0}  {1:N2} s' -f $e.id, $sec
}
