import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeft, Check, X, AlertTriangle, AlertCircle, Save, Calendar, Tag, CreditCard, Building2, BrainCircuit } from 'lucide-react';
import supabase from '../lib/supabase';

const ExpenseDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [expense, setExpense] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [actionError, setActionError] = useState(null);

    // Editable fields copy
    const [formData, setFormData] = useState({});

    useEffect(() => {
        const fetchExpense = async () => {
            try {
                const { data, error } = await supabase
                    .from('expenses')
                    .select('*')
                    .eq('id', id)
                    .single();

                if (error) throw error;
                setExpense(data);
                setFormData({
                    merchant: data.merchant || '',
                    amount: data.amount || 0,
                    expense_date: data.expense_date || '',
                    category: data.category || '',
                    currency: data.currency || 'USD'
                });
            } catch (err) {
                console.error('Error fetching details:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchExpense();
    }, [id]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'amount' ? parseFloat(value) || 0 : value
        }));
    };

    const handleSave = async () => {
        setSaving(true);
        setActionError(null);
        try {
            const { error } = await supabase
                .from('expenses')
                .update(formData)
                .eq('id', id);

            if (error) throw error;

            // Update local state
            setExpense(prev => ({ ...prev, ...formData }));
        } catch (err) {
            setActionError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleAction = async (status) => {
        setSaving(true);
        setActionError(null);
        try {
            // First save any edits
            const hasChanges = Object.keys(formData).some(key => formData[key] !== expense[key]);

            if (hasChanges) {
                await supabase
                    .from('expenses')
                    .update(formData)
                    .eq('id', id);
            }

            // Update status
            const { error: statusError } = await supabase
                .from('expenses')
                .update({ status })
                .eq('id', id);

            if (statusError) throw statusError;

            // If approved, optionally trigger PEAK sync
            if (status === 'approved') {
                try {
                    // This would typically be a backend call
                    // const response = await fetch(`${API_URL}/api/peak/push/${id}`, { method: 'POST' });
                    console.log(`Pushing expense ${id} to PEAK`);
                } catch (syncErr) {
                    console.error('Failed to sync to PEAK:', syncErr);
                    // Don't throw here, just log. The status is saved.
                }
            }

            navigate('/expenses');
        } catch (err) {
            setActionError(err.message);
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (!expense) {
        return (
            <div className="flex flex-col h-full items-center justify-center space-y-4">
                <AlertCircle size={48} className="text-slate-300" />
                <h2 className="text-xl font-medium text-slate-700">Expense not found</h2>
                <Link to="/expenses" className="text-indigo-600 hover:text-indigo-800 font-medium">
                    Return to Dashboard
                </Link>
            </div>
        );
    }

    const hasLowConfidence = expense.ai_confidence_score < 0.8;
    const isPending = expense.status === 'pending';

    return (
        <div className="max-w-7xl mx-auto pb-12 animate-in fade-in duration-300">
            <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <Link to="/expenses" className="p-2 -ml-2 text-slate-400 hover:bg-slate-200 hover:text-slate-700 rounded-full transition-colors">
                        <ArrowLeft size={20} />
                    </Link>
                    <div>
                        <div className="flex items-center space-x-3">
                            <h1 className="text-2xl font-bold text-slate-900">Review Expense</h1>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${expense.status === 'approved' ? 'bg-green-100 text-green-800' :
                                    expense.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                        'bg-amber-100 text-amber-800'
                                }`}>
                                {expense.status.toUpperCase()}
                            </span>
                        </div>
                        <p className="text-slate-500 text-sm mt-1">Submitted by <span className="font-medium text-slate-700">{expense.employee_name}</span> (ID: {expense.lark_submission_id})</p>
                    </div>
                </div>

                {isPending && (
                    <div className="flex space-x-3">
                        <button
                            onClick={() => handleAction('rejected')}
                            disabled={saving}
                            className="flex items-center space-x-2 px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors disabled:opacity-50"
                        >
                            <X size={18} />
                            <span className="font-medium">Reject</span>
                        </button>
                        <button
                            onClick={() => handleAction('approved')}
                            disabled={saving}
                            className="flex items-center space-x-2 px-5 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 shadow-sm transition-colors disabled:opacity-50"
                        >
                            {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" /> : <Check size={18} />}
                            <span className="font-medium">{saving ? 'Processing...' : 'Approve & Push to PEAK'}</span>
                        </button>
                    </div>
                )}
            </div>

            {actionError && (
                <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-3">
                    <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={20} />
                    <div>
                        <h3 className="text-red-800 font-medium text-sm">Action failed</h3>
                        <p className="text-red-600 text-sm mt-1">{actionError}</p>
                    </div>
                </div>
            )}

            {hasLowConfidence && isPending && (
                <div className="mb-6 bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start space-x-3">
                    <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={20} />
                    <div>
                        <h3 className="text-amber-800 font-medium text-sm">Low AI Confidence Score ({Math.round(expense.ai_confidence_score * 100)}%)</h3>
                        <p className="text-amber-700 text-sm mt-1">Please carefully review the extracted values against the original receipt before approving.</p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column: Data Form */}
                <div className="space-y-6">
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                            <div className="flex items-center space-x-2 text-indigo-600">
                                <BrainCircuit size={20} />
                                <h2 className="text-lg font-semibold text-slate-800">Extracted Data</h2>
                            </div>
                            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">Processed automatically</span>
                        </div>

                        <div className="space-y-5">
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center space-x-2">
                                        <Building2 size={16} className="text-slate-400" />
                                        <span>Merchant</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="merchant"
                                        value={formData.merchant}
                                        onChange={handleChange}
                                        disabled={!isPending}
                                        className="w-full border-slate-200 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2.5 border bg-white disabled:bg-slate-50 disabled:text-slate-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center space-x-2">
                                        <Tag size={16} className="text-slate-400" />
                                        <span>Category</span>
                                    </label>
                                    <select
                                        name="category"
                                        value={formData.category}
                                        onChange={handleChange}
                                        disabled={!isPending}
                                        className="w-full border-slate-200 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2.5 border bg-white disabled:bg-slate-50 disabled:text-slate-500"
                                    >
                                        <option value="">Select category...</option>
                                        <option value="Travel">Travel</option>
                                        <option value="Meals">Meals</option>
                                        <option value="Lodging">Lodging</option>
                                        <option value="Transport">Transport</option>
                                        <option value="Software">Software</option>
                                        <option value="Supplies">Supplies</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center space-x-2">
                                        <CreditCard size={16} className="text-slate-400" />
                                        <span>Total Amount</span>
                                    </label>
                                    <div className="relative rounded-md shadow-sm">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <span className="text-slate-500 sm:text-sm">{formData.currency === 'USD' ? '$' : formData.currency}</span>
                                        </div>
                                        <input
                                            type="number"
                                            name="amount"
                                            step="0.01"
                                            value={formData.amount}
                                            onChange={handleChange}
                                            disabled={!isPending}
                                            className="w-full pl-7 border-slate-200 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2.5 border bg-white disabled:bg-slate-50 disabled:text-slate-500"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center space-x-2">
                                        <Calendar size={16} className="text-slate-400" />
                                        <span>Expense Date</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="expense_date"
                                        value={formData.expense_date}
                                        onChange={handleChange}
                                        disabled={!isPending}
                                        className="w-full border-slate-200 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2.5 border bg-white disabled:bg-slate-50 disabled:text-slate-500"
                                    />
                                </div>
                            </div>
                        </div>

                        {isPending && JSON.stringify(formData) !== JSON.stringify({
                            merchant: expense.merchant || '',
                            amount: expense.amount || 0,
                            expense_date: expense.expense_date || '',
                            category: expense.category || '',
                            currency: expense.currency || 'USD'
                        }) && (
                                <div className="mt-8 flex justify-end border-t border-slate-100 pt-5">
                                    <button
                                        onClick={handleSave}
                                        disabled={saving}
                                        className="flex items-center space-x-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                                    >
                                        <Save size={16} />
                                        <span className="font-medium text-sm">Save Changes</span>
                                    </button>
                                </div>
                            )}
                    </div>

                    {/* Metadata Card */}
                    <div className="bg-slate-800 text-white rounded-xl shadow-sm border border-slate-700 p-6">
                        <h3 className="text-sm font-medium text-slate-300 mb-4 uppercase tracking-wider">System Metadata</h3>
                        <dl className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <dt className="text-slate-400 mb-1">Created At</dt>
                                <dd className="font-mono text-slate-200">{format(new Date(expense.created_at || new Date()), 'PP p')}</dd>
                            </div>
                            <div>
                                <dt className="text-slate-400 mb-1">Updated At</dt>
                                <dd className="font-mono text-slate-200">{format(new Date(expense.updated_at || new Date()), 'PP p')}</dd>
                            </div>
                            <div>
                                <dt className="text-slate-400 mb-1">Lark System ID</dt>
                                <dd className="font-mono text-slate-200">{expense.lark_submission_id}</dd>
                            </div>
                            <div>
                                <dt className="text-slate-400 mb-1">PEAK Sync Status</dt>
                                <dd className="font-mono flex items-center space-x-2">
                                    <span className={`w-2 h-2 rounded-full ${expense.peak_sync_status === 'synced' ? 'bg-green-400' : 'bg-slate-500'}`}></span>
                                    <span>{expense.peak_sync_status || 'Pending'}</span>
                                </dd>
                            </div>
                        </dl>
                    </div>
                </div>

                {/* Right Column: Receipt View */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full lg:max-h-[800px]">
                    <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <FileText size={18} className="text-slate-500" />
                            <h2 className="font-medium text-slate-700">Original Receipt</h2>
                        </div>
                        {expense.receipt_url && (
                            <a
                                href={expense.receipt_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-indigo-600 hover:text-indigo-800 font-medium bg-indigo-50 px-2 py-1 rounded"
                            >
                                Open Original
                            </a>
                        )}
                    </div>
                    <div className="flex-1 bg-slate-100 flex items-center justify-center p-4 overflow-auto relative group">
                        {expense.receipt_url ? (
                            <img
                                src={expense.receipt_url}
                                alt="Receipt"
                                className="max-w-full h-auto object-contain max-h-full rounded shadow-sm border border-slate-200"
                                onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = `https://via.placeholder.com/600x800.png?text=Receipt+Image+Unavailable`
                                }}
                            />
                        ) : (
                            <div className="text-center text-slate-400 flex flex-col items-center">
                                <FileText size={48} className="mb-2 opacity-50" />
                                <p>No receipt image available</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExpenseDetailPage;
