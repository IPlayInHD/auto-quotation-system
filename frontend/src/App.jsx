import { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { FileText, Users, Package, Settings, LayoutDashboard } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Quotes from './pages/Quotes';
import QuoteEditor from './pages/QuoteEditor';
import Clients from './pages/Clients';
import ItemLibrary from './pages/ItemLibrary';
import CompanySettings from './pages/CompanySettings';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'quotes', label: 'Quotes', icon: FileText },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'items', label: 'Item Library', icon: Package },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [editingQuoteId, setEditingQuoteId] = useState(null);

  function openQuote(id) {
    setEditingQuoteId(id);
    setPage('quote-editor');
  }

  function newQuote() {
    setEditingQuoteId(null);
    setPage('quote-editor');
  }

  function closeEditor() {
    setEditingQuoteId(null);
    setPage('quotes');
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Toaster position="top-right" />

      {/* Sidebar */}
      <aside className="w-56 bg-gray-900 flex flex-col shrink-0">
        <div className="p-5 border-b border-gray-700">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
              <FileText size={16} className="text-white" />
            </div>
            <div>
              <p className="text-white font-bold text-sm leading-none">QuoteBuilder</p>
              <p className="text-gray-400 text-xs mt-0.5">Contracting Pro</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => { setPage(id); setEditingQuoteId(null); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors
                ${page === id || (page === 'quote-editor' && id === 'quotes')
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-700">
          <p className="text-gray-500 text-xs">v1.0</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {page === 'dashboard' && <Dashboard onNewQuote={newQuote} onOpenQuote={openQuote} />}
        {page === 'quotes' && <Quotes onNewQuote={newQuote} onOpenQuote={openQuote} />}
        {page === 'quote-editor' && (
          <QuoteEditor quoteId={editingQuoteId} onClose={closeEditor} />
        )}
        {page === 'clients' && <Clients />}
        {page === 'items' && <ItemLibrary />}
        {page === 'settings' && <CompanySettings />}
      </main>
    </div>
  );
}
