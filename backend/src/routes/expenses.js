import express from 'express';
import supabase from '../config/supabase.js';

const router = express.Router();

// GET all expenses
router.get('/', async (req, res) => {
    try {
        const { status } = req.query;
        let query = supabase.from('expenses').select('*').order('created_at', { ascending: false });

        if (status) {
            query = query.eq('status', status);
        }

        const { data, error } = await query;

        if (error) throw error;

        res.json({ expenses: data });
    } catch (error) {
        console.error('Error fetching expenses:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET single expense by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = await supabase.from('expenses').select('*').eq('id', id).single();

        if (error) throw error;
        if (!data) return res.status(404).json({ error: 'Expense not found' });

        res.json(data);
    } catch (error) {
        console.error(`Error fetching expense ${req.params.id}:`, error);
        res.status(500).json({ error: error.message });
    }
});

// UPDATE an expense (e.g. approve/reject or edit OCR data)
router.patch('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        const { data, error } = await supabase
            .from('expenses')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;

        res.json(data);
    } catch (error) {
        console.error(`Error updating expense ${req.params.id}:`, error);
        res.status(500).json({ error: error.message });
    }
});

export default router;
