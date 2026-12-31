@echo off
rem Double-click to see your slideshow on this computer. Run it again after adding photos.
cd /d "%~dp0"
if not exist "assets\photos\" (
  echo Please extract the whole everframe zip first, then run this file from inside the folder.
  pause
  exit /b 1
)
set "SELF=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $code = [IO.File]::ReadAllText($env:SELF); iex $code.Substring($code.IndexOf('#LIST' + '#') + 6)"
if errorlevel 1 (
  echo The photo list could not be made.
  pause
  exit /b 1
)
start "" "index.html"
exit /b 0

#LIST#
$folder = Join-Path (Get-Location).Path 'assets/photos'
$all = @(Get-ChildItem -LiteralPath $folder -Recurse -File | ForEach-Object {
  $_.FullName.Substring($folder.Length + 1).Replace('\', '/')
} | Sort-Object { [regex]::Replace($_, '\d+', { param($m) $m.Value.PadLeft(30, '0') }) })
$plays = @($all | Where-Object { $_ -match '\.(jpe?g|png|webp|gif|avif|mp4|m4v|mov|webm)$' })
$skipped = @($all | Where-Object { $_ -match '\.(heic|heif|avi|mkv|wmv|3gp|tiff?|bmp)$' })
$toList = { param($names) '[' + ((@($names) | Where-Object { $_ } | ForEach-Object { ConvertTo-Json ([string]$_) }) -join ",`n  ") + ']' }
$text = "window.EVERFRAME_SKIPPED = " + (& $toList $skipped) + ";`nwindow.EVERFRAME_PHOTOS = " + (& $toList $plays) + ";`n"
[IO.File]::WriteAllText((Join-Path (Get-Location).Path 'assets/photos.js'), $text, (New-Object Text.UTF8Encoding $false))
Write-Host ("{0} photos and videos found." -f $plays.Count)
