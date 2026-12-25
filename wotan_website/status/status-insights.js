(function () {
  'use strict';

  const DAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let regionNames = null;
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
      regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
    }
  } catch (_) {}

  function countryLabel(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean || clean === 'UNKNOWN') return 'Unknown';
    if (regionNames && /^[A-Z]{2}$/.test(clean)) {
      try {
        return `${regionNames.of(clean) || clean} (${clean})`;
      } catch (_) {}
    }
    return clean;
  }

  function flagImgHtml(code) {
    const clean = String(code || '').trim().toLowerCase();
    if (!/^[a-z]{2}$/.test(clean)) return '<span class="st-flag-fallback">🌐</span>';
    return `<img class="st-flag-img" src="https://flagcdn.com/w40/${clean}.png" alt="${clean.toUpperCase()}" loading="lazy">`;
  }

  function heatColor(val, maxVal) {
    if (!val || maxVal <= 0) return 'background:rgba(255,255,255,0.035);border-color:rgba(255,255,255,0.05);';
    const ratio = val / maxVal;
    if (ratio >= 0.8) return 'background:rgba(255,196,64,0.88);border-color:#ffd066;color:#140900;box-shadow:0 0 8px rgba(255,196,64,0.45);';
    if (ratio >= 0.55) return 'background:rgba(255,75,36,0.82);border-color:#ff7847;color:#fff;';
    if (ratio >= 0.3) return 'background:rgba(205,24,20,0.72);border-color:rgba(255,92,68,0.6);color:#ffece6;';
    return 'background:rgba(120,20,24,0.58);border-color:rgba(225,60,60,0.38);color:#f3b5b5;';
  }

  function formatVisitTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function renderHeatmapSection(heatmap) {
    const hm = heatmap || {};
    const matrix = Array.isArray(hm.matrix) && hm.matrix.length === 7
      ? hm.matrix
      : Array.from({ length: 7 }, () => Array(24).fill(0));
    const byHour = Array.isArray(hm.byHour) && hm.byHour.length === 24 ? hm.byHour : Array(24).fill(0);
    const byDay = Array.isArray(hm.byDay) && hm.byDay.length === 7 ? hm.byDay : Array(7).fill(0);
    const maxCell = Math.max(0, Number(hm.maxCell || 0), ...matrix.flat().map(n => Number(n || 0)));
    const totalHmHits = byHour.reduce((a, b) => a + Number(b || 0), 0);

    let peakHour = -1;
    let peakHourHits = 0;
    byHour.forEach((v, h) => {
      if (Number(v || 0) > peakHourHits) { peakHourHits = Number(v || 0); peakHour = h; }
    });
    let peakDay = -1;
    let peakDayHits = 0;
    byDay.forEach((v, d) => {
      if (Number(v || 0) > peakDayHits) { peakDayHits = Number(v || 0); peakDay = d; }
    });

    const hourHeaders = Array.from({ length: 24 }, (_, h) => `<th>${String(h).padStart(2, '0')}</th>`).join('');
    const rowsHtml = DAY_LABELS.map((label, dIdx) => {
      const row = Array.isArray(matrix[dIdx]) ? matrix[dIdx] : [];
      const rowTotal = Number(byDay[dIdx] || 0);
      const cells = Array.from({ length: 24 }, (_, hIdx) => {
        const val = Number(row[hIdx] || 0);
        const hStr = String(hIdx).padStart(2, '0') + ':00';
        return `<td title="${label} ${hStr} BRT: ${val} visita(s)"><span class="st-hm-cell" style="${heatColor(val, maxCell)}">${val > 0 ? val : ''}</span></td>`;
      }).join('');
      return `<tr><th>${label}</th>${cells}<td class="st-hm-rowtotal">${rowTotal}</td></tr>`;
    }).join('');

    const peakLabel = peakHour >= 0
      ? `Pico: ${DAY_LABELS[peakDay] || ''} às ${String(peakHour).padStart(2, '0')}h (${peakHourHits} hits)`
      : 'Aguardando novas visitas após deploy';

    return `
      <section class="st-panel st-hm-panel">
        <div class="st-panel-head">
          <div>
            <strong>HEATMAP DE HORÁRIOS (${esc(hm.tzLabel || 'BRT UTC-03:00')})</strong>
            <span class="st-hm-sub"> · ${totalHmHits.toLocaleString()} registros no mapa de calor</span>
          </div>
          <div class="st-hm-legend">
            <span class="st-hm-peak">${esc(peakLabel)}</span>
            <span class="st-hm-scale" title="Intensidade de acessos">
              <i>0</i>
              <b style="background:rgba(120,20,24,0.65)"></b>
              <b style="background:rgba(205,24,20,0.75)"></b>
              <b style="background:rgba(255,75,36,0.85)"></b>
              <b style="background:rgba(255,196,64,0.92)"></b>
              <i>MAX</i>
            </span>
          </div>
        </div>
        <div class="st-hm-wrap">
          <table class="st-hm-table" aria-label="Access heatmap by weekday and BRT hour">
            <thead>
              <tr><th>DIA \\ HORA</th>${hourHeaders}<th>TOTAL</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderOriginsSection(countries, sources, recent) {
    const countryList = Array.isArray(countries) ? countries : [];
    const sourceList = Array.isArray(sources) ? sources : [];
    const recentList = Array.isArray(recent) ? recent : [];

    const countryRows = countryList.length
      ? countryList.slice(0, 15).map(c => {
        const share = Math.max(0, Math.min(100, Number(c.sharePct || 0)));
        return `
          <tr>
            <td><span class="st-country-cell">${flagImgHtml(c.code)}<span>${esc(countryLabel(c.code))}</span></span></td>
            <td class="num"><strong>${Number(c.views || 0).toLocaleString()}</strong></td>
            <td><span class="st-bar"><i style="width:${share.toFixed(1)}%"></i></span><span>${share.toFixed(1)}%</span></td>
          </tr>
        `;
      }).join('')
      : '<tr><td colspan="3" class="st-empty">Sem dados de país ainda (começa a gravar nas próximas visitas).</td></tr>';

    const sourceRows = sourceList.length
      ? sourceList.slice(0, 15).map(s => {
        const share = Math.max(0, Math.min(100, Number(s.sharePct || 0)));
        return `
          <tr>
            <td><strong class="st-source-tag">${esc(s.source || 'Direct')}</strong></td>
            <td class="num"><strong>${Number(s.views || 0).toLocaleString()}</strong></td>
            <td><span class="st-bar"><i style="width:${share.toFixed(1)}%"></i></span><span>${share.toFixed(1)}%</span></td>
          </tr>
        `;
      }).join('')
      : '<tr><td colspan="3" class="st-empty">Sem dados de referrer ainda.</td></tr>';

    const recentRows = recentList.length
      ? recentList.slice(0, 20).map(r => `
        <tr>
          <td>${esc(formatVisitTime(r.at))}</td>
          <td><a class="st-path-link" href="${esc(r.pagePath || '/')}" target="_blank" rel="noopener">${esc(r.pagePath || '/')}</a></td>
          <td><span class="st-country-cell">${flagImgHtml(r.country)}<span>${esc(r.country || 'UNKNOWN')}</span></span></td>
          <td>${esc(r.source || 'Direct')}</td>
          <td>${esc([r.lang, r.tz].filter(Boolean).join(' · ') || '—')}</td>
        </tr>
      `).join('')
      : '<tr><td colspan="5" class="st-empty">Nenhum acesso recente registrado após a atualização do heatmap.</td></tr>';

    return `
      <section class="st-split-grid">
        <div class="st-panel">
          <div class="st-panel-head">
            <strong>ORIGEM GEOGRÁFICA (PAÍSES)</strong>
            <span>${countryList.length} país(es)</span>
          </div>
          <div class="st-table-wrap">
            <table class="st-table">
              <thead><tr><th>COUNTRY</th><th class="num">VIEWS</th><th>SHARE</th></tr></thead>
              <tbody>${countryRows}</tbody>
            </table>
          </div>
        </div>

        <div class="st-panel">
          <div class="st-panel-head">
            <strong>FONTES DE TRÁFEGO (REFERRERS)</strong>
            <span>${sourceList.length} origem(ns)</span>
          </div>
          <div class="st-table-wrap">
            <table class="st-table">
              <thead><tr><th>SOURCE / REFERRER</th><th class="num">VIEWS</th><th>SHARE</th></tr></thead>
              <tbody>${sourceRows}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="st-panel">
        <div class="st-panel-head">
          <strong>ÚLTIMOS ACESSOS DE TERCEIROS (LOG AO VIVO)</strong>
          <span>Últimos ${Math.min(20, recentList.length)} registros</span>
        </div>
        <div class="st-table-wrap">
          <table class="st-table">
            <thead><tr><th>HORÁRIO (BRT)</th><th>PÁGINA</th><th>PAÍS</th><th>ORIGEM</th><th>IDIOMA / TZ</th></tr></thead>
            <tbody>${recentRows}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  window.WotanStatusInsights = {
    renderExtrasHtml(data) {
      if (!data) return '';
      return renderHeatmapSection(data.heatmap) + renderOriginsSection(data.countries, data.sources, data.recent);
    },
  };
})();
