// Popup Logic
document.title = 'Grww Meta Report Creator';
let csvData = null;
let csvHeaders = [];
let csvSummary = null;
let parsedMetrics = null;
let popupBrandSettings = null;

// DOM Elements
const csvUploadZone = document.getElementById('csvUploadZone');
const csvFileInput = document.getElementById('csvFile');
const fileStatus = document.getElementById('fileStatus');
const statusText = document.getElementById('statusText');
const clearFileBtn = document.getElementById('clearFile');
const errorBanner = document.getElementById('errorBanner');
const errorText = document.getElementById('errorText');
const retryBtn = document.getElementById('retryBtn');
const metricsPreview = document.getElementById('metricsPreview');
const generateBtn = document.getElementById('generateBtn');
const settingsBtn = document.getElementById('settingsBtn');
const clientNameInput = document.getElementById('clientName');
const periodTypeSelect = document.getElementById('periodType');
const monthlyOptions = document.getElementById('monthlyOptions');
const quarterlyOptions = document.getElementById('quarterlyOptions');
const customOptions = document.getElementById('customOptions');
const onboardingOverlay = document.getElementById('onboardingOverlay');
const dismissOnboardingBtn = document.getElementById('dismissOnboarding');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  popupBrandSettings = await StorageManager.getBrandSettings();
  const onboarded = await StorageManager.get('onboarded');

  if (!onboarded) {
    onboardingOverlay.style.display = 'flex';
  }

  setupEventListeners();
  setDefaultDates();
});

function setupEventListeners() {
  csvUploadZone.addEventListener('click', () => csvFileInput.click());
  csvUploadZone.addEventListener('dragover', (event) => {
    event.preventDefault();
    csvUploadZone.classList.add('drag-over');
  });
  csvUploadZone.addEventListener('dragleave', () => {
    csvUploadZone.classList.remove('drag-over');
  });
  csvUploadZone.addEventListener('drop', (event) => {
    event.preventDefault();
    csvUploadZone.classList.remove('drag-over');
    const files = event.dataTransfer.files;
    if (files.length) handleFileUpload(files[0]);
  });

  csvFileInput.addEventListener('change', (event) => {
    if (event.target.files.length) handleFileUpload(event.target.files[0]);
  });

  clearFileBtn.addEventListener('click', clearFile);
  retryBtn.addEventListener('click', clearError);
  periodTypeSelect.addEventListener('change', updatePeriodDisplay);
  generateBtn.addEventListener('click', generateReport);
  settingsBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('settings/settings.html') });
  });

  dismissOnboardingBtn.addEventListener('click', async () => {
    await StorageManager.set('onboarded', true);
    onboardingOverlay.style.display = 'none';
  });
}

function setDefaultDates() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  document.getElementById('monthPicker').value = `${year}-${month}`;
  document.getElementById('yearPicker').value = year;

  const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  document.getElementById('fromDate').valueAsDate = startDate;
  document.getElementById('toDate').valueAsDate = now;
}

function updatePeriodDisplay() {
  const type = periodTypeSelect.value;
  monthlyOptions.style.display = type === 'monthly' ? 'block' : 'none';
  quarterlyOptions.style.display = type === 'quarterly' ? 'block' : 'none';
  customOptions.style.display = type === 'custom' ? 'block' : 'none';
}

function handleFileUpload(file) {
  if (!file.name.toLowerCase().endsWith('.csv')) {
    showError('Please upload a CSV file');
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const rows = CSVParser.parseCSVToObjects(event.target.result).filter(row => Object.values(row).some(value => String(value ?? '').trim() !== ''));
      const headers = rows.length ? Object.keys(rows[0]) : [];

      if (!rows.length) {
        showError('CSV appears to be empty');
        return;
      }

      csvData = rows;
      csvHeaders = headers;
      csvSummary = CSVParser.buildDatasetSummary(rows, headers);
      parsedMetrics = CSVParser.parseMetrics(rows);

      showFileStatus(file.name, rows.length, headers.length);
      displayMetrics();
      generateBtn.disabled = false;
      hideError();
    } catch (error) {
      showError('Error parsing CSV: ' + error.message);
    }
  };

  reader.readAsText(file);
}

function showFileStatus(filename, rowCount, columnCount) {
  statusText.textContent = `Loaded: ${filename} (${rowCount} rows, ${columnCount} columns)`;
  fileStatus.style.display = 'flex';
  csvUploadZone.style.display = 'none';
}

function clearFile() {
  csvData = null;
  csvHeaders = [];
  csvSummary = null;
  parsedMetrics = null;
  csvFileInput.value = '';
  fileStatus.style.display = 'none';
  csvUploadZone.style.display = 'block';
  metricsPreview.style.display = 'none';
  generateBtn.disabled = true;
  hideError();
}

function displayMetrics() {
  if (!parsedMetrics) return;
  const currency = popupBrandSettings?.currency || 'USD';

  const cards = Array.from(document.querySelectorAll('#metricsPreview .metric-card'));

  if (parsedMetrics.mode === 'ads-like' && parsedMetrics.detectedFields.spend) {
    setMetricCard(cards[0], 'SPEND', CSVParser.formatCurrency(parsedMetrics.totalSpend, currency));
    setMetricCard(cards[1], 'ROAS', parsedMetrics.avgRoas ? parsedMetrics.avgRoas.toFixed(2) + 'x' : '—');
    setMetricCard(cards[2], 'CTR', parsedMetrics.avgCtr ? CSVParser.formatPercentage(parsedMetrics.avgCtr) : '—');
    setMetricCard(cards[3], 'CPA', parsedMetrics.avgCpa ? CSVParser.formatCurrency(parsedMetrics.avgCpa, currency) : '—');
  } else {
    setMetricCard(cards[0], 'ROWS', String(parsedMetrics.rowCount));
    setMetricCard(cards[1], 'COLUMNS', String(parsedMetrics.columnCount));
    setMetricCard(cards[2], 'NUMERIC', String(parsedMetrics.numericFieldCount));
    setMetricCard(cards[3], 'TEXT', String(parsedMetrics.textFieldCount));
  }

  metricsPreview.style.display = 'grid';
}

function setMetricCard(card, label, value) {
  if (!card) return;
  const labelEl = card.querySelector('.metric-label');
  const valueEl = card.querySelector('.metric-value');
  if (labelEl) labelEl.textContent = label;
  if (valueEl) valueEl.textContent = value;
}

function showError(message) {
  errorText.textContent = message;
  errorBanner.style.display = 'block';
}

function hideError() {
  errorBanner.style.display = 'none';
}

function clearError() {
  hideError();
}

async function generateReport() {
  if (!csvData || !clientNameInput.value) {
    showError('Please enter client name and select a CSV file');
    return;
  }

  const reportMeta = {
    clientName: clientNameInput.value,
    period: periodTypeSelect.value,
    periodValue: getPeriodValue(),
    generatedAt: new Date().toISOString(),
    csvHeaders,
    csvSummary
  };

  try {
    await StorageManager.set('csvData', csvData);
    await StorageManager.set('csvHeaders', csvHeaders);
    await StorageManager.set('csvSummary', csvSummary);
    await StorageManager.set('reportMeta', reportMeta);

    chrome.tabs.create({ url: chrome.runtime.getURL('report/report.html') });
  } catch (error) {
    showError('Error generating report: ' + error.message);
  }
}

function getPeriodValue() {
  const type = periodTypeSelect.value;
  if (type === 'monthly') {
    return document.getElementById('monthPicker').value;
  }
  if (type === 'quarterly') {
    return `${document.getElementById('quarterPicker').value} ${document.getElementById('yearPicker').value}`;
  }
  return `${document.getElementById('fromDate').value} to ${document.getElementById('toDate').value}`;
}
