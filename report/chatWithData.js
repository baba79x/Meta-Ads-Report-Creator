// ═══════════════════════════════════════
// Chat with Data — AI conversation module
// ═══════════════════════════════════════

const ChatWithData = (() => {
  let chatHistory = [];
  let csvContext = null;
  let isLoading = false;

  const SUGGESTED_PROMPTS = [
    'Which campaign had the best ROAS?',
    'Which campaign spent the most and what were the results?',
    'Compare the cost per result across all campaigns.',
    'Which campaign had the lowest CPC? Why might that be?',
    'What is the total WhatsApp and Instagram messages generated?',
    'Which campaigns should I increase budget for?',
    'Which campaigns are under-performing and should I pause?',
    'What is the average CTR across all campaigns?',
    'Give me a quick summary of this month\'s ad performance.',
    'What percentage of total spend did the top campaign take?',
    'Which lead gen campaigns had the best cost per lead?',
    'Suggest 3 optimisations based on this data.',
  ];

  // Build a concise data context string to include in the AI prompt
  function buildDataContext() {
    if (!csvContext || !csvContext.rows || !csvContext.rows.length) {
      return 'No CSV data available.';
    }

    const { rows, headers, summary } = csvContext;
    const sampleSize = Math.min(rows.length, 30);
    const sample = rows.slice(0, sampleSize);

    return `You have access to the following Meta Ads CSV data:

Headers: ${headers.join(', ')}
Total rows (campaigns): ${rows.length}

${rows.length <= 30 ? 'Full dataset:' : `First ${sampleSize} of ${rows.length} campaigns:`}
${JSON.stringify(sample, null, 2)}

${summary ? `Quick stats:
- Total Spend: ${summary.totalSpend !== undefined ? summary.totalSpend.toFixed(2) : 'N/A'}
- Total Results/Conversions: ${summary.totalConversions !== undefined ? summary.totalConversions : 'N/A'}
- Total Impressions: ${summary.totalImpressions !== undefined ? summary.totalImpressions : 'N/A'}
- Avg ROAS: ${summary.avgRoas !== undefined ? summary.avgRoas : 'N/A'}
- Avg CPC: ${summary.avgCpc !== undefined ? summary.avgCpc : 'N/A'}
` : ''}

Always ground answers in this data. Be direct and professional. Use numbers. Avoid generic advice.`;
  }

  function appendMessage(role, text, typing = false) {
    const container = document.getElementById('chatMessages');
    const wrapper = document.createElement('div');
    wrapper.className = `chat-msg ${role}`;

    if (typing) {
      wrapper.id = 'chatTypingIndicator';
      wrapper.innerHTML = `
        <div class="chat-bubble ai-typing">
          <div class="typing-indicator"><span></span><span></span><span></span></div>
        </div>`;
    } else {
      // Convert **bold** and newlines to HTML
      const formatted = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/`(.*?)`/g, '<code>$1</code>')
        .split('\n')
        .filter(l => l.trim())
        .map(l => `<p>${l}</p>`)
        .join('');

      wrapper.innerHTML = `<div class="chat-bubble"><div>${formatted}</div></div>`;
    }

    container.appendChild(wrapper);
    container.scrollTop = container.scrollHeight;
    return wrapper;
  }

  function removeTypingIndicator() {
    const el = document.getElementById('chatTypingIndicator');
    if (el) el.remove();
  }

  function showSuggestions() {
    const tray = document.getElementById('chatSuggestions');
    const grid = document.getElementById('suggestionsGrid');

    grid.innerHTML = SUGGESTED_PROMPTS.map(p =>
      `<button class="suggestion-chip" data-prompt="${p.replace(/"/g, '&quot;')}">${p}</button>`
    ).join('');

    grid.querySelectorAll('.suggestion-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const prompt = chip.dataset.prompt;
        hideSuggestions();
        submitMessage(prompt);
      });
    });

    tray.style.display = 'block';
  }

  function hideSuggestions() {
    const tray = document.getElementById('chatSuggestions');
    tray.style.display = 'none';
  }

  async function submitMessage(text) {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const input = document.getElementById('chatInput');
    const sendBtn = document.getElementById('chatSend');

    // Handle /help command
    if (trimmed === '/help') {
      appendMessage('user', '/help');
      appendMessage('ai', 'Here are some prompts you can try 👇');
      showSuggestions();
      input.value = '';
      return;
    }

    hideSuggestions();
    appendMessage('user', trimmed);
    input.value = '';
    isLoading = true;
    sendBtn.disabled = true;

    // Show typing indicator
    appendMessage('ai', '', true);

    chatHistory.push({ role: 'user', content: trimmed });

    try {
      const apiKey = await StorageManager.getApiKey();
      if (!apiKey) {
        removeTypingIndicator();
        appendMessage('ai', '⚠️ No API key configured. Please set it in Settings to chat with your data.');
        isLoading = false;
        sendBtn.disabled = false;
        return;
      }

      const model = await StorageManager.getModel();
      const dataContext = buildDataContext();

      const systemPrompt = `You are an expert Meta Ads analyst embedded in a reporting tool. ${dataContext}

Answer questions about this data clearly and concisely. Use numbers from the data. Format your responses with clear line breaks. Do not use markdown headers. Keep responses under 200 words unless deep analysis is asked for.`;

      const messages = [
        { role: 'system', content: systemPrompt },
        ...chatHistory.slice(-8) // Keep last 8 turns for context window efficiency
      ];

      const response = await fetch('https://inference.do-ai.run/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.3,
          max_tokens: 600
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || response.statusText);
      }

      const data = await response.json();
      const reply = data.choices[0].message.content;

      // Track token usage
      if (data.usage) {
        await StorageManager.updateTokenStats(
          data.usage.prompt_tokens || 0,
          data.usage.completion_tokens || 0
        );
      }

      chatHistory.push({ role: 'assistant', content: reply });

      removeTypingIndicator();
      appendMessage('ai', reply);

    } catch (err) {
      removeTypingIndicator();
      appendMessage('ai', `❌ Error: ${err.message}`);
      console.error('Chat error:', err);
    }

    isLoading = false;
    sendBtn.disabled = false;
    input.focus();
  }

  function openPanel() {
    document.getElementById('chatPanel').classList.add('open');
    document.getElementById('chatBackdrop').style.display = 'block';
    document.getElementById('chatPanel').setAttribute('aria-hidden', 'false');
    document.getElementById('chatInput').focus();
  }

  function closePanel() {
    document.getElementById('chatPanel').classList.remove('open');
    document.getElementById('chatBackdrop').style.display = 'none';
    document.getElementById('chatPanel').setAttribute('aria-hidden', 'true');
  }

  function init(rows, headers, summary, clientName, period) {
    csvContext = { rows, headers, summary };

    // Set subtitle in chat header
    const label = document.getElementById('chatDataLabel');
    if (label) {
      label.textContent = `${clientName || 'Unknown client'} · ${period || ''} · ${rows.length} campaigns`;
    }

    // Enable send button only when input is non-empty
    const input = document.getElementById('chatInput');
    const sendBtn = document.getElementById('chatSend');
    input.addEventListener('input', () => {
      sendBtn.disabled = input.value.trim() === '';
    });

    // Input: /help shortcut while typing
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitMessage(input.value);
      }
    });

    // Form submit
    document.getElementById('chatForm').addEventListener('submit', (e) => {
      e.preventDefault();
      submitMessage(input.value);
    });

    // Open / close
    document.getElementById('chatBtn').addEventListener('click', openPanel);
    document.getElementById('chatCloseBtn').addEventListener('click', closePanel);
    document.getElementById('chatBackdrop').addEventListener('click', closePanel);

    // Keyboard close
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closePanel();
    });
  }

  return { init };
})();
