$files = git ls-files
$unref = @()
foreach ($f in $files) {
  if ($f -match '^(node_modules/|\.git/|\.next/|public/certs/|rentheavens/)') { continue }
  $b = [System.IO.Path]::GetFileName($f)
  $res = & git grep -n --full-name --line $b 2>$null
  if (-not $res) { $unref += $f }
}
$unref | Out-File .unused_files.txt -Encoding utf8
Write-Output ("WROTE .unused_files.txt with " + ($unref.Count) + " entries")
