# Grww Meta Report Creator
<img width="1436" height="724" alt="Grww Meta Ads Reporter" src="https://github.com/user-attachments/assets/90814ae2-ea9e-4fc7-b631-ca0af58533de" />


> Professional Meta Ads reports powered by AI insights – Generate polished, branded reports in seconds.

**Version:** 1.1.1  

---

## ✨ What This Extension Does

Transform your Meta Ads Manager CSV exports into **beautiful, professional reports** with:

- 📊 **5-Page Professional Reports** – Cover, Executive Summary, Campaign Analysis, Ad Performance, AI Insights
- 🤖 **AI-Powered Narratives** – Automatic insights using your preferred AI provider
- 🎨 **Branded Customization** – Add your logo, colors, and company details
- 📈 **Interactive Data Analysis** – Sortable tables, KPI cards, performance metrics
- 📄 **PDF Export Ready** – Download high-quality reports instantly
- 🔐 **Privacy First** – All data stays on your device; you control what's sent to AI

---

## 🚀 How to Use

### 1. **Install the Extension**
   - Clone or download this repo (`Code` → `Download ZIP`, then unzip)
   - Open `chrome://extensions` and turn on **Developer mode** (top right)
   - Click **Load unpacked** and select the project folder (the one with `manifest.json`)
   - Pin it from the puzzle icon, then click the extension icon or press `Ctrl+Shift+M`

   To update, pull the latest changes and hit the reload icon on the extension card.

### 2. **Configure Your AI Provider**
   - Open **Settings**
   - Choose an AI provider: OpenAI, Anthropic, DeepSeek, or custom endpoint
   - Paste your API key (stored securely in session storage)
   - Test connection to verify

### 3. **Upload a CSV & Generate Report**
   - Go to **Dashboard** or use the **Popup**
   - Upload your Meta Ads CSV file
   - Select reporting period and client name
   - Click **Generate Report**

### 4. **Customize & Export**
   - Add your branding in Settings (logo, colors, company name)
   - Edit AI narratives directly in the report
   - Export as PDF and share instantly

---

## 🔑 Key Features

✅ **Automatic KPI Calculation** – Spend, ROAS, CTR, CPC, conversions, and more  
✅ **Campaign & Ad Breakdowns** – Detailed performance by campaign and individual ads  
✅ **AI Insights** – Executive summary, key findings, and strategic recommendations  
✅ **Multi-AI Provider Support** – OpenAI, Anthropic, DeepSeek, DigitalOcean, OpenRouter, custom  
✅ **Data Deduplication** – Removes duplicate rows automatically for accuracy  
✅ **Sortable Tables** – Click column headers to sort and filter  
✅ **Chat Interface** – Ask questions about your data with AI assistance  
✅ **XSS Protection** – All user content safely escaped

---
## Chat With Csv
<img width="1433" height="721" alt="Grww Meta Ads Csv Chat" src="https://github.com/user-attachments/assets/1ba27cf1-75ee-46fe-a524-ff52a071ee1c" />


## 🤖 AI Provider Setup

Choose your preferred AI provider:

- **OpenAI** → API key from platform.openai.com
- **Anthropic** → API key from console.anthropic.com  
- **DeepSeek** → Models via DigitalOcean or OpenRouter
- **OpenRouter** → Unified API at openrouter.ai
- **Custom Endpoint** → Your own API-compatible server

All providers operate via your personal API key—no data is stored on our servers.

---

## 📋 What We Don't Do

❌ No cloud storage of your data  
❌ No tracking or analytics  
❌ No external script injection  
❌ No automatic data transmission  
❌ No payment processing  

---

## 🔐 Privacy & Security

- **Session Storage** – API keys cleared when tab closes
- **Local Processing** – CSV data never leaves your device unless sent to your chosen AI provider
- **HTTPS Only** – All API calls encrypted
- **XSS Protection** – HTML sanitization on all user content
- [Full Privacy Policy](./PRIVACY_POLICY.md)

---

## ⚙️ System Requirements

- **Chrome/Chromium 90+** (Manifest V3 compatible)
- **Meta Ads Manager CSV export** (standard format)
- **AI Provider API key** (OpenAI, Anthropic, or alternative)
- **2 MB free storage** (for reports and settings)

---

## 🎯 Perfect For

- 📢 **Digital Marketing Agencies** – Impress clients with branded reports
- 💼 **In-House Marketing Teams** – Streamline reporting workflows
- 📊 **Freelance Consultants** – Professional deliverables in minutes
- 📈 **Performance Analysts** – Deep data analysis with AI assistance

---

## 💡 Example Workflow

```
1. Export CSV from Meta Ads Manager
   ↓
2. Click Extension → Upload CSV
   ↓
3. Add branding in Settings (logo, colors)
   ↓
4. Generate Report (AI creates narratives)
   ↓
5. Review & customize insights
   ↓
6. Export PDF and send to client
```

---

## 🛠️ Technologies

- **Vanilla JavaScript** (no dependencies or frameworks)
- **Chrome Manifest V3** (latest security standards)
- **jsPDF + html2canvas** (PDF generation)
- **CSVParser** (intelligent field detection)
- **APIClient** (multi-provider AI abstraction)

---

## ❓ Troubleshooting

**Q: "API key error" or "Connection failed"**  
A: Check your API key is valid for the selected provider. Test connection in Settings before generating reports.

**Q: "CSV upload not working"**  
A: Ensure CSV is from Meta Ads Manager (standard format with recognized column headers).

**Q: "No AI narrative generated"**  
A: Verify API key and model are configured. Check browser console (F12) for error messages.

**Q: "Results showing as double"**  
A: This was fixed in v1.1.1 – data deduplication removes overlapping channel metrics automatically.

---

## 📞 Support

- Check the troubleshooting section above
- Review [Privacy Policy](./PRIVACY_POLICY.md)
- Ensure your AI provider account is in good standing

---

## 📜 License

**Proprietary License** – This extension and all associated code is proprietary and confidential. Unauthorized copying or distribution is prohibited.

---

**Ready to create beautiful reports?** Install now and transform your Meta Ads data into professional insights.
