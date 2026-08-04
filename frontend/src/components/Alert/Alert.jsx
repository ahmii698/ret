// src/components/Alert/Alert.jsx
// ✅ Backend response shape (Laravel paginate()):
// GET {API_URL}/alerts -> { success, message, data: { data: [ {...alerts} ], current_page, total, ... } }
// DELETE {API_URL}/alerts/:id -> { success, message }
// NOTE: koi "resolve" route backend mein nahi hai (api.php mein sirf index/counts/destroy hain),
// is liye resolve feature hata diya gaya hai.

import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertCircle, Shield, CreditCard, Users, DollarSign, RefreshCw,
  Trash2, Search, Filter, X, Clock, Building, CheckCircle
} from 'lucide-react';
import './Alert.css';
import { API_URL } from '../../../config';

const TYPE_META = {
  cnic:       { label: 'CNIC',       icon: CreditCard, color: '#dc2626', bg: '#fee2e2' },
  limit:      { label: 'LIMIT',      icon: DollarSign,  color: '#d97706', bg: '#fef3c7' },
  account:    { label: 'ACCOUNT',    icon: Shield,       color: '#2563eb', bg: '#dbeafe' },
  guarantor:  { label: 'GUARANTOR',  icon: Users,        color: '#7c3aed', bg: '#ede9fe' },
};

const Alert = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [actioningId, setActioningId] = useState(null);
  const [toast, setToast] = useState(null);
  const [totalCount, setTotalCount] = useState(0);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/alerts`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to load alerts');

      // ✅ FIX: Laravel paginate() response ka asal array json.data.data mein hota hai,
      // json.data khud ek object (paginator) hai, array nahi.
      const list = Array.isArray(json.data?.data)
        ? json.data.data
        : (Array.isArray(json.data) ? json.data : []);

      setAlerts(list);
      setTotalCount(json.data?.total ?? list.length);
    } catch (err) {
      console.error('Alerts fetch error:', err);
      setError(err.message || 'Network error while loading alerts');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const handleDelete = async (id) => {
    if (!window.confirm('Is alert ko delete karna hai?')) return;
    setActioningId(id);
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/alerts/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Failed to delete alert');

      setAlerts(prev => prev.filter(a => a.id !== id));
      setTotalCount(prev => Math.max(0, prev - 1));
      showToast('🗑️ Alert delete ho gayi.', 'success');
    } catch (err) {
      console.error('Delete error:', err);
      showToast(`❌ ${err.message}`, 'error');
    }
    setActioningId(null);
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleString('en-PK', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  const filteredAlerts = alerts.filter(a => {
    if (filterType !== 'all' && a.type !== filterType) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase();
      const haystack = `${a.message || ''} ${a.customer_name || ''} ${a.customer_cnic || ''} ${a.case_no || ''}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });

  const counts = alerts.reduce((acc, a) => {
    acc[a.type] = (acc[a.type] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="alert-page-container">
      {toast && (
        <div className={`alert-toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)}><X size={16} /></button>
        </div>
      )}

      <div className="alert-page-header">
        <div className="alert-header-title">
          <AlertCircle size={24} />
          <h2>Alerts</h2>
          {totalCount > 0 && (
            <span className="alert-total-badge">{totalCount} total</span>
          )}
        </div>
        <button className="alert-refresh-btn" onClick={fetchAlerts} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="alert-filter-bar">
        <div className="alert-search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by name, CNIC, case no..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="alert-type-chips">
          <button
            className={`alert-chip ${filterType === 'all' ? 'active' : ''}`}
            onClick={() => setFilterType('all')}
          >
            <Filter size={13} /> All
          </button>
          {Object.entries(TYPE_META).map(([key, meta]) => {
            const Icon = meta.icon;
            return (
              <button
                key={key}
                className={`alert-chip ${filterType === key ? 'active' : ''}`}
                style={filterType === key ? { background: meta.bg, color: meta.color, borderColor: meta.color } : {}}
                onClick={() => setFilterType(key)}
              >
                <Icon size={13} /> {meta.label}
                {counts[key] ? <span className="chip-count">{counts[key]}</span> : null}
              </button>
            );
          })}
        </div>
      </div>

      {loading && (
        <div className="alert-state-box">
          <RefreshCw size={28} className="spin" />
          <p>Loading alerts...</p>
        </div>
      )}

      {!loading && error && (
        <div className="alert-state-box error">
          <AlertCircle size={28} />
          <p>{error}</p>
          <button className="alert-retry-btn" onClick={fetchAlerts}>Try Again</button>
        </div>
      )}

      {!loading && !error && filteredAlerts.length === 0 && (
        <div className="alert-state-box empty">
          <CheckCircle size={28} />
          <p>Koi alert nahi mili — sab clear hai 🎉</p>
        </div>
      )}

      {!loading && !error && filteredAlerts.length > 0 && (
        <div className="alert-list">
          {filteredAlerts.map((a) => {
            const meta = TYPE_META[a.type] || { label: a.type?.toUpperCase() || 'ALERT', icon: AlertCircle, color: '#6b7280', bg: '#f3f4f6' };
            const Icon = meta.icon;
            return (
              <div key={a.id} className="alert-card">
                <div className="alert-card-icon" style={{ background: meta.bg, color: meta.color }}>
                  <Icon size={20} />
                </div>
                <div className="alert-card-body">
                  <div className="alert-card-top">
                    <span className="alert-type-tag" style={{ background: meta.bg, color: meta.color }}>
                      {meta.label}
                    </span>
                    <span className="alert-card-time"><Clock size={12} /> {formatDate(a.created_at)}</span>
                  </div>
                  <p className="alert-card-message">{a.message}</p>
                  <div className="alert-card-meta">
                    {a.customer_name && <span><strong>Customer:</strong> {a.customer_name}</span>}
                    {a.customer_cnic && <span><strong>CNIC:</strong> {a.customer_cnic}</span>}
                    {a.case_no && <span><strong>Case:</strong> {a.case_no}</span>}
                    {a.branch_id && <span><Building size={12} /> Branch {a.branch_id}</span>}
                  </div>
                </div>
                <div className="alert-card-actions">
                  <button
                    className="alert-btn-delete"
                    onClick={() => handleDelete(a.id)}
                    disabled={actioningId === a.id}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Alert;