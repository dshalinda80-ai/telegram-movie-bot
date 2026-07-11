const express = require('express');
const fetch = require('node-fetch');
const app = express();

app.use(express.json());

// Environment Variables
const BOT_TOKEN = process.env.BOT_TOKEN;
const MY_TELEGRAM_ID = process.env.MY_TELEGRAM_ID;

// ============================================
// 1. WEBHOOK - Movie එකක් එනකොට Link එක හදන කොටස
// ============================================
app.post('/webhook', async (req, res) => {
  try {
    const update = req.body;

    const isChannelPost = update.channel_post && update.channel_post.video;
    const isDirectMessage = update.message && update.message.video;

    if (isChannelPost || isDirectMessage) {
      const video = isChannelPost ? update.channel_post.video : update.message.video;
      const fileId = video.file_id;
      const fileName = video.file_name || "movie.mp4";
      
      // Apply.build URL එක ගන්නවා
      const workerUrl = process.env.APP_URL || `https://${req.get('host')}`;
      const directDownloadLink = `${workerUrl}/download?file_id=${fileId}&name=${encodeURIComponent(fileName)}`;

      // Telegram එකට Message එක යවනවා
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: MY_TELEGRAM_ID,
          text: `🎬 *Movie Detected!*\n\n🍿 *Name:* ${fileName}\n\n *Direct Download Link for Website:*\n\`${directDownloadLink}\``,
          parse_mode: "Markdown"
        })
      });
    }
    
    res.status(200).send("OK");
  } catch (err) {
    console.error("Webhook Error:", err);
    res.status(500).send(err.toString());
  }
});

// ============================================
// 2. DOWNLOAD - Redirect Method (ලොකු Movies ගන්න)
// ============================================
app.get('/download', async (req, res) => {
  const fileId = req.query.file_id;
  const fileName = req.query.name || "movie.mp4";

  if (!fileId) {
    return res.status(400).send("Missing file_id");
  }

  try {
    // Telegram එකෙන් File එකේ Path එක ගන්නවා
    const fileRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getFile?file_id=${fileId}`);
    const fileData = await fileRes.json();

    if (!fileData.ok) {
      return res.status(500).json(fileData);
    }

    const filePath = fileData.result.file_path;
    
    // Telegram Server එකේ ඇත්තම Download Link එක
    const telegramDirectUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${filePath}`;

    // 👇 Browser එකව කෙලින්ම Telegram Server එකට Redirect කරනවා
    // මෙයාකාරයෙන් Server එකෙන් කිසිම Data එකක් ගලන්නේ නැහැ!
    res.redirect(302, telegramDirectUrl);

  } catch (err) {
    console.error("Redirect Error:", err);
    res.status(500).send("Redirect Error: " + err.message);
  }
});

// ============================================
// 3. HOME - Server Running ද කියලා බලන්න
// ============================================
app.get('/', (req, res) => {
  res.send("🚀 Telegram Movie Redirector Running...");
});

// ============================================
// SERVER START
// ============================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`📡 Webhook URL: https://YOUR-APPLY-BUILD-URL/webhook`);
});
