function doPost(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const params = e.parameter;

    if (params.message !== undefined) {
      ensureHeader(sheet, ['Timestamp', 'Name', 'Email', 'Phone', 'Message', 'Page']);
      sheet.appendRow([
        params.timestamp || new Date().toISOString(),
        params.name || '',
        params.email || '',
        params.phone || '',
        params.message || '',
        params.page || ''
      ]);
    } else {
      ensureHeader(sheet, ['Timestamp', 'Email', 'Page']);
      sheet.appendRow([
        params.timestamp || new Date().toISOString(),
        params.email || '',
        params.page || ''
      ]);
    }

    return ContentService.createTextOutput(
      JSON.stringify({ result: 'success' })
    ).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ result: 'error', message: err.message })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function ensureHeader(sheet, headerRow) {
  const firstRow = sheet.getRange(1, 1, 1, headerRow.length).getValues()[0];
  const isEmpty = firstRow.every((cell) => cell === '');
  if (isEmpty) {
    sheet.getRange(1, 1, 1, headerRow.length).setValues([headerRow]);
    sheet.getRange(1, 1, 1, headerRow.length).setFontWeight('bold');
  }
}