// ═══════════════════════════════════════
// Chat Expert — Claude-like AI chat
// ═══════════════════════════════════════

document.title = 'Grww Meta Report Creator';
(function () {
  let sessions = [];
  let currentSessionId = null;
  let isLoading = false;
  let attachedFileContext = null;
  const activeStreams = new Map();

  const messagesEl = document.getElementById('chatMessages');
  const welcomeEl = document.getElementById('chatWelcome');
  const inputEl = document.getElementById('chatInput');
  const sendBtn = document.getElementById('chatSend');
  const formEl = document.getElementById('chatForm');
  const suggestionsGrid = document.getElementById('suggestionsGrid');
  const attachBtn = document.getElementById('chatAttach');
  const fileInput = document.getElementById('chatFileInput');
  const historyList = document.getElementById('chatHistoryList');
  const sidebar = document.getElementById('chatSidebar');
  const toggleBtn = document.getElementById('sidebarToggle');
  
  // Custom Modal Elements
  const customModal = document.getElementById('customModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalMessage = document.getElementById('modalMessage');
  const modalCancel = document.getElementById('modalCancel');
  const modalConfirm = document.getElementById('modalConfirm');

  // ── Initialization ──
  async function init() {
    await loadSessions();
    setupEventListeners();
    
    if (sessions.length === 0) {
      createNewSession();
    } else {
      loadSession(sessions[0].id);
    }
    
    inputEl.focus();
  }

  async function loadSessions() {
    sessions = (await StorageManager.get('chatSessions')) || [];
    renderHistory();
  }

  async function saveSessions() {
    await StorageManager.set('chatSessions', sessions);
    renderHistory();
  }

  function renderHistory() {
    historyList.innerHTML = '';
    const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
    sorted.forEach(session => {
      const btn = document.createElement('button');
      btn.className = `history-item ${session.id === currentSessionId ? 'active' : ''}`;
      
      const isStreaming = activeStreams.has(session.id);
      btn.innerHTML = `
        <span class="history-title"></span>
        ${isStreaming ? '<span class="stream-pulse"></span>' : ''}
        <div class="history-item-delete" title="Delete Chat">✕</div>
      `;
      btn.querySelector('.history-title').textContent = session.title || 'New Chat';
      
      btn.addEventListener('click', (e) => {
        if (e.target.classList.contains('history-item-delete')) {
          e.stopPropagation();
          deleteSession(session.id);
        } else {
          loadSession(session.id);
        }
      });
      historyList.appendChild(btn);
    });
  }

  async function deleteSession(id) {
    const confirmed = await showCustomConfirm('Delete Chat', 'Are you sure you want to delete this conversation? This action cannot be undone.');
    if (!confirmed) return;
    
    sessions = sessions.filter(s => s.id !== id);
    if (currentSessionId === id) {
      if (sessions.length > 0) {
        loadSession(sessions[0].id);
      } else {
        createNewSession();
      }
    }
    await saveSessions();
  }

  function createNewSession() {
    const id = Date.now().toString();
    const newSession = {
      id,
      title: 'New Chat',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      fileContext: null
    };
    sessions.unshift(newSession);
    currentSessionId = id;
    attachedFileContext = null;
    clearChatUI();
    renderHistory();
    saveSessions();
  }

  function loadSession(id) {
    const session = sessions.find(s => s.id === id);
    if (!session) return;
    
    currentSessionId = id;
    attachedFileContext = session.fileContext || null;
    clearChatUI();
    
    if (session.messages.length > 0) {
      welcomeEl.style.display = 'none';
      session.messages.forEach((msg, idx) => {
        appendMessage(msg.role === 'assistant' ? 'ai' : 'user', msg.content, false, true, idx);
      });
    }
    
    if (window.innerWidth <= 768) sidebar.classList.remove('open');
    renderHistory();
  }

  function clearChatUI() {
    messagesEl.querySelectorAll('.chat-msg').forEach(el => el.remove());
    welcomeEl.style.display = 'flex';
    inputEl.value = '';
    inputEl.style.height = 'auto';
    sendBtn.disabled = true;
    removeTyping();
  }

  function setupEventListeners() {
    if (toggleBtn && sidebar) {
      toggleBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
    }

    const newChatBtn = document.getElementById('newChatBtn');
    if (newChatBtn) {
      newChatBtn.addEventListener('click', createNewSession);
    }

    if (attachBtn && fileInput) {
      attachBtn.addEventListener('click', (event) => {
        event.preventDefault();
        fileInput.click();
      });
      fileInput.addEventListener('change', handleFileUpload);
    }
    
    inputEl.addEventListener('input', () => {
      inputEl.style.height = 'auto';
      inputEl.style.height = Math.min(inputEl.scrollHeight, 120) + 'px';
      sendBtn.disabled = inputEl.value.trim() === '';
    });
    
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitMessage(inputEl.value);
      }
    });
    
    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      submitMessage(inputEl.value);
    });
    
    if (suggestionsGrid) {
      suggestionsGrid.querySelectorAll('.suggestion-chip').forEach(chip => {
        chip.addEventListener('click', () => submitMessage(chip.dataset.prompt));
      });
    }
  }

  async function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      alert('Please upload a CSV file');
      return;
    }
    
    appendMessage('user', `📎 Attached file: ${file.name}`);
    
    try {
      const text = await file.text();
      const { data, headers } = CSVParser.parse(text);
      const spendKey = CSVParser.getFieldName(headers, CSVParser.metricAliases.spend);
      const activeData = data.filter(row => {
        const spend = spendKey ? CSVParser.parseNumber(row[spendKey]) : 0;
        return spend > 0;
      });
      
      attachedFileContext = {
        fileName: file.name,
        rowCount: activeData.length,
        headers: headers,
        sample: activeData.slice(0, 50)
      };
      
      const session = sessions.find(s => s.id === currentSessionId);
      if (session) {
        session.fileContext = attachedFileContext;
        session.updatedAt = Date.now();
        saveSessions();
      }
      
      appendMessage('ai', `I've analyzed **${file.name}**. I can see ${activeData.length} active campaigns. What would you like to know about this data?`, true);
    } catch (err) {
      appendMessage('ai', `❌ Error parsing CSV: ${err.message}`);
    }
    fileInput.value = '';
  }

  function escapeHTML(str) {
    const p = document.createElement('p');
    p.textContent = str;
    return p.innerHTML;
  }

  function formatText(text) {
    const escaped = escapeHTML(text || '');
    return escaped
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .split('\n')
      .filter(l => l.trim())
      .map(l => `<p>${l}</p>`)
      .join('');
  }

  function appendMessage(role, text, shouldStream = false, isHistory = false, msgIndex = null) {
    if (welcomeEl.style.display !== 'none') welcomeEl.style.display = 'none';

    const wrapper = document.createElement('div');
    wrapper.className = `chat-msg ${role}`;
    const roleLabel = role === 'user' ? 'You' : 'Ad Expert';
    
    const currentSession = sessions.find(s => s.id === currentSessionId);
    const actualIndex = msgIndex !== null ? msgIndex : (currentSession ? currentSession.messages.length : 0);

    wrapper.innerHTML = `
      <div class="msg-inner">
        <div class="msg-role">${roleLabel}</div>
        <div class="msg-text"></div>
        <button class="msg-delete" title="Delete Message" data-index="${actualIndex}">✕</button>
      </div>`;

    const textTarget = wrapper.querySelector('.msg-text');
    const deleteBtn = wrapper.querySelector('.msg-delete');
    
    deleteBtn.addEventListener('click', () => {
      deleteMessage(actualIndex);
    });

    messagesEl.appendChild(wrapper);

    if (shouldStream && role === 'ai') {
      streamText(text, textTarget, currentSessionId);
    } else {
      textTarget.innerHTML = formatText(text);
    }

    if (!isHistory) {
      if (currentSession) {
        currentSession.messages.push({ role: role === 'ai' ? 'assistant' : 'user', content: text });
        currentSession.updatedAt = Date.now();
        
        if (currentSession.title === 'New Chat' && role === 'assistant' && currentSession.messages.length >= 2) {
            generateSessionTitle(currentSession.id);
        }
        saveSessions();
      }
    }

    messagesEl.scrollTop = messagesEl.scrollHeight;
    return wrapper;
  }

  async function deleteMessage(index) {
    const confirmed = await showCustomConfirm('Delete Message', 'Are you sure you want to remove this message from history?');
    if (!confirmed) return;

    const session = sessions.find(s => s.id === currentSessionId);
    if (!session) return;
    
    session.messages.splice(index, 1);
    session.updatedAt = Date.now();
    await saveSessions();
    
    const tempId = currentSessionId;
    currentSessionId = null;
    loadSession(tempId);
  }

  async function generateSessionTitle(sessionId) {
    const session = sessions.find(s => s.id === sessionId);
    if (!session || session.messages.length < 2) return;

    try {
      const userMsg = session.messages.find(m => m.role === 'user')?.content || '';
      const aiMsg = session.messages.find(m => m.role === 'assistant')?.content || '';
      
      const titlePrompt = [
        { role: 'system', content: 'Generate a short, concise 3-4 word title for this chat. Do not use quotes, punctuation, or "Title:". Be specific to the topic. If the user just said "hi", use "Ad Strategy Intro".' },
        { role: 'user', content: `User: ${userMsg}\nAI: ${aiMsg.slice(0, 100)}...` }
      ];

      const title = await APIClient.callAI(titlePrompt, {
        temperature: 0.3,
        max_tokens: 15
      });

      if (title && title.trim()) {
        session.title = title.replace(/[".:]/g, '').trim();
        saveSessions();
      }
    } catch (err) {
      console.error('Failed to generate title:', err);
    }
  }

  function streamText(fullText, target, streamId) {
    const words = fullText.split(' ');
    let currentWordIndex = 0;
    let streamedText = '';

    const session = sessions.find(s => s.id === streamId);
    if (!session) return;

    renderHistory();

    function next() {
      if (currentWordIndex < words.length) {
        streamedText += words[currentWordIndex] + ' ';
        
        const lastMsg = session.messages[session.messages.length - 1];
        if (lastMsg && lastMsg.role === 'assistant') {
          lastMsg.content = streamedText;
        }

        if (currentSessionId === streamId && target) {
          target.innerHTML = formatText(streamedText);
          messagesEl.scrollTop = messagesEl.scrollHeight;
        }

        currentWordIndex++;
        const timeout = setTimeout(next, 15 + Math.random() * 25);
        activeStreams.set(streamId, timeout);
      } else {
        activeStreams.delete(streamId);
        saveSessions();
        renderHistory();
      }
    }
    
    next();
  }

  function showTyping() {
    if (welcomeEl.style.display !== 'none') welcomeEl.style.display = 'none';
    const wrapper = document.createElement('div');
    wrapper.className = 'chat-msg ai';
    wrapper.id = 'typingIndicator';
    wrapper.innerHTML = `
      <div class="msg-inner">
        <div class="msg-role">Ad Expert</div>
        <div class="typing-dots"><span></span><span></span><span></span></div>
      </div>`;
    messagesEl.appendChild(wrapper);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function removeTyping() {
    const el = document.getElementById('typingIndicator');
    if (el) el.remove();
  }

  async function submitMessage(text) {
    const trimmed = (text || '').trim();
    if (!trimmed || isLoading) return;

    const sessionIdAtStart = currentSessionId;
    appendMessage('user', trimmed);
    inputEl.value = '';
    inputEl.style.height = 'auto';
    sendBtn.disabled = true;
    isLoading = true;

    showTyping();

    try {
      const session = sessions.find(s => s.id === sessionIdAtStart);
      const history = session ? session.messages : [];
      let dataContext = '';
      if (attachedFileContext) {
        dataContext = `\n\nUSER HAS UPLOADED A CSV FILE: "${attachedFileContext.fileName}"\nRows: ${attachedFileContext.rowCount}\nHeaders: ${attachedFileContext.headers.join(', ')}\nData Sample: ${JSON.stringify(attachedFileContext.sample)}\nAlways reference this data when the user asks questions about their performance. Use specific numbers.`;
      }
      const systemPrompt = `You are a world-class Meta/Facebook advertising strategist. ${dataContext}\nAnswer questions about Meta ads strategy or the provided data. Be direct and actionable.`;
      const messages = [
        { role: 'system', content: systemPrompt },
        ...history.slice(-10).map(m => ({ role: m.role, content: m.content }))
      ];
      
      const response = await APIClient.callAI(messages, { temperature: 0.4, max_tokens: 2048 });
      
      const targetSession = sessions.find(s => s.id === sessionIdAtStart);
      if (targetSession) {
          if (currentSessionId === sessionIdAtStart) {
            removeTyping();
            appendMessage('ai', response, true);
          } else {
            targetSession.messages.push({ role: 'assistant', content: '' });
            streamText(response, null, sessionIdAtStart);
          }
      }

    } catch (err) {
      if (currentSessionId === sessionIdAtStart) {
        removeTyping();
        appendMessage('ai', `❌ Error: ${err.message}`);
      }
    }
    
    if (currentSessionId === sessionIdAtStart) {
      isLoading = false;
      inputEl.focus();
    } else {
      isLoading = false;
    }
  }

  // Custom Modal Helper
  function showCustomConfirm(title, message) {
    return new Promise((resolve) => {
      modalTitle.textContent = title;
      modalMessage.textContent = message;
      customModal.style.display = 'flex';
      
      const cleanup = () => {
        customModal.style.display = 'none';
        modalConfirm.removeEventListener('click', onConfirm);
        modalCancel.removeEventListener('click', onCancel);
      };
      
      const onConfirm = () => { cleanup(); resolve(true); };
      const onCancel = () => { cleanup(); resolve(false); };
      
      modalConfirm.addEventListener('click', onConfirm);
      modalCancel.addEventListener('click', onCancel);
    });
  }

  init();
})();
