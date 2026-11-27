# Génère les icônes PNG de l'app (icons/icon-180.png, 192, 512).
# Utilisation : powershell -ExecutionPolicy Bypass -File tools\make-icons.ps1
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'icons'
New-Item -ItemType Directory -Force $out | Out-Null

foreach ($size in 180, 192, 512) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.TextRenderingHint = 'AntiAliasGridFit'

  # Fond : dégradé violet -> nuit
  $rect = New-Object System.Drawing.Rectangle 0, 0, $size, $size
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, ([System.Drawing.Color]::FromArgb(124, 58, 237)), ([System.Drawing.Color]::FromArgb(15, 15, 23)), 60
  $g.FillRectangle($bg, $rect)

  # Chapeau (Mr. White) : bord + calotte
  $s = $size / 512.0
  $white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(245, 245, 245))
  $red = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 77, 109))
  $g.FillEllipse($white, [float](96 * $s), [float](250 * $s), [float](320 * $s), [float](70 * $s))
  $g.FillRectangle($white, [float](166 * $s), [float](120 * $s), [float](180 * $s), [float](165 * $s))
  $g.FillRectangle($red, [float](166 * $s), [float](225 * $s), [float](180 * $s), [float](34 * $s))

  # Lunettes noires
  $dark = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(15, 15, 23))
  $g.FillEllipse($white, [float](130 * $s), [float](330 * $s), [float](110 * $s), [float](70 * $s))
  $g.FillEllipse($white, [float](272 * $s), [float](330 * $s), [float](110 * $s), [float](70 * $s))
  $g.FillEllipse($dark, [float](142 * $s), [float](340 * $s), [float](86 * $s), [float](50 * $s))
  $g.FillEllipse($dark, [float](284 * $s), [float](340 * $s), [float](86 * $s), [float](50 * $s))
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(245, 245, 245)), ([float](14 * $s))
  $g.DrawLine($pen, [float](236 * $s), [float](360 * $s), [float](276 * $s), [float](360 * $s))

  $file = Join-Path $out "icon-$size.png"
  $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Write-Output "OK $file"
}
