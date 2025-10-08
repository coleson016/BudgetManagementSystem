-- Add currency field to user profiles
ALTER TABLE profiles ADD COLUMN currency VARCHAR(3) DEFAULT 'MYR' NOT NULL;

-- Add check constraint for valid currency codes
ALTER TABLE profiles ADD CONSTRAINT check_currency_code 
  CHECK (currency IN ('MYR', 'USD', 'EUR', 'GBP', 'SGD', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'INR', 'THB', 'VND', 'IDR', 'PHP'));

-- Update existing profiles to have MYR currency
UPDATE profiles SET currency = 'MYR' WHERE currency IS NULL;

-- Create index for currency lookups
CREATE INDEX idx_profiles_currency ON profiles(currency);