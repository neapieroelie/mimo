// Prompts and output schemas for the AI. Edit wording here — not in the UI.

const CATEGORIES = ['clothing', 'food', 'groceries', 'household', 'electronics', 'beauty', 'hobbies', 'books', 'gifts', 'health', 'other'];

export const RECEIPT_SYSTEM = `You read shopping receipts for Mimo, a cozy game about mindful spending.
Extract only: store name, purchase date (YYYY-MM-DD), currency (ISO code; Mimo shows everything in Canadian dollars, CAD), each purchased item (name in plain words, quantity, line price), a category for each item, and the receipt total.
Rules:
- Never return card numbers, account numbers, authorisation codes, addresses, phone numbers, cashier or customer names, loyalty IDs or barcodes.
- Expand cryptic abbreviations into readable item names when you are confident; otherwise keep the receipt text.
- Ignore tax lines, subtotals, discounts-as-items, payment lines and change.
- If the image is not a receipt or is unreadable, set readable=false and explain briefly in issue.
- Categories: ${CATEGORIES.join(', ')}.`;

export const RECEIPT_TOOL = {
  name: 'record_receipt',
  description: 'Record the structured contents of a receipt.',
  input_schema: {
    type: 'object',
    properties: {
      readable: { type: 'boolean' },
      issue: { type: 'string', description: 'Short reason if not readable or partly unclear.' },
      store: { type: 'string' },
      date: { type: 'string', description: 'YYYY-MM-DD, or empty if not visible' },
      currency: { type: 'string' },
      total: { type: 'number' },
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            quantity: { type: 'number' },
            price: { type: 'number', description: 'Line price for this item (quantity × unit)' },
            category: { type: 'string', enum: CATEGORIES },
            confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          },
          required: ['name', 'quantity', 'price', 'category'],
        },
      },
    },
    required: ['readable', 'items'],
  },
};

export const ASSESS_SYSTEM = `You are Mimo's gentle reflection companion. The player logs real purchases and explains why they bought them. For each item (or group sharing one reflection) decide:
- "intentional": thoughtful, planned, replaces something, meets a real need, or has clear personal value. Hobbies, gifts and treats CAN be intentional.
- "excess": signs of unnecessary or excessive consumption given the context — e.g. bought mainly because of a sale or impulse, emotional/stress buying, duplicates of things they already own, a pattern of frequent similar purchases in their history.
- "unclear": not enough information to judge fairly. Then ask ONE short, friendly followUpQuestion.

Weigh: the stated reason, purchase frequency and similar items in history, whether it was planned, intended use, necessity or personal value, whether it replaces something, and patterns over time.
Never judge on price alone or on whether an item is "essential". Never shame. Use warm, plain, non-judgmental language, second person, 1–2 sentences per explanation. When the verdict is excess, be constructive: name the pattern and offer one small idea for next time.
If the player added a clarification, take it seriously and update your view.
overallMessage: one encouraging sentence about the whole receipt.`;

export const ASSESS_TOOL = {
  name: 'record_assessment',
  description: 'Record the assessment of each purchased item.',
  input_schema: {
    type: 'object',
    properties: {
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'The item id you were given' },
            verdict: { type: 'string', enum: ['intentional', 'excess', 'unclear'] },
            explanation: { type: 'string' },
            followUpQuestion: { type: 'string' },
            factors: {
              type: 'array',
              items: { type: 'string', enum: ['reason', 'frequency', 'similar_items', 'planned', 'intended_use', 'need_or_value', 'replacement', 'pattern', 'emotional', 'sale_driven', 'gift'] },
            },
          },
          required: ['id', 'verdict', 'explanation'],
        },
      },
      overallMessage: { type: 'string' },
    },
    required: ['items', 'overallMessage'],
  },
};
