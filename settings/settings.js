// Settings Logic
document.title = 'Grww Meta Report Creator';
const agencyNameInput = document.getElementById('agencyName');
const taglineInput = document.getElementById('tagline');
const websiteInput = document.getElementById('website');
const emailInput = document.getElementById('email');
const phoneInput = document.getElementById('phone');
const footerNoteInput = document.getElementById('footerNote');
const apiKeyInput = document.getElementById('apiKey');
const modelSelect = document.getElementById('model');
const currencySelect = document.getElementById('currency');
const languageSelect = document.getElementById('language');
const includeAICheckbox = document.getElementById('includeAI');
const includeComparisonCheckbox = document.getElementById('includeComparison');
const enableWatermarkCheckbox = document.getElementById('enableWatermark');
const saveBtn = document.getElementById('saveBtn');
const resetBtn = document.getElementById('resetBtn');
const uploadLogoBtn = document.getElementById('uploadLogoBtn');
const logoInput = document.getElementById('logoInput');
const logoPreview = document.getElementById('logoPreview');
const testConnectionBtn = document.getElementById('testConnectionBtn');
const testResult = document.getElementById('testResult');
const saveMessage = document.getElementById('saveMessage');
const toggleApiKeyBtn = document.getElementById('toggleApiKeyBtn');
const providerSelect = document.getElementById('providerSelect');
const modelCustomInput = document.getElementById('modelCustom');
const customEndpointInput = document.getElementById('customEndpoint');
const apiKeyLabel = document.getElementById('apiKeyLabel');
const apiKeyHint = document.getElementById('apiKeyHint');

const inputRateInput = document.getElementById('inputRate');
const outputRateInput = document.getElementById('outputRate');
const statInputTokens = document.getElementById('statInputTokens');
const statOutputTokens = document.getElementById('statOutputTokens');
const statTotalCost = document.getElementById('statTotalCost');
const resetUsageBtn = document.getElementById('resetUsageBtn');

// Initialize
document.addEventListener('DOMContentLoaded', loadSettings);

function isSafeLogoSource(src) {
  const value = String(src || '').trim();
  if (!value) return false;
  return /^data:image\/[a-zA-Z0-9.+-]+;base64,[a-zA-Z0-9+/=\r\n]+$/.test(value)
    || /^https?:\/\//i.test(value)
    || /^chrome-extension:\/\//i.test(value);
}

function renderLogoPreview(src) {
  logoPreview.textContent = '';
  if (!isSafeLogoSource(src)) return;
  const img = document.createElement('img');
  img.alt = 'Logo';
  img.src = String(src).trim();
  logoPreview.appendChild(img);
}

async function loadSettings() {
  const settings = await StorageManager.getBrandSettings();
  
  agencyNameInput.value = settings.agencyName;
  taglineInput.value = settings.tagline;
  websiteInput.value = settings.website;
  emailInput.value = settings.email;
  phoneInput.value = settings.phone || '';
  footerNoteInput.value = settings.footerNote;
  currencySelect.value = settings.currency;
  languageSelect.value = settings.language;
  includeAICheckbox.checked = settings.includeAI;
  includeComparisonCheckbox.checked = settings.includeComparison;
  enableWatermarkCheckbox.checked = settings.enableWatermark || false;

  // Load provider config
  const providerConfig = await StorageManager.getProviderConfig();
  providerSelect.value = providerConfig.provider || 'digitalocean';
  apiKeyInput.value = providerConfig.apiKey || (await StorageManager.getApiKey()) || '';
  customEndpointInput.value = providerConfig.customEndpoint || '';
  updateProviderUI(providerConfig.provider || 'digitalocean', providerConfig.model);

  if (settings.logo) {
    renderLogoPreview(settings.logo);
  }

  await loadUsageStats();
}

function populateModels(providerKey, selectedModel) {
  const PROVIDERS = typeof APIClient !== 'undefined' ? APIClient.PROVIDERS : {};
  const provider = PROVIDERS[providerKey];
  modelSelect.innerHTML = '';

  if (!provider || !provider.models.length) {
    modelSelect.style.display = 'none';
    modelCustomInput.style.display = 'block';
    modelCustomInput.value = selectedModel || '';
    return;
  }

  provider.models.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.label;
    modelSelect.appendChild(opt);
  });

  // If selectedModel is custom (not in list), switch to text input
  const knownIds = provider.models.map(m => m.id);
  if (selectedModel && !knownIds.includes(selectedModel)) {
    modelSelect.value = 'custom';
    modelCustomInput.style.display = 'block';
    modelCustomInput.value = selectedModel;
  } else {
    modelSelect.value = selectedModel || provider.defaultModel;
    modelCustomInput.style.display = modelSelect.value === 'custom' ? 'block' : 'none';
  }

  modelSelect.style.display = 'block';
}

const PROVIDER_HINTS = {
  digitalocean: 'Get key at cloud.digitalocean.com → GenAI → API Keys',
  openai: 'Get key at platform.openai.com/api-keys',
  anthropic: 'Get key at console.anthropic.com',
  openrouter: 'Get key at openrouter.ai/keys (free tier available)',
  nvidia: 'Get key at build.nvidia.com',
  kimi: 'Get key at platform.moonshot.cn',
  groq: 'Get key at console.groq.com (free)',
  together: 'Get key at api.together.xyz',
  custom: 'Enter your OpenAI-compatible endpoint URL above'
};

function updateProviderUI(providerKey, selectedModel) {
  const PROVIDERS = typeof APIClient !== 'undefined' ? APIClient.PROVIDERS : {};
  const provider = PROVIDERS[providerKey] || {};

  apiKeyLabel.textContent = `${provider.label || providerKey} API Key`;
  apiKeyHint.textContent = PROVIDER_HINTS[providerKey] || '';

  const customEndpointGroup = document.getElementById('customEndpointGroup');
  customEndpointGroup.style.display = providerKey === 'custom' ? 'block' : 'none';

  populateModels(providerKey, selectedModel);
}

async function loadUsageStats() {
  const stats = await StorageManager.getTokenStats();
  const rates = await StorageManager.getCostRates();

  inputRateInput.value = rates.inputRatePer1M || '';
  outputRateInput.value = rates.outputRatePer1M || '';

  statInputTokens.textContent = (stats.inputTokens || 0).toLocaleString();
  statOutputTokens.textContent = (stats.outputTokens || 0).toLocaleString();

  const inputCost = ((stats.inputTokens || 0) / 1000000) * (rates.inputRatePer1M || 0);
  const outputCost = ((stats.outputTokens || 0) / 1000000) * (rates.outputRatePer1M || 0);
  const totalCost = inputCost + outputCost;

  statTotalCost.textContent = '$' + totalCost.toFixed(3);
}

// Event Listeners
saveBtn.addEventListener('click', saveSettings);
resetBtn.addEventListener('click', resetToDefaults);
uploadLogoBtn.addEventListener('click', () => logoInput.click());
logoInput.addEventListener('change', handleLogoUpload);
testConnectionBtn.addEventListener('click', testConnection);
toggleApiKeyBtn.addEventListener('click', toggleApiKeyVisibility);

// Provider change
providerSelect.addEventListener('change', () => {
  updateProviderUI(providerSelect.value, null);
});

// Model select change — show custom input if 'custom' option selected
modelSelect.addEventListener('change', () => {
  modelCustomInput.style.display = modelSelect.value === 'custom' ? 'block' : 'none';
});
resetUsageBtn.addEventListener('click', async () => {
  if (confirm('Are you sure you want to reset your token usage counters to 0?')) {
    await StorageManager.resetTokenStats();
    await loadUsageStats();
  }
});

async function saveSettings() {
  const settings = {
    agencyName: agencyNameInput.value,
    tagline: taglineInput.value,
    website: websiteInput.value,
    email: emailInput.value,
    phone: phoneInput.value,
    footerNote: footerNoteInput.value,
    currency: currencySelect.value,
    language: languageSelect.value,
    includeAI: includeAICheckbox.checked,
    includeComparison: includeComparisonCheckbox.checked,
    enableWatermark: enableWatermarkCheckbox.checked
  };

  const currentSettings = await StorageManager.getBrandSettings();
  if (currentSettings.logo) {
    settings.logo = currentSettings.logo;
  }

  await StorageManager.setBrandSettings(settings);

  // Save provider config
  const finalModel = modelSelect.value === 'custom'
    ? modelCustomInput.value.trim()
    : modelSelect.value;

  await StorageManager.setProviderConfig({
    provider: providerSelect.value,
    apiKey: apiKeyInput.value,
    model: finalModel,
    customEndpoint: customEndpointInput.value
  });

  // Legacy compat
  await StorageManager.setApiKey(apiKeyInput.value);
  await StorageManager.setModel(finalModel);

  await StorageManager.setCostRates({
    inputRatePer1M: inputRateInput.value,
    outputRatePer1M: outputRateInput.value
  });
  await loadUsageStats();

  showSaveMessage();
}

async function resetToDefaults() {
  if (!confirm('Are you sure? This will reset all settings to defaults.')) {
    return;
  }

  await StorageManager.set('brandSettings', null);
  const providerConfig = await StorageManager.getProviderConfig();
  await StorageManager.setProviderConfig({
    ...providerConfig,
    apiKey: ''
  });
  await StorageManager.setApiKey('');
  await StorageManager.remove('csvData');
  await StorageManager.remove('csvHeaders');
  await StorageManager.remove('csvSummary');
  await StorageManager.remove('reportMeta');
  await StorageManager.remove('aiInsights');
  await StorageManager.set('reportHistory', []);
  await StorageManager.set('chatSessions', []);
  loadSettings();
  showSaveMessage('Settings reset to defaults');
}

function handleLogoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  if (file.size > 1024 * 1024) {
    alert('File size must be less than 1MB');
    return;
  }

  const reader = new FileReader();
  reader.onload = async (event) => {
    const dataUrl = event.target.result;
    renderLogoPreview(dataUrl);

    const settings = await StorageManager.getBrandSettings();
    settings.logo = isSafeLogoSource(dataUrl) ? dataUrl : null;
    await StorageManager.setBrandSettings(settings);
  };
  reader.readAsDataURL(file);
}

async function testConnection() {
  const apiKey = apiKeyInput.value.trim();
  const model = modelSelect.value === 'custom'
    ? modelCustomInput.value.trim()
    : modelSelect.value;

  if (!apiKey) {
    showTestResult('Please enter an API key', 'error');
    return;
  }

  if (!model) {
    showTestResult('Please enter a model name for the custom provider.', 'error');
    return;
  }

  testConnectionBtn.disabled = true;
  showTestResult('Testing connection...', '');

  try {
    const success = await APIClient.testConnection(apiKey, model);
    if (success) {
      showTestResult('✓ Connection successful!', 'success');
    } else {
      showTestResult('✗ Connection failed. Check your API key and model.', 'error');
    }
  } catch (err) {
    showTestResult('✗ Error: ' + err.message, 'error');
  }

  testConnectionBtn.disabled = false;
}

function showTestResult(message, type) {
  testResult.textContent = message;
  testResult.className = 'test-result ' + type;
  testResult.style.display = 'block';

  if (type !== '') {
    setTimeout(() => {
      testResult.style.display = 'none';
    }, 3000);
  }
}

function showSaveMessage(message = 'Settings saved successfully!') {
  saveMessage.textContent = message;
  saveMessage.style.display = 'block';

  setTimeout(() => {
    saveMessage.style.display = 'none';
  }, 3000);
}

function toggleApiKeyVisibility() {
  if (apiKeyInput.type === 'password') {
    apiKeyInput.type = 'text';
    toggleApiKeyBtn.textContent = '🙈';
  } else {
    apiKeyInput.type = 'password';
    toggleApiKeyBtn.textContent = '👁';
  }
}
