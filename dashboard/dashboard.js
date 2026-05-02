// Dashboard flow logic
class Dashboard {
  constructor() {
    document.title = 'Grww Meta Report Creator';
    this.currentStep = 1;
    this.reportHistory = [];
    this.uploadedFiles = []; // { name, rowCount, data, headers }
    this.reportData = {
      clientName: '',
      periodType: 'monthly',
      periodValue: '',
      currency: 'USD',
      csvData: null,
      csvHeaders: [],
      csvSummary: null
    };

    this.init();
  }

  async init() {
    await this.loadReportHistory();
    this.setupEventListeners();
    this.loadSavedData();
  }

  async loadReportHistory() {
    this.reportHistory = (await StorageManager.get('reportHistory')) || [];
    this.renderReportHistory();
  }

  async saveReportToHistory(reportMeta, aiInsights) {
    const newReport = {
      id: Date.now().toString(),
      clientName: reportMeta.clientName,
      periodValue: reportMeta.periodValue,
      generatedAt: reportMeta.generatedAt,
      currency: reportMeta.currency,
      csvHeaders: reportMeta.csvHeaders,
      csvSummary: reportMeta.csvSummary,
      aiInsights: aiInsights
    };

    this.reportHistory.unshift(newReport);
    if (this.reportHistory.length > 30) this.reportHistory.pop();
    
    await StorageManager.set('reportHistory', this.reportHistory);
    this.renderReportHistory();
  }

  async deleteReport(id) {
    const confirmed = await this.showCustomConfirm('Delete Report', 'Are you sure you want to delete this past report? This will permanently remove it from your history.');
    if (!confirmed) return;
    this.reportHistory = this.reportHistory.filter(r => r.id !== id);
    await StorageManager.set('reportHistory', this.reportHistory);
    this.renderReportHistory();
  }

  async exportReport(id) {
    const report = this.reportHistory.find(r => r.id === id);
    if (!report) return;

    const reportMeta = {
      clientName: report.clientName,
      periodValue: report.periodValue,
      currency: report.currency,
      generatedAt: report.generatedAt,
      csvHeaders: report.csvHeaders,
      csvSummary: report.csvSummary,
      isHistorical: true
    };

    await StorageManager.set('reportMeta', reportMeta);
    await StorageManager.set('aiInsights', report.aiInsights);
    await StorageManager.set('csvSummary', report.csvSummary);
    await StorageManager.set('csvHeaders', report.csvHeaders);

    chrome.tabs.create({ url: chrome.runtime.getURL('report/report.html?export=true') });
  }

  renderReportHistory() {
    const historyList = document.getElementById('reportHistoryList');
    if (!historyList) return;

    historyList.innerHTML = '';
    
    if (this.reportHistory.length === 0) {
      historyList.innerHTML = '<div style="padding: 20px; font-size: 12px; color: rgba(255,255,255,0.3); text-align: center;">No reports yet</div>';
      return;
    }

    this.reportHistory.forEach(report => {
      const btn = document.createElement('div');
      btn.className = 'report-history-item';
      
      const date = new Date(report.generatedAt);
      const formattedDate = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      
      const safeClient = this.escapeHTML(report.clientName || 'Unnamed');
      const safePeriod = this.escapeHTML(report.periodValue || '');

      btn.innerHTML = `
        <div class="report-content-click" style="flex:1; overflow:hidden;">
          <span class="report-client">${safeClient}</span>
          <span class="report-meta">${safePeriod} · ${formattedDate}</span>
        </div>
        <div class="report-item-actions">
          <button class="action-btn export" title="Export PDF">↓</button>
          <button class="action-btn delete" title="Delete Report">✕</button>
        </div>
      `;
      
      btn.querySelector('.report-content-click').addEventListener('click', () => this.openHistoryReport(report.id));
      btn.querySelector('.export').addEventListener('click', (e) => {
        e.stopPropagation();
        this.exportReport(report.id);
      });
      btn.querySelector('.delete').addEventListener('click', (e) => {
        e.stopPropagation();
        this.deleteReport(report.id);
      });

      historyList.appendChild(btn);
    });
  }

  async openHistoryReport(reportId) {
    const report = this.reportHistory.find(r => r.id === reportId);
    if (!report) return;

    const reportMeta = {
      clientName: report.clientName,
      periodValue: report.periodValue,
      currency: report.currency,
      generatedAt: report.generatedAt,
      csvHeaders: report.csvHeaders,
      csvSummary: report.csvSummary,
      isHistorical: true
    };

    await StorageManager.set('reportMeta', reportMeta);
    await StorageManager.set('aiInsights', report.aiInsights);
    await StorageManager.set('csvSummary', report.csvSummary);
    await StorageManager.set('csvHeaders', report.csvHeaders);

    chrome.tabs.create({ url: chrome.runtime.getURL('report/report.html') });
  }

  escapeHTML(str) { const p = document.createElement("p"); p.textContent = str; return p.innerHTML; }

  setupEventListeners() {
    document.getElementById('next-step-1').addEventListener('click', () => this.validateAndNextStep(1));
    document.getElementById('back-step-2').addEventListener('click', () => this.goToStep(1));
    document.getElementById('upload-form').addEventListener('submit', (event) => this.handleGenerateReport(event));

    const uploadZone = document.getElementById('csv-upload-zone');
    uploadZone.addEventListener('click', () => {
      if (this.uploadedFiles.length >= 1) return;
      document.getElementById('csv-file-input').click();
    });
    uploadZone.addEventListener('dragover', (event) => {
      event.preventDefault();
      if (this.uploadedFiles.length < 1) uploadZone.classList.add('dragover');
    });
    uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('dragover'));
    uploadZone.addEventListener('drop', (event) => {
      event.preventDefault();
      uploadZone.classList.remove('dragover');
      const allFiles = Array.from(event.dataTransfer.files);
      const files = allFiles.filter(f => f.name.toLowerCase().endsWith('.csv'));
      if (!files.length && allFiles.length) {
        this.showUploadError('Only CSV files are supported.');
        return;
      }
      if (files.length) this.handleCSVUpload(files.slice(0, 1));
    });

    document.getElementById('csv-file-input').addEventListener('change', (event) => {
      const allFiles = Array.from(event.target.files);
      const files = allFiles.filter(f => f.name.toLowerCase().endsWith('.csv'));
      if (!files.length && allFiles.length) {
        this.showUploadError('Only CSV files are supported.');
        event.target.value = '';
        return;
      }
      if (files.length) this.handleCSVUpload(files.slice(0, 1));
      event.target.value = ''; // reset so same file can be re-selected
    });

    document.querySelector('a[href="#settings"]').addEventListener('click', (event) => {
      event.preventDefault();
      chrome.tabs.create({ url: chrome.runtime.getURL('settings/settings.html') });
    });

    const helpOverlay = document.getElementById('helpOverlay');
    document.getElementById('helpBtn').addEventListener('click', () => helpOverlay.style.display = 'flex');
    document.getElementById('helpClose').addEventListener('click', () => helpOverlay.style.display = 'none');

    const chatExpertBtn = document.getElementById('chatExpertBtn');
    if (chatExpertBtn) {
      chatExpertBtn.addEventListener('click', () => {
        chrome.tabs.create({ url: chrome.runtime.getURL('chat/chat.html') });
      });
    }
  }

  validateAndNextStep(step) {
    const clientName = document.getElementById('client-name').value.trim();
    const periodValue = document.getElementById('period-value').value;
    if (!clientName || !periodValue) {
      alert('Please fill in all client details');
      return;
    }
    this.reportData.clientName = clientName;
    this.reportData.periodValue = periodValue;
    this.reportData.currency = document.getElementById('currency').value;
    this.goToStep(2);
  }

  goToStep(step) {
    document.querySelectorAll('.step-section').forEach(section => section.classList.remove('active'));
    document.querySelectorAll('.step-item').forEach(item => item.classList.remove('active'));
    document.getElementById(`step-${step}`).classList.add('active');
    document.querySelector(`[data-step="${step}"]`).classList.add('active');
    this.currentStep = step;
  }

  // ─── SINGLE-CSV UPLOAD ──────────────────────────────────────────────────
  handleCSVUpload(files) {
    if (this.uploadedFiles.length >= 1) {
      this.showUploadError('Only one CSV file can be uploaded. Clear the existing file to replace it.');
      return;
    }

    const toProcess = Array.from(files).slice(0, 1);
    let processed = 0;

    toProcess.forEach(file => {
      if (!file.name.toLowerCase().endsWith('.csv')) {
        processed++;
        this.showUploadError(`${file.name} is not a CSV file.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const rows = CSVParser.parseCSVToObjects(event.target.result)
            .filter(row => Object.values(row).some(v => String(v ?? '').trim() !== ''));

          if (!rows.length) {
            processed++;
            this.showUploadError(`${file.name} appears to be empty.`);
            return;
          }
          
          this.uploadedFiles = [{
            name: file.name,
            rowCount: rows.length,
            data: rows,
            headers: rows.length ? Object.keys(rows[0]) : []
          }];

          processed++;
          if (processed === toProcess.length) {
            this.rebuildMergedData();
            this.renderFileList();
            this.displayMetricsPreview();
            document.getElementById('generate-btn').disabled = false;
          }
        } catch (e) {
          processed++;
          this.showUploadError(`Error parsing ${file.name}`);
        }
      };
      reader.onerror = () => {
        processed++;
        this.showUploadError(`Error reading ${file.name}`);
      };
      reader.readAsText(file);
    });
  }

  rebuildMergedData() {
    if (this.uploadedFiles.length === 0) {
      this.reportData.csvData = null;
      this.reportData.csvHeaders = [];
      this.reportData.csvSummary = null;
      return;
    }

    const datasets = this.uploadedFiles.map(f => f.data);
    const merged = CSVParser.mergeCSVDatasets(datasets);
    this.reportData.csvData = merged;
    this.reportData.csvHeaders = merged.length ? Object.keys(merged[0]) : [];
    this.reportData.csvSummary = CSVParser.buildDatasetSummary(merged, this.reportData.csvHeaders);
  }

  renderFileList() {
    const fileList = document.getElementById('file-list');
    const counter = document.getElementById('csvCounter');
    const uploadZone = document.getElementById('csv-upload-zone');
    const count = this.uploadedFiles.length;

    counter.textContent = `${count}/1`;
    counter.classList.toggle('full', count >= 1);

    if (count === 0) {
      fileList.style.display = 'none';
      uploadZone.style.display = 'block';
      return;
    }

    fileList.style.display = 'block';
    // Keep upload zone visible unless at max
    uploadZone.style.display = count >= 1 ? 'none' : 'block';

    fileList.innerHTML = this.uploadedFiles.map((f, i) => `
      <div class="file-item">
        <div class="file-item-icon">📄</div>
        <div class="file-item-info">
          <span class="file-item-name">${this.escapeHTML(f.name)}</span>
          <span class="file-item-rows">${f.rowCount} rows · ${f.headers.length} columns</span>
        </div>
        <button class="file-item-remove" data-index="${i}" title="Remove file">✕</button>
      </div>
    `).join('');

    fileList.querySelectorAll('.file-item-remove').forEach(btn => {
      btn.addEventListener('click', () => this.removeFile(parseInt(btn.dataset.index)));
    });
  }

  removeFile(index) {
    this.uploadedFiles.splice(index, 1);
    this.rebuildMergedData();
    this.renderFileList();
    if (this.uploadedFiles.length > 0) {
      this.displayMetricsPreview();
    } else {
      document.getElementById('metrics-preview').style.display = 'none';
      document.getElementById('generate-btn').disabled = true;
    }
  }

  showUploadError(msg) {
    const el = document.getElementById('upload-error');
    el.textContent = msg;
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, 4000);
  }

  clearAllFiles() {
    this.uploadedFiles = [];
    this.rebuildMergedData();
    this.renderFileList();
    document.getElementById('metrics-preview').style.display = 'none';
    document.getElementById('generate-btn').disabled = true;
  }

  displayMetricsPreview() {
    const metrics = CSVParser.parseMetrics(this.reportData.csvData);
    const cards = Array.from(document.querySelectorAll('#metrics-preview .metric-card'));
    if (metrics.mode === 'ads-like') {
      this.setMetricCard(cards[0], 'Spend', CSVParser.formatCurrency(metrics.totalSpend, this.reportData.currency));
      this.setMetricCard(cards[1], 'ROAS', metrics.avgRoas.toFixed(2) + 'x');
      this.setMetricCard(cards[2], 'CTR', CSVParser.formatPercentage(metrics.avgCtr));
      this.setMetricCard(cards[3], 'CPA', CSVParser.formatCurrency(metrics.avgCpa, this.reportData.currency));
    } else {
      this.setMetricCard(cards[0], 'Rows', metrics.rowCount);
      this.setMetricCard(cards[1], 'Columns', metrics.columnCount);
    }
    document.getElementById('metrics-preview').style.display = 'block';
  }

  setMetricCard(card, label, value) {
    if (card) {
      card.querySelector('.metric-label').textContent = label;
      card.querySelector('.metric-value').textContent = value;
    }
  }

  async handleGenerateReport(event) {
    event.preventDefault();

    if (!Array.isArray(this.reportData.csvData) || this.reportData.csvData.length === 0) {
      this.showUploadError('Upload at least one valid CSV before generating the report.');
      return;
    }

    document.getElementById('upload-form').style.display = 'none';
    document.getElementById('loading-state').style.display = 'block';

    try {
      const reportMeta = {
        clientName: this.reportData.clientName,
        periodValue: this.reportData.periodValue,
        currency: this.reportData.currency,
        generatedAt: new Date().toISOString(),
        csvHeaders: this.reportData.csvHeaders,
        csvSummary: this.reportData.csvSummary,
        fileCount: this.uploadedFiles.length,
        fileNames: this.uploadedFiles.map(f => f.name)
      };

      await StorageManager.set('csvData', this.reportData.csvData);
      await StorageManager.set('reportMeta', reportMeta);

      const brandSettings = await StorageManager.getBrandSettings();
      let aiInsights = { whatWorked: 'AI disabled', needsAttention: 'AI disabled', nextSteps: 'AI disabled' };
      
      if (brandSettings.includeAI) {
        const response = await APIClient.callDigitalOceanAI({
          csvData: this.reportData.csvData,
          summary: this.reportData.csvSummary,
          reportMeta,
          brandSettings
        }, [], brandSettings);
        if (response) aiInsights = APIClient.parseAIResponse(response);
      }

      await StorageManager.set('aiInsights', aiInsights);
      await this.saveReportToHistory(reportMeta, aiInsights);
      
      chrome.tabs.create({ url: chrome.runtime.getURL('report/report.html') });
      
      setTimeout(() => {
        document.getElementById('upload-form').style.display = 'block';
        document.getElementById('loading-state').style.display = 'none';
        this.clearAllFiles();
        this.goToStep(1);
      }, 1000);
    } catch (e) {
      document.getElementById('upload-form').style.display = 'block';
      document.getElementById('loading-state').style.display = 'none';
      
      // Check if it's an API key error
      if (e?.message?.includes('API key not configured')) {
        const brandSettings = await StorageManager.getBrandSettings();
        await BrandedModal.showAPIKeyError(brandSettings);
      } else {
        // Generic error modal
        await BrandedModal.showGenericError('Error Generating Report', e?.message || 'Unknown error');
      }
    }
  }

  loadSavedData() {
    StorageManager.getBrandSettings().then(s => {
      if (s.currency) {
        document.getElementById('currency').value = s.currency;
        this.reportData.currency = s.currency;
      }
    });
  }

  // Custom Modal Helper
  showCustomConfirm(title, message) {
    return new Promise((resolve) => {
      const modal = document.getElementById('customModal');
      const titleEl = document.getElementById('modalTitle');
      const msgEl = document.getElementById('modalMessage');
      const confirmBtn = document.getElementById('modalConfirm');
      const cancelBtn = document.getElementById('modalCancel');

      titleEl.textContent = title;
      msgEl.textContent = message;
      modal.style.display = 'flex';
      
      const cleanup = () => {
        modal.style.display = 'none';
        confirmBtn.removeEventListener('click', onConfirm);
        cancelBtn.removeEventListener('click', onCancel);
      };
      
      const onConfirm = () => { cleanup(); resolve(true); };
      const onCancel = () => { cleanup(); resolve(false); };
      
      confirmBtn.addEventListener('click', onConfirm);
      cancelBtn.addEventListener('click', onCancel);
    });
  }
}

document.addEventListener('DOMContentLoaded', () => new Dashboard());
