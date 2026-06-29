const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');
const { generatePDF } = require('./pdf');

const app = express();
app.use(cors());
app.use(express.json());

// ── Company ───────────────────────────────────────────────────────────────
app.get('/api/company', (req, res) => {
  res.json(db.prepare('SELECT * FROM company WHERE id = 1').get());
});

app.put('/api/company', (req, res) => {
  const fields = ['name','address','phone','email','website','abn','logo_url',
                  'quote_prefix','tax_rate','payment_terms','notes'];
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const vals = fields.map(f => req.body[f] ?? null);
  db.prepare(`UPDATE company SET ${sets} WHERE id = 1`).run(...vals);
  res.json(db.prepare('SELECT * FROM company WHERE id = 1').get());
});

// ── Clients ───────────────────────────────────────────────────────────────
app.get('/api/clients', (req, res) => {
  res.json(db.prepare('SELECT * FROM clients ORDER BY name').all());
});

app.post('/api/clients', (req, res) => {
  const { name, company, email, phone, address } = req.body;
  const r = db.prepare('INSERT INTO clients (name,company,email,phone,address) VALUES (?,?,?,?,?)')
    .run(name, company||'', email||'', phone||'', address||'');
  res.json(db.prepare('SELECT * FROM clients WHERE id = ?').get(r.lastInsertRowid));
});

app.put('/api/clients/:id', (req, res) => {
  const { name, company, email, phone, address } = req.body;
  db.prepare('UPDATE clients SET name=?,company=?,email=?,phone=?,address=? WHERE id=?')
    .run(name, company||'', email||'', phone||'', address||'', req.params.id);
  res.json(db.prepare('SELECT * FROM clients WHERE id=?').get(req.params.id));
});

app.delete('/api/clients/:id', (req, res) => {
  db.prepare('DELETE FROM clients WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ── Categories ────────────────────────────────────────────────────────────
app.get('/api/categories', (req, res) => {
  res.json(db.prepare('SELECT * FROM categories ORDER BY name').all());
});

app.post('/api/categories', (req, res) => {
  const { name, color } = req.body;
  const r = db.prepare('INSERT INTO categories (name,color) VALUES (?,?)').run(name, color||'#3B82F6');
  res.json(db.prepare('SELECT * FROM categories WHERE id=?').get(r.lastInsertRowid));
});

app.put('/api/categories/:id', (req, res) => {
  const { name, color } = req.body;
  db.prepare('UPDATE categories SET name=?,color=? WHERE id=?').run(name, color||'#3B82F6', req.params.id);
  res.json(db.prepare('SELECT * FROM categories WHERE id=?').get(req.params.id));
});

app.delete('/api/categories/:id', (req, res) => {
  db.prepare('DELETE FROM categories WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ── Items ─────────────────────────────────────────────────────────────────
app.get('/api/items', (req, res) => {
  res.json(db.prepare(`
    SELECT i.*, c.name as category_name, c.color as category_color
    FROM items i LEFT JOIN categories c ON i.category_id = c.id
    ORDER BY c.name, i.name
  `).all());
});

app.post('/api/items', (req, res) => {
  const { category_id, name, description, unit, unit_price } = req.body;
  const r = db.prepare('INSERT INTO items (category_id,name,description,unit,unit_price) VALUES (?,?,?,?,?)')
    .run(category_id||null, name, description||'', unit||'each', unit_price||0);
  res.json(db.prepare('SELECT i.*, c.name as category_name FROM items i LEFT JOIN categories c ON i.category_id=c.id WHERE i.id=?').get(r.lastInsertRowid));
});

app.put('/api/items/:id', (req, res) => {
  const { category_id, name, description, unit, unit_price } = req.body;
  db.prepare('UPDATE items SET category_id=?,name=?,description=?,unit=?,unit_price=? WHERE id=?')
    .run(category_id||null, name, description||'', unit||'each', unit_price||0, req.params.id);
  res.json(db.prepare('SELECT * FROM items WHERE id=?').get(req.params.id));
});

app.delete('/api/items/:id', (req, res) => {
  db.prepare('DELETE FROM items WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ── Quotes ────────────────────────────────────────────────────────────────
app.get('/api/quotes', (req, res) => {
  res.json(db.prepare(`
    SELECT q.*, c.name as client_name
    FROM quotes q LEFT JOIN clients c ON q.client_id = c.id
    ORDER BY q.created_at DESC
  `).all());
});

app.get('/api/quotes/:id', (req, res) => {
  const quote = db.prepare(`
    SELECT q.*, c.name as client_name, c.company as client_company,
           c.email as client_email, c.phone as client_phone, c.address as client_address
    FROM quotes q LEFT JOIN clients c ON q.client_id = c.id
    WHERE q.id = ?
  `).get(req.params.id);
  if (!quote) return res.status(404).json({ error: 'Not found' });
  const lines = db.prepare('SELECT * FROM quote_lines WHERE quote_id=? ORDER BY sort_order').all(req.params.id);
  res.json({ ...quote, lines });
});

function calcTotals(lines, discount_type, discount_value, tax_rate) {
  const subtotal = lines.reduce((s, l) => s + (l.line_total || 0), 0);
  const discountAmt = discount_type === 'percent'
    ? (subtotal * (discount_value || 0)) / 100
    : (discount_value || 0);
  const afterDiscount = subtotal - discountAmt;
  const tax_amount = (afterDiscount * (tax_rate || 0)) / 100;
  const total = afterDiscount + tax_amount;
  return { subtotal, tax_amount, total };
}

app.post('/api/quotes', (req, res) => {
  const company = db.prepare('SELECT * FROM company WHERE id=1').get();
  const num = `${company.quote_prefix}-${company.next_number}`;
  db.prepare('UPDATE company SET next_number = next_number + 1 WHERE id=1').run();

  const { client_id, title, issue_date, expiry_date, discount_type, discount_value,
          tax_rate, notes, terms, lines = [] } = req.body;

  const processedLines = lines.map((l, i) => ({
    ...l,
    sort_order: i,
    line_total: (l.quantity || 0) * (l.unit_price || 0),
  }));

  const { subtotal, tax_amount, total } = calcTotals(processedLines, discount_type, discount_value, tax_rate ?? company.tax_rate);

  const r = db.prepare(`
    INSERT INTO quotes (quote_number,client_id,title,issue_date,expiry_date,
      discount_type,discount_value,tax_rate,subtotal,tax_amount,total,notes,terms)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(num, client_id||null, title||'New Quote', issue_date||null, expiry_date||null,
         discount_type||'percent', discount_value||0, tax_rate??company.tax_rate,
         subtotal, tax_amount, total, notes||'', terms||'');

  const qid = r.lastInsertRowid;
  const insLine = db.prepare('INSERT INTO quote_lines (quote_id,sort_order,item_type,description,quantity,unit,unit_price,line_total) VALUES (?,?,?,?,?,?,?,?)');
  for (const l of processedLines) {
    insLine.run(qid, l.sort_order, l.item_type||'item', l.description||'', l.quantity||1, l.unit||'each', l.unit_price||0, l.line_total||0);
  }

  res.json(db.prepare('SELECT * FROM quotes WHERE id=?').get(qid));
});

app.put('/api/quotes/:id', (req, res) => {
  const { client_id, title, status, issue_date, expiry_date, discount_type,
          discount_value, tax_rate, notes, terms, lines = [] } = req.body;

  const processedLines = lines.map((l, i) => ({
    ...l,
    sort_order: i,
    line_total: (l.quantity || 0) * (l.unit_price || 0),
  }));

  const company = db.prepare('SELECT * FROM company WHERE id=1').get();
  const { subtotal, tax_amount, total } = calcTotals(processedLines, discount_type, discount_value, tax_rate ?? company.tax_rate);

  db.prepare(`
    UPDATE quotes SET client_id=?,title=?,status=?,issue_date=?,expiry_date=?,
      discount_type=?,discount_value=?,tax_rate=?,subtotal=?,tax_amount=?,total=?,
      notes=?,terms=?,updated_at=datetime('now')
    WHERE id=?
  `).run(client_id||null, title||'', status||'draft', issue_date||null, expiry_date||null,
         discount_type||'percent', discount_value||0, tax_rate??company.tax_rate,
         subtotal, tax_amount, total, notes||'', terms||'', req.params.id);

  db.prepare('DELETE FROM quote_lines WHERE quote_id=?').run(req.params.id);
  const insLine = db.prepare('INSERT INTO quote_lines (quote_id,sort_order,item_type,description,quantity,unit,unit_price,line_total) VALUES (?,?,?,?,?,?,?,?)');
  for (const l of processedLines) {
    insLine.run(req.params.id, l.sort_order, l.item_type||'item', l.description||'', l.quantity||1, l.unit||'each', l.unit_price||0, l.line_total||0);
  }

  res.json(db.prepare('SELECT * FROM quotes WHERE id=?').get(req.params.id));
});

app.delete('/api/quotes/:id', (req, res) => {
  db.prepare('DELETE FROM quotes WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ── PDF ───────────────────────────────────────────────────────────────────
app.get('/api/quotes/:id/pdf', async (req, res) => {
  try {
    const quote = db.prepare(`
      SELECT q.*, c.name as client_name, c.company as client_company,
             c.email as client_email, c.phone as client_phone, c.address as client_address
      FROM quotes q LEFT JOIN clients c ON q.client_id = c.id
      WHERE q.id = ?
    `).get(req.params.id);
    if (!quote) return res.status(404).json({ error: 'Not found' });

    const lines = db.prepare('SELECT * FROM quote_lines WHERE quote_id=? ORDER BY sort_order').all(req.params.id);
    const company = db.prepare('SELECT * FROM company WHERE id=1').get();
    const client = quote.client_id
      ? db.prepare('SELECT * FROM clients WHERE id=?').get(quote.client_id)
      : { name: quote.client_name, company: quote.client_company, email: quote.client_email, phone: quote.client_phone, address: quote.client_address };

    const pdf = await generatePDF(quote, company, client, lines);
    res.set('Content-Type', 'application/pdf');
    res.set('Content-Disposition', `attachment; filename="${quote.quote_number}.pdf"`);
    res.send(pdf);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ── Duplicate quote ───────────────────────────────────────────────────────
app.post('/api/quotes/:id/duplicate', (req, res) => {
  const original = db.prepare('SELECT * FROM quotes WHERE id=?').get(req.params.id);
  if (!original) return res.status(404).json({ error: 'Not found' });

  const company = db.prepare('SELECT * FROM company WHERE id=1').get();
  const num = `${company.quote_prefix}-${company.next_number}`;
  db.prepare('UPDATE company SET next_number = next_number + 1 WHERE id=1').run();

  const r = db.prepare(`
    INSERT INTO quotes (quote_number,client_id,title,issue_date,expiry_date,
      discount_type,discount_value,tax_rate,subtotal,tax_amount,total,notes,terms,status)
    VALUES (?,?,?,date('now'),date('now','+30 days'),?,?,?,?,?,?,?,?,'draft')
  `).run(num, original.client_id, `Copy of ${original.title}`,
         original.discount_type, original.discount_value, original.tax_rate,
         original.subtotal, original.tax_amount, original.total,
         original.notes, original.terms);

  const qid = r.lastInsertRowid;
  const lines = db.prepare('SELECT * FROM quote_lines WHERE quote_id=? ORDER BY sort_order').all(req.params.id);
  const ins = db.prepare('INSERT INTO quote_lines (quote_id,sort_order,item_type,description,quantity,unit,unit_price,line_total) VALUES (?,?,?,?,?,?,?,?)');
  for (const l of lines) ins.run(qid, l.sort_order, l.item_type, l.description, l.quantity, l.unit, l.unit_price, l.line_total);

  res.json(db.prepare('SELECT * FROM quotes WHERE id=?').get(qid));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API running on :${PORT}`));
