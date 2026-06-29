import { useEffect, useState } from 'react';
import { api } from '../api';
import { FileText, DollarSign, Clock, CheckCircle, Plus, TrendingUp } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';

function fmt(n) {
  return `$${Number(n || 0).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function Dashboard({ onNewQuote, onOpenQuote }) {
  const [quotes, setQuotes] = useState([]);
  const [company, setCompany] = useState(null);

  useEffect(() => {
    api.getQuotes().then(setQuotes);
    api.getCompany().then(setCompany);
  }, []);

  const total = quotes.reduce((s, q) => s + (q.total || 0), 0);
  const accepted = quotes.filter(q => q.status === 'accepted');
  const draft = quotes.filter(q => q.status === 'draft');
  const sent = quotes.filter(q => q.status === 'sent');
  const recent = quotes.slice(0, 6);

  const stats = [
    { label: 'Total Quoted', value: fmt(total), icon: DollarSign, color: 'bg-blue-500' },
    { label: 'Accepted Value', value: fmt(accepted.reduce((s, q) => s + q.total, 0)), icon: CheckCircle, color: 'bg-green-500' },
    { label: 'Drafts', value: draft.length, icon: FileText, color: 'bg-gray-500' },
    { label: 'Awaiting Response', value: sent.length, icon: Clock, color: 'bg-yellow-500' },
  ];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {company ? `Welcome back — ${company.name}` : 'Dashboard'}
          </h1>
          <p className="text-gray-500 mt-1">Here's your quotation overview</p>
        </div>
        <button
          onClick={onNewQuote}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm"
        >
          <Plus size={16} /> New Quote
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-gray-500">{label}</p>
              <div className={`w-9 h-9 ${color} rounded-lg flex items-center justify-center`}>
                <Icon size={16} className="text-white" />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
          </div>
        ))}
      </div>

      {/* Recent Quotes */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <TrendingUp size={16} /> Recent Quotes
          </h2>
        </div>
        {recent.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <FileText size={40} className="mx-auto mb-3 opacity-40" />
            <p className="font-medium">No quotes yet</p>
            <p className="text-sm mt-1">Create your first quote to get started</p>
            <button onClick={onNewQuote} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
              Create Quote
            </button>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="text-xs text-gray-500 uppercase bg-gray-50 border-b">
                <th className="px-6 py-3 text-left">Quote #</th>
                <th className="px-6 py-3 text-left">Title</th>
                <th className="px-6 py-3 text-left">Client</th>
                <th className="px-6 py-3 text-left">Status</th>
                <th className="px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recent.map(q => (
                <tr
                  key={q.id}
                  onClick={() => onOpenQuote(q.id)}
                  className="hover:bg-gray-50 cursor-pointer"
                >
                  <td className="px-6 py-3 text-sm font-mono text-blue-600">{q.quote_number}</td>
                  <td className="px-6 py-3 text-sm font-medium text-gray-900">{q.title}</td>
                  <td className="px-6 py-3 text-sm text-gray-600">{q.client_name || '—'}</td>
                  <td className="px-6 py-3"><StatusBadge status={q.status} /></td>
                  <td className="px-6 py-3 text-sm font-semibold text-gray-900 text-right">{fmt(q.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
