// Storage Manager Utility
const StorageManager = {
  sessionKeys: {
    apiKey: 'sessionApiKey'
  },

  sensitiveSessionKeys: new Set(['csvData', 'csvHeaders', 'csvSummary', 'reportMeta', 'aiInsights', 'reportHistory', 'chatSessions']),

  volatileSession: {},

  availableModels: [
    'deepseek-3.2',
    'llama3.3-70b-instruct',
    'qwen3.5-397b-a17b'
  ],

  async getSession(key) {
    if (chrome.storage && chrome.storage.session) {
      return new Promise((resolve) => {
        chrome.storage.session.get([key], (result) => {
          resolve(result[key]);
        });
      });
    }
    return this.volatileSession[key];
  },

  async setSession(key, value) {
    if (chrome.storage && chrome.storage.session) {
      return new Promise((resolve) => {
        chrome.storage.session.set({ [key]: value }, resolve);
      });
    }
    this.volatileSession[key] = value;
  },

  async removeSession(key) {
    if (chrome.storage && chrome.storage.session) {
      return new Promise((resolve) => {
        chrome.storage.session.remove([key], resolve);
      });
    }
    delete this.volatileSession[key];
  },

  async get(key) {
    if (this.sensitiveSessionKeys.has(key)) {
      const sessionValue = await this.getSession(key);
      if (sessionValue !== undefined) return sessionValue;

      // One-time migration from local to session for sensitive data.
      const legacyValue = await new Promise((resolve) => {
        chrome.storage.local.get([key], (result) => {
          resolve(result[key]);
        });
      });

      if (legacyValue !== undefined) {
        await this.setSession(key, legacyValue);
        await new Promise((resolve) => {
          chrome.storage.local.remove([key], resolve);
        });
        return legacyValue;
      }
      return undefined;
    }

    return new Promise((resolve) => {
      chrome.storage.local.get([key], (result) => {
        resolve(result[key]);
      });
    });
  },

  async set(key, value) {
    if (this.sensitiveSessionKeys.has(key)) {
      await this.setSession(key, value);
      // Ensure no duplicate sensitive payload remains in local storage.
      await new Promise((resolve) => {
        chrome.storage.local.remove([key], resolve);
      });
      return;
    }

    return new Promise((resolve) => {
      chrome.storage.local.set({ [key]: value }, resolve);
    });
  },

  async remove(key) {
    if (this.sensitiveSessionKeys.has(key)) {
      await this.removeSession(key);
      await new Promise((resolve) => {
        chrome.storage.local.remove([key], resolve);
      });
      return;
    }

    return new Promise((resolve) => {
      chrome.storage.local.remove([key], resolve);
    });
  },

  async clear() {
    if (chrome.storage && chrome.storage.session) {
      await new Promise((resolve) => {
        chrome.storage.session.clear(resolve);
      });
    } else {
      this.volatileSession = {};
    }

    return new Promise((resolve) => {
      chrome.storage.local.clear(resolve);
    });
  },

  async getBrandSettings() {
    const defaults = {
      logo: null,
      agencyName: 'Your Agency Name',
      tagline: 'Digital Marketing Solutions',
      website: 'www.example.com',
      email: 'hello@example.com',
      phone: '',
      footerNote: '',
      currency: 'INR',
      language: 'english',
      includeAI: true,
      includeComparison: false,
      enableWatermark: false
    };

    const stored = await this.get('brandSettings');
    return { ...defaults, ...stored };
  },

  async setBrandSettings(settings) {
    await this.set('brandSettings', settings);
  },

  async getApiKey() {
    const sessionApiKey = await this.getSession(this.sessionKeys.apiKey);
    if (typeof sessionApiKey === 'string' && sessionApiKey) {
      return sessionApiKey;
    }

    // One-time migration from legacy local storage key.
    const legacyApiKey = await this.get('doApiKey');
    if (typeof legacyApiKey === 'string' && legacyApiKey) {
      await this.setSession(this.sessionKeys.apiKey, legacyApiKey);
      await this.remove('doApiKey');
      return legacyApiKey;
    }

    return '';
  },

  async setApiKey(key) {
    const safeKey = String(key || '').trim();
    if (safeKey) {
      await this.setSession(this.sessionKeys.apiKey, safeKey);
    } else {
      await this.removeSession(this.sessionKeys.apiKey);
    }

    // Ensure old plaintext local key is removed.
    await this.remove('doApiKey');
  },

  async getModel() {
    const storedModel = await this.get('model');
    if (storedModel && this.availableModels.includes(storedModel)) {
      return storedModel;
    }

    return 'deepseek-3.2';
  },

  async setModel(model) {
    await this.set('model', model);
  },

  async getProviderConfig() {
    const stored = await this.get('providerConfig');
    const defaults = {
      provider: 'digitalocean',
      model: 'qwen3.5-397b-a17b',
      customEndpoint: ''
    };

    const baseConfig = { ...defaults, ...(stored || {}) };

    // If an old providerConfig includes apiKey, migrate it to session storage.
    if (baseConfig.apiKey) {
      await this.setApiKey(baseConfig.apiKey);
      const { apiKey, ...withoutApiKey } = baseConfig;
      await this.set('providerConfig', withoutApiKey);
      return { ...withoutApiKey, apiKey: await this.getApiKey() };
    }

    return {
      ...baseConfig,
      apiKey: await this.getApiKey()
    };
  },

  async setProviderConfig(config) {
    const safeConfig = { ...(config || {}) };
    const incomingApiKey = safeConfig.apiKey;
    delete safeConfig.apiKey;

    await this.set('providerConfig', safeConfig);
    if (incomingApiKey !== undefined) {
      await this.setApiKey(incomingApiKey);
    }
    if (safeConfig.model) await this.set('model', safeConfig.model);
  },

  async getTokenStats() {
    const stored = await this.get('tokenStats');
    return stored || { inputTokens: 0, outputTokens: 0 };
  },

  async updateTokenStats(inputTokens, outputTokens) {
    const stats = await this.getTokenStats();
    stats.inputTokens += (inputTokens || 0);
    stats.outputTokens += (outputTokens || 0);
    await this.set('tokenStats', stats);
  },

  async resetTokenStats() {
    await this.set('tokenStats', { inputTokens: 0, outputTokens: 0 });
  },

  async getCostRates() {
    const stored = await this.get('costRates');
    // Default 0 so user can input themselves
    return stored || { inputRatePer1M: 0, outputRatePer1M: 0 };
  },

  async setCostRates(rates) {
    await this.set('costRates', {
      inputRatePer1M: parseFloat(rates.inputRatePer1M) || 0,
      outputRatePer1M: parseFloat(rates.outputRatePer1M) || 0
    });
  }
};
