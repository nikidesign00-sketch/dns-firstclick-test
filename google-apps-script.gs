/**
 * Google Apps Script для сбора результатов first-click теста (DNS Конфигуратор).
 *
 * Как подключить (2 минуты):
 * 1. Создай новую Google Таблицу (например: «DNS First-Click Test»).
 * 2. Меню: Расширения → Apps Script.
 * 3. Удали код по умолчанию, вставь весь этот файл и сохрани (Cmd+S).
 * 4. Нажми «Начать развёртывание» → «Новое развёртывание».
 * 5. Тип: «Веб-приложение».
 *    - Выполнять от имени: «Меня».
 *    - У кого есть доступ: «Все».
 * 6. Нажми «Развернуть», разреши доступ и скопируй URL вида:
 *    https://script.google.com/macros/s/XXXX/exec
 * 7. Пришли этот URL — я вставлю его в ENDPOINT_URL в firstclick-lg/src/App.tsx и пересоберу билд.
 *
 * Важно: ответы повторного прохождения («Пройти заново») тоже сохраняются,
 * но помечаются в столбцах attempt (>= 2) и is_repeat (TRUE).
 * Для чистой статистики фильтруй таблицу по attempt = 1 (или is_repeat = FALSE).
 */

const SHEET_NAME = 'results'

const HEADERS = [
  'received_at',
  'participant_id',
  'attempt',
  'is_repeat',
  'session_id',
  'ts',
  'exp',
  'is_designer',
  'task_id',
  'task_order',
  'sub_step',
  'x_pct',
  'y_pct',
  'read_ms',
  'first_click_ms',
  'aoi_hit',
  'aoi_label',
  'confidence',
  'viewport_w',
  'viewport_h',
  'comment',
  'user_agent',
]

function sanitizeCell(val) {
  if (val === null || val === undefined) return ''
  const s = String(val)
  // Защита от formula injection в Google Таблицах (=, +, -, @)
  if (/^[=+\-@\t\r]/.test(s)) return "'" + s
  return s
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = ss.getSheetByName(SHEET_NAME)
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME)
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS)
    sheet.setFrozenRows(1)
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold')
  }
  return sheet
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: 'dns-firstclick', sheet: SHEET_NAME }),
  ).setMimeType(ContentService.MimeType.JSON)
}

function doPost(e) {
  const lock = LockService.getScriptLock()
  lock.waitLock(10000)
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}'
    const payload = JSON.parse(raw)
    const records = Array.isArray(payload.records) ? payload.records : []
    if (!records.length) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: true, inserted: 0 }),
      ).setMimeType(ContentService.MimeType.JSON)
    }

    const sheet = getSheet()
    const receivedAt = new Date().toISOString()
    const ua = sanitizeCell(payload.user_agent || '')

    const rows = records.map((r) => [
      receivedAt,
      sanitizeCell(r.participant_id || payload.participant_id || ''),
      Number(r.attempt || payload.attempt || 1),
      r.is_repeat ? 'TRUE' : 'FALSE',
      sanitizeCell(r.session_id || payload.sessionId || ''),
      sanitizeCell(r.ts || ''),
      sanitizeCell(r.exp || ''),
      sanitizeCell(r.is_designer || ''),
      sanitizeCell(r.task_id || ''),
      Number(r.task_order || 0),
      Number(r.sub_step || 1),
      Number(r.x_pct || 0),
      Number(r.y_pct || 0),
      Number(r.read_ms || 0),
      Number(r.first_click_ms || 0),
      sanitizeCell(r.aoi_hit || ''),
      sanitizeCell(r.aoi_label || ''),
      sanitizeCell(r.confidence || ''),
      Number(r.viewport_w || 0),
      Number(r.viewport_h || 0),
      sanitizeCell(r.comment || ''),
      ua,
    ])

    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows)

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, inserted: rows.length }),
    ).setMimeType(ContentService.MimeType.JSON)
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) }),
    ).setMimeType(ContentService.MimeType.JSON)
  } finally {
    lock.releaseLock()
  }
}
