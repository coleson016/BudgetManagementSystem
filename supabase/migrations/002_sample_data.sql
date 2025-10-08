-- Sample data for testing the budget management system
-- Note: This assumes a user exists in auth.users table

-- Insert sample categories
INSERT INTO categories (name, type, color, user_id) 
SELECT 'Salary', 'income', '#10B981', u.id FROM auth.users u LIMIT 1;

INSERT INTO categories (name, type, color, user_id) 
SELECT 'Freelance', 'income', '#059669', u.id FROM auth.users u LIMIT 1;

INSERT INTO categories (name, type, color, user_id) 
SELECT 'Groceries', 'expense', '#EF4444', u.id FROM auth.users u LIMIT 1;

INSERT INTO categories (name, type, color, user_id) 
SELECT 'Transportation', 'expense', '#F59E0B', u.id FROM auth.users u LIMIT 1;

INSERT INTO categories (name, type, color, user_id) 
SELECT 'Entertainment', 'expense', '#8B5CF6', u.id FROM auth.users u LIMIT 1;

-- Insert sample accounts
INSERT INTO accounts (name, type, balance, user_id) 
SELECT 'Main Checking', 'bank', 5000.00, id FROM auth.users LIMIT 1;

INSERT INTO accounts (name, type, balance, user_id) 
SELECT 'Savings Account', 'bank', 15000.00, id FROM auth.users LIMIT 1;

INSERT INTO accounts (name, type, balance, user_id) 
SELECT 'Credit Card', 'credit_card', -1200.00, id FROM auth.users LIMIT 1;

INSERT INTO accounts (name, type, balance, user_id) 
SELECT 'Cash Wallet', 'cash', 300.00, id FROM auth.users LIMIT 1;

-- Insert sample transactions
-- Income transactions (positive amounts)
INSERT INTO transactions (description, amount, transaction_date, account_id, category_id, user_id)
SELECT 'Monthly Salary', 4500.00, '2024-01-15', a.id, c.id, u.id
FROM auth.users u, accounts a, categories c
WHERE a.name = 'Checking Account' AND a.user_id = u.id
  AND c.name = 'Salary' AND c.user_id = u.id
LIMIT 1;

INSERT INTO transactions (description, amount, transaction_date, account_id, category_id, user_id)
SELECT 'Freelance Project', 800.00, '2024-01-20', a.id, c.id, u.id
FROM auth.users u, accounts a, categories c
WHERE a.name = 'Checking Account' AND a.user_id = u.id
  AND c.name = 'Freelance' AND c.user_id = u.id
LIMIT 1;

-- Expense transactions (negative amounts)
INSERT INTO transactions (description, amount, transaction_date, account_id, category_id, user_id)
SELECT 'Weekly Groceries', -120.50, '2024-01-16', a.id, c.id, u.id
FROM auth.users u, accounts a, categories c
WHERE a.name = 'Checking Account' AND a.user_id = u.id
  AND c.name = 'Groceries' AND c.user_id = u.id
LIMIT 1;

INSERT INTO transactions (description, amount, transaction_date, account_id, category_id, user_id)
SELECT 'Gas Station', -45.00, '2024-01-17', a.id, c.id, u.id
FROM auth.users u, accounts a, categories c
WHERE a.name = 'Credit Card' AND a.user_id = u.id
  AND c.name = 'Transportation' AND c.user_id = u.id
LIMIT 1;

INSERT INTO transactions (description, amount, transaction_date, account_id, category_id, user_id)
SELECT 'Movie Tickets', -25.00, '2024-01-18', a.id, c.id, u.id
FROM auth.users u, accounts a, categories c
WHERE a.name = 'Credit Card' AND a.user_id = u.id
  AND c.name = 'Entertainment' AND c.user_id = u.id
LIMIT 1;

INSERT INTO transactions (description, amount, transaction_date, account_id, category_id, user_id)
SELECT 'Grocery Store', -85.75, '2024-01-22', a.id, c.id, u.id
FROM auth.users u, accounts a, categories c
WHERE a.name = 'Checking Account' AND a.user_id = u.id
  AND c.name = 'Groceries' AND c.user_id = u.id
LIMIT 1;

-- Update account balances based on transactions
-- Note: In a real application, this would be handled by triggers or application logic
-- This is just for sample data purposes