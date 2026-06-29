import { useEffect, useState, useCallback } from 'react';
import { api } from '../api';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Save, Download, Plus, Trash2, GripVertical,
  ChevronDown, Package, Type, Search, X
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';

function fmt(n) {
  return `$${Number(n || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

function today() { return new Date().toISOString().split('T')[0]; }
function future(days = 30) {
  const d = new Date(); d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function calcTotals(lines, discountType, discountValue, taxRate) {
  const subtotal = lines.filter(l => l.item_type !== 'heading')
    .reduce((s, l) => s + (parseFloat(l.quantity) || 0) * (parseFloat(l.unit_price) || 0), 0);
  const discAmt = discountType === 'percent'
    ? subtotal * (parseFloat(discountValue) || 0) / 100
    : (parseFloat(discountValue) || 0);
  const afterDiscount = subtotal - discAmt;
  const taxAmount = afterDiscount * (parseFloat(taxRate) || 0) / 100;
  const total = afterDiscount + taxAmount;
  return { subtotal, discAmt, taxAmount, total };
}

// Item picker popover
function ItemPicker({ items, categories, onAdd, onClose }) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const filtered = items.filter(item =>
    (catFilter === 'all' || item.category_id === catFilter) &&
    (!search || item.name.toLowerCase().includes(search.toLowerCase()))
  );

  const grouped = {};
  for (const item of filtered) {
    const cat = item.category_name || 'Other';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(item);
  }

  return (
    <div className="absolute z-40 top-full left-0 mt-1 w-80 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden">
      <div className="p-3 border-b bg-gray-50 flex gap-2">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input autoFocus value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search items..."
            className="w-full pl-8 pr-2 py-1.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={16} /></button>
      </div>
      <div className="max-h-72 overflow-y-auto">
        {Object.keys(grouped).length === 0 && (
          <p className="p-4 text-sm text-gray-400 text-center">No items found</p>
        )}
        {Object.entries(grouped).map(([cat, catItems]) => (
          <div key={cat}>
            <p className="px-3 py-1.5 text-xs font-bold text-gray-500 uppercase bg-gray-50 border-b">{cat}</p>
            {catItems.map(item => (
              <button key={item.id} onClick={() => { onAdd(item); }}
                className="w-full text-left px-4 py-2.5 hover:bg-blue-50 border-b border-gray-50 last:border-0">
                <p className="text-sm font-medium text-gray-900">{item.name}</p>
                <p className="text-xs text-gray-500 flex justify-between mt-0.5">
                  <span>{item.unit}</span>
                  <span className="font-semibold text-gray-700">{fmt(item.unit_price)}</span>
                </p>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function QuoteEditor({ quoteId, onClose }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [clients, setClients] = useState([]);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showPicker, setShowPicker] = useState(false);
  const [company, setCompany] = useState(null);

  const [form, setForm] = useState({
    title: 'New Quotation',
    client_id: '',
    status: 'draft',
    issue_date: today(),
    expiry_date: future(30),
    discount_type: 'percent',
    discount_value: 0,
    tax_rate: 10,
    notes: '',
    terms: '',
    lines: [],
  });

  useEffect(() => {
    Promise.all([
      api.getClients(),
      api.getItems(),
      api.getCategories(),
      api.getCompany(),
    ]).then(([c, i, cats, co]) => {
      setClients(c);
      setItems(i);
      setCategories(cats);
      setCompany(co);
      if (!quoteId) {
        setForm(f => ({ ...f, tax_rate: co.tax_rate, terms: co.payment_terms }));
        setLoading(false);
      }
    }).catch(err => {
      setError('Cannot connect to the backend server. Make sure it is running on port 3001.');
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!quoteId) return;
    api.getQuote(quoteId).then(q => {
      setForm({
        title: q.title,
        client_id: q.client_id || '',
        status: q.status,
        issue_date: q.issue_date || today(),
        expiry_date: q.expiry_date || future(30),
        discount_type: q.discount_type,
        discount_value: q.discount_value,
        tax_rate: q.tax_rate,
        notes: q.notes,
        terms: q.terms,
        lines: q.lines || [],
      });
      setLoading(false);
    });
  }, [quoteId]);

  const { subtotal, discAmt, taxAmount, total } = calcTotals(
    form.lines, form.discount_type, form.discount_value, form.tax_rate
  );

  function setField(key, val) {
    setForm(f => ({ ...f, [key]: val }));
  }

  function updateLine(idx, key, val) {
    setForm(f => {
      const lines = [...f.lines];
      lines[idx] = { ...lines[idx], [key]: val };
      return { ...f, lines };
    });
  }

  function addBlankLine() {
    setForm(f => ({
      ...f,
      lines: [...f.lines, { item_type: 'item', description: '', quantity: 1, unit: 'each', unit_price: 0 }],
    }));
  }

  function addHeading() {
    setForm(f => ({
      ...f,
      lines: [...f.lines, { item_type: 'heading', description: 'Section Heading', quantity: 0, unit: '', unit_price: 0 }],
    }));
  }

  function addFromLibrary(item) {
    setForm(f => ({
      ...f,
      lines: [...f.lines, {
        item_type: 'item',
        description: item.name + (item.description ? `\n${item.description}` : ''),
        quantity: 1,
        unit: item.unit,
        unit_price: item.unit_price,
      }],
    }));
  }

  function removeLine(idx) {
    setForm(f => ({ ...f, lines: f.lines.filter((_, i) => i !== idx) }));
  }

  async function save() {
    setSaving(true);
    try {
      if (quoteId) {
        await api.updateQuote(quoteId, form);
      } else {
        await api.createQuote(form);
      }
      toast.success('Quote saved!');
      onClose();
    } catch (e) {
      toast.error('Failed to save: ' + e.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="flex items-center justify-center h-full text-gray-400">Loading...</div>;
  if (error) return (
    <div className="flex flex-col items-center justify-center h-full gap-4">
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 max-w-md text-center">
        <p className="text-red-700 font-semibold mb-2">Backend not reachable</p>
        <p className="text-red-600 text-sm">{error}</p>
        <p className="text-gray-500 text-sm mt-3">In your terminal, make sure you see:<br/><code className="bg-gray-100 px-2 py-1 rounded text-xs">API running on :3001</code></p>
      </div>
      <button onClick={onClose} className="text-sm text-gray-500 underline">Go back</button>
    </div>
  );

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="bg-white border-b px-6 py-3 flex items-center gap-4 shrink-0">
        <button onClick={onClose} className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
          <ArrowLeft size={16} /> Back
        </button>
        <div className="flex-1">
          <input
            value={form.title}
            onChange={e => setField('title', e.target.value)}
            className="text-lg font-semibold text-gray-900 bg-transparent border-0 outline-none focus:bg-gray-50 rounded px-1 w-full"
            placeholder="Quote title..."
          />
        </div>
        <select
          value={form.status}
          onChange={e => setField('status', e.target.value)}
          className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {['draft','sent','accepted','declined','expired'].map(s => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        {quoteId && (
          <a href={api.pdfUrl(quoteId)} target="_blank" rel="noreferrer"
            className="flex items-center gap-2 px-3 py-1.5 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
            <Download size={14} /> PDF
          </a>
        )}
        <button
          onClick={save}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50"
        >
          <Save size={14} /> {saving ? 'Saving...' : 'Save Quote'}
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left: form fields */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* Quote details */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-800 mb-4">Quote Details</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Client</label>
                <select
                  value={form.client_id}
                  onChange={e => setField('client_id', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">No client selected</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}{c.company ? ` — ${c.company}` : ''}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Issue Date</label>
                <input type="date" value={form.issue_date} onChange={e => setField('issue_date', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Expiry Date</label>
                <input type="date" value={form.expiry_date} onChange={e => setField('expiry_date', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b bg-gray-50">
              <h3 className="font-semibold text-gray-800">Line Items</h3>
            </div>

            {/* Header row */}
            <div className="grid grid-cols-[32px_1fr_80px_80px_110px_36px] gap-2 px-4 py-2 bg-gray-50 border-b text-xs font-bold text-gray-500 uppercase">
              <div></div>
              <div>Description</div>
              <div className="text-center">Qty</div>
              <div className="text-center">Unit</div>
              <div className="text-right">Unit Price</div>
              <div></div>
            </div>

            {form.lines.length === 0 && (
              <div className="p-8 text-center text-gray-400 text-sm">
                No items yet — add one below
              </div>
            )}

            {form.lines.map((line, idx) => (
              <div key={idx} className={`grid gap-2 px-4 py-2 border-b border-gray-100 items-start
                ${line.item_type === 'heading' ? 'bg-blue-50 grid-cols-[32px_1fr_36px]' : 'grid-cols-[32px_1fr_80px_80px_110px_36px]'}`}>
                <div className="flex items-center justify-center pt-2">
                  <GripVertical size={14} className="text-gray-300" />
                </div>

                {line.item_type === 'heading' ? (
                  <input
                    value={line.description}
                    onChange={e => updateLine(idx, 'description', e.target.value)}
                    className="font-semibold text-blue-700 bg-transparent border-0 outline-none focus:bg-white focus:border focus:border-blue-300 rounded px-2 py-1 text-sm w-full"
                    placeholder="Section heading..."
                  />
                ) : (
                  <>
                    <textarea
                      value={line.description}
                      onChange={e => updateLine(idx, 'description', e.target.value)}
                      rows={line.description?.includes('\n') ? 3 : 1}
                      className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none w-full"
                      placeholder="Description..."
                    />
                    <input
                      type="number" min="0" step="0.01"
                      value={line.quantity}
                      onChange={e => updateLine(idx, 'quantity', e.target.value)}
                      className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
                    />
                    <input
                      value={line.unit}
                      onChange={e => updateLine(idx, 'unit', e.target.value)}
                      className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
                      placeholder="unit"
                    />
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                      <input
                        type="number" min="0" step="0.01"
                        value={line.unit_price}
                        onChange={e => updateLine(idx, 'unit_price', e.target.value)}
                        className="border border-gray-200 rounded-lg pl-6 pr-2 py-1.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
                      />
                    </div>
                  </>
                )}

                <button onClick={() => removeLine(idx)} className="text-gray-300 hover:text-red-500 pt-2">
                  <Trash2 size={14} />
                </button>

                {/* Line total */}
                {line.item_type !== 'heading' && (
                  <div className="col-start-5 col-span-1 text-right text-xs text-gray-400 pr-8 -mt-1">
                    = {fmt((parseFloat(line.quantity) || 0) * (parseFloat(line.unit_price) || 0))}
                  </div>
                )}
              </div>
            ))}

            {/* Add controls */}
            <div className="px-4 py-3 flex items-center gap-2 relative">
              <button onClick={addBlankLine}
                className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium px-3 py-1.5 rounded-lg hover:bg-blue-50">
                <Plus size={14} /> Add Line
              </button>
              <button onClick={addHeading}
                className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-700 font-medium px-3 py-1.5 rounded-lg hover:bg-gray-100">
                <Type size={14} /> Add Heading
              </button>
              <div className="relative">
                <button
                  onClick={() => setShowPicker(p => !p)}
                  className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-700 font-medium px-3 py-1.5 rounded-lg hover:bg-gray-100">
                  <Package size={14} /> From Library <ChevronDown size={12} />
                </button>
                {showPicker && (
                  <ItemPicker
                    items={items}
                    categories={categories}
                    onAdd={item => { addFromLibrary(item); }}
                    onClose={() => setShowPicker(false)}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Notes & Terms */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <label className="block text-sm font-semibold text-gray-800 mb-2">Notes</label>
              <textarea
                value={form.notes}
                onChange={e => setField('notes', e.target.value)}
                rows={4}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="Visible to client on the quotation..."
              />
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <label className="block text-sm font-semibold text-gray-800 mb-2">Terms & Conditions</label>
              <textarea
                value={form.terms}
                onChange={e => setField('terms', e.target.value)}
                rows={4}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="Payment terms, warranty info..."
              />
            </div>
          </div>
        </div>

        {/* Right: totals panel */}
        <div className="w-72 shrink-0 border-l bg-white overflow-y-auto p-6 space-y-4">
          <h3 className="font-semibold text-gray-800">Summary</h3>

          <div className="space-y-1 text-sm">
            <div className="flex justify-between py-1.5">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-medium">{fmt(subtotal)}</span>
            </div>

            {/* Discount */}
            <div className="border-t pt-2 space-y-2">
              <p className="text-xs font-bold text-gray-400 uppercase">Discount</p>
              <div className="flex gap-2">
                <select
                  value={form.discount_type}
                  onChange={e => setField('discount_type', e.target.value)}
                  className="flex-1 text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400"
                >
                  <option value="percent">%</option>
                  <option value="fixed">Fixed $</option>
                </select>
                <input
                  type="number" min="0"
                  value={form.discount_value}
                  onChange={e => setField('discount_value', e.target.value)}
                  className="w-20 text-xs border border-gray-200 rounded px-2 py-1 text-right focus:outline-none focus:ring-1 focus:ring-blue-400"
                />
              </div>
              {discAmt > 0 && (
                <div className="flex justify-between text-red-600 text-xs">
                  <span>Discount applied</span>
                  <span>-{fmt(discAmt)}</span>
                </div>
              )}
            </div>

            {/* Tax */}
            <div className="border-t pt-2 space-y-2">
              <p className="text-xs font-bold text-gray-400 uppercase">GST / Tax Rate</p>
              <div className="flex items-center gap-2">
                <input
                  type="number" min="0" max="100"
                  value={form.tax_rate}
                  onChange={e => setField('tax_rate', e.target.value)}
                  className="w-16 text-xs border border-gray-200 rounded px-2 py-1 text-right focus:outline-none focus:ring-1 focus:ring-blue-400"
                />
                <span className="text-xs text-gray-500">%</span>
                <span className="ml-auto text-xs font-medium">{fmt(taxAmount)}</span>
              </div>
            </div>

            <div className="border-t pt-3 flex justify-between">
              <span className="font-bold text-gray-900">TOTAL</span>
              <span className="font-bold text-xl text-blue-700">{fmt(total)}</span>
            </div>
          </div>

          {/* Breakdown of lines */}
          <div className="border-t pt-4">
            <p className="text-xs font-bold text-gray-400 uppercase mb-2">Line Breakdown</p>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {form.lines.filter(l => l.item_type !== 'heading').map((l, i) => {
                const lineTotal = (parseFloat(l.quantity) || 0) * (parseFloat(l.unit_price) || 0);
                if (lineTotal === 0 && !l.description) return null;
                return (
                  <div key={i} className="flex justify-between text-xs">
                    <span className="text-gray-600 truncate flex-1 mr-2">
                      {l.description || `Line ${i + 1}`}
                    </span>
                    <span className="font-medium text-gray-800 shrink-0">{fmt(lineTotal)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
