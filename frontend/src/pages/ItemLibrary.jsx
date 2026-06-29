import { useEffect, useState } from 'react';
import { api } from '../api';
import { Plus, Pencil, Trash2, Package, Tag } from 'lucide-react';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';

const EMPTY_ITEM = { category_id: '', name: '', description: '', unit: 'each', unit_price: '' };
const EMPTY_CAT = { name: '', color: '#3B82F6' };

function fmt(n) {
  return `$${Number(n || 0).toFixed(2)}`;
}

const COLORS = ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#06B6D4','#6B7280'];

export default function ItemLibrary() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [catFilter, setCatFilter] = useState('all');
  const [modal, setModal] = useState(null);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM);
  const [catForm, setCatForm] = useState(EMPTY_CAT);
  const [editId, setEditId] = useState(null);

  const load = () => Promise.all([api.getItems(), api.getCategories()]).then(([i, c]) => { setItems(i); setCategories(c); });
  useEffect(() => { load(); }, []);

  const filtered = catFilter === 'all' ? items : items.filter(i => i.category_id == catFilter);

  // Item CRUD
  function openNewItem() { setItemForm({ ...EMPTY_ITEM, category_id: catFilter !== 'all' ? catFilter : '' }); setEditId(null); setModal('item'); }
  function openEditItem(item) { setItemForm({ ...item }); setEditId(item.id); setModal('item'); }

  async function submitItem(e) {
    e.preventDefault();
    if (!itemForm.name.trim()) { toast.error('Name is required'); return; }
    if (editId) {
      await api.updateItem(editId, itemForm);
      toast.success('Item updated');
    } else {
      await api.createItem(itemForm);
      toast.success('Item added');
    }
    setModal(null);
    load();
  }

  async function removeItem(id) {
    if (!confirm('Delete this item?')) return;
    await api.deleteItem(id);
    toast.success('Deleted');
    load();
  }

  // Category CRUD
  function openNewCat() { setCatForm(EMPTY_CAT); setEditId(null); setModal('cat'); }
  function openEditCat(cat) { setCatForm({ ...cat }); setEditId(cat.id); setModal('cat'); }

  async function submitCat(e) {
    e.preventDefault();
    if (!catForm.name.trim()) { toast.error('Name is required'); return; }
    if (editId) {
      await api.updateCategory(editId, catForm);
      toast.success('Category updated');
    } else {
      await api.createCategory(catForm);
      toast.success('Category added');
    }
    setModal(null);
    load();
  }

  async function removeCat(id) {
    if (!confirm('Delete this category? Items will be uncategorised.')) return;
    await api.deleteCategory(id);
    toast.success('Deleted');
    load();
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Item Library</h1>
        <div className="flex gap-2">
          <button onClick={openNewCat}
            className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium text-sm">
            <Tag size={15} /> Add Category
          </button>
          <button onClick={openNewItem}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm">
            <Plus size={16} /> Add Item
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Category sidebar */}
        <div className="w-48 shrink-0 space-y-1">
          <button
            onClick={() => setCatFilter('all')}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm ${catFilter === 'all' ? 'bg-blue-100 text-blue-700 font-medium' : 'text-gray-600 hover:bg-gray-100'}`}>
            All Items ({items.length})
          </button>
          {categories.map(cat => (
            <div key={cat.id} className="group flex items-center gap-1">
              <button
                onClick={() => setCatFilter(cat.id)}
                className={`flex-1 flex items-center gap-2 text-left px-3 py-2 rounded-lg text-sm
                  ${catFilter == cat.id ? 'bg-blue-100 text-blue-700 font-medium' : 'text-gray-600 hover:bg-gray-100'}`}>
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                {cat.name} ({items.filter(i => i.category_id == cat.id).length})
              </button>
              <div className="hidden group-hover:flex gap-0.5">
                <button onClick={() => openEditCat(cat)} className="p-1 text-gray-400 hover:text-blue-600"><Pencil size={12} /></button>
                <button onClick={() => removeCat(cat.id)} className="p-1 text-gray-400 hover:text-red-600"><Trash2 size={12} /></button>
              </div>
            </div>
          ))}
        </div>

        {/* Items table */}
        <div className="flex-1 bg-white rounded-xl border border-gray-200 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-gray-400">
              <Package size={40} className="mx-auto mb-3 opacity-40" />
              <p className="font-medium">No items in this category</p>
              <button onClick={openNewItem} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
                Add Item
              </button>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="text-xs text-gray-500 uppercase bg-gray-50 border-b">
                  <th className="px-6 py-3 text-left">Name</th>
                  <th className="px-6 py-3 text-left">Category</th>
                  <th className="px-6 py-3 text-left">Description</th>
                  <th className="px-6 py-3 text-center">Unit</th>
                  <th className="px-6 py-3 text-right">Unit Price</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(item => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm font-medium text-gray-900">{item.name}</td>
                    <td className="px-6 py-3">
                      {item.category_name ? (
                        <span className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.category_color }} />
                          {item.category_name}
                        </span>
                      ) : <span className="text-gray-400 text-sm">—</span>}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-500 max-w-xs truncate">{item.description || '—'}</td>
                    <td className="px-6 py-3 text-sm text-gray-600 text-center">{item.unit}</td>
                    <td className="px-6 py-3 text-sm font-semibold text-gray-900 text-right">{fmt(item.unit_price)}</td>
                    <td className="px-6 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEditItem(item)} className="p-1.5 text-gray-400 hover:text-blue-600 rounded"><Pencil size={14} /></button>
                        <button onClick={() => removeItem(item.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Item Modal */}
      {modal === 'item' && (
        <Modal title={editId ? 'Edit Item' : 'Add Item'} onClose={() => setModal(null)}>
          <form onSubmit={submitItem} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Category</label>
              <select value={itemForm.category_id} onChange={e => setItemForm(f => ({ ...f, category_id: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">No category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Item Name *</label>
              <input value={itemForm.name} onChange={e => setItemForm(f => ({ ...f, name: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g. Concrete Formwork" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
              <textarea value={itemForm.description} onChange={e => setItemForm(f => ({ ...f, description: e.target.value }))}
                rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Unit</label>
                <input value={itemForm.unit} onChange={e => setItemForm(f => ({ ...f, unit: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="each, hr, m², etc." />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Unit Price ($)</label>
                <input type="number" min="0" step="0.01" value={itemForm.unit_price}
                  onChange={e => setItemForm(f => ({ ...f, unit_price: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">Save</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Category Modal */}
      {modal === 'cat' && (
        <Modal title={editId ? 'Edit Category' : 'Add Category'} onClose={() => setModal(null)}>
          <form onSubmit={submitCat} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Category Name *</label>
              <input value={catForm.name} onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g. Labour, Materials..." />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-2">Color</label>
              <div className="flex gap-2 flex-wrap">
                {COLORS.map(c => (
                  <button key={c} type="button" onClick={() => setCatForm(f => ({ ...f, color: c }))}
                    className={`w-7 h-7 rounded-full transition-transform ${catForm.color === c ? 'scale-125 ring-2 ring-offset-1 ring-gray-400' : ''}`}
                    style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
