// ============================================================
// MANSION REALTY — Google Apps Script API Bridge
// Disesuaikan dengan CRM crm-broker2026
// ============================================================

var SHEET_ID      = '1iHIGVPl7l7dDEVpqHGvZxFVIL8nqUx3G_skBPzFimzI'
var API_SECRET    = 'mansion2026'
var NEXT_SITE_URL = 'https://www.mansionpro.id'

var SHEETS = {
  LISTINGS:        'LISTING',
  PROJECTS:        'PROJECTS',
  AGENTS:          'AGENTS',
  NEWS:            'NEWS',
  LEADS:           'LEADS',
  PIPELINE:        'PIPELINE_STAGES',
  TEAMS:           'TEAMS',
  CONFIG:          'CONFIG',
  LISTING_AGENTS:  'LISTING_AGENTS',
  ASSETS:          'ASSETS',
}

// ── ENTRY POINT GET ───────────────────────────────────────
function doGet(e) {
  if (e.parameter.secret !== API_SECRET) {
    return resp({ success: false, error: 'Unauthorized' })
  }

  var action = e.parameter.action || ''

  try {
    switch (action) {

      case 'getListings':
        var listings = getSheet(SHEETS.LISTINGS)
        var active = listings.filter(function(r) {
          // Skip jika Tampilkan_di_Web = FALSE
          var tampil = r['Tampilkan_di_Web']
          if (tampil === false || String(tampil).toUpperCase() === 'FALSE') return false
          // Filter status aktif
          var status = String(r['Status_Listing'] || r['STATUS'] || r['Status'] || r['status'] || '').toLowerCase()
          return status === 'aktif' || status === 'active' || status === ''
        })
        return resp({ success: true, data: active, total: active.length })

      case 'getProjects':
        var projects = getSheet(SHEETS.PROJECTS)
        var activeProj = projects.filter(function(r) {
          var status = String(r['STATUS'] || r['Status'] || r['status'] || '').toLowerCase()
          return status !== 'inactive' && status !== 'deleted'
        })
        return resp({ success: true, data: activeProj, total: activeProj.length })

      case 'getAgents':
        var agents = getSheet(SHEETS.AGENTS)
        var activeAgents = agents.filter(function(r) {
          var status = String(r['STATUS'] || r['Status'] || r['status'] || '').toLowerCase()
          return status !== 'inactive' && status !== 'deleted' && status !== 'resigned'
        })
        // Strip kolom sensitif sebelum dikirim
        activeAgents = activeAgents.map(function(r) {
          var safe = {}
          Object.keys(r).forEach(function(k) {
            if (k !== 'Password_Hash' && k !== 'Password' && k !== 'Telegram_ID') safe[k] = r[k]
          })
          return safe
        })
        return resp({ success: true, data: activeAgents, total: activeAgents.length })

      case 'getListingAgents':
        var laRows = getSheet(SHEETS.LISTING_AGENTS)
        return resp({ success: true, data: laRows, total: laRows.length })

      case 'getNews':
        var news = getSheet(SHEETS.NEWS)
        var published = news.filter(function(r) {
          var status = String(r['STATUS'] || r['Status'] || r['status'] || '').toLowerCase()
          return status === 'published' || status === 'aktif' || status === ''
        })
        return resp({ success: true, data: published, total: published.length })

      case 'getLeads':
        var leads = getSheet(SHEETS.LEADS)
        var agentId = e.parameter.agentId || ''
        if (agentId) {
          leads = leads.filter(function(r) {
            return String(r['Agen_ID'] || r['AGENT_ID'] || r['Agent_ID'] || '') === agentId
          })
        }
        return resp({ success: true, data: leads, total: leads.length })

      case 'getConfig':
        var ss = SpreadsheetApp.openById(SHEET_ID)
        var cfgSheet = ss.getSheetByName(SHEETS.CONFIG)
        if (!cfgSheet) return resp({ success: true, value: null, data: {} })
        var cfgData = cfgSheet.getDataRange().getValues()
        var cfgObj  = {}
        for (var ci = 1; ci < cfgData.length; ci++) {
          var k = String(cfgData[ci][0] || '').trim()
          var v = String(cfgData[ci][1] || '').trim()
          if (k) cfgObj[k] = v
        }
        var singleKey = e.parameter.key || ''
        if (singleKey) return resp({ success: true, value: cfgObj[singleKey] || null })
        return resp({ success: true, data: cfgObj })

      case 'saveConfig':
        var cfgKey   = e.parameter.key   || ''
        var cfgValue = e.parameter.value || ''
        if (!cfgKey) return resp({ success: false, error: 'key required' })
        var ss2      = SpreadsheetApp.openById(SHEET_ID)
        var cfgSht   = ss2.getSheetByName(SHEETS.CONFIG)
        if (!cfgSht) {
          cfgSht = ss2.insertSheet(SHEETS.CONFIG)
          cfgSht.getRange(1,1,1,3).setValues([['Key','Value','Updated_At']])
        }
        var cfgRows = cfgSht.getDataRange().getValues()
        for (var ri = 1; ri < cfgRows.length; ri++) {
          if (String(cfgRows[ri][0]).trim() === cfgKey) {
            cfgSht.getRange(ri + 1, 2).setValue(cfgValue)
            cfgSht.getRange(ri + 1, 3).setValue(new Date().toISOString())
            return resp({ success: true, message: 'Updated: ' + cfgKey })
          }
        }
        cfgSht.appendRow([cfgKey, cfgValue, new Date().toISOString()])
        return resp({ success: true, message: 'Inserted: ' + cfgKey })

      case 'saveNews':
        var ss3      = SpreadsheetApp.openById(SHEET_ID)
        var newsSht  = ss3.getSheetByName(SHEETS.NEWS)
        if (!newsSht) return resp({ success: false, error: 'Sheet NEWS tidak ada' })
        var ts = new Date().toISOString()
        newsSht.appendRow([
          ts,
          e.parameter.Judul     || '',
          e.parameter.Kategori  || 'Berita Properti',
          e.parameter.Ringkasan || '',
          e.parameter.Konten    || '',
          e.parameter.foto_url  || '',
          ts,
          e.parameter.Tags      || ''
        ])
        return resp({ success: true, message: 'Berita tersimpan!' })

      case 'getLeads':
        var allLeads = getSheet(SHEETS.LEADS)
        var agentId  = e.parameter.agentId || ''
        var filtered = agentId
          ? allLeads.filter(function(r) { return String(r['Agen_ID'] || '') === agentId })
          : allLeads
        return resp({ success: true, data: filtered, total: filtered.length })

      case 'updateLeadStatus':
        var updLeadId = e.parameter.leadId || ''
        var updStatus = e.parameter.status || ''
        if (!updLeadId || !updStatus) return resp({ success: false, error: 'leadId & status wajib' })
        updateLeadStatus(updLeadId, updStatus)
        return resp({ success: true, message: 'Status lead diperbarui' })

      case 'saveLead':
        // Terima via GET params (hindari masalah POST redirect body hilang)
        saveLead(e.parameter)
        return resp({ success: true, message: 'Lead berhasil disimpan' })

      case 'setFeatured':
        var ss5      = SpreadsheetApp.openById(SHEET_ID)
        var fSheet   = ss5.getSheetByName(SHEETS.LISTINGS)
        var fData    = fSheet.getDataRange().getValues()
        var fHeaders = fData[0]
        var fIdCol   = fHeaders.indexOf('ID')
        var fFeatCol = fHeaders.indexOf('Featured')
        if (fIdCol < 0 || fFeatCol < 0) return resp({ success: false, error: 'Kolom ID/Featured tidak ditemukan' })
        var fTargetId  = String(e.parameter.listingId || '').trim()
        var fNewVal    = e.parameter.featured === 'true' ? 'TRUE' : 'FALSE'
        for (var fi = 1; fi < fData.length; fi++) {
          if (String(fData[fi][fIdCol]).trim() === fTargetId) {
            fSheet.getRange(fi + 1, fFeatCol + 1).setValue(fNewVal)
            return resp({ success: true, message: 'Featured updated: ' + fTargetId })
          }
        }
        return resp({ success: false, error: 'Listing tidak ditemukan: ' + fTargetId })

      case 'getAssets':
        var assets = getSheet(SHEETS.ASSETS)
        var activeAssets = assets.filter(function(r) {
          var tampil = r['Tampilkan_di_Web']
          return tampil !== false && String(tampil).toUpperCase() !== 'FALSE'
        })
        return resp({ success: true, data: activeAssets, total: activeAssets.length })

      case 'getGA4Stats':
        return resp(getGA4Stats())

      case 'getHeaders':
        var sheetName = e.parameter.sheet || SHEETS.LISTINGS
        var ss4   = SpreadsheetApp.openById(SHEET_ID)
        var sht   = ss4.getSheetByName(sheetName)
        if (!sht) return resp({ success: false, error: 'Sheet tidak ditemukan: ' + sheetName })
        var headers = sht.getRange(1, 1, 1, sht.getLastColumn()).getValues()[0]
        return resp({ success: true, sheet: sheetName, headers: headers })

      case 'getTriggerStatus':
        var activeTriggers = ScriptApp.getProjectTriggers()
        var triggerInfo = activeTriggers.map(function(t) {
          return {
            handler: t.getHandlerFunction(),
            source:  t.getTriggerSource().toString(),
            id:      t.getUniqueId(),
          }
        })
        return resp({
          success:  true,
          count:    activeTriggers.length,
          triggers: triggerInfo,
          healthy:  activeTriggers.length >= 2,
        })

      case 'reinitTriggers':
        // ScriptApp.newTrigger() TIDAK bisa dipanggil dari doGet anonymous — Google tidak grant
        // scope script.scriptapp untuk anonymous web app request, sehingga selalu auth error.
        // Yang bisa dilakukan dari sini: sync data web via revalidate, lalu return trigger status.
        notifyRevalidate('all')
        var rTrgs    = ScriptApp.getProjectTriggers()
        var rInfo    = rTrgs.map(function(t) {
          return { handler: t.getHandlerFunction(), source: t.getTriggerSource().toString() }
        })
        var rHealthy = rTrgs.length >= 2
        return resp({
          success:        true,
          revalidated:    true,
          count:          rTrgs.length,
          healthy:        rHealthy,
          triggers:       rInfo,
          needsManualFix: !rHealthy,
          message: rHealthy
            ? 'Web sudah di-sync. Semua triggers aktif.'
            : 'Web sudah di-sync. Triggers tidak aktif — jalankan createAllTriggers dari GAS editor.',
        })

      default:
        return resp({ success: false, error: 'Unknown action: ' + action })
    }
  } catch (err) {
    return resp({ success: false, error: err.message })
  }
}

// ── ENTRY POINT POST (fallback, tidak dipakai utama) ──────
function doPost(e) {
  try {
    // e.parameter mencakup URL query params + form-urlencoded body sekaligus
    var secret = e.parameter.secret || ''
    if (secret !== API_SECRET) return resp({ success: false, error: 'Unauthorized' })

    var action = e.parameter.action || ''

    switch (action) {
      case 'saveConfig':
        var cfgKey   = e.parameter.key   || ''
        var cfgValue = e.parameter.value || ''
        if (!cfgKey) return resp({ success: false, error: 'key required' })
        var ss2    = SpreadsheetApp.openById(SHEET_ID)
        var cfgSht = ss2.getSheetByName(SHEETS.CONFIG)
        if (!cfgSht) {
          cfgSht = ss2.insertSheet(SHEETS.CONFIG)
          cfgSht.getRange(1,1,1,3).setValues([['Key','Value','Updated_At']])
        }
        var cfgRows = cfgSht.getDataRange().getValues()
        var now     = new Date()
        for (var ri = 1; ri < cfgRows.length; ri++) {
          if (String(cfgRows[ri][0]).trim() === cfgKey) {
            cfgSht.getRange(ri+1, 2, 1, 2).setValues([[cfgValue, now]])
            return resp({ success: true, message: 'Config updated' })
          }
        }
        cfgSht.appendRow([cfgKey, cfgValue, now])
        return resp({ success: true, message: 'Config created' })

      default:
        return resp({ success: false, error: 'Action tidak dikenal: ' + action })
    }
  } catch(err) {
    return resp({ success: false, error: err.message })
  }
}

// ── GA4: pakai Advanced Service "Google Analytics Data API" ──
// Aktifkan dulu: GAS Editor → Services (+) → Google Analytics Data API → Add
function getGA4Stats() {
  var PROPERTY = 'properties/538234936'

  var today  = new Date()
  var fmtDt  = function(d) { return Utilities.formatDate(d, 'UTC', 'yyyy-MM-dd') }
  var subDay = function(n) { var d = new Date(today); d.setDate(d.getDate() - n); return d }

  function runReport(startDate, dims, metricNames, orderBys, limit) {
    var req = {
      dateRanges:         [{ startDate: startDate, endDate: 'today' }],
      metrics:            metricNames.map(function(m) { return { name: m } }),
      metricAggregations: ['TOTAL'],
    }
    if (dims)     req.dimensions = dims.map(function(d) { return { name: d } })
    if (orderBys) req.orderBys   = orderBys
    if (limit)    req.limit      = limit
    return AnalyticsData.Properties.runReport(req, PROPERTY)
  }

  // Cek akses
  try {
    runReport(fmtDt(subDay(1)), null, ['activeUsers'], null, 1)
  } catch (err) {
    return { success: false, error: 'GA4 Error: ' + err.message }
  }

  function extractMetrics(r) {
    var t = (r.totals && r.totals[0] && r.totals[0].metricValues) ||
            (r.rows   && r.rows[0]   && r.rows[0].metricValues)   || []
    return {
      activeUsers: parseInt((t[0] && t[0].value) || '0', 10),
      sessions:    parseInt((t[1] && t[1].value) || '0', 10),
      pageViews:   parseInt((t[2] && t[2].value) || '0', 10),
    }
  }

  var daily   = runReport(fmtDt(subDay(1)),  null, ['activeUsers','sessions','screenPageViews'], null, null)
  var weekly  = runReport(fmtDt(subDay(7)),  null, ['activeUsers','sessions','screenPageViews'], null, null)
  var monthly = runReport(fmtDt(subDay(30)), null, ['activeUsers','sessions','screenPageViews'], null, null)

  // Top cities
  var cityRpt = runReport(
    fmtDt(subDay(30)), ['city'], ['activeUsers'],
    [{ metric: { metricName: 'activeUsers' }, desc: true }], 20
  )
  var cityMap = {}
  ;(cityRpt.rows || []).forEach(function(r) {
    cityMap[r.dimensionValues[0].value] = parseInt(r.metricValues[0].value, 10)
  })
  var targetCities = ['Surabaya','Gresik','Sidoarjo','Malang','Mojokerto','Lamongan']
  var cities = targetCities.map(function(c) { return { city: c, users: cityMap[c] || 0 } })

  // Top pages
  var pageRpt = runReport(
    fmtDt(subDay(30)), ['pagePath'], ['screenPageViews'],
    [{ metric: { metricName: 'screenPageViews' }, desc: true }], 50
  )
  var propTypes = ['Rumah','Ruko','Kavling','Gudang','Apartemen','Gedung']
  var typeCounts = propTypes.map(function(pt) {
    var kw = pt.toLowerCase()
    var cnt = (pageRpt.rows || []).reduce(function(s, r) {
      return (r.dimensionValues[0].value || '').toLowerCase().indexOf(kw) >= 0
        ? s + parseInt(r.metricValues[0].value || '0', 10) : s
    }, 0)
    return { type: pt, views: cnt }
  }).sort(function(a, b) { return b.views - a.views })

  var topPages = (pageRpt.rows || []).slice(0, 10).map(function(r) {
    return { path: r.dimensionValues[0].value, views: parseInt(r.metricValues[0].value, 10) }
  })

  return {
    success:    true,
    daily:      extractMetrics(daily),
    weekly:     extractMetrics(weekly),
    monthly:    extractMetrics(monthly),
    cities:     cities,
    typeCounts: typeCounts,
    topPages:   topPages,
    updatedAt:  new Date().toISOString(),
  }
}

// ── HELPER: Ambil data sheet sebagai array of objects ─────
function getSheet(sheetName) {
  var ss    = SpreadsheetApp.openById(SHEET_ID)
  var sheet = ss.getSheetByName(sheetName)
  if (!sheet) throw new Error('Sheet "' + sheetName + '" tidak ditemukan')

  var lastRow = sheet.getLastRow()
  var lastCol = sheet.getLastColumn()
  if (lastRow < 2) return []

  var data    = sheet.getRange(1, 1, lastRow, lastCol).getValues()
  var headers = data[0]
  var rows    = data.slice(1)

  return rows
    .filter(function(row) {
      return row.some(function(cell) { return cell !== '' && cell !== null })
    })
    .map(function(row) {
      var obj = {}
      headers.forEach(function(header, i) {
        var val = row[i]
        if (val instanceof Date) {
          val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss')
        }
        obj[String(header)] = (val !== undefined && val !== null) ? val : ''
      })
      return obj
    })
}

// ── HELPER: saveLead → LEADS sheet (header-based mapping) ─
function saveLead(p) {
  // p = e.parameter (semua string dari URL params)
  var ss    = SpreadsheetApp.openById(SHEET_ID)
  var sheet = ss.getSheetByName(SHEETS.LEADS)
  if (!sheet) throw new Error('Sheet LEADS tidak ditemukan')

  // Lookup Agen_Nama dari AGENTS
  var agenNama = ''
  if (p.agentId) {
    try {
      var agenSheet   = ss.getSheetByName(SHEETS.AGENTS)
      var agenData    = agenSheet.getDataRange().getValues()
      var agenHeaders = agenData[0]
      var idCol   = agenHeaders.indexOf('ID')
      var namaCol = agenHeaders.indexOf('Nama')
      if (idCol >= 0 && namaCol >= 0) {
        for (var i = 1; i < agenData.length; i++) {
          if (String(agenData[i][idCol]) === String(p.agentId)) {
            agenNama = String(agenData[i][namaCol]); break
          }
        }
      }
    } catch(e2) { /* skip */ }
  }

  var now      = new Date().toISOString()
  var isProyek = String(p.source || '') === 'Web-Proyek'
  var isTitip  = String(p.source || '') === 'TitipListing'
  var minat    = p.minatTipe  || (isTitip ? 'Titip/Jual' : isProyek ? 'Proyek Baru' : 'Beli')
  var jenis    = p.jenis      || (isTitip ? 'Titip'      : isProyek ? 'Primary'     : 'Secondary')

  // Baca header aktual sheet — isi nilai sesuai posisi kolom yang ada
  // Ini memastikan data masuk ke kolom yang benar tanpa peduli urutan
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
  var values  = {
    'ID':                   'LEAD-' + Date.now(),
    'Tanggal':              now,
    'Nama':                 p.name          || '',
    'No_WA':                p.phone         || '',
    'Email':                p.email         || '',
    'Sumber':               p.source        || 'Web',
    'Keterangan':           p.message       || '',
    'Minat_Tipe':           minat,
    'Properti_Diminati':    p.listingTitle  || '',
    'Budget_Min':           p.budgetMin     || '',
    'Budget_Max':           p.budgetMax     || '',
    'Lokasi_Preferred':     p.lokasi        || '',
    'Status_Lead':          'Baru',
    'Agen_ID':              p.agentId       || '',
    'Agen_Nama':            agenNama,
    'Last_Contact':         '',
    'Next_Follow_Up':       '',
    'Notes':                '',
    'Score':                'Warm',
    'Created_At':           now,
    'Updated_At':           now,
    'Tipe_Properti':        p.tipeProperti  || '',
    'Jenis':                jenis,
    'Catatan':              '',
    'Last_Activity_Date':   now,
    'Catatan_Out':          '',
    'Is_Buyer_Request':     isTitip ? 'FALSE' : 'TRUE',
    'Team_ID':              '',
    'Closing_Tipe':         '',
    'Closing_Listing_ID':   isTitip ? '' : (p.listingId    || ''),
    'Closing_Listing_Nama': isTitip ? '' : (p.listingTitle || ''),
    'Closing_Cobroke':      '',
    'Closing_Proyek':       isProyek ? (p.listingTitle || '') : '',
    'Tanggal_Dihubungi':    '',
  }

  // Map ke posisi kolom aktual di sheet
  var newRow = headers.map(function(h) {
    var key = String(h).trim()
    return (values[key] !== undefined) ? values[key] : ''
  })

  sheet.appendRow(newRow)
}

// ── HELPER: updateLeadStatus → update kolom Status_Lead ──
function updateLeadStatus(leadId, status) {
  var ss    = SpreadsheetApp.openById(SHEET_ID)
  var sheet = ss.getSheetByName(SHEETS.LEADS)
  if (!sheet) throw new Error('Sheet LEADS tidak ditemukan')

  var data    = sheet.getDataRange().getValues()
  var headers = data[0]
  var idCol   = headers.indexOf('ID')
  var stCol   = headers.indexOf('Status_Lead')
  var updCol  = headers.indexOf('Updated_At')

  if (idCol < 0 || stCol < 0) throw new Error('Kolom ID atau Status_Lead tidak ditemukan')

  var now = new Date().toISOString()
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][idCol]).trim() === String(leadId).trim()) {
      sheet.getRange(i + 1, stCol + 1).setValue(status)
      if (updCol >= 0) sheet.getRange(i + 1, updCol + 1).setValue(now)
      return
    }
  }
  throw new Error('Lead tidak ditemukan: ' + leadId)
}

// ── HELPER: Response JSON ─────────────────────────────────
function resp(data) {
  data.timestamp = new Date().toISOString()
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON)
}

// ── MIGRATION: Perbaiki row CRM lama (H dan I tertukar) ───
// Diagnosis: row lama CRM menulis Properti_Diminati ke H (Minat_Tipe)
// dan Minat_Tipe ke I (Properti_Diminati) — posisi terbalik.
// Script ini swap H↔I untuk row lama CRM saja.
// Jalankan SEKALI dari GAS editor: Run → migrateLegacyCRMLeads
function migrateLegacyCRMLeads() {
  var ss    = SpreadsheetApp.openById(SHEET_ID)
  var sheet = ss.getSheetByName(SHEETS.LEADS)
  if (!sheet) { Logger.log('❌ Sheet LEADS tidak ditemukan'); return }

  var lastRow = sheet.getLastRow()
  if (lastRow < 2) { Logger.log('Tidak ada data'); return }

  var data = sheet.getRange(1, 1, lastRow, 14).getValues() // A–N cukup

  var migrated = 0
  var skipped  = 0

  for (var i = 1; i < data.length; i++) {
    var row   = data[i]
    var rowId = String(row[0] || '').trim()
    var colG  = String(row[6] || '').trim()   // G = Keterangan
    var colH  = String(row[7] || '').trim()   // H = Minat_Tipe (seharusnya)
    var colI  = String(row[8] || '').trim()   // I = Properti_Diminati

    // Skip baris kosong
    if (!rowId) { skipped++; continue }

    // Skip row dari WEB (ID = "LEAD-timestamp")
    if (rowId.indexOf('LEAD-') === 0) { skipped++; continue }

    // Skip jika G tidak kosong (bukan pola lama) atau H sudah kosong (tidak perlu swap)
    if (colG !== '' || colH === '') { skipped++; continue }

    // Skip jika H sudah berisi nilai Minat_Tipe yang valid (sudah benar)
    var minatValid = ['Beli', 'Sewa', 'Jual', 'Proyek Baru', 'Titip/Jual', 'Buyer Request', 'Sewa/Beli', '']
    if (minatValid.indexOf(colH) !== -1) { skipped++; continue }

    // === Row lama CRM: swap H (idx7) dan I (idx8) ===
    var rowNum = i + 1
    // colH = nama properti (Properti_Diminati), colI = Minat_Tipe (biasanya kosong)
    // Taruh: H = colI (Minat_Tipe), I = colH (Properti_Diminati)
    sheet.getRange(rowNum, 8, 1, 2).setValues([[colI, colH]])
    migrated++
    Logger.log('✅ Row ' + rowNum + ' [' + rowId + '] swap H↔I: H="' + colH.substring(0,40) + '" → I')
  }

  Logger.log('\n==============================')
  Logger.log('Migration selesai: ' + migrated + ' baris diperbaiki, ' + skipped + ' dilewati')
}

// ── DIAGNOSA: Cek isi kolom A–H semua row LEADS ───────────
// Jalankan: Run → diagnosLeads
function diagnosLeads() {
  var ss    = SpreadsheetApp.openById(SHEET_ID)
  var sheet = ss.getSheetByName(SHEETS.LEADS)
  if (!sheet) { Logger.log('Sheet LEADS tidak ada'); return }

  var data = sheet.getRange(1, 1, sheet.getLastRow(), 15).getValues()
  var headers = data[0]
  Logger.log('HEADERS (A–O): ' + headers.slice(0,15).join(' | '))
  Logger.log('---')

  for (var i = 1; i < data.length; i++) {
    var r = data[i]
    Logger.log(
      'Row ' + (i+1) + ' | ID=' + r[0] +
      ' | G=' + r[6] + ' | H=' + r[7] +
      ' | M=' + r[12] + ' | N=' + r[13]
    )
  }
}

// ── REVALIDATE WEB ───────────────────────────────────────
function notifyRevalidate(action) {
  try {
    var options = {
      method: 'post', contentType: 'application/json',
      payload: JSON.stringify({ secret: API_SECRET, action: action }),
      muteHttpExceptions: true,
    }
    var res = UrlFetchApp.fetch(NEXT_SITE_URL + '/api/revalidate', options)
    var code = res.getResponseCode()
    if (code !== 200) {
      Logger.log('[Revalidate] ⚠️ ' + action + ' → HTTP ' + code + ' | body: ' + res.getContentText().substring(0, 200))
    } else {
      Logger.log('[Revalidate] ✅ ' + action + ' → HTTP ' + code)
    }
  } catch (e) { Logger.log('[Revalidate] ❌ Error: ' + e.message) }
}

// onEdit fires on EVERY cell edit — correct trigger for new listing entries from CRM
function onSheetChange(e) {
  var sheetName = ''
  try { sheetName = e.range.getSheet().getName() } catch (_) {
    try { sheetName = e.source.getActiveSheet().getName() } catch (_) {}
  }
  var action = 'all'
  if      (sheetName === SHEETS.LISTINGS || sheetName === SHEETS.LISTING_AGENTS) action = 'getListings'
  else if (sheetName === SHEETS.PROJECTS) action = 'getProjects'
  else if (sheetName === SHEETS.AGENTS)   action = 'getAgents'
  else if (sheetName === SHEETS.NEWS)     action = 'getNews'
  else if (sheetName === SHEETS.ASSETS)   action = 'getAssets'
  notifyRevalidate(action)
}

// Jalankan SEKALI dari GAS editor: Run → createAllTriggers
// PENTING: pakai onEdit() bukan onChange() — onChange hanya fire saat struktur sheet berubah,
// bukan saat isi sel diedit (= input listing baru dari CRM)
function createChangeTrigger() {
  var ss = SpreadsheetApp.openById(SHEET_ID)
  // Hapus semua trigger lama (onChange maupun onEdit) untuk handler ini
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === 'onSheetChange') ScriptApp.deleteTrigger(t)
  })
  ScriptApp.newTrigger('onSheetChange').forSpreadsheet(ss).onEdit().create()
  Logger.log('✅ Trigger onEdit → onSheetChange berhasil dipasang')
}

// Trigger harian: revalidate semua data + self-heal onEdit trigger jika expired
function dailyRevalidate() {
  // Self-heal: recreate onEdit trigger jika expired atau terhapus
  var trgs      = ScriptApp.getProjectTriggers()
  var hasOnEdit = trgs.some(function(t) { return t.getHandlerFunction() === 'onSheetChange' })
  if (!hasOnEdit) {
    var ss = SpreadsheetApp.openById(SHEET_ID)
    ScriptApp.newTrigger('onSheetChange').forSpreadsheet(ss).onEdit().create()
    Logger.log('[Daily] ⚠️ onEdit trigger expired — recreated otomatis')
  }
  notifyRevalidate('all')
  Logger.log('[Daily] ✅ Revalidate selesai')
}

// ── SETUP SEMUA TRIGGER — Jalankan SEKALI dari GAS editor ────
// Run → createAllTriggers
// Memasang: (1) onEdit trigger untuk perubahan sheet real-time
//           (2) time-based daily trigger sebagai backup jaga-jaga
function createAllTriggers() {
  // 1. Hapus semua trigger lama yang dikelola script ini
  ScriptApp.getProjectTriggers().forEach(function(t) {
    var fn = t.getHandlerFunction()
    if (fn === 'onSheetChange' || fn === 'dailyRevalidate') {
      ScriptApp.deleteTrigger(t)
    }
  })

  // 2. onEdit trigger — fire setiap ada perubahan di sheet
  var ss = SpreadsheetApp.openById(SHEET_ID)
  ScriptApp.newTrigger('onSheetChange').forSpreadsheet(ss).onEdit().create()
  Logger.log('✅ onEdit trigger → onSheetChange terpasang')

  // 3. Time-based trigger — revalidate setiap hari pukul 06.00
  ScriptApp.newTrigger('dailyRevalidate').timeBased().everyDays(1).atHour(6).create()
  Logger.log('✅ Daily trigger → dailyRevalidate pukul 06.00 terpasang')

  Logger.log('🎉 Semua trigger aktif — tidak perlu redeploy manual lagi')

  // Langsung revalidate web agar data segar setelah trigger dipasang
  notifyRevalidate('all')
  Logger.log('✅ Web revalidated setelah trigger dipasang')
}

// ── TEST (jalankan manual di GAS editor) ─────────────────
function testConnection() {
  var ss = SpreadsheetApp.openById(SHEET_ID)
  Logger.log('Spreadsheet: ' + ss.getName())
  Object.keys(SHEETS).forEach(function(key) {
    var name  = SHEETS[key]
    var sheet = ss.getSheetByName(name)
    Logger.log((sheet ? '✅' : '❌') + ' ' + name + (sheet ? ': ' + (sheet.getLastRow()-1) + ' baris' : ': TIDAK ADA'))
  })
}
