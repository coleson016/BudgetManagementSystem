-- Clear all user data for fresh start
-- This migration deletes all records from user tables while preserving schema

-- Delete in order to respect foreign key constraints
-- 1. Delete transactions first (references accounts and categories)
DELETE FROM transactions;

-- 2. Delete transfers (references accounts)
DELETE FROM transfers;

-- 3. Delete accounts (referenced by transactions and transfers)
DELETE FROM accounts;

-- 4. Delete categories (referenced by transactions)
DELETE FROM categories;

-- 5. Delete user profiles last (referenced by all other tables)
DELETE FROM profiles;

-- Reset sequences if any (not applicable here as we use UUIDs)
-- Verify tables are empty
DO $$
BEGIN
    -- Check if all tables are empty
    IF (SELECT COUNT(*) FROM transactions) > 0 THEN
        RAISE EXCEPTION 'Transactions table is not empty';
    END IF;
    
    IF (SELECT COUNT(*) FROM transfers) > 0 THEN
        RAISE EXCEPTION 'Transfers table is not empty';
    END IF;
    
    IF (SELECT COUNT(*) FROM accounts) > 0 THEN
        RAISE EXCEPTION 'Accounts table is not empty';
    END IF;
    
    IF (SELECT COUNT(*) FROM categories) > 0 THEN
        RAISE EXCEPTION 'Categories table is not empty';
    END IF;
    
    IF (SELECT COUNT(*) FROM profiles) > 0 THEN
        RAISE EXCEPTION 'Profiles table is not empty';
    END IF;
    
    RAISE NOTICE 'All user data has been successfully cleared';
END $$;