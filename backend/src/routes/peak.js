import express from 'express';
import supabase from '../config/supabase.js';

const router = express.Router();

// Endpoint to push an approved expense to PEAK framework
router.post('/push/:expenseId', async (req, res) => {
    try {
        const { expenseId } = req.params;

        // 1. Fetch the complete expense from DB
        const { data: expense, error: fetchError } = await supabase
            .from('expenses')
            .select('*')
            .eq('id', expenseId)
            .single();

        if (fetchError) throw fetchError;
        if (!expense) return res.status(404).json({ error: 'Expense not found' });

        if (expense.status !== 'approved') {
            return res.status(400).json({ error: 'Only approved expenses can be pushed to PEAK' });
        }

        // 2. Format payload for PEAK API
        const peakPayload = {
            transactionDate: expense.expense_date,
            amount: expense.amount,
            currencyCode: expense.currency || 'USD',
            description: `Expense submitted by ${expense.employee_name} at ${expense.merchant}`,
            supplierName: expense.merchant,
            category: expense.category,
            reference: expense.lark_submission_id
        };

        console.log('Pushing to PEAK accounting software:', peakPayload);

        // Mock the external API call to PEAK
        // In reality this would be: await axios.post('https://api.peak.com/v1/expenses', peakPayload, { ... })
        await new Promise(resolve => setTimeout(resolve, 800)); // Simulate network latency

        const peakSyncId = `peak-${Date.now()}`;

        // 3. Mark as pushed in Supabase
        const { data: updatedExpense, error: updateError } = await supabase
            .from('expenses')
            .update({
                peak_sync_status: 'synced',
                peak_sync_id: peakSyncId,
                updated_at: new Date().toISOString()
            })
            .eq('id', expenseId)
            .select()
            .single();

        if (updateError) throw updateError;

        res.json({
            success: true,
            message: 'Successfully pushed to PEAK accounting system',
            data: updatedExpense
        });
    } catch (error) {
        console.error(`Error pushing expense ${req.params.expenseId} to PEAK:`, error);

        // Handle error state in DB if appropriate (mocked here)
        if (req.params.expenseId) {
            await supabase.from('expenses').update({ peak_sync_status: 'failed' }).eq('id', req.params.expenseId);
        }

        res.status(500).json({ error: error.message });
    }
});

export default router;
