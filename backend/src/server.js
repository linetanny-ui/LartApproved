import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';

// Internal modules
import expensesRouter from './routes/expenses.js';
import larkRouter from './routes/lark.js';
import peakRouter from './routes/peak.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/expenses', expensesRouter);
app.use('/api/lark', larkRouter);
app.use('/api/peak', peakRouter);

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', message: 'Lark-to-PEAK Bridge API is running' });
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});

// Export for serverless environments (like Vercel)
export default app;
