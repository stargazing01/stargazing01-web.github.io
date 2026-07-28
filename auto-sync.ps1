# 自动同步 Git 脚本
$repoPath = "c:\Users\intel\Desktop\批量下载-走近人工智能等8个文件 (1)"
cd $repoPath

# 检查是否有更改
$status = git status --porcelain
if ($status) {
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm"
    git add -A
    git commit -m "自动同步 - $timestamp"
    git push origin main
    Write-Output "$timestamp - 已同步到GitHub"
} else {
    Write-Output "$(Get-Date -Format 'yyyy-MM-dd HH:mm') - 无更改"
}
