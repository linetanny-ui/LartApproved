// Simulated AI Service for Document OCR
// In a real application, this would call OpenAI Vision API, Google Cloud Document AI, or AWS Textract

export const extractReceiptData = async (receiptUrl) => {
    console.log(`Analyzing receipt wrapper: ${receiptUrl}`);

    // Simulate API processing delay (1-2 seconds)
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Create realistic looking mock AI extraction
    const mockMerchants = ['Delta Airlines', 'Hilton Hotels', 'Starbucks', 'Uber', 'Amazon Web Services', 'Office Depot'];
    const mockCategories = ['Travel', 'Lodging', 'Meals', 'Transport', 'Software', 'Supplies'];

    const randomIndex = Math.floor(Math.random() * mockMerchants.length);
    const randomAmount = (Math.random() * 500 + 10).toFixed(2);

    // Generate a recent date looking like YYYY-MM-DD
    const dateOptions = new Date(Date.now() - Math.floor(Math.random() * 10) * 86400000);
    const formattedDate = dateOptions.toISOString().split('T')[0];

    const confidence = (Math.random() * 0.2 + 0.8).toFixed(2); // Between 0.80 and 0.99

    const result = {
        merchant: mockMerchants[randomIndex],
        amount: parseFloat(randomAmount),
        currency: 'USD',
        expense_date: formattedDate,
        category: mockCategories[randomIndex],
        ai_confidence_score: parseFloat(confidence),
        ai_processed: true
    };

    console.log('AI Extraction Result:', result);
    return result;
};
