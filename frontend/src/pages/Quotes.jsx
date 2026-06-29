import { useEffect, useState } from 'react';
import { api } from '../api';
import { Plus, Search, Copy, Trash2, Download, Edit } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import toast from 'react-hot-toast';

function fmt(n) {
  return `$${Number(n || 0).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-AU');
}

export default function Quotes({ onNewQuote, onOpenQuote }) {
  const [quotes, setQuotes] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const load = () => api.getQuotes().then(setQuotes);
  useEffect(() => { load(); }, []);

  const filtered = quotes.filter(q => {
    const matchSearch = !search ||
      q.title?.toLowerCase().includes(search.toLowerCase()) ||
      q.quote_number?.toLowerCase().includes(search.toLowerCase()) ||
      q.client_name?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || q.status === statusFilter;
    return matchSearch && matchStatus;
  });

  async function duplicate(e, id) {
    e.stopPropagation();
    await api.duplicateQuote(id);
    toast.success('Quote duplicated');
    load();
  }

  async function remove(e, id) {
    e.stopPropagation();
    if (!confirm('Delete this quote?')) return;
    await api.deleteQuote(id);
    toast.success('Deleted');
    load();
  }

  function downloadPDF(e, id) {
    e.stopPropagation();
    window.open(api.pdfUrl(id), '_blank');
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Quotes</h1>
        <button
          onClick={onNewQuote}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm"
        >
          <Plus size={16} /> New Quote
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search quotes..."
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Status</option>
          <option value="draft">Draft</option>
          <option value="sent">Sent</option>
          <option value="accepted">Accepted</option>
          <option value="declined">Declined</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="text-xs text-gray-500 uppercase bg-gray-50 border-b">
              <th className="px-6 py-3 text-left">Quote #</th>
              <th className="px-6 py-3 text-left">Title</th>
              <th className="px-6 py-3 text-left">Client</th>
              <th className="px-6 py-3 text-left">Issue Date</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-right">Total</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-gray-400 text-sm">
                  No quotes found
                </td>
              </tr>
            )}
            {filtered.map(q => (
              <tr key={q.id} onClick={() => onOpenQuote(q.id)} className="hover:bg-gray-50 cursor-pointer">
                <td className="px-6 py-3 text-sm font-mono text-blue-600">{q.quote_number}</td>
                <td className="px-6 py-3 text-sm font-medium text-gray-900">{q.title}</td>
                <td className="px-6 py-3 text-sm text-gray-600">{q.client_name || '—'}</td>
                <td className="px-6 py-3 text-sm text-gray-600">{fmtDate(q.issue_date)}</td>
                <td className="px-6 py-3"><StatusBadge status={q.status} /></td>
                <td className="px-6 py-3 text-sm font-semibold text-gray-900 text-right">{fmt(q.total)}</td>
                <td className="px-6 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={e => onOpenQuote(q.id)} className="p-1.5 text-gray-400 hover:text-blue-600 rounded" title="Edit">
                      <Edit size={14} />
                    </button>
                    <button onClick={e => downloadPDF(e, q.id)} className="p-1.5 text-gray-400 hover:text-green-600 rounded" title="Download PDF">
                      <Download size={14} />
                    </button>
                    <button onClick={e => duplicate(e, q.id)} className="p-1.5 text-gray-400 hover:text-yellow-600 rounded" title="Duplicate">
                      <Copy size={14} />
                    </button>
                    <button onClick={e => remove(e, q.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
