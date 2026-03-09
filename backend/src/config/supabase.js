import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

// Default to a mock client pattern if no URL/KEY provided, but warn the developer
const supabaseUrl = process.env.SUPABASE_URL || 'https://mock-example.supabase.co';
const supabaseKey = process.env.SUPABASE_KEY || 'mock-key';

let supabase;

if (process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
    supabase = createClient(supabaseUrl, supabaseKey);
} else {
    console.warn('⚠️ No SUPABASE_URL or SUPABASE_KEY found in environment. Using in-memory mock store.');

    // Simple mock store for local development without credentials
    const mockExpenses = [
        {
            id: '1',
            lark_submission_id: 'lark-123',
            employee_name: 'Alice Smith',
            merchant: 'Uber',
            amount: 24.50,
            currency: 'USD',
            expense_date: '2023-11-01',
            category: 'Travel',
            status: 'pending',
            receipt_url: 'https://via.placeholder.com/400x600?text=Uber+Receipt',
            ai_confidence_score: 0.95,
            ai_processed: true
        },
        {
            id: '2',
            lark_submission_id: 'lark-124',
            employee_name: 'Bob Jones',
            merchant: 'Starbucks',
            amount: 12.00,
            currency: 'USD',
            expense_date: '2023-11-02',
            category: 'Meals',
            status: 'pending',
            receipt_url: 'https://via.placeholder.com/400x600?text=Starbucks+Receipt',
            ai_confidence_score: 0.82,
            ai_processed: true
        }
    ];

    // Mock implementation matching part of Supabase JS API
    supabase = {
        auth: {},
        from: (table) => ({
            select: () => ({
                order: () => Promise.resolve({ data: mockExpenses, error: null })
            }),
            update: (data) => ({
                eq: (col, val) => {
                    const index = mockExpenses.findIndex(e => e[col] === val);
                    if (index > -1) {
                        mockExpenses[index] = { ...mockExpenses[index], ...data };
                        return Promise.resolve({ data: [mockExpenses[index]], error: null });
                    }
                    return Promise.resolve({ data: null, error: { message: 'Not found' } });
                }
            }),
            insert: (data) => {
                const newExpense = { ...data, id: Date.now().toString(), status: 'pending' };
                mockExpenses.push(newExpense);
                return { select: () => ({ single: () => Promise.resolve({ data: newExpense, error: null }) }) };
            }
        }),
        storage: {
            from: (bucket) => ({
                upload: (path, file) => Promise.resolve({ data: { path }, error: null }),
                getPublicUrl: (path) => ({ data: { publicUrl: `https://mock.storage/${path}` } })
            })
        }
    };
}

export default supabase;
