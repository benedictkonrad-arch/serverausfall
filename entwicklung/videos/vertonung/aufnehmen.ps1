# Aufnahmefenster: zeigt die Texte aus texte.json einzeln und speichert je eine WAV
# nach vertonung\aufnahme. Offline, nimmt nur nach Klick auf "Aufnehmen" auf.
# Stimmprobe fuer die KI-Stimme: .\aufnehmen.ps1 -Texte stimmprobe.json -Ziel stimmprobe -Titel 'Stimmprobe einsprechen'
param([string]$Texte = 'texte.json', [string]$Ziel = 'aufnahme', [string]$Titel = 'Bubble Sort einsprechen')
$textDatei = $Texte   # PowerShell unterscheidet $Texte und $texte nicht
Remove-Variable Texte
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type -Namespace Win -Name Mci -MemberDefinition @'
[DllImport("winmm.dll", CharSet = CharSet.Unicode)]
public static extern int mciSendString(string cmd, System.Text.StringBuilder ret, int len, IntPtr cb);
[DllImport("winmm.dll", CharSet = CharSet.Unicode)]
public static extern bool mciGetErrorString(int err, System.Text.StringBuilder buf, int len);
'@
function Invoke-Mci([string]$cmd) {
    $r = [Win.Mci]::mciSendString($cmd, $null, 0, [IntPtr]::Zero)
    if ($r -ne 0) {
        $sb = New-Object System.Text.StringBuilder 256
        [void][Win.Mci]::mciGetErrorString($r, $sb, 256)
        throw "$cmd : $sb"
    }
}
function Open-Recorder {
    Invoke-Mci 'open new type waveaudio alias rec'
    Invoke-Mci 'set rec time format ms bitspersample 16 channels 1 samplespersec 44100 bytespersec 88200 alignment 2'
}
function Close-Recorder { [void][Win.Mci]::mciSendString('close rec', $null, 0, [IntPtr]::Zero) }

$dir = Join-Path $PSScriptRoot $Ziel
[void](New-Item -ItemType Directory -Force $dir)
$texte = @(Get-Content (Join-Path $PSScriptRoot $textDatei) -Raw -Encoding UTF8 | ConvertFrom-Json | ForEach-Object { $_ })
$script:i = 0
$script:recording = $false
$script:start = $null
$player = New-Object System.Media.SoundPlayer
function Get-TakePath { Join-Path $dir ($texte[$script:i].id + '.wav') }

# Laenge und Spitzenpegel (0..1) der 16-Bit-Aufnahme
function Measure-Take([string]$path) {
    $b = [System.IO.File]::ReadAllBytes($path)
    $peak = 0
    for ($k = 44; $k -lt $b.Length - 1; $k += 32) {
        $v = [Math]::Abs([int][BitConverter]::ToInt16($b, $k))
        if ($v -gt $peak) { $peak = $v }
    }
    @{ Sec = ($b.Length - 44) / 88200; Peak = $peak / 32768 }
}

$form = New-Object System.Windows.Forms.Form
$form.Text = $Titel
$form.ClientSize = New-Object System.Drawing.Size(860, 430)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedSingle'
$form.MaximizeBox = $false
$form.TopMost = $true

$head = New-Object System.Windows.Forms.Label
$head.SetBounds(30, 20, 800, 30)
$head.Font = New-Object System.Drawing.Font('Segoe UI', 12)
$body = New-Object System.Windows.Forms.Label
$body.SetBounds(30, 60, 800, 220)
$body.Font = New-Object System.Drawing.Font('Segoe UI', 21)
$status = New-Object System.Windows.Forms.Label
$status.SetBounds(30, 290, 800, 40)
$status.Font = New-Object System.Drawing.Font('Segoe UI', 12)

function New-Button([string]$text, [int]$x, [int]$w) {
    $b = New-Object System.Windows.Forms.Button
    $b.Text = $text
    $b.SetBounds($x, 345, $w, 55)
    $b.Font = New-Object System.Drawing.Font('Segoe UI', 13)
    $b
}
$bPrev = New-Button 'Vorheriger' 30 150
$bRec = New-Button 'Aufnehmen' 200 260
$bPlay = New-Button 'Abspielen' 480 160
$bNext = New-Button 'Weiter' 660 170
$form.Controls.AddRange(@($head, $body, $status, $bRec, $bPlay, $bNext, $bPrev))

function Update-View {
    $e = $texte[$script:i]
    $opt = if ($e.optional) { '  (freiwillig)' } else { '' }
    $head.Text = "Text $($script:i + 1) von $($texte.Count)$opt"
    $body.Text = $e.text
    $path = Get-TakePath
    $has = Test-Path $path
    $status.ForeColor = [System.Drawing.Color]::Black
    if ($has) {
        $m = Measure-Take $path
        $status.Text = 'Aufgenommen: {0:N1} s' -f $m.Sec
        $status.ForeColor = [System.Drawing.Color]::DarkGreen
        if ($m.Peak -lt 0.03) { $status.Text += ' - fast nichts zu hoeren. Mikrofon pruefen!'; $status.ForeColor = [System.Drawing.Color]::Firebrick }
        elseif ($m.Peak -gt 0.99) { $status.Text += ' - zu laut, bitte etwas mehr Abstand.'; $status.ForeColor = [System.Drawing.Color]::Firebrick }
    } else { $status.Text = 'Noch nicht aufgenommen.' }
    $bRec.Text = if ($has) { 'Neu aufnehmen' } else { 'Aufnehmen' }
    $bRec.BackColor = [System.Drawing.Color]::Gainsboro
    $bPlay.Enabled = $has
    $bPrev.Enabled = $script:i -gt 0
    $bNext.Enabled = $true
    $bNext.Text = if ($script:i -eq $texte.Count - 1) { 'Fertig' } else { 'Weiter' }
}

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 100
$timer.Add_Tick({ $status.Text = 'Aufnahme ... {0:N1} s' -f ((Get-Date) - $script:start).TotalSeconds })

function Stop-Take([bool]$save) {
    $timer.Stop()
    $script:recording = $false
    $tmp = Join-Path $env:TEMP 'bubble_take.wav'
    try {
        Invoke-Mci 'stop rec'
        if ($save) {
            Invoke-Mci "save rec `"$tmp`""
            Close-Recorder
            Move-Item $tmp (Get-TakePath) -Force
        }
    } finally { Close-Recorder }
}

$bRec.Add_Click({
    try {
        if ($script:recording) { Stop-Take $true; Update-View; return }
        $player.Stop()
        Open-Recorder
        Invoke-Mci 'record rec'
        $script:recording = $true
        $script:start = Get-Date
        $bRec.Text = 'Stopp'
        $bRec.BackColor = [System.Drawing.Color]::LightCoral
        $status.ForeColor = [System.Drawing.Color]::Firebrick
        $bPlay.Enabled = $false; $bPrev.Enabled = $false; $bNext.Enabled = $false
        $timer.Start()
    } catch {
        Close-Recorder
        $script:recording = $false
        $timer.Stop()
        Update-View
        [void][System.Windows.Forms.MessageBox]::Show($form, "Aufnahme fehlgeschlagen:`n$($_.Exception.Message)", 'Mikrofon')
    }
})
$bPlay.Add_Click({ $player.SoundLocation = Get-TakePath; $player.Load(); $player.Play() })
$bPrev.Add_Click({ $player.Stop(); $script:i--; Update-View; [void]$bRec.Focus() })
$bNext.Add_Click({
    $player.Stop()
    if ($script:i -eq $texte.Count - 1) { $form.Close(); return }
    $script:i++; Update-View; [void]$bRec.Focus()
})
$form.Add_FormClosing({ if ($script:recording) { Stop-Take $false } })

# Nur pruefen, ob sich das Aufnahmegeraet oeffnen laesst (nimmt nichts auf)
Open-Recorder; Close-Recorder
Update-View
[void]$form.ShowDialog()

foreach ($e in $texte) {
    $p = Join-Path $dir ($e.id + '.wav')
    if (Test-Path $p) { $m = Measure-Take $p; '{0}  {1:N2} s  Pegel {2:N2}' -f $e.id, $m.Sec, $m.Peak }
    else { "$($e.id)  FEHLT" }
}
