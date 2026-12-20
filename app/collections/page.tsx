'use client'

import { useState, useCallback, useRef } from 'react'
import DashboardLayout from '../dashboard-layout'
import { useCollections } from '../../lib/hooks/useCollections'
import { useParties } from '../../lib/hooks/useParties'
import { useServerInfiniteScroll } from '../../lib/hooks/useInfiniteScroll'
import { supabase } from '../../lib/supabaseClient'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { EmptyState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'
import { TableSkeleton } from '../../components/ui/TableSkeleton'
import { ConfirmModal } from '../../components/ui/ConfirmModal'
import { useToast } from '../../lib/hooks/useToast'
import { BANKS, DEFAULT_BANK } from '../../lib/banks'
import { formatAccountNo, matchesParty, normalizeAccountNo } from '../../lib/accounts'

const COLLECTORS = ['Kalpesh', 'Sanjay', 'Supan', 'Vipul']

export default function CollectionsPage() {
  const { updateEntry, deleteEntry } = useCollections()
  const { parties } = useParties()

  const { addToast } = useToast()
  const [filterDate, setFilterDate] = useState('')
  const [filterAccount, setFilterAccount] = useState('')
  const [filterBank, setFilterBank] = useState('')
  const filterDateRef = useRef('')
  const filterAccountRef = useRef('')
  const filterBankRef = useRef('')
  const [editEntry, setEditEntry] = useState<{ id: number; date: string; amount: string; collector: string; bank: string } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)

  const fetcher = useCallback(async (offset: number, limit: number) => {
    let query = supabase.from('cash_collections').select('*', { count: 'exact' })
      .order('date', { ascending: false }).order('id', { ascending: false })
    if (filterDateRef.current) query = query.eq('date', filterDateRef.current)
    if (filterAccountRef.current) query = query.eq('account_no', normalizeAccountNo(filterAccountRef.current))
    if (filterBankRef.current) query = query.eq('bank', filterBankRef.current)
    const { data, error, count } = await query.range(offset, offset + limit - 1)
    if (error) return { data: [], total: 0 }
    return { data: data || [], total: count }
  }, [])

  const { items: entries, isLoading, hasMore, sentinelRef, reload } = useServerInfiniteScroll(fetcher, [])

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault()
    filterDateRef.current = filterDate
    filterAccountRef.current = filterAccount
    filterBankRef.current = filterBank
    reload()
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editEntry) return
    await updateEntry(editEntry.id, {
      date: editEntry.date,
      amount: parseFloat(editEntry.amount),
      collector: editEntry.collector,
      bank: editEntry.bank,
    })
    setEditEntry(null)
    reload()
  }

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB')

  if (isLoading) return <DashboardLayout><Spinner /></DashboardLayout>

  return (
    <DashboardLayout>
      <div className="w-full space-y-5 animate-fade-in">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Collections</h1>
          <p className="text-sm text-gray-500 mt-1">View and manage all collection entries</p>
        </div>

        <Card padding="md">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 mb-4">
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
          </div>
          <form onSubmit={handleFilter} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="input-field" />
            <input type="text" value={filterAccount} onChange={e => setFilterAccount(e.target.value)} maxLength={3} className="input-field" placeholder="Account no..." />
            <select value={filterBank} onChange={e => setFilterBank(e.target.value)} className="input-field" aria-label="Filter by bank">
              <option value="">All Banks</option>
              {BANKS.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
            <div className="flex gap-2">
              <Button type="submit" variant="primary" className="flex-1">Apply</Button>
              <Button type="button" variant="secondary" className="flex-1" onClick={() => { setFilterDate(''); setFilterAccount(''); setFilterBank(''); filterDateRef.current = ''; filterAccountRef.current = ''; filterBankRef.current = ''; reload() }}>Clear</Button>
            </div>
          </form>
        </Card>

        <Card padding="md">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 mb-4">
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <h2 className="text-lg font-semibold text-gray-900">All Collections</h2>
            <span className="badge badge-primary">{entries.length} total</span>
          </div>

          {entries.length === 0 ? (
            <EmptyState title="No collections found" message="Try adjusting your filters or add a new collection." />
          ) : (
            <div className="overflow-x-auto -mx-4 md:-mx-0">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Date</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Party</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Account</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Bank</th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Amount</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Collector</th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {entries.map(entry => {
                    const party = parties.find(p => matchesParty(entry.account_no, entry.bank, p))
                    const entryBank = entry.bank || party?.bank || DEFAULT_BANK
                    return (
                      <tr key={entry.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-4 py-3 text-sm text-gray-600">{formatDate(entry.date)}</td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{party?.name || 'Unknown'}</td>
                        <td className="px-4 py-3 text-sm font-mono text-gray-500">{formatAccountNo(entry.account_no, entryBank)}</td>
                        <td className="px-4 py-3 text-sm text-gray-600"><span className="badge badge-primary">{entry.bank || party?.bank || DEFAULT_BANK}</span></td>
                        <td className="px-4 py-3 text-sm font-semibold text-green-600 text-right">Rs. {entry.amount.toFixed(2)}</td>
                        <td className="px-4 py-3"><span className="badge badge-primary">{entry.collector}</span></td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button onClick={() => setEditEntry({ id: entry.id!, date: entry.date, amount: entry.amount.toString(), collector: entry.collector, bank: entry.bank || party?.bank || DEFAULT_BANK })}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="Edit">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button onClick={() => setConfirmDelete(entry.id!)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Delete">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {hasMore && (
                <div ref={sentinelRef} className="py-2">
                  <TableSkeleton rows={2} columns={7} />
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      <Modal open={!!editEntry} onClose={() => setEditEntry(null)} title="Edit Collection">
        {editEntry && (
          <form onSubmit={handleEdit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Date</label>
              <input type="date" value={editEntry.date} onChange={e => setEditEntry({ ...editEntry, date: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Amount</label>
              <input type="number" step="0.01" value={editEntry.amount} onChange={e => setEditEntry({ ...editEntry, amount: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Collector</label>
              <select value={editEntry.collector} onChange={e => setEditEntry({ ...editEntry, collector: e.target.value })} className="input-field">
                {COLLECTORS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Bank</label>
              <select value={editEntry.bank} onChange={e => setEditEntry({ ...editEntry, bank: e.target.value })} className="input-field" required>
                {BANKS.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditEntry(null)}>Cancel</Button>
              <Button type="submit">Update</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={confirmDelete !== null}
        title="Delete Entry"
        message="Are you sure you want to delete this collection entry? This action cannot be undone."
        onConfirm={async () => {
          if (confirmDelete === null) return
          await deleteEntry(confirmDelete)
          addToast('Entry deleted', 'success')
          setConfirmDelete(null)
          reload()
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </DashboardLayout>
  )
}
