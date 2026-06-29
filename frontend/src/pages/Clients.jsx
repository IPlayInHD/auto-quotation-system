import { useEffect, useState } from 'react';
import { api } from '../api';
import { Plus, Pencil, Trash2, Users } from 'lucide-react';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';

const EMPTY = { name: '', company: '', email: '', phone: '', address: '' };

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [modal, setModal] = useState(null); // null | 'new' | 'edit'
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  const load = () => api.getClients().then(setClients);
  useEffect(() => { load(); }, []);

  function openNew() { setForm(EMPTY); setEditId(null); setModal('form'); }
  function openEdit(c) { setForm({ ...c }); setEditId(c.id); setModal('form'); }

  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    if (editId) {
      await api.updateClient(editId, form);
      toast.success('Client updated');
    } else {
      await api.createClient(form);
      toast.success('Client added');
    }
    setModal(null);
    load();
  }

  async function remove(id) {
    if (!confirm('Delete this client?')) return;
    await api.deleteClient(id);
    toast.success('Deleted');
    load();
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
        <button onClick={openNew}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm">
          <Plus size={16} /> Add Client
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        {clients.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <Users size={40} className="mx-auto mb-3 opacity-40" />
            <p className="font-medium">No clients yet</p>
            <button onClick={openNew} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
              Add First Client
            </button>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="text-xs text-gray-500 uppercase bg-gray-50 border-b">
                <th className="px-6 py-3 text-left">Name</th>
                <th className="px-6 py-3 text-left">Company</th>
                <th className="px-6 py-3 text-left">Email</th>
                <th className="px-6 py-3 text-left">Phone</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {clients.map(c => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 text-sm font-medium text-gray-900">{c.name}</td>
                  <td className="px-6 py-3 text-sm text-gray-600">{c.company || '—'}</td>
                  <td className="px-6 py-3 text-sm text-gray-600">{c.email || '—'}</td>
                  <td className="px-6 py-3 text-sm text-gray-600">{c.phone || '—'}</td>
                  <td className="px-6 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(c)} className="p-1.5 text-gray-400 hover:text-blue-600 rounded"><Pencil size={14} /></button>
                      <button onClick={() => remove(c.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal === 'form' && (
        <Modal title={editId ? 'Edit Client' : 'Add Client'} onClose={() => setModal(null)}>
          <form onSubmit={submit} className="space-y-3">
            {[
              ['name', 'Full Name *'],
              ['company', 'Company'],
              ['email', 'Email'],
              ['phone', 'Phone'],
              ['address', 'Address'],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                <input
                  value={form[key]}
                  onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ))}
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
