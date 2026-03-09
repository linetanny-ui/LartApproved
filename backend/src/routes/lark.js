import express from 'express';
import multer from 'multer';
import { extractReceiptData } from '../services/ai.js';
import supabase from '../config/supabase.js';

const router = express.Router();
// Set up memory storage for multipart/form-data from Lark
const upload = multer({ storage: multer.memoryStorage() });

// Webhook endpoint that Lark will call when an expense is submitted
router.post('/webhook', upload.single('receipt'), async (req, res) => {
    try {
        console.log('Received webhook from Lark', req.body);

        // 1. Process the incoming Lark data
        const submissionId = req.body.submission_id || `lark-mock-${Date.now()}`;
        const employeeName = req.body.employee_name || 'Unknown Employee';

        let receiptUrl = '';

        // 2. Mock saving receipt to Supabase Storage if file attached
        if (req.file) {
            // In a real app we'd upload this to Supabase storage
            // const { data, error } = await supabase.storage.from('receipts').upload(...)
            console.log(`Uploaded file ${req.file.originalname} (${req.file.size} bytes)`);
            receiptUrl = `https://mock.storage.url/receipts/${req.file.originalname}`;
        } else {
            // Create a mock receipt URL for demonstration purposes
            receiptUrl = `https://via.placeholder.com/600x800?text=Receipt+${submissionId}`;
        }

        // 3. Run AI/OCR on the receipt
        console.log('Sending receipt to AI for processing...');
        const extractedData = await extractReceiptData(receiptUrl);

        // 4. Save to Database
        const newExpense = {
            lark_submission_id: submissionId,
            employee_name: employeeName,
            status: 'pending',
            receipt_url: receiptUrl,
            ...extractedData
        };

        const { data, error } = await supabase.from('expenses').insert(newExpense).select().single();

        if (error) throw error;

        // Respond to Lark quickly so webhook doesn't timeout
        res.status(200).json({ success: true, message: 'Expense received and processing', data });
    } catch (error) {
        console.error('Error processing Lark webhook:', error);
        res.status(500).json({ error: 'Internal server error processing webhook' });
    }
});

export default router;
