const PDFDocument = require('pdfkit');

function formatCurrency(amount) {
  return `$${Number(amount || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-AU', { day: '2-digit', month: 'long', year: 'numeric' });
}

function generatePDF(quote, company, client, lines) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const W = doc.page.width - 100; // usable width
    const blue = '#1D4ED8';
    const dark = '#111827';
    const gray = '#6B7280';
    const lightGray = '#F3F4F6';
    const lineColor = '#E5E7EB';

    // ── Header ────────────────────────────────────────────────────────────
    doc.rect(0, 0, doc.page.width, 120).fill(blue);

    // Company name
    doc.fillColor('white').fontSize(22).font('Helvetica-Bold')
       .text(company.name || 'My Company', 50, 30, { width: 300 });

    if (company.abn) {
      doc.fontSize(9).font('Helvetica').fillColor('rgba(255,255,255,0.8)')
         .text(`ABN: ${company.abn}`, 50, 58);
    }

    const contactLines = [company.address, company.phone, company.email, company.website].filter(Boolean);
    doc.fontSize(8).fillColor('rgba(255,255,255,0.85)')
       .text(contactLines.join('  |  '), 50, 75, { width: 400 });

    // QUOTATION label top-right
    doc.fontSize(28).font('Helvetica-Bold').fillColor('white')
       .text('QUOTATION', 350, 28, { width: 250, align: 'right' });
    doc.fontSize(11).font('Helvetica').fillColor('rgba(255,255,255,0.85)')
       .text(quote.quote_number, 350, 62, { width: 250, align: 'right' });

    // ── Quote Meta ────────────────────────────────────────────────────────
    doc.fillColor(dark).fontSize(9).font('Helvetica');
    let y = 140;

    // Two column: left = Billed To, right = Quote details
    doc.font('Helvetica-Bold').fontSize(8).fillColor(gray).text('BILLED TO', 50, y);
    doc.font('Helvetica-Bold').fontSize(8).fillColor(gray).text('QUOTE DETAILS', 380, y);
    y += 14;

    const clientName = client?.name || 'Client';
    const clientLines = [
      clientName,
      client?.company,
      client?.address,
      client?.email,
      client?.phone,
    ].filter(Boolean);

    doc.font('Helvetica-Bold').fontSize(10).fillColor(dark).text(clientLines[0], 50, y);
    y += 13;
    doc.font('Helvetica').fontSize(9).fillColor(dark);
    for (let i = 1; i < clientLines.length; i++) {
      doc.text(clientLines[i], 50, y);
      y += 12;
    }

    // Right column details
    const detailY0 = 154;
    const detailRows = [
      ['Issue Date:', formatDate(quote.issue_date)],
      ['Expiry Date:', formatDate(quote.expiry_date)],
      ['Status:', (quote.status || 'draft').toUpperCase()],
    ];
    let dy = detailY0;
    for (const [label, val] of detailRows) {
      doc.font('Helvetica-Bold').fontSize(9).fillColor(gray).text(label, 380, dy, { width: 80 });
      doc.font('Helvetica').fontSize(9).fillColor(dark).text(val, 465, dy, { width: 140, align: 'right' });
      dy += 16;
    }

    // Quote title
    y = Math.max(y, dy) + 20;
    doc.font('Helvetica-Bold').fontSize(13).fillColor(dark).text(quote.title || 'Quotation', 50, y);
    y += 24;

    // ── Line Items Table ──────────────────────────────────────────────────
    const colDesc = 50;
    const colQty = 320;
    const colUnit = 370;
    const colPrice = 420;
    const colTotal = 480;
    const colRight = 600;

    // Header row
    doc.rect(50, y, W, 22).fill(blue);
    doc.fillColor('white').font('Helvetica-Bold').fontSize(8.5);
    doc.text('DESCRIPTION', colDesc + 4, y + 6, { width: 260 });
    doc.text('QTY', colQty, y + 6, { width: 45, align: 'center' });
    doc.text('UNIT', colUnit, y + 6, { width: 45, align: 'center' });
    doc.text('PRICE', colPrice, y + 6, { width: 55, align: 'right' });
    doc.text('TOTAL', colTotal, y + 6, { width: colRight - colTotal, align: 'right' });
    y += 22;

    // Rows
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const isEven = i % 2 === 0;

      if (line.item_type === 'heading') {
        y += 6;
        doc.font('Helvetica-Bold').fontSize(9).fillColor(blue)
           .text(line.description, colDesc + 4, y, { width: W - 10 });
        y += 14;
        continue;
      }

      // Estimate row height (multi-line description)
      const descWidth = colQty - colDesc - 8;
      const lines2 = doc.heightOfString(line.description, { width: descWidth, font: 'Helvetica', fontSize: 9 });
      const rowH = Math.max(22, lines2 + 10);

      if (isEven) {
        doc.rect(50, y, W, rowH).fill(lightGray);
      }

      doc.fillColor(dark).font('Helvetica').fontSize(9)
         .text(line.description, colDesc + 4, y + 5, { width: descWidth });

      doc.text(String(line.quantity ?? ''), colQty, y + 5, { width: 45, align: 'center' });
      doc.text(line.unit || '', colUnit, y + 5, { width: 45, align: 'center' });
      doc.text(formatCurrency(line.unit_price), colPrice, y + 5, { width: 55, align: 'right' });
      doc.font('Helvetica-Bold')
         .text(formatCurrency(line.line_total), colTotal, y + 5, { width: colRight - colTotal, align: 'right' });

      // bottom border
      doc.moveTo(50, y + rowH).lineTo(600, y + rowH).strokeColor(lineColor).lineWidth(0.5).stroke();
      y += rowH;
    }

    // ── Totals ────────────────────────────────────────────────────────────
    y += 16;
    const totalsX = 380;
    const totalsW = 220;

    function totalRow(label, value, bold = false, big = false) {
      const fontSize = big ? 12 : 9;
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(fontSize).fillColor(bold && big ? blue : dark)
         .text(label, totalsX, y, { width: 120 })
         .text(value, totalsX + 120, y, { width: 100, align: 'right' });
      y += bold && big ? 20 : 16;
    }

    doc.moveTo(totalsX, y - 4).lineTo(totalsX + totalsW, y - 4).strokeColor(lineColor).lineWidth(1).stroke();

    totalRow('Subtotal', formatCurrency(quote.subtotal));

    if (Number(quote.discount_value) > 0) {
      const discLabel = quote.discount_type === 'percent'
        ? `Discount (${quote.discount_value}%)`
        : 'Discount';
      const discAmt = quote.discount_type === 'percent'
        ? (quote.subtotal * quote.discount_value) / 100
        : quote.discount_value;
      totalRow(discLabel, `-${formatCurrency(discAmt)}`);
    }

    if (Number(quote.tax_rate) > 0) {
      totalRow(`GST (${quote.tax_rate}%)`, formatCurrency(quote.tax_amount));
    }

    doc.moveTo(totalsX, y - 4).lineTo(totalsX + totalsW, y - 4).strokeColor(dark).lineWidth(1).stroke();
    y += 2;
    totalRow('TOTAL (AUD)', formatCurrency(quote.total), true, true);

    // ── Notes & Terms ─────────────────────────────────────────────────────
    const notesY = y + 20;
    if (quote.notes) {
      doc.font('Helvetica-Bold').fontSize(9).fillColor(gray).text('NOTES', 50, notesY);
      doc.font('Helvetica').fontSize(9).fillColor(dark).text(quote.notes, 50, notesY + 14, { width: 300 });
    }

    const termsText = quote.terms || company.payment_terms;
    if (termsText) {
      const termsY = quote.notes ? notesY + 50 : notesY;
      doc.font('Helvetica-Bold').fontSize(9).fillColor(gray).text('TERMS & CONDITIONS', 50, termsY);
      doc.font('Helvetica').fontSize(9).fillColor(dark).text(termsText, 50, termsY + 14, { width: 500 });
    }

    // Footer
    const footerY = doc.page.height - 40;
    doc.rect(0, footerY, doc.page.width, 40).fill(blue);
    doc.font('Helvetica').fontSize(8).fillColor('rgba(255,255,255,0.8)')
       .text(`${company.name} — Thank you for your business`, 50, footerY + 14, {
         width: doc.page.width - 100, align: 'center',
       });

    doc.end();
  });
}

module.exports = { generatePDF };
