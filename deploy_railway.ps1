# Deploy Daffa Assist Bot to Railway.app
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Deploy ke Railway.app" -ForegroundColor Cyan
Write-Host "  Tanpa Kartu Kredit - Gratis!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Open GitHub to create repository
Write-Host "Step 1: Buka GitHub untuk upload project" -ForegroundColor Yellow
Start-Process "https://github.com/new"

Write-Host ""
Write-Host "=== BUAT REPOSITORY BARU ===" -ForegroundColor Cyan
Write-Host "1. Repository name: daffa-assist-bot" -ForegroundColor Green
Write-Host "2. Pilih Public" -ForegroundColor Green
Write-Host "3. Jangan centang apapun" -ForegroundColor Green
Write-Host "4. Klik 'Create repository'" -ForegroundColor Green
Write-Host ""
Write-Host "Tekan ENTER setelah repository dibuat..." -ForegroundColor Magenta
Read-Host

# Step 2: Upload files
Write-Host ""
Write-Host "Step 2: Upload file ke GitHub" -ForegroundColor Yellow
Start-Process "https://github.com/[username]/daffa-assist-bot/upload"

Write-Host ""
Write-Host "=== UPLOAD FILE ===" -ForegroundColor Cyan
Write-Host "1. Drag & drop 4 file berikut dari folder:" -ForegroundColor White
Write-Host "   📁 $PSScriptRoot" -ForegroundColor Green
Write-Host ""
Write-Host "   File yang perlu diupload:" -ForegroundColor Yellow
Write-Host "   ✅ bot.js" -ForegroundColor White
Write-Host "   ✅ package.json" -ForegroundColor White
Write-Host "   ✅ .gitignore" -ForegroundColor White
Write-Host "   ✅ README.md" -ForegroundColor White
Write-Host ""
Write-Host "2. Scroll ke bawah, klik 'Commit changes'" -ForegroundColor Green
Write-Host ""
Write-Host "Tekan ENTER setelah file selesai diupload..." -ForegroundColor Magenta
Read-Host

# Step 3: Open Railway
Write-Host ""
Write-Host "Step 3: Buka Railway.app" -ForegroundColor Yellow
Start-Process "https://railway.app/login"

Write-Host ""
Write-Host "=== LOGIN RAILWAY ===" -ForegroundColor Cyan
Write-Host "1. Klik 'Continue with GitHub'" -ForegroundColor Green
Write-Host "2. Authorize Railway untuk akses GitHub" -ForegroundColor Green
Write-Host "3. Setelah login, kamu akan diarahkan ke dashboard" -ForegroundColor Green
Write-Host ""
Write-Host "Tekan ENTER setelah login Railway..." -ForegroundColor Magenta
Read-Host

# Step 4: Create new project
Write-Host ""
Write-Host "Step 4: Buat project baru" -ForegroundColor Yellow
Start-Process "https://railway.app/new"

Write-Host ""
Write-Host "=== BUAT PROJECT ===" -ForegroundColor Cyan
Write-Host "1. Klik 'Deploy from GitHub repo'" -ForegroundColor Green
Write-Host "2. Cari dan pilih: daffa-assist-bot" -ForegroundColor Green
Write-Host "3. Railway akan otomatis deploy!" -ForegroundColor Green
Write-Host ""
Write-Host "4. Setelah deploy selesai, klik domain yang diberikan Railway" -ForegroundColor Yellow
Write-Host "   (contoh: https://daffa-assist-bot.up.railway.app)" -ForegroundColor White
Write-Host ""
Write-Host "Tekan ENTER setelah deploy selesai..." -ForegroundColor Magenta
Read-Host

# Step 5: Get URL and set webhook
Write-Host ""
Write-Host "Step 5: Setup Webhook" -ForegroundColor Yellow
Write-Host ""
$railwayUrl = Read-Host "Masukkan URL Railway kamu (contoh: https://daffa-assist-bot.up.railway.app)"

if ($railwayUrl -ne "") {
    Write-Host ""
    Write-Host "Mengatur webhook Telegram..." -ForegroundColor Yellow
    
    # Set webhook via Telegram API
    $webhookApiUrl = "https://api.telegram.org/bot8877665052:AAGXc_NrVN8wkBBTxu9Mj7EHeFyOXGXAv8c/setWebhook"
    $body = @{
        url = "$railwayUrl/webhook"
        allowed_updates = @("message")
    } | ConvertTo-Json
    
    try {
        $response = Invoke-RestMethod -Uri $webhookApiUrl -Method Post -Body $body -ContentType "application/json"
        if ($response.ok) {
            Write-Host "✅ Webhook berhasil diatur!" -ForegroundColor Green
            Write-Host ""
            Write-Host "🎉🎉🎉 BOT SIAP DIGUNAKAN! 🎉🎉🎉" -ForegroundColor Green
            Write-Host "Coba kirim pesan ke @daffa_assist_bot di Telegram" -ForegroundColor Cyan
        } else {
            Write-Host "❌ Gagal: $($response.description)" -ForegroundColor Red
        }
    } catch {
        Write-Host "❌ Error: $_" -ForegroundColor Red
    }
} else {
    Write-Host "URL tidak dimasukkan." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Tekan ENTER untuk selesai..." -ForegroundColor Magenta
Read-Host
