// ═══════════════════════════════════════════════
// Universal AI Client — Multi-Provider Support
// Supports: DigitalOcean, OpenAI, Anthropic,
//           OpenRouter, NVIDIA NIM, Kimi (Moonshot),
//           Groq, Together AI, Custom Endpoint
// ═══════════════════════════════════════════════

const PROVIDERS = {
  digitalocean: {
    label: 'DigitalOcean AI',
    baseUrl: 'https://inference.do-ai.run/v1/chat/completions',
    format: 'openai',
    defaultModel: 'deepseek-3.2',
    models: [
      { id: 'qwen3.5-397b-a17b',      label: 'Qwen 3.5 397B (Best)' },
      { id: 'llama3.3-70b-instruct',  label: 'Llama 3.3 70B Instruct' },
      { id: 'deepseek-3.2',           label: 'DeepSeek 3.2' }
    ]
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1/chat/completions',
    format: 'openai',
    defaultModel: 'gpt-4o-mini',
    models: [
      { id: 'gpt-4o',            label: 'GPT-4o' },
      { id: 'gpt-4o-mini',       label: 'GPT-4o Mini (Fast & Cheap)' },
      { id: 'gpt-4-turbo',       label: 'GPT-4 Turbo' },
      { id: 'o3-mini',           label: 'o3-mini (Reasoning)' }
    ]
  },
  anthropic: {
    label: 'Anthropic',
    baseUrl: 'https://api.anthropic.com/v1/messages',
    format: 'anthropic',
    defaultModel: 'claude-3-5-haiku-20241022',
    models: [
      { id: 'claude-opus-4-5',              label: 'Claude Opus 4.5 (Best)' },
      { id: 'claude-sonnet-4-5',            label: 'Claude Sonnet 4.5' },
      { id: 'claude-3-5-haiku-20241022',    label: 'Claude 3.5 Haiku (Fast)' }
    ]
  },
  openrouter: {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
    format: 'openai',
    defaultModel: 'qwen/qwen3-235b-a22b:free',
    models: [
      { id: 'qwen/qwen3-235b-a22b:free',            label: 'Qwen3 235B (Free)' },
      { id: 'meta-llama/llama-3.3-70b-instruct:free', label: 'Llama 3.3 70B (Free)' },
      { id: 'deepseek/deepseek-chat-v3-0324:free',   label: 'DeepSeek v3 (Free)' },
      { id: 'google/gemini-2.0-flash-exp:free',      label: 'Gemini 2.0 Flash (Free)' },
      { id: 'mistralai/mistral-7b-instruct:free',    label: 'Mistral 7B (Free)' },
      { id: 'custom',                                 label: '✏️ Custom model ID…' }
    ]
  },
  nvidia: {
    label: 'NVIDIA NIM',
    baseUrl: 'https://integrate.api.nvidia.com/v1/chat/completions',
    format: 'openai',
    defaultModel: 'meta/llama-3.1-70b-instruct',
    models: [
      { id: 'nvidia/llama-3.1-nemotron-ultra-253b-v1', label: 'Nemotron Ultra 253B' },
      { id: 'meta/llama-3.3-70b-instruct',              label: 'Llama 3.3 70B' },
      { id: 'qwen/qwen3-235b-a22b',                      label: 'Qwen3 235B' },
      { id: 'deepseek-ai/deepseek-r1-0528',              label: 'DeepSeek R1' },
      { id: 'mistralai/mistral-7b-instruct-v0.3',        label: 'Mistral 7B' }
    ]
  },
  kimi: {
    label: 'Kimi (Moonshot AI)',
    baseUrl: 'https://api.moonshot.cn/v1/chat/completions',
    format: 'openai',
    defaultModel: 'kimi-k2-0711-preview',
    models: [
      { id: 'kimi-k2-0711-preview', label: 'Kimi K2 (Best)' },
      { id: 'moonshot-v1-128k',     label: 'Moonshot v1 128K' },
      { id: 'moonshot-v1-32k',      label: 'Moonshot v1 32K' }
    ]
  },
  groq: {
    label: 'Groq (Ultra-fast)',
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    format: 'openai',
    defaultModel: 'llama-3.3-70b-versatile',
    models: [
      { id: 'llama-3.3-70b-versatile',   label: 'Llama 3.3 70B Versatile' },
      { id: 'llama3-70b-8192',           label: 'Llama3 70B 8192' },
      { id: 'mixtral-8x7b-32768',        label: 'Mixtral 8x7B 32K' },
      { id: 'gemma2-9b-it',              label: 'Gemma2 9B' }
    ]
  },
  together: {
    label: 'Together AI',
    baseUrl: 'https://api.together.xyz/v1/chat/completions',
    format: 'openai',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    models: [
      { id: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',     label: 'Llama 3.3 70B Turbo' },
      { id: 'Qwen/Qwen3-235B-A22B',                          label: 'Qwen3 235B' },
      { id: 'deepseek-ai/DeepSeek-V3',                       label: 'DeepSeek V3' },
      { id: 'mistralai/Mixtral-8x22B-Instruct-v0.1',         label: 'Mixtral 8x22B' }
    ]
  },
  custom: {
    label: 'Custom Endpoint',
    baseUrl: '',
    format: 'openai',
    defaultModel: '',
    models: []
  }
};

const APIClient = {

  _hasMeaningfulContent(content) {
    return typeof content === 'string' && content.trim().length > 0;
  },

  PROVIDERS,

  async _fetchWithTimeout(url, options = {}, timeoutMs = 45000) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timeout);
    }
  },

  buildAnalysisContext(payload = {}) {
    const rawData = payload.csvData || [];
    const summary = payload.summary || (typeof CSVParser !== 'undefined' ? CSVParser.buildDatasetSummary(rawData) : {});
    const headers = summary.headers || payload.headers || (rawData[0] ? Object.keys(rawData[0]) : []);

    // ── FILTER: only include rows that have at least one non-zero numeric value ──
    // This removes inactive/null campaigns so the AI focuses on real data.
    const csvData = rawData.filter(row => {
      return headers.some(h => {
        const val = typeof CSVParser !== 'undefined' ? CSVParser.parseNumber(row[h]) : parseFloat(row[h]);
        return !isNaN(val) && val > 0;
      });
    });

    const sampleRows = summary.sampleRows || csvData.slice(0, 10);
    const topRows = summary.topRows || csvData.slice(0, 10);
    const includeFullRows = csvData.length > 0 && csvData.length <= 50;

    let allRowsText = '[]';
    if (includeFullRows) {
      allRowsText = JSON.stringify(csvData, null, 2);
    }

    // Compute aggregate KPIs from the filtered data
    let totalSpend = 0, totalClicks = 0, totalImpressions = 0, totalReach = 0, totalResults = 0, totalRoas = 0, roasCount = 0;
    const df = summary.detectedFields || {};
    for (const row of csvData) {
      if (df.spend) totalSpend += (typeof CSVParser !== 'undefined' ? CSVParser.parseNumber(row[df.spend]) : parseFloat(row[df.spend]) || 0);
      if (df.clicks) totalClicks += (typeof CSVParser !== 'undefined' ? CSVParser.parseNumber(row[df.clicks]) : parseFloat(row[df.clicks]) || 0);
      if (df.impressions) totalImpressions += (typeof CSVParser !== 'undefined' ? CSVParser.parseNumber(row[df.impressions]) : parseFloat(row[df.impressions]) || 0);
      if (df.reach) totalReach += (typeof CSVParser !== 'undefined' ? CSVParser.parseNumber(row[df.reach]) : parseFloat(row[df.reach]) || 0);
      if (df.conversions) totalResults += (typeof CSVParser !== 'undefined' ? CSVParser.parseNumber(row[df.conversions]) : parseFloat(row[df.conversions]) || 0);
      if (df.roas) { const r = (typeof CSVParser !== 'undefined' ? CSVParser.parseNumber(row[df.roas]) : parseFloat(row[df.roas]) || 0); if (r > 0) { totalRoas += r; roasCount++; } }
    }

    const kpis = {
      totalSpend: totalSpend.toFixed(2),
      totalResults,
      totalClicks,
      totalImpressions,
      totalReach,
      avgCPC: totalClicks > 0 ? (totalSpend / totalClicks).toFixed(2) : 'N/A',
      avgCTR: totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) + '%' : 'N/A',
      avgCPL: totalResults > 0 ? (totalSpend / totalResults).toFixed(2) : 'N/A',
      avgCPM: totalImpressions > 0 ? ((totalSpend / totalImpressions) * 1000).toFixed(2) : 'N/A',
      avgROAS: roasCount > 0 ? (totalRoas / roasCount).toFixed(2) + 'x' : 'N/A',
      avgFrequency: totalReach > 0 ? (totalImpressions / totalReach).toFixed(2) : 'N/A'
    };

    // Auto-discover ALL additional metrics from allMetrics
    const parsedMetrics = (typeof CSVParser !== 'undefined') ? CSVParser.parseMetrics(csvData) : null;
    let additionalKpisText = '';
    if (parsedMetrics && parsedMetrics.allMetrics) {
      const extras = Object.entries(parsedMetrics.allMetrics)
        .filter(([, m]) => !m.isCore && m.total !== 0)
        .map(([header, m]) => {
          const lc = header.toLowerCase();
          const isCost = lc.includes('cost per') || lc.includes('cpc') || lc.includes('cpm');
          const isRate = lc.includes('rate') || lc.includes('ctr') || lc.includes('%');
          const val = (isCost || isRate) ? m.average.toFixed(2) : Math.round(m.total).toLocaleString();
          return `- ${header}: ${val}`;
        });
      if (extras.length) additionalKpisText = '\nAdditional Metrics:\n' + extras.join('\n');
    }

    return {
      rowCount: csvData.length,
      columnCount: summary.columnCount || headers.length,
      headers,
      detectedFields: summary.detectedFields || {},
      numericColumns: summary.numericColumns || [],
      textColumns: summary.textColumns || [],
      primaryLabelField: summary.primaryLabelField || null,
      primaryNumericField: summary.primaryNumericField || null,
      sampleRows,
      topRows,
      allRowsText,
      csvData: includeFullRows ? csvData : sampleRows,
      fullRowsIncluded: includeFullRows,
      kpis,
      additionalKpisText
    };
  },

  // ─── UNIFIED ENTRY POINT ───────────────────────────────────────────────────
  async callAI(messages = [], options = {}) {
    const config = await StorageManager.getProviderConfig();
    const provider = PROVIDERS[config.provider] || PROVIDERS.digitalocean;

    const apiKey = config.apiKey || (await StorageManager.getApiKey());
    if (!apiKey && config.provider !== 'custom') {
      throw new Error(`API key not configured for ${provider.label}. Please set it in Settings.`);
    }

    const model = config.model || provider.defaultModel;
    const endpoint = config.provider === 'custom'
      ? config.customEndpoint
      : provider.baseUrl;

    if (!endpoint) throw new Error('No endpoint configured.');

    if (provider.format === 'anthropic') {
      return this._callAnthropic(endpoint, apiKey, model, messages, options);
    }
    return this._callOpenAICompat(endpoint, apiKey, model, messages, options);
  },

  // ─── OpenAI-compatible (all providers except Anthropic) ───────────────────
  async _callOpenAICompat(endpoint, apiKey, model, messages, options = {}) {
    const config = await StorageManager.getProviderConfig();
    const headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    };

    // OpenRouter requires these extra headers
    if (config.provider === 'openrouter') {
      headers['HTTP-Referer'] = 'https://metareporter.app';
      headers['X-Title'] = 'Meta Reporter';
    }

    const body = {
      model,
      messages,
      temperature: options.temperature ?? 0.2,
      max_tokens: options.max_tokens ?? 2048
    };

    let response;
    try {
      response = await this._fetchWithTimeout(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      }, options.timeoutMs ?? 45000);
    } catch (error) {
      if (error?.name === 'AbortError') {
        throw new Error(`[${config.provider}] Request timed out. Try a smaller dataset or a faster model.`);
      }
      if (error instanceof TypeError) {
        throw new Error(`[${config.provider}] Network/CORS error: ${error.message}`);
      }
      throw error;
    }

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(`[${config.provider}] ${err.error?.message || err.message || response.statusText}`);
    }

    const data = await response.json();

    if (data.usage && typeof StorageManager !== 'undefined') {
      await StorageManager.updateTokenStats(
        data.usage.prompt_tokens || 0,
        data.usage.completion_tokens || 0
      );
    }

    // Only use the final content field — never reasoning_content (internal thinking)
    const content = data.choices?.[0]?.message?.content;
    if (!this._hasMeaningfulContent(content)) {
      throw new Error(`[${config.provider}] The selected model returned an empty response. Try a different model or reduce the prompt size.`);
    }

    return content;
  },

  // ─── Anthropic Messages API ───────────────────────────────────────────────
  async _callAnthropic(endpoint, apiKey, model, messages, options = {}) {
    // Separate system message from user/assistant turns
    const systemMsg = messages.find(m => m.role === 'system');
    const conversation = messages.filter(m => m.role !== 'system');

    const body = {
      model,
      max_tokens: options.max_tokens ?? 2048,
      system: systemMsg ? systemMsg.content : undefined,
      messages: conversation
    };

    let response;
    try {
      response = await this._fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json'
        },
        body: JSON.stringify(body)
      }, options.timeoutMs ?? 45000);
    } catch (error) {
      if (error?.name === 'AbortError') {
        throw new Error('[Anthropic] Request timed out. Try a smaller dataset or a faster model.');
      }
      if (error instanceof TypeError) {
        throw new Error(`[Anthropic] Network/CORS error: ${error.message}`);
      }
      throw error;
    }

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(`[Anthropic] ${err.error?.message || response.statusText}`);
    }

    const data = await response.json();

    if (data.usage && typeof StorageManager !== 'undefined') {
      await StorageManager.updateTokenStats(
        data.usage.input_tokens || 0,
        data.usage.output_tokens || 0
      );
    }

    const content = data.content?.[0]?.text;
    if (!this._hasMeaningfulContent(content)) {
      throw new Error('[Anthropic] The selected model returned an empty response. Try a different model or reduce the prompt size.');
    }

    return content;
  },

  // ─── Legacy wrapper (called from dashboard.js) ────────────────────────────
  async callDigitalOceanAI(payload = {}, campaigns = [], settings = {}) {
    const analysisContext = payload.csvData
      ? this.buildAnalysisContext(payload)
      : this.buildAnalysisContext({ csvData: campaigns, summary: payload.summary, headers: payload.headers });
    const brand = settings || payload.brandSettings || {};

    const systemPrompt = `You are a senior performance marketer writing a monthly client note. Only analyze rows that have actual spend or results greater than zero. Completely ignore any campaigns, ad sets, or rows with zero spend, zero results, or no meaningful data — do not mention them at all. Write like a human analyst: direct, specific, and practical. Avoid AI-style filler, generic motivational lines, and repeated sentence templates. Never invent metrics. Output ONLY valid raw JSON with exactly this shape: {"whatWorked":"...","needsAttention":"...","nextSteps":"..."}. Do not include markdown, code fences, numbering, or extra keys.`;

    const userPrompt = `Analyze this CSV dataset. IMPORTANT: Every row provided below has already been filtered to only include active data with real spend or results. Analyze ONLY what is provided — do not reference inactive or zero-spend campaigns.

Context:
- Client: ${payload.reportMeta?.clientName || brand.agencyName || 'Unknown'}
- Active rows: ${analysisContext.rowCount}

Aggregate KPIs (computed from active data only):
- Total Spend: ${analysisContext.kpis.totalSpend}
- Total Results (Leads/Conversions): ${analysisContext.kpis.totalResults}
- Total Clicks: ${analysisContext.kpis.totalClicks}
- Total Impressions: ${analysisContext.kpis.totalImpressions}
- Total Reach: ${analysisContext.kpis.totalReach}
- Avg CPC: ${analysisContext.kpis.avgCPC}
- Avg CTR: ${analysisContext.kpis.avgCTR}
- Avg CPL (Cost per Lead/Result): ${analysisContext.kpis.avgCPL}
- Avg CPM: ${analysisContext.kpis.avgCPM}
- Avg ROAS: ${analysisContext.kpis.avgROAS}
- Avg Frequency: ${analysisContext.kpis.avgFrequency}
${analysisContext.additionalKpisText || ''}

Per-campaign/ad breakdown:
${analysisContext.allRowsText}

Return valid raw JSON with exactly these keys:
- whatWorked: Identify the best performers using ALL available KPIs — mention CTR, CPC, CPL, ROAS, reach, impressions, frequency, engagement (post shares, reactions, saves), video completion, social growth (follows, likes), messaging metrics where relevant. Reference specific campaign/ad names.
- needsAttention: Analyze weak spots across ALL KPIs — poor CTR, high CPC, high CPL, low ROAS, low reach, high frequency (ad fatigue), low engagement, poor video completion etc.
- nextSteps: Provide practical budget, targeting, creative, and engagement optimization steps grounded in the KPI data above.

Style requirements:
- Use natural, non-repetitive business language as if written by a strategist.
- Keep each field concise (about 2-4 sentences) with concrete numbers.
- Avoid phrases like "as an AI", "in conclusion", "overall performance indicates", or other generic filler.

Important: Output raw JSON only. No markdown, no code fences, no numbered list, no extra keys.`;

    return this.callAI(
      [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      { temperature: 0.2, max_tokens: 2048 }
    );
  },

  // ─── Test connection ───────────────────────────────────────────────────────
  async testConnection(apiKey, model) {
    const config = await StorageManager.getProviderConfig();
    const tempConfig = { ...config, apiKey, model };
    await StorageManager.setProviderConfig(tempConfig);

    try {
      await this.callAI([{ role: 'user', content: 'Reply with OK.' }], { max_tokens: 10 });
      return true;
    } catch {
      return false;
    }
  },

  // ─── Parse AI response ────────────────────────────────────────────────────
  parseAIResponse(text) {
    const sections = { whatWorked: '', needsAttention: '', nextSteps: '' };
    if (!text || typeof text !== 'string') return sections;
    const cleanedText = text.replace(/\*\*/g, '').trim();

    const parseJsonLike = (value) => {
      const trimmed = String(value || '').trim();
      if (!trimmed) return null;
      const directJsonMatch = trimmed.match(/\{[\s\S]*\}/);
      const candidate = directJsonMatch ? directJsonMatch[0] : trimmed;
      try {
        const parsed = JSON.parse(candidate);
        return {
          whatWorked: String(parsed.whatWorked || '').trim(),
          needsAttention: String(parsed.needsAttention || '').trim(),
          nextSteps: String(parsed.nextSteps || '').trim()
        };
      } catch {
        return null;
      }
    };

    const parsedJson = parseJsonLike(cleanedText);
    if (parsedJson && (parsedJson.whatWorked || parsedJson.needsAttention || parsedJson.nextSteps)) {
      return parsedJson;
    }

    text = cleanedText;
    const lines = text.split('\n').map(l => l.trim()).filter(l => l);
    let currentSection = null;

    lines.forEach(line => {
      if (line.match(/^1[.)]/) || line.toLowerCase().includes('what worked')) {
        currentSection = 'whatWorked';
        sections.whatWorked = line.replace(/^1[.)]\s*(WHAT WORKED( THIS MONTH)?:?\s*)?/i, '').trim();
      } else if (line.match(/^2[.)]/) || line.toLowerCase().includes("what didn't work") || line.toLowerCase().includes('what did not work')) {
        currentSection = 'needsAttention';
        sections.needsAttention = line.replace(/^2[.)]\s*(WHAT DIDN'T WORK( THIS MONTH)?:?\s*)?/i, '').trim();
      } else if (line.match(/^3[.)]/) || line.toLowerCase().includes('what to do next') || line.toLowerCase().includes('next steps')) {
        currentSection = 'nextSteps';
        sections.nextSteps = line.replace(/^3[.)]\s*(WHAT TO DO NEXT MONTH?:?\s*)?/i, '').trim();
      } else if (currentSection === 'whatWorked') {
        sections.whatWorked += ' ' + line;
      } else if (currentSection === 'needsAttention') {
        sections.needsAttention += ' ' + line;
      } else if (currentSection === 'nextSteps') {
        sections.nextSteps += ' ' + line;
      }
    });

    if (!sections.whatWorked && !sections.needsAttention && !sections.nextSteps && lines.length === 3) {
      sections.whatWorked = lines[0];
      sections.needsAttention = lines[1];
      sections.nextSteps = lines[2];
    } else if (!sections.whatWorked && !sections.needsAttention && !sections.nextSteps && lines.length > 0) {
      sections.whatWorked = text;
    }

    return sections;
  }
};
