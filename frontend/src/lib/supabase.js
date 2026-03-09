import { createClient } from '@supabase/supabase-js';

// Support both Vite and standard environment variables for flexibility
const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL || 'https://mock-example.supabase.co';
const supabaseKey = import.meta.env?.VITE_SUPABASE_ANON_KEY || 'mock-key';

let supabase;

if ((import.meta.env?.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL) && (import.meta.env?.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)) {
    supabase = createClient(supabaseUrl, supabaseKey);
} else {
    console.warn('⚠️ No VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY found in environment. Using mock frontend store.');

    // A simple frontend mock store since the user hasn't provided credentials
    let mockExpenses = [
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

    supabase = {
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
            })
        })
    };
}

export default supabase;
