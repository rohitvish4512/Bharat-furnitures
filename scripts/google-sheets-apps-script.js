/**
 * Bharat Furnitures - Google Sheets Order & Shipmozo Tracker Webhook
 *
 * SETUP INSTRUCTIONS:
 * 1. Create a new Google Sheet (e.g., "Bharat Furnitures Orders").
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any existing code and paste this entire script, then Save.
 * 4. Click Deploy -> New deployment -> Select type: "Web app".
 * 5. Set "Execute as": Me
 * 6. Set "Who has access": Anyone
 * 7. Click Deploy, authorize permissions, and copy the Web App URL.
 * 8. Paste that URL into your .env file as:
 *    VITE_GOOGLE_SHEETS_WEBHOOK_URL=https://script.google.com/macros/s/YOUR_ID/exec
 */

const HEADERS = [
  'Order ID',
  'Order Date',
  'Customer Name',
  'Customer Real Phone',
  'WhatsApp Customer',
  'Full Address',
  'Pincode',
  'Items',
  'Total Amount (Rs)',
  'Payment Method',
  'Payment Status',
  'Amount Collected (Rs)',
  'Shipmozo AWB / Order ID',
  'Courier Name',
  'Delivery Status',
  'Expected Delivery Date',
  'Notes',
  'Firestore ID',
];

function getOrSetupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName('Orders');
  if (!sheet) {
    sheet = ss.getActiveSheet();
    sheet.setName('Orders');
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#8B5E34');
    headerRange.setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);

    // Apply helpful conditional formatting for quick daily scanning
    const rules = [
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo('Out for Delivery')
        .setBackground('#FEF08A')
        .setRanges([sheet.getRange('O2:O1000')])
        .build(),
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo('Delivered')
        .setBackground('#BBF7D0')
        .setRanges([sheet.getRange('O2:O1000')])
        .build(),
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo('Payment Collected')
        .setBackground('#BAE6FD')
        .setRanges([sheet.getRange('O2:O1000')])
        .build(),
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo('Cancelled / RTO')
        .setBackground('#FECACA')
        .setRanges([sheet.getRange('O2:O1000')])
        .build(),
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo('Pending')
        .setBackground('#FED7AA')
        .setRanges([sheet.getRange('K2:K1000')])
        .build(),
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo('Paid')
        .setBackground('#BBF7D0')
        .setRanges([sheet.getRange('K2:K1000')])
        .build(),
    ];
    sheet.setConditionalFormatRules(rules);
  }

  return sheet;
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = getOrSetupSheet();
    const nextRow = sheet.getLastRow() + 1;

    const cleanPhone = String(data.customerPhone || '').replace(/\D/g, '').slice(-10);
    const whatsappFormula = cleanPhone
      ? `=HYPERLINK("https://wa.me/91${cleanPhone}", "WhatsApp")`
      : '';

    const row = [
      data.orderId || '',
      data.orderDate || new Date().toLocaleString('en-IN'),
      data.customerName || '',
      data.customerPhone || '',
      whatsappFormula,
      data.fullAddress || '',
      data.pincode || '',
      data.items || '',
      Number(data.totalAmount) || 0,
      data.paymentMethod || '',
      data.paymentStatus || 'Pending',
      data.amountCollected !== '' && data.amountCollected !== undefined ? Number(data.amountCollected) : '',
      '', // Shipmozo AWB / Order ID (fill manually)
      '', // Courier Name (fill manually)
      'New', // Delivery Status
      data.expectedDelivery || '',
      '', // Notes
      data.firestoreId || '',
    ];

    sheet.appendRow(row);

    // Add dropdowns for Payment Status (col 11) and Delivery Status (col 15)
    const paymentRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(['Pending', 'Advance Paid', 'Paid', 'Refunded'], true)
      .setAllowInvalid(true)
      .build();
    sheet.getRange(nextRow, 11).setDataValidation(paymentRule);

    const deliveryRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(
        [
          'New',
          'Shipmozo Created',
          'In Transit',
          'Out for Delivery',
          'Payment Collected',
          'Delivered',
          'Cancelled / RTO',
        ],
        true
      )
      .setAllowInvalid(true)
      .build();
    sheet.getRange(nextRow, 15).setDataValidation(deliveryRule);

    return ContentService.createTextOutput(JSON.stringify({ status: 'ok', row: nextRow })).setMimeType(
      ContentService.MimeType.JSON
    );
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ status: 'error', message: err.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

