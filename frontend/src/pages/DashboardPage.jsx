import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { MoreHorizontal, FileText, CheckCircle2, Clock, XCircle, ArrowRight, BrainCircuit } from 'lucide-react';
import supabase from '../lib/supabase';

const DashboardPage = () => {
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('pending'); // 'all', 'pending', 'approved', 'rejected'

    useEffect(() => {
        fetchExpenses();
    }, [filter]);

    const fetchExpenses = async () => {
        setLoading(true);
        try {
            let query = supabase.from('expenses').select('*').order('created_at', { ascending: false });

            if (filter !== 'all') {
                query = query.eq('status', filter);
            }

            const { data, error } = await query;
            if (error) throw error;

            setExpenses(data || []);
        } catch (err) {
            console.error('Error fetching expenses:', err);
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'approved':
                return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200"><CheckCircle2 size={12} className="mr-1" /> Approved</span>;
            case 'rejected':
                return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200"><XCircle size={12} className="mr-1" /> Rejected</span>;
            default:
                return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200"><Clock size={12} className="mr-1" /> Pending</span>;
        }
    };

    const getAIBadge = (score) => {
        if (!score) return null;

        let colorClass = "bg-green-50 text-green-700 border-green-200";
        if (score < 0.8) colorClass = "bg-amber-50 text-amber-700 border-amber-200";
        if (score < 0.6) colorClass = "bg-red-50 text-red-700 border-red-200";

        return (
            <div className={`flex items-center text-xs px-2 py-0.5 rounded border ${colorClass} w-fit`}>
                <BrainCircuit size={12} className="mr-1" />
                {Math.round(score * 100)}% Match
            </div>
        );
    };

    return (
        <div className="max-w-7xl mx-auto animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Expense Review Hub</h1>
                    <p className="text-slate-500 text-sm mt-1">Review AI-extracted expenses from Lark before syncing to PEAK</p>
                </div>

                <div className="flex bg-white rounded-lg p-1 border border-slate-200 shadow-sm w-fit">
                    {['all', 'pending', 'approved', 'rejected'].map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-1.5 text-sm font-medium rounded-md capitalize transition-all ${filter === f
                                    ? 'bg-slate-100 text-slate-900 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                                }`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
                {loading && (
                    <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                    </div>
                )}

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-semibold">
                                <th className="px-6 py-4">Employee & Date</th>
                                <th className="px-6 py-4">Merchant & Category</th>
                                <th className="px-6 py-4">Amount</th>
                                <th className="px-6 py-4">AI Confidence</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {expenses.length === 0 && !loading ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-12 text-center text-slate-500">
                                        <div className="flex flex-col items-center justify-center">
                                            <FileText className="h-10 w-10 text-slate-300 mb-3" />
                                            <p className="text-base font-medium text-slate-900">No expenses found</p>
                                            <p className="text-sm mt-1">There are no {filter !== 'all' ? filter : ''} expenses matching your criteria.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                expenses.map((expense) => (
                                    <tr key={expense.id} className="hover:bg-slate-50/50 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-slate-900">{expense.employee_name}</div>
                                            <div className="text-xs text-slate-500 mt-0.5">{expense.expense_date ? format(new Date(expense.expense_date), 'MMM d, yyyy') : 'No date'}</div>
                                            <div className="text-[10px] text-slate-400 font-mono mt-1">ID: {expense.lark_submission_id}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-slate-900">{expense.merchant || 'Unknown'}</div>
                                            <div className="text-xs text-slate-500 mt-0.5"><span className="inline-block px-1.5 py-0.5 bg-slate-100 rounded text-slate-600">{expense.category || 'Uncategorized'}</span></div>
                                        </td>
                                        <td className="px-6 py-4 font-medium text-slate-900">
                                            {new Intl.NumberFormat('en-US', { style: 'currency', currency: expense.currency || 'USD' }).format(expense.amount || 0)}
                                        </td>
                                        <td className="px-6 py-4">
                                            {getAIBadge(expense.ai_confidence_score)}
                                        </td>
                                        <td className="px-6 py-4">
                                            {getStatusBadge(expense.status)}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <Link
                                                to={`/expenses/${expense.id}`}
                                                className="inline-flex items-center justify-center p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg font-medium text-sm transition-colors group-hover:bg-indigo-50"
                                            >
                                                Review <ArrowRight size={16} className="ml-1 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;
