// Report Logic
document.title = 'Grww Meta Report Creator';
let csvData = null;
let reportMeta = null;
let brandSettings = null;
let metrics = null;
let datasetSummary = null;
let aiInsights = null;
let aiSlideNarratives = null;
let validationSummary = null;
let editMode = false;

const downloadBtn = document.getElementById('downloadBtn');
const editNotesBtn = document.getElementById('editNotesBtn');
const reportLoadingScreen = document.getElementById('reportLoadingScreen');

document.addEventListener('DOMContentLoaded', async () => {
  try {
    setInsightsProgress(5, 'Loading saved analysis...');
    await loadReportData();
    setInsightsProgress(20, 'Generating AI slide narratives...');
    await generateSlideNarratives();
    setInsightsProgress(35, 'Building executive summary...');
    populateAllPages();
    setInsightsProgress(60, 'Preparing campaign table...');
    populateCampaignTable();
    setInsightsProgress(85, 'Rendering completed insights...');
    displayAIInsights();
    finalizeReport();
    setupEventListeners();
  } catch (error) {
    console.error('Error loading report:', error);
    showLoadError(error);
  }
});

async function loadReportData() {
  const rawCsvData = await StorageManager.get('csvData');
  reportMeta = await StorageManager.get('reportMeta');
  brandSettings = await StorageManager.getBrandSettings();
  datasetSummary = await StorageManager.get('csvSummary');
  aiInsights = await StorageManager.get('aiInsights');

  if (!rawCsvData || !reportMeta) {
    throw new Error('Report data not found');
  }

  const headers = reportMeta.csvHeaders || CSVParser.getHeaders(rawCsvData);
  const validation = validateCsvRows(rawCsvData, headers);
  csvData = validation.rows;
  validationSummary = validation.summary;

  metrics = CSVParser.parseMetrics(csvData);
  if (!datasetSummary) {
    datasetSummary = CSVParser.buildDatasetSummary(csvData, headers);
  }
  datasetSummary = {
    ...datasetSummary,
    validation: validationSummary
  };

  if (!aiInsights) {
    aiInsights = {
      whatWorked: 'The dataset is loaded and ready for review, but this run did not return a validated AI summary.',
      needsAttention: 'A usable recommendation set was not produced for this run. Confirm the AI provider and model in Settings before trying again.',
      nextSteps: 'Re-run the report after updating the AI configuration or switching to a different model so this section can populate.'
    };
  }
}

function populateAllPages() {
  populateCoverPage();
  populateExecutiveSummary();
  populateCampaignTable();
  populateAdPerformanceTable();
  populateClosingPage();

  if (brandSettings.enableWatermark && brandSettings.agencyName) {
    applyWatermark(brandSettings.agencyName);
  }

  // Init the Chat with Data panel
  if (typeof ChatWithData !== 'undefined') {
    ChatWithData.init(
      csvData,
      datasetSummary.headers || reportMeta.csvHeaders || [],
      metrics,
      reportMeta.clientName,
      formatPeriodDisplay(reportMeta.periodType, reportMeta.periodValue)
    );
  }
}

function applyWatermark(companyName) {
  const pages = document.querySelectorAll('.page');
  pages.forEach(page => {
    // Skip cover or footer if desired, but user said "centre of page". Let's do all pages.
    const watermark = document.createElement('div');
    watermark.className = 'watermark';
    watermark.textContent = companyName;
    page.appendChild(watermark);
  });
}

function populateCoverPage() {
  setImage('coverLogo', brandSettings.logo);
  document.getElementById('coverClientName').textContent = reportMeta.clientName || 'Client Name';
  document.getElementById('coverPeriod').textContent = formatPeriodDisplay(reportMeta.periodType, reportMeta.periodValue);
  document.getElementById('coverpreparedBy').textContent = `Prepared by ${brandSettings.agencyName || 'Agency Name'}`;
  const contactParts = [brandSettings.website, brandSettings.email, brandSettings.phone].filter(Boolean);
  document.getElementById('coverContactInfo').textContent = contactParts.join(' · ');
}

function populateExecutiveSummary() {
  const currency = brandSettings.currency || 'USD';
  const df = metrics.detectedFields || {};

  const setKpiValue = (id, value, displayValue) => {
    const el = document.getElementById(id);
    const card = el.closest('.kpi-card');
    if (!card) return;

    const num = typeof value === 'string' ? CSVParser.parseNumber(value) : value;
    
    if (!num || num === 0) {
      card.style.display = 'none';
    } else {
      card.style.display = '';
      el.textContent = displayValue;
    }
  };

  setKpiValue('summarySpend', metrics.totalSpend, CSVParser.formatCurrency(metrics.totalSpend || 0, currency));
  setKpiValue('summaryRoas', metrics.avgRoas, metrics.avgRoas ? metrics.avgRoas.toFixed(2) + 'x' : '—');
  setKpiValue('summaryImpressions', metrics.totalImpressions, (metrics.totalImpressions || 0).toLocaleString());
  setKpiValue('summaryReach', metrics.totalReach, (metrics.totalReach || 0).toLocaleString());

  // Results = combined conversions (leads + chats + results)
  setKpiValue('summaryConversions', metrics.totalConversions, (metrics.totalConversions || 0).toLocaleString());

  setKpiValue('summaryAvgCpc', metrics.avgCpc, metrics.avgCpc ? CSVParser.formatCurrency(metrics.avgCpc, currency) : '—');
  setKpiValue('summaryClicks', metrics.totalClicks, (metrics.totalClicks || 0).toLocaleString());
  setKpiValue('summaryCtr', metrics.avgCtr, metrics.avgCtr ? metrics.avgCtr.toFixed(2) + '%' : '—');
  setKpiValue('summaryFrequency', metrics.avgFrequency, metrics.avgFrequency ? metrics.avgFrequency.toFixed(2) : '—');
  setKpiValue('summaryCpm', metrics.avgCpm, metrics.avgCpm ? CSVParser.formatCurrency(metrics.avgCpm, currency) : '—');

  // Specific additional metrics requested by user
  setKpiValue('summaryFollows', metrics.totalInstagramFollows, Math.round(metrics.totalInstagramFollows || 0).toLocaleString());
  setKpiValue('summaryProfileVisits', metrics.totalProfileVisits, Math.round(metrics.totalProfileVisits || 0).toLocaleString());
  setKpiValue('summaryPostShares', metrics.totalPostShares, Math.round(metrics.totalPostShares || 0).toLocaleString());
  setKpiValue('summaryPostEngagements', metrics.totalPostEngagements, Math.round(metrics.totalPostEngagements || 0).toLocaleString());

  renderAiSlideNarrative(
    'executiveSummaryNarrative',
    aiSlideNarratives?.executiveSummary || 'AI narrative was not generated for this section.'
  );
}

function validateCsvRows(rows, headers = []) {
  const sourceRows = Array.isArray(rows) ? rows : [];
  const sourceHeaders = headers.length ? headers : CSVParser.getHeaders(sourceRows);
  const seen = new Set();
  const cleanedRows = [];
  let duplicateRows = 0;
  let emptyRows = 0;
  let invalidRows = 0;

  for (const row of sourceRows) {
    if (!row || typeof row !== 'object') {
      invalidRows += 1;
      continue;
    }

    const normalizedValues = [];
    let hasMeaningfulValue = false;

    for (const header of sourceHeaders) {
      const normalizedValue = String(row[header] ?? '').trim();
      normalizedValues.push(`${header}=${normalizedValue}`);
      if (normalizedValue !== '') {
        hasMeaningfulValue = true;
      }
    }

    if (!hasMeaningfulValue) {
      emptyRows += 1;
      continue;
    }

    const fingerprint = normalizedValues.join('||');
    if (seen.has(fingerprint)) {
      duplicateRows += 1;
      continue;
    }

    seen.add(fingerprint);
    cleanedRows.push(row);
  }

  return {
    rows: cleanedRows,
    summary: {
      totalRows: sourceRows.length,
      keptRows: cleanedRows.length,
      duplicateRows,
      emptyRows,
      invalidRows
    }
  };
}

function getValidatedFieldTotal(rows, fields, options = {}) {
  const sourceRows = Array.isArray(rows) ? rows : [];
  const fieldList = (Array.isArray(fields) ? fields : [fields]).filter(Boolean);
  const fieldStats = [];

  for (const field of fieldList) {
    const values = sourceRows.map(row => String(CSVParser.parseNumber(row?.[field]) || 0)).join('|');
    const total = sourceRows.reduce((sum, row) => sum + CSVParser.parseNumber(row?.[field]), 0);
    if (total > 0) {
      fieldStats.push({ field, total, values });
    }
  }

  if (!fieldStats.length) {
    return { total: 0, fields: [], wasCollapsed: false };
  }

  const uniqueBySeries = [];
  const seenSeries = new Set();
  for (const stat of fieldStats) {
    if (seenSeries.has(stat.values)) continue;
    seenSeries.add(stat.values);
    uniqueBySeries.push(stat);
  }

  let total = uniqueBySeries.reduce((sum, stat) => sum + stat.total, 0);
  let wasCollapsed = uniqueBySeries.length !== fieldStats.length;

  const anchor = Number(options.collapseIfMatchesAnchor) || 0;
  if (anchor > 0 && uniqueBySeries.length > 1 && total === anchor * 2) {
    const first = uniqueBySeries[0]?.total || 0;
    if (uniqueBySeries.every(stat => stat.total === first) && first === anchor) {
      total = anchor;
      wasCollapsed = true;
    }
  }

  return {
    total,
    fields: uniqueBySeries.map(stat => stat.field),
    wasCollapsed
  };
}

// ─── AD PERFORMANCE TABLE ──────────────────────────────────────────────────

const AD_TYPE_CONFIG = {
  video:    { label: 'Video',    color: '#6366f1', bg: 'rgba(99,102,241,0.12)' },
  image:    { label: 'Image',    color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  photo:    { label: 'Photo',    color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  carousel: { label: 'Carousel', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  reel:     { label: 'Reel',     color: '#ec4899', bg: 'rgba(236,72,153,0.12)' },
  story:    { label: 'Story',    color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
  link:     { label: 'Link',     color: '#64748b', bg: 'rgba(100,116,139,0.12)' }
};

function getAdTypeMeta(value) {
  const v = String(value || '').toLowerCase().trim();
  
  // If the value is a number (e.g., '4,052'), it's definitely not an ad type.
  // This prevents numeric metrics from turning into badges if columns shift.
  const cleanNum = v.replace(/,/g, '');
  if (!isNaN(Number(cleanNum)) && cleanNum !== '') {
    return null;
  }

  for (const [key, cfg] of Object.entries(AD_TYPE_CONFIG)) {
    if (v.includes(key)) return cfg;
  }
  return { label: String(value || 'Ad').trim() || 'Ad', color: '#9a9a96', bg: 'rgba(154,154,150,0.1)' };
}

function getLabelFieldScore(rows, field) {
  if (!field || !Array.isArray(rows) || !rows.length) return 0;
  const values = rows.map(row => String(row?.[field] ?? '').trim()).filter(Boolean);
  if (!values.length) return 0;

  let letterCount = 0;
  let nonNumericCount = 0;
  values.forEach(value => {
    if (/[a-z]/i.test(value)) letterCount += 1;
    const numericLike = Number(value.replace(/[,\s]/g, ''));
    if (!Number.isFinite(numericLike)) nonNumericCount += 1;
  });

  const ratioLetters = letterCount / values.length;
  const ratioNonNumeric = nonNumericCount / values.length;
  return (ratioLetters * 0.7) + (ratioNonNumeric * 0.3);
}

function resolveLabelField(headers, rows, aliasList = []) {
  if (!Array.isArray(headers) || !headers.length) return null;

  const aliasField = CSVParser.getFieldName(headers, aliasList);
  if (aliasField && getLabelFieldScore(rows, aliasField) >= 0.2) {
    return aliasField;
  }

  const summaryLabelField = datasetSummary?.primaryLabelField;
  if (summaryLabelField && getLabelFieldScore(rows, summaryLabelField) >= 0.2) {
    return summaryLabelField;
  }

  const textColumns = CSVParser.getTextColumns(rows, headers);
  if (Array.isArray(textColumns) && textColumns.length) {
    const bestText = [...textColumns].sort((a, b) => getLabelFieldScore(rows, b) - getLabelFieldScore(rows, a))[0];
    if (bestText && getLabelFieldScore(rows, bestText) > 0) return bestText;
  }

  const bestHeader = [...headers].sort((a, b) => getLabelFieldScore(rows, b) - getLabelFieldScore(rows, a))[0];
  if (bestHeader && getLabelFieldScore(rows, bestHeader) > 0) return bestHeader;

  return null;
}

function resolveRowLabel(row, headers, aliasPriority = [], fallbackLabel = 'Item') {
  const safeRow = row || {};
  for (const aliases of aliasPriority) {
    const field = CSVParser.getFieldName(headers, aliases);
    if (!field) continue;
    const value = String(safeRow[field] ?? '').trim();
    if (value && value !== '-') return value;
  }

  if (Array.isArray(headers)) {
    for (const header of headers) {
      const value = String(safeRow[header] ?? '').trim();
      if (!value || value === '-') continue;
      const numericLike = Number(value.replace(/[,\s]/g, ''));
      if (!Number.isFinite(numericLike) && /[a-z]/i.test(value)) {
        return value;
      }
    }
  }

  return fallbackLabel;
}

let _adDeduped = [];
let _adColumns = null;
let _adSortField = null;
let _adSortDir = 'desc';

function populateAdPerformanceTable() {
  const headers = datasetSummary.headers || reportMeta.csvHeaders || CSVParser.getHeaders(csvData);
  let adNameField = resolveLabelField(headers, csvData, CSVParser.metricAliases.adname);
  const campaignNameField = resolveLabelField(headers, csvData, CSVParser.metricAliases.name);

  // If no dedicated "Ad name" column, use Campaign name as fallback.
  if (!adNameField || adNameField === campaignNameField) {
    adNameField = campaignNameField || adNameField;
  }

  const dataForAdTable = csvData.map((row, index) => {
    const label = resolveRowLabel(
      row,
      headers,
      [
        CSVParser.metricAliases.adname,
        CSVParser.metricAliases.name,
        ['ad set name', 'ad set']
      ],
      `Ad ${index + 1}`
    );
    return { ...row, _adLabel: label };
  });
  const effectiveAdNameField = '_adLabel';

  // Only hide if we truly have no data at all
  document.getElementById('pageAdPerformance').style.display = '';

  const adTypeField = CSVParser.getFieldName(headers, CSVParser.metricAliases.adtype);
  const spendField   = CSVParser.getFieldName(headers, CSVParser.metricAliases.spend);
  const resultsField = CSVParser.getFieldName(headers, CSVParser.metricAliases.conversions);
  const roasField    = CSVParser.getFieldName(headers, CSVParser.metricAliases.roas);
  const cpcField     = CSVParser.getFieldName(headers, CSVParser.metricAliases.cpc);
  const ctrField     = CSVParser.getFieldName(headers, CSVParser.metricAliases.ctr);
  const cpaField     = CSVParser.getFieldName(headers, CSVParser.metricAliases.cpa);

  // Build column config
  const fields = [effectiveAdNameField];
  const labels = ['Ad Name'];

  if (adTypeField) { fields.push(adTypeField); labels.push('Type'); }
  if (spendField)   { fields.push(spendField);   labels.push('Spend'); }
  if (resultsField) { fields.push(resultsField); labels.push('Results'); }
  if (roasField)    { fields.push(roasField);    labels.push('ROAS'); }
  if (cpcField)     { fields.push(cpcField);     labels.push('CPC'); }
  if (ctrField)     { fields.push(ctrField);     labels.push('CTR'); }

  _adColumns = { fields, labels, adTypeField, adNameField: effectiveAdNameField, sortField: resultsField || spendField };

  // Deduplicate by ad name
  const seen = new Map();
  for (const row of dataForAdTable) {
    const name = String(row[effectiveAdNameField] || '').trim();
    if (!name) continue;
    if (!seen.has(name)) {
      seen.set(name, { ...row });
    } else {
      const existing = seen.get(name);
      for (const h of headers) {
        const num = CSVParser.parseNumber(row[h]);
        if (!isNaN(num) && String(row[h]).trim() !== '') {
          existing[h] = (CSVParser.parseNumber(existing[h]) || 0) + num;
        }
      }
    }
  }
  _adDeduped = Array.from(seen.values()).filter(row => {
    const name = String(row[effectiveAdNameField] || '').trim();
    if (!name) return false;
    // Include any row with at least one non-zero numeric value
    return Object.values(row).some(v => {
      const s = String(v ?? '').trim();
      if (!s || s === '-') return false;
      const n = CSVParser.parseNumber(v);
      return n > 0;
    });
  });

  // Fallback: if name resolution produced no visible rows, force synthetic labels.
  if (!_adDeduped.length) {
    const fallbackRows = csvData.map((row, index) => ({ ...row, _adLabel: `Ad ${index + 1}` }));
    const fallbackSeen = new Map();
    for (const row of fallbackRows) {
      const name = String(row._adLabel || '').trim();
      if (!name) continue;
      if (!fallbackSeen.has(name)) {
        fallbackSeen.set(name, { ...row });
      }
    }
    _adDeduped = Array.from(fallbackSeen.values()).filter(row => {
      return Object.values(row).some(v => {
        const s = String(v ?? '').trim();
        if (!s || s === '-') return false;
        const n = CSVParser.parseNumber(v);
        return n > 0;
      });
    });
    _adColumns.adNameField = '_adLabel';
    _adColumns.fields[0] = '_adLabel';
  }

  // Default sort
  if (_adColumns.sortField) {
    _adDeduped.sort((a, b) => CSVParser.parseNumber(b[_adColumns.sortField]) - CSVParser.parseNumber(a[_adColumns.sortField]));
  }

  renderAiSlideNarrative(
    'adPerformanceNarrative',
    aiSlideNarratives?.adPerformance || 'AI narrative was not generated for this section.'
  );

  renderAdTable(_adDeduped, _adColumns, null, 'desc');
}

function renderAdTable(rows, columns, sortByField, sortDir) {
  const ROWS_PER_PAGE = 10;
  const numPages = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const basePage = document.getElementById('pageAdPerformance');

  // Remove cloned extra pages
  document.querySelectorAll('[id^="pageAd-"]').forEach(el => el.remove());

  const headerHTML = `<tr>${columns.labels.map((label, idx) => {
    const field = columns.fields[idx];
    const isActive = field === sortByField;
    const arrow = isActive ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '';
    return `<th class="sortable-th${isActive ? ' sort-active' : ''}" data-field="${escapeHtml(field)}" title="Sort by ${escapeHtml(label)}">${escapeHtml(label)}${arrow}</th>`;
  }).join('')}</tr>`;

  for (let i = 0; i < numPages; i++) {
    const chunk = rows.slice(i * ROWS_PER_PAGE, (i + 1) * ROWS_PER_PAGE);

    const bodyHTML = chunk.map(row => {
      const cells = columns.fields.map((field, idx) => {
        // Creative type badge for the type column
        if (field === columns.adTypeField && columns.adTypeField) {
          const meta = getAdTypeMeta(row[field]);
          if (meta) {
            return `<td><span style="display:inline-block;padding:3px 9px;border-radius:20px;font-size:10px;font-weight:500;letter-spacing:0.05em;background:${meta.bg};color:${meta.color};border:1px solid ${meta.color}40;">${escapeHtml(meta.label)}</span></td>`;
          } else {
            // It's a number/invalid type that was mistakenly captured, render as text
            return `<td>${escapeHtml(String(row[field] || '—'))}</td>`;
          }
        }
        // Truncate ad name if too long
        if (field === columns.adNameField) {
          const val = String(row[field] || '—');
          const truncated = val.length > 40 ? val.slice(0, 38) + '…' : val;
          return `<td title="${escapeHtml(val)}" style="font-weight:500;color:var(--ink);max-width:220px;">${escapeHtml(truncated)}</td>`;
        }
        return `<td>${escapeHtml(formatCellValue(row[field]))}</td>`;
      }).join('');
      return `<tr>${cells}</tr>`;
    }).join('');

    let targetPage;
    if (i === 0) {
      targetPage = basePage;
      document.getElementById('adTableHead').innerHTML = headerHTML;
      document.getElementById('adTableBody').innerHTML = bodyHTML;
    } else {
      targetPage = basePage.cloneNode(true);
      targetPage.id = `pageAd-${i}`;
      targetPage.querySelector('thead').innerHTML = headerHTML;
      targetPage.querySelector('tbody').innerHTML = bodyHTML;
      basePage.parentNode.insertBefore(targetPage, document.getElementById('page4'));
    }

    if (numPages > 1) {
      const eyebrow = targetPage.querySelector('.page-eyebrow');
      if (eyebrow) eyebrow.textContent = `03B — Ad Performance (Page ${i + 1} of ${numPages})`;
    }
  }

  // Attach sort handlers on the base page only
  document.querySelectorAll('#pageAdPerformance .sortable-th').forEach(th => {
    th.addEventListener('click', () => {
      const field = th.dataset.field;
      if (_adSortField === field) {
        _adSortDir = _adSortDir === 'desc' ? 'asc' : 'desc';
      } else {
        _adSortField = field;
        _adSortDir = 'desc';
      }
      const sorted = [..._adDeduped].sort((a, b) => {
        const aVal = CSVParser.parseNumber(a[field]);
        const bVal = CSVParser.parseNumber(b[field]);
        if (!isNaN(aVal) && !isNaN(bVal)) {
          return _adSortDir === 'desc' ? bVal - aVal : aVal - bVal;
        }
        const aStr = String(a[field] || '');
        const bStr = String(b[field] || '');
        return _adSortDir === 'desc' ? bStr.localeCompare(aStr) : aStr.localeCompare(bStr);
      });
      renderAdTable(sorted, _adColumns, field, _adSortDir);
    });
  });
}

// ─── CAMPAIGN TABLE ────────────────────────────────────────────────────────
// Sort state for the interactive table
let _tableDeduped = [];
let _tableColumns = null;


function populateCampaignTable() {
  const headers = datasetSummary.headers || reportMeta.csvHeaders || CSVParser.getHeaders(csvData);
  const campaignNameField = resolveLabelField(headers, csvData, CSVParser.metricAliases.name);
  const dataForCampaignTable = csvData.map((row, index) => {
    const label = resolveRowLabel(
      row,
      headers,
      [
        CSVParser.metricAliases.name,
        ['ad set name', 'ad set'],
        CSVParser.metricAliases.adname
      ],
      `Campaign ${index + 1}`
    );
    return { ...row, _campaignLabel: label };
  });
  const nameField = '_campaignLabel';

  _tableColumns = buildCampaignColumns(headers, nameField);

  // Deduplicate by campaign name — merge numeric fields
  const seenNames = new Map();
  for (const row of dataForCampaignTable) {
    const name = String(row[nameField] || '').trim();
    if (!name) continue;
    if (!seenNames.has(name)) {
      seenNames.set(name, { ...row });
    } else {
      const existing = seenNames.get(name);
      for (const h of headers) {
        const num = CSVParser.parseNumber(row[h]);
        if (!isNaN(num) && String(row[h]).trim() !== '') {
          existing[h] = (CSVParser.parseNumber(existing[h]) || 0) + num;
        }
      }
    }
  }
  _tableDeduped = Array.from(seenNames.values()).filter(row => {
    const name = String(row[nameField] || '').trim();
    if (!name) return false;
    // Include any row that has at least one non-zero numeric value
    return Object.values(row).some(v => {
      const s = String(v ?? '').trim();
      if (!s || s === '-') return false;
      const n = CSVParser.parseNumber(v);
      return n > 0;
    });
  });

  // Fallback: if chosen label field is sparse/blank and table is empty, force synthetic labels.
  if (!_tableDeduped.length) {
    const fallbackRows = csvData.map((row, index) => ({ ...row, _campaignLabel: `Campaign ${index + 1}` }));
    const fallbackSeen = new Map();
    for (const row of fallbackRows) {
      const name = String(row._campaignLabel || '').trim();
      if (!name) continue;
      if (!fallbackSeen.has(name)) {
        fallbackSeen.set(name, { ...row });
      }
    }
    _tableDeduped = Array.from(fallbackSeen.values()).filter(row => {
      return Object.values(row).some(v => {
        const s = String(v ?? '').trim();
        if (!s || s === '-') return false;
        const n = CSVParser.parseNumber(v);
        return n > 0;
      });
    });
    _tableColumns.fields[0] = '_campaignLabel';
  }

  // Default sort
  if (_tableColumns.sortField) {
    _tableDeduped.sort((a, b) => CSVParser.parseNumber(b[_tableColumns.sortField]) - CSVParser.parseNumber(a[_tableColumns.sortField]));
  }

  renderAiSlideNarrative(
    'campaignBreakdownNarrative',
    aiSlideNarratives?.campaignBreakdown || 'AI narrative was not generated for this section.'
  );

  renderTable(_tableDeduped, _tableColumns, null, 'desc');
}

let _sortField = null;
let _sortDir = 'desc';

function renderTable(rows, columns, sortByField, sortDir) {
  const ROWS_PER_PAGE = 12;
  const numPages = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const basePage = document.getElementById('page3');

  // Remove any previously cloned extra pages
  document.querySelectorAll('[id^="page3-"]').forEach(el => el.remove());

  const headerHTML = `<tr>${columns.labels.map((label, idx) => {
    const field = columns.fields[idx];
    const isActive = field === sortByField;
    const arrow = isActive ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '';
    return `<th class="sortable-th${isActive ? ' sort-active' : ''}" data-field="${escapeHtml(field)}" title="Sort by ${escapeHtml(label)}">${escapeHtml(label)}${arrow}</th>`;
  }).join('')}</tr>`;

  for (let i = 0; i < numPages; i++) {
    const chunk = rows.slice(i * ROWS_PER_PAGE, (i + 1) * ROWS_PER_PAGE);
    const currency = brandSettings.currency || 'USD';
    const bodyHTML = chunk.map(row => {
      const cells = columns.fields.map(field => {
        // Virtual CPL column: Spend / Results
        if (field === '_cpl') {
          const spend = CSVParser.parseNumber(row[columns.spendField]);
          const results = CSVParser.parseNumber(row[columns.resultsField]);
          const cpl = results > 0 ? spend / results : 0;
          return `<td>${cpl > 0 ? CSVParser.formatCurrency(cpl, currency) : '—'}</td>`;
        }
        return `<td>${escapeHtml(formatCellValue(row[field]))}</td>`;
      }).join('');
      return `<tr>${cells}</tr>`;
    }).join('');

    let targetPage;
    if (i === 0) {
      targetPage = basePage;
      document.getElementById('tableHead').innerHTML = headerHTML;
      document.getElementById('tableBody').innerHTML = bodyHTML;
    } else {
      targetPage = basePage.cloneNode(true);
      targetPage.id = `page3-${i}`;
      targetPage.querySelector('thead').innerHTML = headerHTML;
      targetPage.querySelector('tbody').innerHTML = bodyHTML;
      basePage.parentNode.insertBefore(targetPage, document.getElementById('page4'));
    }

    if (numPages > 1) {
      const eyebrow = targetPage.querySelector('.page-eyebrow');
      if (eyebrow) eyebrow.textContent = `03 — Campaign Breakdown (Page ${i + 1} of ${numPages})`;
    }
  }

  // Attach sort click handlers to page3 only (the interactive page)
  document.querySelectorAll('#page3 .sortable-th').forEach(th => {
    th.addEventListener('click', () => {
      const field = th.dataset.field;
      if (_sortField === field) {
        _sortDir = _sortDir === 'desc' ? 'asc' : 'desc';
      } else {
        _sortField = field;
        _sortDir = 'desc';
      }
      const sorted = [..._tableDeduped].sort((a, b) => {
        let aVal, bVal;
        if (field === '_cpl') {
          // Compute CPL on the fly for sorting
          const aSpend = CSVParser.parseNumber(a[_tableColumns.spendField]);
          const aRes = CSVParser.parseNumber(a[_tableColumns.resultsField]);
          const bSpend = CSVParser.parseNumber(b[_tableColumns.spendField]);
          const bRes = CSVParser.parseNumber(b[_tableColumns.resultsField]);
          aVal = aRes > 0 ? aSpend / aRes : 0;
          bVal = bRes > 0 ? bSpend / bRes : 0;
        } else {
          aVal = CSVParser.parseNumber(a[field]);
          bVal = CSVParser.parseNumber(b[field]);
        }
        if (!isNaN(aVal) && !isNaN(bVal)) {
          return _sortDir === 'desc' ? bVal - aVal : aVal - bVal;
        }
        // Text sort
        const aStr = String(a[field] || '');
        const bStr = String(b[field] || '');
        return _sortDir === 'desc' ? bStr.localeCompare(aStr) : aStr.localeCompare(bStr);
      });
      renderTable(sorted, _tableColumns, field, _sortDir);
    });
  });
}

function buildCampaignColumns(headers, labelFieldOverride = null) {
  const labelField = labelFieldOverride || resolveLabelField(headers, csvData, CSVParser.metricAliases.name) || datasetSummary.primaryLabelField || headers[0] || 'Row';
  const resultsField = CSVParser.getFieldName(headers, CSVParser.metricAliases.conversions) || null;
  const ctrField = CSVParser.getFieldName(headers, CSVParser.metricAliases.ctr) || null;
  const clicksField = CSVParser.getFieldName(headers, CSVParser.metricAliases.clicks) || null;
  const spendField = CSVParser.getFieldName(headers, CSVParser.metricAliases.spend) || null;
  const budgetField = CSVParser.getFieldName(headers, CSVParser.metricAliases.budget) || null;

  // Fixed column order: Campaign Name | Results | CPL | CTR | Clicks | Total Spend | Daily Budget
  const fields = [labelField];
  const labels = ['Campaign'];

  if (resultsField) { fields.push(resultsField); labels.push('Results'); }
  // CPL is a virtual computed column — we'll inject it during render
  fields.push('_cpl');
  labels.push('CPL');

  if (ctrField) { fields.push(ctrField); labels.push('CTR'); }
  if (clicksField) { fields.push(clicksField); labels.push('Clicks'); }
  if (spendField) { fields.push(spendField); labels.push('Total Spend'); }
  if (budgetField) { fields.push(budgetField); labels.push('Daily Budget'); }

  const sortField = resultsField || spendField || null;

  return { fields, labels, sortField, spendField, resultsField };
}

function formatCellValue(value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'number') return value.toLocaleString();
  return String(value);
}

function populateClosingPage() {
  setImage('closingLogo', brandSettings.logo);
  document.getElementById('closingAgency').textContent = brandSettings.agencyName || 'Your Agency Name';
  document.getElementById('closingTagline').textContent = brandSettings.tagline || 'Digital Marketing Solutions';
  const contactParts = [brandSettings.website, brandSettings.email, brandSettings.phone].filter(Boolean);
  document.getElementById('closingContactInfo').textContent = contactParts.join(' · ');
  document.getElementById('closingFooterNote').textContent = brandSettings.footerNote || 'Thank you for reviewing this report.';
}

function displayAIInsights() {
  document.getElementById('insightsLoading').style.display = 'none';
  document.getElementById('insightsContainer').style.display = 'grid';

  document.getElementById('insightWhatWorked').textContent = aiInsights.whatWorked || 'The AI summary was not available for this run.';
  document.getElementById('insightNeedsAttention').textContent = aiInsights.needsAttention || 'The AI summary was not available for this run.';
  document.getElementById('insightNextSteps').textContent = aiInsights.nextSteps || 'Re-run the analysis after checking the provider configuration in Settings.';

  document.getElementById('editWhatWorked').value = aiInsights.whatWorked || '';
  document.getElementById('editNeedsAttention').value = aiInsights.needsAttention || '';
  document.getElementById('editNextSteps').value = aiInsights.nextSteps || '';
}

async function generateSlideNarratives() {
  aiSlideNarratives = {
    executiveSummary: 'AI narrative was not generated for this section.',
    campaignBreakdown: 'AI narrative was not generated for this section.',
    adPerformance: 'AI narrative was not generated for this section.'
  };

  try {
    const context = {
      reportMeta,
      brand: {
        agencyName: brandSettings?.agencyName || '',
        tagline: brandSettings?.tagline || '',
        currency: brandSettings?.currency || 'USD'
      },
      summary: {
        rowCount: datasetSummary?.rowCount || csvData.length || 0,
        columnCount: datasetSummary?.columnCount || 0,
        headers: datasetSummary?.headers || [],
        detectedFields: datasetSummary?.detectedFields || {},
        primaryLabelField: datasetSummary?.primaryLabelField || null,
        primaryNumericField: datasetSummary?.primaryNumericField || null,
        topRows: (datasetSummary?.topRows || csvData.slice(0, 8)).slice(0, 8),
        sampleRows: (datasetSummary?.sampleRows || csvData.slice(0, 8)).slice(0, 8),
        validation: validationSummary,
        kpis: metrics
      }
    };

    const prompt = `You are writing the content for pages 2 and 3 of a client-ready Meta Ads report.

Use only the dataset context below. Do not invent metrics. Do not mention that you are an AI. Write in polished, concise, report-style prose.

Return valid raw JSON with exactly this shape:
{
  "executiveSummary": "2-4 short paragraphs for the Executive Summary / Campaign Performance Overview slide.",
  "campaignBreakdown": "2-4 short paragraphs for the Campaign Breakdown slide.",
  "adPerformance": "2-4 short paragraphs for the Ad Performance slide.",
  "headline": "One short sentence summarizing the account"
}

RULES:
- Use the exact KPIs from the data context.
- Call out strengths, weak spots, and notable patterns.
- Keep language concrete and human.
- No markdown, no bullets, no extra keys.

DATA CONTEXT:
${JSON.stringify(context, null, 2)}`;

    const response = await APIClient.callAI(
      [
        { role: 'system', content: 'You are a senior paid-media strategist writing a polished report section.' },
        { role: 'user', content: prompt }
      ],
      { temperature: 0.25, max_tokens: 1200 }
    );

    const parsed = parseNarrativeJson(response);
    if (parsed) {
      aiSlideNarratives = {
        executiveSummary: parsed.executiveSummary || aiSlideNarratives.executiveSummary,
        campaignBreakdown: parsed.campaignBreakdown || aiSlideNarratives.campaignBreakdown,
        adPerformance: parsed.adPerformance || aiSlideNarratives.adPerformance,
        headline: parsed.headline || ''
      };
    }
  } catch (error) {
    console.warn('AI slide narratives unavailable:', error);
  }
}

function parseNarrativeJson(text) {
  const cleaned = String(text || '').trim();
  if (!cleaned) return null;
  const match = cleaned.match(/\{[\s\S]*\}/);
  const candidate = match ? match[0] : cleaned;
  try {
    const parsed = JSON.parse(candidate);
    return {
      executiveSummary: String(parsed.executiveSummary || '').trim(),
      campaignBreakdown: String(parsed.campaignBreakdown || '').trim(),
      adPerformance: String(parsed.adPerformance || '').trim(),
      headline: String(parsed.headline || '').trim()
    };
  } catch {
    return null;
  }
}

function renderAiSlideNarrative(id, text) {
  const container = document.getElementById(id);
  if (!container) return;

  const content = String(text || '').trim();
  if (!content) {
    container.style.display = 'none';
    container.innerHTML = '';
    return;
  }

  container.style.display = 'block';
  const paragraphs = content.split(/\n+/).map(line => line.trim()).filter(Boolean);
  const validationNote = id === 'executiveSummaryNarrative' && validationSummary && (validationSummary.duplicateRows > 0 || validationSummary.emptyRows > 0 || validationSummary.invalidRows > 0)
    ? `Validated rows: removed ${validationSummary.duplicateRows} duplicate${validationSummary.duplicateRows === 1 ? '' : 's'}, ${validationSummary.emptyRows} empty row${validationSummary.emptyRows === 1 ? '' : 's'} and ${validationSummary.invalidRows} invalid row${validationSummary.invalidRows === 1 ? '' : 's'} before KPI calculation.`
    : '';
  container.innerHTML = [
    '<div class="ai-note-label">Report Narrative</div>',
    ...paragraphs.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`)
    ,validationNote ? `<p>${escapeHtml(validationNote)}</p>` : ''
  ].join('');
}

function setupEventListeners() {
  downloadBtn.addEventListener('click', handleDownloadPDF);
  editNotesBtn.addEventListener('click', toggleEditMode);

  // AI Suggestions modal
  const aiBtn = document.getElementById('aiSuggestionsBtn');
  const overlay = document.getElementById('aiSuggestOverlay');
  const closeBtn = document.getElementById('aiSuggestClose');

  if (aiBtn) {
    aiBtn.addEventListener('click', handleAISuggestions);
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', () => { overlay.style.display = 'none'; });
  }
  if (overlay) {
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.style.display = 'none'; });
  }
}

async function handleAISuggestions() {
  const overlay = document.getElementById('aiSuggestOverlay');
  const loading = document.getElementById('aiSuggestLoading');
  const content = document.getElementById('aiSuggestContent');

  overlay.style.display = 'flex';
  loading.style.display = 'flex';
  content.style.display = 'none';
  content.innerHTML = '';

  try {
    const analysisContext = APIClient.buildAnalysisContext({
      csvData: csvData,
      summary: datasetSummary
    });

    const systemPrompt = `You are a senior paid-media strategist writing notes for a real client review call. Analyze Meta/Facebook ad data with precision and be candid but practical. Write in natural human language, not AI-style boilerplate. Avoid hype, filler, repeated sentence patterns, and generic buzzwords. Output ONLY valid raw JSON with exactly this shape: {"whatWorkedWell":"...","whatNeedsImprovement":"...","whyThisMatters":"...","budgetRecommendations":"...","creativeRecommendations":"...","next30DayActionPlan":"..."}. No markdown, no code fences, no extra keys, no internal reasoning.`;

    const userPrompt = `Perform a comprehensive, high-level ad account critique. This is a premium analysis.

ACCOUNT OVERVIEW:
- Active campaigns/ads: ${analysisContext.rowCount}
- Total Spend: ${analysisContext.kpis.totalSpend}
- Total Results: ${analysisContext.kpis.totalResults}
- Total Clicks: ${analysisContext.kpis.totalClicks}
- Total Impressions: ${analysisContext.kpis.totalImpressions}
- Total Reach: ${analysisContext.kpis.totalReach}
- Avg CPC: ${analysisContext.kpis.avgCPC}
- Avg CTR: ${analysisContext.kpis.avgCTR}
- Avg CPL: ${analysisContext.kpis.avgCPL}
- Avg CPM: ${analysisContext.kpis.avgCPM}
- Avg ROAS: ${analysisContext.kpis.avgROAS}
- Avg Frequency: ${analysisContext.kpis.avgFrequency}
${analysisContext.additionalKpisText || ''}

PER-CAMPAIGN/AD DATA:
${analysisContext.allRowsText}

Return valid raw JSON with exactly these keys and no extras:
- whatWorkedWell: analysis of best-performing campaigns/ads with specific KPIs.
- whatNeedsImprovement: analysis of weak spots — high CPC, low CTR, poor ROAS, ad fatigue, budget waste etc.
- whyThisMatters: business impact — money wasted, opportunity cost, scaling potential.
- budgetRecommendations: specific budget reallocation advice — which campaigns to scale, which to pause, daily budget changes.
- creativeRecommendations: ad format, copy, targeting, audience suggestions based on the data patterns.
- next30DayActionPlan: ordered action plan for next month, grounded in the data.

Writing style requirements:
- Sound like a human strategist, not a template.
- Use concrete observations with specific numbers and campaign/ad names.
- Avoid phrases like "overall", "in conclusion", "as an AI", and empty motivational language.

Each value should be 2-4 sentences with specific numbers where possible. Output raw JSON only.`;

    const response = await APIClient.callAI(
      [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      { temperature: 0.3, max_tokens: 3000 }
    );

    // Parse response into sections
    const sections = [
      { key: 'WHAT WORKED WELL', icon: '🏆' },
      { key: 'WHAT NEEDS IMPROVEMENT', icon: '⚠️' },
      { key: 'WHY THIS MATTERS', icon: '💡' },
      { key: 'BUDGET RECOMMENDATIONS', icon: '💰' },
      { key: 'CREATIVE RECOMMENDATIONS', icon: '🎨' },
      { key: 'NEXT 30-DAY ACTION PLAN', icon: '📋' }
    ];

    let html = '';
    const text = (response || '').replace(/\*\*/g, '').trim();

    const parseSuggestionsJson = (value) => {
      const trimmed = String(value || '').trim();
      if (!trimmed) return null;
      const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
      const candidate = jsonMatch ? jsonMatch[0] : trimmed;
      try {
        return JSON.parse(candidate);
      } catch {
        return null;
      }
    };

    const parsed = parseSuggestionsJson(text);
    if (parsed) {
      const sectionMap = [
        { title: 'WHAT WORKED WELL', icon: '🏆', value: parsed.whatWorkedWell },
        { title: 'WHAT NEEDS IMPROVEMENT', icon: '⚠️', value: parsed.whatNeedsImprovement },
        { title: 'WHY THIS MATTERS', icon: '💡', value: parsed.whyThisMatters },
        { title: 'BUDGET RECOMMENDATIONS', icon: '💰', value: parsed.budgetRecommendations },
        { title: 'CREATIVE RECOMMENDATIONS', icon: '🎨', value: parsed.creativeRecommendations },
        { title: 'NEXT 30-DAY ACTION PLAN', icon: '📋', value: parsed.next30DayActionPlan }
      ];

      sectionMap.forEach(section => {
        const body = String(section.value || '').trim();
        if (!body) return;
        html += `<h3>${section.icon} ${section.title}</h3>`;
        body.split('\n').filter(l => l.trim()).forEach(line => {
          html += `<p>${escapeHtml(line.trim())}</p>`;
        });
      });
    }

    if (!html) {
      sections.forEach((section, i) => {
        const nextKey = sections[i + 1]?.key;
        const regex = new RegExp(
          section.key + '[:\\n]*([\\s\\S]*?)' + (nextKey ? '(?=' + nextKey + ')' : '$'),
          'i'
        );
        const match = text.match(regex);
        const body = match ? match[1].trim() : '';
        if (body) {
          html += `<h3>${section.icon} ${section.key}</h3>`;
          body.split('\n').filter(l => l.trim()).forEach(line => {
            html += `<p>${escapeHtml(line.trim())}</p>`;
          });
        }
      });
    }

    if (!html) {
      // Fallback: just show the raw text
      html = text.split('\n').filter(l => l.trim()).map(l => `<p>${escapeHtml(l.trim())}</p>`).join('');
    }

    content.innerHTML = html;
    loading.style.display = 'none';
    content.style.display = 'block';

  } catch (err) {
    loading.style.display = 'none';
    content.innerHTML = `<p style="color:#ef4444;">Error: ${escapeHtml(err.message)}</p><p>Check your API key and model in Settings.</p>`;
    content.style.display = 'block';
  }
}

function finalizeReport() {
  document.body.classList.add('report-ready');
  if (reportLoadingScreen) reportLoadingScreen.style.display = 'none';
  if (downloadBtn) downloadBtn.disabled = false;
  if (editNotesBtn) editNotesBtn.disabled = false;
  const aiBtn = document.getElementById('aiSuggestionsBtn');
  if (aiBtn) aiBtn.disabled = false;
  const status = document.getElementById('reportStatus');
  if (status) status.textContent = 'Report ready';
}

function showLoadError(error) {
  const status = document.getElementById('reportStatus');
  if (status) status.textContent = 'Report failed to load';
  const stage = document.getElementById('insightsLoadingStage');
  if (stage) stage.textContent = error.message || 'Unable to load report data.';
}

function setInsightsProgress(percent, stageText) {
  const fill = document.getElementById('insightsProgressFill');
  const label = document.getElementById('insightsProgressLabel');
  const stage = document.getElementById('insightsLoadingStage');

  if (fill) fill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  if (label) label.textContent = `${Math.max(0, Math.min(100, Math.round(percent)))}%`;
  if (stage && stageText) stage.textContent = stageText;
}

function toggleEditMode() {
  editMode = !editMode;
  document.body.classList.toggle('edit-mode', editMode);

  // Define selector for all text-heavy elements we want to make editable
  const textSelectors = [
    '#coverClientName', '#coverPeriod', '#coverpreparedBy', '#coverContactInfo',
    '.cover-title', '.cover-eyebrow', '.cover-agency', '.cover-bottom span', '.cover-meta-item span', '.cover-meta-item label',
    '.page-title', '.page-eyebrow', '.kpi-label', '.kpi-value', '.kpi-sub',
    'table th', 'table td',
    '.insight-heading', '.insight-body', '.insight-num',
    '.footer-agency-name', '.footer-tagline', '.footer-contact', '.footer-disclaimer',
    '#closingAgency', '#closingTagline', '#closingContactInfo', '#closingFooterNote'
  ].join(', ');

  const textElements = document.querySelectorAll(textSelectors);

  if (editMode) {
    editNotesBtn.textContent = '✓ Done Editing';
    document.querySelectorAll('.insight-edit').forEach(el => el.style.display = 'block');
    document.getElementById('customContentDisplay').style.display = 'none';
    
    // Enable editing for all text elements
    textElements.forEach(el => {
      el.setAttribute('contenteditable', 'true');
      el.setAttribute('spellcheck', 'false');
    });
  } else {
    editNotesBtn.textContent = '✎ Edit Notes';
    saveEditedNotes();
    document.querySelectorAll('.insight-edit').forEach(el => el.style.display = 'none');
    document.getElementById('customContentDisplay').style.display = 'block';

    // Disable editing for all text elements
    textElements.forEach(el => {
      el.removeAttribute('contenteditable');
    });
  }
}

function saveEditedNotes() {
  if (!aiInsights) return;
  aiInsights.whatWorked = document.getElementById('editWhatWorked').value;
  aiInsights.needsAttention = document.getElementById('editNeedsAttention').value;
  aiInsights.nextSteps = document.getElementById('editNextSteps').value;
  
  const customContent = document.getElementById('editCustomContent').value;
  const safeCustomHtml = escapeHtml(customContent).replace(/\n/g, '<br>');
  document.getElementById('customContentDisplay').innerHTML = safeCustomHtml;
  
  displayAIInsights();
}

async function handleDownloadPDF() {
  downloadBtn.disabled = true;

  if (!window.jspdf || typeof html2canvas === 'undefined') {
    alert('PDF libraries not loaded. Please refresh the page.');
    downloadBtn.disabled = false;
    return;
  }

  try {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pages = Array.from(document.querySelectorAll('.page'));

    let pageIndex = 0;
    for (let index = 0; index < pages.length; index += 1) {
      const page = pages[index];
      // Skip hidden pages (e.g. ad performance when no ad-level data)
      if (page.style.display === 'none' || page.offsetHeight === 0) continue;

      // Hide interactive-only elements before capture
      page.querySelectorAll('.no-print').forEach(el => el.style.display = 'none');

      if (pageIndex > 0) pdf.addPage();

      const canvas = await html2canvas(page, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FFFFFF'
      });

      // Restore hidden elements
      page.querySelectorAll('.no-print').forEach(el => el.style.display = '');

      // Guard: skip if canvas has zero dimensions
      if (!canvas.width || !canvas.height) continue;

      const imageData = canvas.toDataURL('image/jpeg', 0.85);
      const pageWidth = 210;
      const pageHeight = 297;
      const imageHeight = (canvas.height * pageWidth) / canvas.width;
      // Use FAST compression to dramatically reduce the file size
      pdf.addImage(imageData, 'JPEG', 0, 0, pageWidth, Math.min(imageHeight, pageHeight), undefined, 'FAST');
      pageIndex++;
    }

    const filename = `${sanitizeFilename(reportMeta.clientName)}-${sanitizeFilename(reportMeta.periodValue)}-wegrww.pdf`;
    pdf.save(filename);
    PDFExport.showDownloadToast('PDF downloaded successfully!');
  } catch (error) {
    console.error('PDF export error:', error);
    alert('Error generating PDF: ' + error.message);
  }

  downloadBtn.disabled = false;
}

function formatPeriodDisplay(type, value) {
  if (type === 'monthly' && value) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
  }

  if (type === 'quarterly' && value && typeof value === 'string') {
    return value.replace('Q', 'Quarter ');
  }

  return value || 'Current period';
}

function setImage(id, logoUrl) {
  const image = document.getElementById(id);
  if (image && logoUrl) {
    image.src = logoUrl;
  } else if (image) {
    image.src = '../assets/logo-dark.svg';
  }
}

function sanitizeFilename(value) {
  return String(value || 'report').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}