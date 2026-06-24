/**
 * Daffa Assist Bot - Telegram Bot with DeepSeek AI
 * Deployed on Railway (Node.js)
 * 
 * This version uses environment variables for secrets.
 * Set TELEGRAM_BOT_TOKEN and DEEPSEEK_API_KEY in Railway dashboard.
 */

const fetch = require('node-fetch');
const http = require('http');
const url = require('url');

// ===== CONFIGURATION (from environment variables) =====
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';
const DEEPSEEK_MODEL = 'deepseek-chat';

const PORT = process.env.PORT || 3000;
const WEBHOOK_URL = process.env.WEBHOOK_URL || null;

// Validate required environment variables
if (!TELEGRAM_BOT_TOKEN) {
    console.error('FATAL: TELEGRAM_BOT_TOKEN environment variable is not set!');
    process.exit(1);
}
if (!DEEPSEEK_API_KEY) {
    console.error('FATAL: DEEPSEEK_API_KEY environment variable is not set!');
    process.exit(1);
}

// In-memory chat history (resets on cold start)
const chatHistory = new Map();
const MAX_HISTORY = 10;

// ===== TELEGRAM API =====
async function sendTelegramMessage(chatId, text, parseMode = 'Markdown') {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: text,
                parse_mode: parseMode,
                disable_web_page_preview: true
            })
        });
        const data = await response.json();
        if (!data.ok) {
            console.error('Telegram API error:', data);
        }
        return data;
    } catch (error) {
        console.error('Error sending message:', error);
    }
}

async function sendTelegramAction(chatId, action) {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendChatAction`;
    try {
        await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, action: action })
        });
    } catch (error) {
        console.error('Error sending action:', error);
    }
}

// ===== DEEPSEEK API =====
async function callDeepSeek(prompt, history = []) {
    const messages = [
        { role: 'system', content: 'Kamu adalah asisten AI yang membantu dan ramah. Namamu adalah Daffa Assist Bot. Jawab dengan bahasa Indonesia.' },
        ...history,
        { role: 'user', content: prompt }
    ];

    try {
        const response = await fetch(DEEPSEEK_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model: DEEPSEEK_MODEL,
                messages: messages,
                temperature: 0.7,
                max_tokens: 2000
            })
        });

        const data = await response.json();
        if (data.error) {
            console.error('DeepSeek API error:', data.error);
            return 'Maaf, terjadi kesalahan saat memproses permintaan. Silakan coba lagi.';
        }
        return data.choices[0].message.content;
    } catch (error) {
        console.error('Error calling DeepSeek:', error);
        return 'Maaf, terjadi kesalahan koneksi. Silakan coba lagi.';
    }
}

// ===== MESSAGE HANDLER =====
async function handleMessage(message) {
    const chatId = message.chat.id;
    const text = (message.text || '').trim();
    const userId = message.from.id.toString();

    if (!text) return;

    console.log(`Message from ${message.from.first_name} (${chatId}): ${text}`);

    // Show typing indicator
    await sendTelegramAction(chatId, 'typing');

    // Handle commands
    if (text.startsWith('/')) {
        const cmd = text.split(' ')[0].toLowerCase();

        switch (cmd) {
            case '/start':
                await sendTelegramMessage(chatId,
                    `👋 *Halo! Saya Daffa Assist Bot*\n\n` +
                    `Saya adalah bot AI yang didukung oleh DeepSeek. Saya bisa membantu menjawab pertanyaan, diskusi, dan berbagai tugas lainnya.\n\n` +
                    `*Perintah yang tersedia:*\n` +
                    `/help - Bantuan\n` +
                    `/clear - Hapus riwayat chat\n` +
                    `/model - Info model AI\n\n` +
                    `Silakan kirim pesan untuk memulai!`
                );
                return;

            case '/help':
                await sendTelegramMessage(chatId,
                    `📖 *Bantuan*\n\n` +
                    `Saya adalah bot AI yang bisa diajak ngobrol tentang apa saja.\n\n` +
                    `*Perintah:*\n` +
                    `/start - Mulai bot\n` +
                    `/help - Bantuan ini\n` +
                    `/clear - Hapus riwayat chat\n` +
                    `/model - Info model AI\n\n` +
                    `*Tips:*\n` +
                    `• Bot mengingat 10 percakapan terakhir\n` +
                    `• Gunakan /clear untuk reset konteks\n` +
                    `• Bisa menjawab pertanyaan dalam Bahasa Indonesia`
                );
                return;

            case '/clear':
                chatHistory.delete(userId);
                await sendTelegramMessage(chatId, '✅ *Riwayat chat berhasil dihapus!*');
                return;

            case '/model':
                await sendTelegramMessage(chatId,
                    `🤖 *Informasi Model*\n\n` +
                    `Model: *DeepSeek Chat*\n` +
                    `Provider: DeepSeek AI\n` +
                    `Platform: Railway (Node.js)\n` +
                    `Status: ✅ Aktif 24/7`
                );
                return;

            default:
                await sendTelegramMessage(chatId, `❌ Perintah tidak dikenal. Ketik /help untuk bantuan.`);
                return;
        }
    }

    // Get or initialize chat history for this user
    if (!chatHistory.has(userId)) {
        chatHistory.set(userId, []);
    }
    const history = chatHistory.get(userId);

    // Call DeepSeek AI
    const reply = await callDeepSeek(text, history);

    // Update history
    history.push({ role: 'user', content: text });
    history.push({ role: 'assistant', content: reply });

    // Keep only last N turns
    if (history.length > MAX_HISTORY * 2) {
        history.splice(0, history.length - MAX_HISTORY * 2);
    }

    // Send reply
    await sendTelegramMessage(chatId, reply);
}

// ===== WEBHOOK HANDLER =====
async function handleWebhook(req, res) {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
        try {
            const update = JSON.parse(body);

            if (update.message) {
                await handleMessage(update.message);
            }

            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: true }));
        } catch (error) {
            console.error('Error processing update:', error);
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: true }));
        }
    });
}

// ===== SET WEBHOOK =====
async function setWebhook() {
    if (!WEBHOOK_URL) {
        console.log('WEBHOOK_URL not set. Bot will use long polling instead.');
        return false;
    }

    const webhookEndpoint = `${WEBHOOK_URL}/webhook`;
    const apiUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook`;

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                url: webhookEndpoint,
                allowed_updates: ['message']
            })
        });
        const data = await response.json();
        if (data.ok) {
            console.log(`✅ Webhook set to: ${webhookEndpoint}`);
            return true;
        } else {
            console.error('❌ Failed to set webhook:', data);
            return false;
        }
    } catch (error) {
        console.error('❌ Error setting webhook:', error);
        return false;
    }
}

// ===== LONG POLLING (FALLBACK) =====
let lastUpdateId = 0;
let pollingInterval = null;

async function startPolling() {
    console.log('🔄 Starting long polling...');

    const poll = async () => {
        try {
            const apiUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates?timeout=30&offset=${lastUpdateId + 1}`;
            const response = await fetch(apiUrl);
            const data = await response.json();

            if (data.ok && data.result) {
                for (const update of data.result) {
                    if (update.update_id > lastUpdateId) {
                        lastUpdateId = update.update_id;
                        if (update.message) {
                            await handleMessage(update.message);
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Polling error:', error.message);
        }
    };

    // Poll immediately then every 1 second
    await poll();
    pollingInterval = setInterval(poll, 1000);
}

// ===== SERVER =====
const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const path = parsedUrl.pathname;

    // Health check
    if (path === '/' || path === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'ok',
            bot: 'Daffa Assist Bot',
            time: new Date().toISOString()
        }));
        return;
    }

    // Webhook endpoint
    if (path === '/webhook' && req.method === 'POST') {
        handleWebhook(req, res);
        return;
    }

    // 404 for other routes
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
});

// ===== START =====
server.listen(PORT, async () => {
    console.log(`🚀 Daffa Assist Bot started on port ${PORT}`);
    console.log(`🌐 Health check: http://localhost:${PORT}/`);

    // Try webhook first, fallback to long polling
    const webhookSet = await setWebhook();
    if (!webhookSet) {
        await startPolling();
    }
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down...');
    if (pollingInterval) clearInterval(pollingInterval);
    server.close();
});

process.on('SIGINT', () => {
    console.log('SIGINT received. Shutting down...');
    if (pollingInterval) clearInterval(pollingInterval);
    server.close();
});
