// CSV Parser Utility
const CSVParser = {
  parseCSV(text) {
    const rows = [];
    const source = String(text || '').replace(/^\uFEFF/, '');
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let index = 0; index < source.length; index += 1) {
      const character = source[index];
      const nextCharacter = source[index + 1];

      if (character === '"') {
        if (inQuotes && nextCharacter === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = !inQuotes;
        }
        continue;
      }

      if (character === ',' && !inQuotes) {
        row.push(cell);
        cell = '';
        continue;
      }

      if ((character === '\n' || character === '\r') && !inQuotes) {
        if (character === '\r' && nextCharacter === '\n') {
          index += 1;
        }

        row.push(cell);
        if (row.some(value => String(value).trim() !== '')) {
          rows.push(row);
        }
        row = [];
        cell = '';
        continue;
      }

      cell += character;
    }

    if (cell.length || row.length) {
      row.push(cell);
      if (row.some(value => String(value).trim() !== '')) {
        rows.push(row);
      }
    }

    return rows;
  },

  parseCSVToObjects(text) {
    const rows = this.parseCSV(text);
    if (!rows.length) return [];

    const headers = rows[0].map(header => String(header || '').trim());
    return rows.slice(1).map(values => {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = values[index] ?? '';
      });
      return record;
    }).filter(record => {
      // Keep any row that has at least one meaningful non-empty value
      // This preserves aggregate/totals rows that lack a campaign name but have real data
      const nameField = this.getFieldName(headers, this.metricAliases.name) || headers[0];
      const nameValue = String(record[nameField] || '').trim().toLowerCase();
      if (nameValue === 'total' || nameValue === 'summary' || nameValue === 'grand total') return false;
      return Object.values(record).some(v => {
        const s = String(v ?? '').trim();
        if (!s || s === '-' || s === '0') return false;
        return true;
      });
    });
  },

  metricAliases: {
    // ── Identification ──
    name: ['campaign name', 'campaign', 'ad set name', 'name', 'title'],
    adname: ['ad name', 'ad', 'creative name', 'adname'],
    adtype: ['creative type', 'creative format', 'ad format', 'format', 'media type', 'post type'],
    startdate: ['reporting starts', 'start date', 'start time', 'date start', 'campaign start date', 'start'],
    enddate: ['reporting ends', 'end date', 'end time', 'date stop'],
    // ── Core Performance ──
    spend: ['amount spent', 'spend', 'cost', 'ad spend', 'budget spent'],
    roas: ['roas', 'results roas', 'purchase roas', 'return on ad spend'],
    impressions: ['impressions', 'gross impressions'],
    reach: ['reach', 'unique reach', 'accounts reached'],
    frequency: ['frequency'],
    budget: ['budget', 'daily budget', 'campaign budget', 'lifetime budget', 'ad set budget'],
    conversions: ['results', 'purchases', 'messaging conversations started', 'event responses', 'leads', 'on-facebook leads', 'website leads'],
    cpa: ['cost per result', 'cost per results', 'cost per purchase', 'cost per conversion', 'cost per messaging conversation started'],
    // ── Clicks & Traffic ──
    clicks: ['link clicks', 'unique link clicks'],
    clicksAll: ['clicks (all)', 'unique clicks (all)'],
    cpc: ['cpc', 'cpc (cost per link click)', 'cpc (cost per link click) (inr)', 'cost per click', 'cost per link click'],
    ctr: ['ctr', 'ctr (link click-through rate)', 'unique ctr (all)', 'unique ctr (link click-through rate)', 'unique ctr'],
    ctrAll: ['ctr (all)'],
    cpcAll: ['cpc (all)', 'cpc (all) (inr)'],
    shopClicks: ['shop clicks', 'shop_clicks'],
    landingPageViews: ['landing page views'],
    costPerLpv: ['cost per landing page view', 'cost per landing page view (inr)'],
    costPerUniqueClick: ['cost per unique link click', 'cost per unique click (all)'],
    costPerOutboundClick: ['cost per outbound click', 'cost per unique outbound click'],
    lpvRateClicks: ['landing page views rate per link clicks'],
    cpm: ['cpm (cost per 1,000 impressions)', 'cpm (cost per 1,000 impressions) (inr)'],
    costPer1000Reached: ['cost per 1,000 meta accounts reached'],
    // ── Engagement ──
    pageEngagement: ['page engagement'],
    postEngagements: ['post engagements'],
    postReactions: ['post reactions'],
    postShares: ['post shares'],
    postSaves: ['post saves'],
    postComments: ['post comments'],
    photoClicks: ['photo clicks'],
    checkIns: ['check-ins', 'checkins'],
    interactions: ['interactions'],
    effectShare: ['effect share'],
    costPerPageEngagement: ['cost per page engagement'],
    costPerPostEngagement: ['cost per post engagement'],
    // ── Social Growth ──
    facebookLikes: ['facebook likes'],
    instagramFollows: ['instagram follows'],
    profileVisits: ['instagram profile visits', 'profile visits'],
    joinGroupRequests: ['join group requests'],
    costPerLike: ['cost per like'],
    costPerGroupRequest: ['cost per join group request'],
    // ── Video ──
    views: ['views', 'video views', '3-second video plays'],
    videoPlays25: ['video plays at 25%'],
    videoPlays50: ['video plays at 50%'],
    videoPlays75: ['video plays at 75%'],
    videoPlays95: ['video plays at 95%'],
    videoPlays100: ['video plays at 100%'],
    // ── Messaging ──
    whatsapp: ['messaging conversations started (whatsapp)', 'new messaging conversations started (whatsapp)', 'whatsapp messaging conversations started', 'whatsapp'],
    instagram: ['messaging conversations started (instagram)', 'messaging conversations started (instagram direct)', 'new messaging conversations started (instagram)'],
    leads: ['leads', 'on-facebook leads', 'website leads'],
    messagingConversations: ['messaging conversations started'],
    newMessagingContacts: ['new messaging contacts'],
    messagingSubscriptions: ['messaging subscriptions'],
    welcomeMessageViews: ['welcome message views'],
    costPerMsgContact: ['cost per new messaging contact'],
    costPerInteraction: ['cost per interaction'],
    costPerEventResponse: ['cost per event response'],
    // ── Brand Awareness ──
    adRecallLift: ['estimated ad recall lift (people)'],
    adRecallRate: ['estimated ad recall lift rate'],
    costPerAdRecall: ['cost per ad recall lift'],
    netReminders: ['net reminders on'],
    // ── Conversion Value ──
    resultsValue: ['results value'],
    avgPurchaseValue: ['average purchases conversion value'],
    purchaseRateClicks: ['purchases rate per link clicks'],
    purchaseRateLpv: ['purchases rate per landing page views'],
    resultsRateClicks: ['results rate per link clicks']
  },

  normalizeHeader(value) {
    return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[“”"']/g, '').replace(/[^a-z0-9% ()/.-]/g, '');
  },

  getHeaders(data) {
    if (!data || !data.length) return [];
    return Object.keys(data[0] || {});
  },

  getNormalizedRow(row) {
    const normalized = {};
    Object.entries(row || {}).forEach(([key, value]) => {
      normalized[this.normalizeHeader(key)] = value;
    });
    return normalized;
  },

  findField(row, aliases) {
    const normalizedRow = this.getNormalizedRow(row);
    for (const alias of aliases) {
      const normalizedAlias = this.normalizeHeader(alias);
      if (Object.prototype.hasOwnProperty.call(normalizedRow, normalizedAlias)) {
        return normalizedRow[normalizedAlias];
      }
    }
    return undefined;
  },

  findHeader(headers, aliases) {
    if (!headers || !aliases) return null;
    const lowerHeaders = headers.map(h => String(h || '').trim().toLowerCase());
    
    // Pass 1: Exact match
    for (const alias of aliases) {
      const idx = lowerHeaders.indexOf(alias.toLowerCase());
      if (idx !== -1) return headers[idx];
    }

    // Pass 2: Partial match for stubborn Meta columns (e.g., 'amount spent (inr)')
    for (const alias of aliases) {
      const aliasLower = alias.toLowerCase();
      // Only partial match for sufficiently long aliases to prevent false positives
      if (aliasLower.length > 3) {
        const idx = lowerHeaders.findIndex(h => h.includes(aliasLower) || aliasLower.includes(h));
        if (idx !== -1) return headers[idx];
      }
    }
    
    return null;
  },

  parseNumber(value) {
    if (value === null || value === undefined || value === '') return 0;
    if (typeof value === 'number') return Number.isFinite(value) ? value : 0;

    const text = String(value).trim();
    if (!text) return 0;

    const isNegative = /^\(.*\)$/.test(text);
    const cleaned = text.replace(/[(),]/g, '').replace(/[^0-9.-]/g, '');
    const parsed = parseFloat(cleaned);
    if (Number.isNaN(parsed)) return 0;
    return isNegative ? -parsed : parsed;
  },

  parseRate(value) {
    const text = String(value || '').trim();
    if (!text) return 0;
    const parsed = this.parseNumber(text);
    if (text.includes('%')) {
      return parsed / 100;
    }
    return parsed;
  },

  getFieldName(headers, aliases) {
    return this.findHeader(headers, aliases);
  },

  getPrimaryLabelField(headers) {
    const preferred = this.getFieldName(headers, this.metricAliases.name);
    if (preferred) return preferred;
    return headers.find(header => !this.isLikelyNumericHeader(header)) || headers[0] || null;
  },

  isLikelyNumericHeader(header) {
    const normalized = this.normalizeHeader(header);
    return ['spend', 'amount', 'cost', 'roas', 'ctr', 'cpc', 'cpm', 'impressions', 'reach', 'click', 'conversion', 'result', 'rate', 'views', 'frequency'].some(keyword => normalized.includes(keyword));
  },

  getNumericColumns(data, headers = []) {
    const sourceHeaders = headers.length ? headers : this.getHeaders(data);
    return sourceHeaders.filter(header => {
      let numericCount = 0;
      let nonEmptyCount = 0;
      for (const row of data || []) {
        const value = row[header];
        const str = String(value ?? '').trim();
        if (str === '' || str === '-') continue; // treat dash as empty
        nonEmptyCount += 1;
        if (this.parseNumber(value) !== 0 || str === '0') {
          numericCount += 1;
        }
      }
      return nonEmptyCount > 0 && numericCount / nonEmptyCount >= 0.25;
    });
  },

  getTextColumns(data, headers = []) {
    const sourceHeaders = headers.length ? headers : this.getHeaders(data);
    const numericColumns = new Set(this.getNumericColumns(data, sourceHeaders));
    return sourceHeaders.filter(header => !numericColumns.has(header));
  },

  getColumnStats(data, headers = []) {
    const sourceHeaders = headers.length ? headers : this.getHeaders(data);
    return sourceHeaders.reduce((stats, header) => {
      const values = (data || []).map(row => row[header]).filter(value => value !== null && value !== undefined && value !== '');
      const numericValues = values.map(value => this.parseNumber(value)).filter(value => !Number.isNaN(value));
      if (numericValues.length) {
        const total = numericValues.reduce((sum, value) => sum + value, 0);
        stats[header] = {
          type: 'numeric',
          count: values.length,
          total,
          average: total / numericValues.length,
          min: Math.min(...numericValues),
          max: Math.max(...numericValues)
        };
      } else {
        stats[header] = {
          type: 'text',
          count: values.length,
          uniqueCount: new Set(values.map(value => String(value))).size
        };
      }
      return stats;
    }, {});
  },

  parseMetrics(data) {
    const rows = Array.isArray(data) ? data : [];
    const headers = this.getHeaders(rows);

    if (!rows.length) {
      return {
        mode: 'generic',
        rowCount: 0,
        columnCount: 0,
        totalSpend: 0,
        avgRoas: 0,
        avgCtr: 0,
        avgCpa: 0,
        totalImpressions: 0,
        totalReach: 0,
        totalConversions: 0,
        totalClicks: 0,
        numericFieldCount: 0,
        textFieldCount: 0,
        detectedFields: {}
      };
    }

    const detectedFields = {};
    for (const [key, aliases] of Object.entries(this.metricAliases)) {
      detectedFields[key] = this.getFieldName(headers, aliases);
    }

    // A row is an "aggregate/totals" row ONLY if it lacks ALL identification (Campaign, Ad Set, Ad)
    const idFields = [
      detectedFields.name,
      detectedFields.adname,
      this.getFieldName(headers, ['ad set name', 'ad set'])
    ].filter(Boolean);

    const isIndividual = (r) => idFields.some(f => String(r[f] || '').trim() !== '');

    const aggregateRows = rows.filter(r => !isIndividual(r));
    const individualRows = rows.filter(r => isIndividual(r));

    // Helper to intelligently sum a column: prefer individual rows, fallback to totals row if sparse
    const sumColumn = (colName, isRate = false) => {
      if (!colName) return 0;
      let indSum = 0, indCount = 0;
      for (const r of individualRows) {
        const s = String(r[colName] ?? '').trim();
        if (s && s !== '-') {
          indSum += isRate ? this.parseRate(r[colName]) : this.parseNumber(r[colName]);
          indCount++;
        }
      }
      if (indCount > 0 && indSum !== 0) return indSum;

      let aggSum = 0;
      for (const r of aggregateRows) {
        const s = String(r[colName] ?? '').trim();
        if (s && s !== '-') aggSum += isRate ? this.parseRate(r[colName]) : this.parseNumber(r[colName]);
      }
      return aggSum;
    };

    // 1. Gather raw sums for key metrics
    const rawClicks = sumColumn(detectedFields.clicks);
    const rawResults = sumColumn(detectedFields.conversions);
    const leads = sumColumn(detectedFields.leads);
    const whatsapp = sumColumn(detectedFields.whatsapp);
    const instagram = sumColumn(detectedFields.instagram);

    // 2. Determine true Link Clicks
    // If Link Clicks is missing (0) but we have a Results column, and no specific conversion columns are present,
    // it's likely a Traffic campaign where Results = Link Clicks.
    let totalClicks = rawClicks;
    if (totalClicks === 0 && rawResults > 0 && !leads && !whatsapp && !instagram) {
      totalClicks = rawResults;
    }

    // 3. Determine true Conversions (Results)
    // If Results matches Clicks exactly, it's a Traffic campaign where Clicks were bundled into Results.
    // We separate them by setting Conversions to 0 if they are identical to Clicks.
    let totalConversions = 0;
    if (detectedFields.conversions) {
      if (rawResults > 0 && rawResults === totalClicks) {
        totalConversions = 0; // It's just clicks, not a "result" in the conversion sense
      } else {
        totalConversions = rawResults;
      }
    } else {
      // Fallback: sum up specific conversion columns
      totalConversions = leads + whatsapp + instagram;
    }

    const totals = {
      totalSpend: sumColumn(detectedFields.spend),
      totalRoas: sumColumn(detectedFields.roas),
      totalImpressions: sumColumn(detectedFields.impressions),
      totalReach: sumColumn(detectedFields.reach),
      totalCpa: sumColumn(detectedFields.cpa),
      totalClicks: totalClicks,
      totalCtr: sumColumn(detectedFields.ctr, true),
      totalCpc: sumColumn(detectedFields.cpc),
      totalFrequency: sumColumn(detectedFields.frequency),
      // Specific additional metrics requested by user
      totalInstagramFollows: sumColumn(detectedFields.instagramFollows),
      totalProfileVisits: sumColumn(detectedFields.profileVisits),
      totalPostShares: sumColumn(detectedFields.postShares),
      totalPostEngagements: sumColumn(detectedFields.postEngagements),
      totalConversions: totalConversions
    };

    const numericColumns = this.getNumericColumns(rows, headers);
    const textColumns = this.getTextColumns(rows, headers);
    const countByField = (field) => rows.filter(row => row[field] !== null && row[field] !== undefined && String(row[field]).trim() !== '').length;

    // ── RECALCULATE DERIVED METRICS FROM RAW TOTALS ──
    const trueAvgCpc = totals.totalClicks > 0 ? totals.totalSpend / totals.totalClicks : 0;
    const trueAvgCtr = totals.totalImpressions > 0 ? (totals.totalClicks / totals.totalImpressions) * 100 : 0;
    const trueAvgCpa = totals.totalConversions > 0 ? totals.totalSpend / totals.totalConversions : 0;
    const trueAvgRoas = detectedFields.roas ? (totals.totalRoas / (countByField(detectedFields.roas) || 1)) : 0;
    const trueCpm = totals.totalImpressions > 0 ? (totals.totalSpend / totals.totalImpressions) * 1000 : 0;
    const trueFrequency = totals.totalReach > 0 ? totals.totalImpressions / totals.totalReach : (detectedFields.frequency ? totals.totalFrequency / (countByField(detectedFields.frequency) || 1) : 0);

    // ── AUTO-DISCOVER ALL NUMERIC METRICS ──
    const allMetrics = {};
    const coreShown = new Set([detectedFields.spend, detectedFields.roas, detectedFields.impressions, detectedFields.reach, detectedFields.ctr, detectedFields.cpc, detectedFields.cpa, detectedFields.conversions, detectedFields.clicks, detectedFields.frequency].filter(Boolean));
    for (const col of numericColumns) {
      let indSum = 0, indCount = 0, indMin = Infinity, indMax = -Infinity;
      for (const r of individualRows) {
        const s = String(r[col] ?? '').trim();
        if (!s || s === '-') continue;
        const v = this.parseNumber(r[col]);
        if (v !== 0 || s === '0') { indSum += v; indCount++; indMin = Math.min(indMin, v); indMax = Math.max(indMax, v); }
      }
      
      let aggSum = 0, aggCount = 0, aggMin = Infinity, aggMax = -Infinity;
      for (const r of aggregateRows) {
        const s = String(r[col] ?? '').trim();
        if (!s || s === '-') continue;
        const v = this.parseNumber(r[col]);
        if (v !== 0 || s === '0') { aggSum += v; aggCount++; aggMin = Math.min(aggMin, v); aggMax = Math.max(aggMax, v); }
      }

      let total = 0, count = 0, min = 0, max = 0;
      if (indCount > 0 && indSum !== 0) {
        total = indSum; count = indCount; min = indMin; max = indMax;
      } else if (aggCount > 0) {
        total = aggSum; count = aggCount; min = aggMin; max = aggMax;
      } else if (indCount > 0) {
        total = indSum; count = indCount; min = indMin; max = indMax;
      } else {
        continue;
      }

      if (count > 0) {
        allMetrics[col] = { total, average: total / count, min: min === Infinity ? 0 : min, max: max === -Infinity ? 0 : max, count, isCore: coreShown.has(col) };
      }
    }

    return {
      mode: Object.values(detectedFields).some(Boolean) ? 'ads-like' : 'generic',
      rowCount: rows.length,
      columnCount: headers.length,
      totalSpend: totals.totalSpend,
      avgRoas: trueAvgRoas,
      avgCtr: trueAvgCtr,
      avgCpa: trueAvgCpa,
      avgCpc: trueAvgCpc,
      avgCpm: trueCpm,
      totalImpressions: totals.totalImpressions,
      totalReach: totals.totalReach,
      totalConversions: totals.totalConversions,
      totalClicks: totals.totalClicks,
      avgFrequency: trueFrequency,
      totalInstagramFollows: totals.totalInstagramFollows,
      totalProfileVisits: totals.totalProfileVisits,
      totalPostShares: totals.totalPostShares,
      totalPostEngagements: totals.totalPostEngagements,
      numericFieldCount: numericColumns.length,
      textFieldCount: textColumns.length,
      detectedFields,
      numericColumns,
      textColumns,
      allMetrics,
      primaryLabelField: this.getPrimaryLabelField(headers),
      primaryNumericField: detectedFields.spend || numericColumns[0] || null
    };
  },

  getCampaignSummary(data, topN = 10, headers = []) {
    const rows = Array.isArray(data) ? data : [];
    if (!rows.length) return [];

    const sourceHeaders = headers.length ? headers : this.getHeaders(rows);
    const metrics = this.parseMetrics(rows);
    const labelField = metrics.primaryLabelField || sourceHeaders[0] || 'Row';
    const keyFields = [
      metrics.detectedFields.spend,
      metrics.detectedFields.roas,
      metrics.detectedFields.impressions,
      metrics.detectedFields.reach,
      metrics.detectedFields.ctr,
      metrics.detectedFields.cpc,
      metrics.detectedFields.cpa,
      metrics.detectedFields.conversions,
      metrics.detectedFields.clicks
    ].filter(Boolean);

    const displayRows = keyFields.length && metrics.primaryNumericField
      ? [...rows].sort((left, right) => this.parseNumber(right[metrics.primaryNumericField]) - this.parseNumber(left[metrics.primaryNumericField]))
      : rows;

    return displayRows.slice(0, topN).map((row, index) => {
      const summary = {
        index: index + 1,
        name: row[labelField] || `Row ${index + 1}`,
        labelField,
        raw: row
      };

      keyFields.forEach(field => {
        summary[field] = row[field];
      });

      return summary;
    });
  },

  getDisplayColumns(data, headers = [], maxColumns = 8) {
    const rows = Array.isArray(data) ? data : [];
    const sourceHeaders = headers.length ? headers : this.getHeaders(rows);
    const preferred = [
      ...this.metricAliases.name,
      ...this.metricAliases.spend,
      ...this.metricAliases.roas,
      ...this.metricAliases.impressions,
      ...this.metricAliases.reach,
      ...this.metricAliases.ctr,
      ...this.metricAliases.cpc,
      ...this.metricAliases.cpa,
      ...this.metricAliases.conversions,
      ...this.metricAliases.clicks
    ];

    const sorted = [];
    preferred.forEach(alias => {
      const header = this.getFieldName(sourceHeaders, [alias]);
      if (header && !sorted.includes(header)) {
        sorted.push(header);
      }
    });

    sourceHeaders.forEach(header => {
      if (!sorted.includes(header)) {
        sorted.push(header);
      }
    });

    return sorted.slice(0, maxColumns);
  },

  buildDatasetSummary(data, headers = [], sampleSize = 5) {
    const rows = Array.isArray(data) ? data : [];
    const sourceHeaders = headers.length ? headers : this.getHeaders(rows);
    const metrics = this.parseMetrics(rows);
    const columnStats = this.getColumnStats(rows, sourceHeaders);
    const sampleRows = rows.slice(0, sampleSize).map(row => ({ ...row }));

    return {
      rowCount: rows.length,
      columnCount: sourceHeaders.length,
      headers: sourceHeaders,
      sampleRows,
      detectedFields: metrics.detectedFields,
      numericColumns: metrics.numericColumns,
      textColumns: metrics.textColumns,
      columnStats,
      primaryLabelField: metrics.primaryLabelField,
      primaryNumericField: metrics.primaryNumericField,
      primaryMetricLabel: metrics.primaryNumericField || 'None detected',
      topRows: this.getCampaignSummary(rows, Math.min(10, rows.length), sourceHeaders),
      hasAdsLikeFields: metrics.mode === 'ads-like'
    };
  },

  formatCurrency(amount, currency = 'INR') {
    const value = Number(amount) || 0;
    if (currency === 'INR') {
      return '₹' + value.toLocaleString('en-IN', { maximumFractionDigits: 0 });
    }
    if (currency === 'USD') {
      return '$' + value.toLocaleString('en-US', { maximumFractionDigits: 0 });
    }
    if (currency === 'EUR') {
      return '€' + value.toLocaleString('en-GB', { maximumFractionDigits: 0 });
    }
    return value.toLocaleString();
  },

  formatPercentage(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return '0.00%';
    // Values passed here are already percentage values (e.g. 1.25 means 1.25%).
    return numeric.toFixed(2) + '%';
  },

  // ── MERGE MULTIPLE CSV DATASETS (max 3) ──
  mergeCSVDatasets(datasets) {
    if (!datasets || datasets.length === 0) return [];
    if (datasets.length === 1) return datasets[0];
    
    const headerSet = new Set();
    const headerOrder = [];
    for (const ds of datasets) {
      for (const row of ds) {
        for (const key of Object.keys(row)) {
          if (!headerSet.has(key)) { headerSet.add(key); headerOrder.push(key); }
        }
      }
    }

    const idCols = [];
    for (const h of headerOrder) {
      const lower = h.toLowerCase();
      if (lower.includes('campaign name') || lower.includes('ad set name') || lower.includes('ad name') || lower.includes('reporting starts') || lower.includes('reporting ends')) {
        idCols.push(h);
      }
    }
    if (idCols.length === 0 && headerOrder.length > 0) idCols.push(headerOrder[0]);

    const mergedMap = new Map();
    
    for (const ds of datasets) {
      for (const row of ds) {
        const keyParts = idCols.map(col => String(row[col] ?? '').trim().toLowerCase());
        const rowKey = keyParts.join('|');
        
        if (!mergedMap.has(rowKey)) {
          mergedMap.set(rowKey, { ...row });
        } else {
          const existing = mergedMap.get(rowKey);
          for (const [col, val] of Object.entries(row)) {
            const strVal = String(val ?? '').trim();
            if (!strVal || strVal === '-') continue;
            
            const existingStr = String(existing[col] ?? '').trim();
            if (!existingStr || existingStr === '-') {
              existing[col] = val; // Fill missing data
            } else {
              const nVal = this.parseNumber(val);
              const nExist = this.parseNumber(existing[col]);
              if (!isNaN(nVal) && !isNaN(nExist)) {
                // Keep the larger absolute value (deduplicates effectively and retains non-zero data)
                if (Math.abs(nVal) > Math.abs(nExist)) {
                  existing[col] = val;
                }
              }
            }
          }
        }
      }
    }

    // Ensure all rows have all headers
    return Array.from(mergedMap.values()).map(row => {
      const newRow = {};
      for (const h of headerOrder) { newRow[h] = row[h] ?? ''; }
      return newRow;
    });
  }
};
