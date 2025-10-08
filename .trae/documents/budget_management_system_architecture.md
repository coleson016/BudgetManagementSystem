# Budget Management System - Technical Architecture Document

## 1. Architecture Design

```mermaid
graph TD
  A[User Browser] --> B[React Frontend Application]
  B --> C[Supabase SDK]
  C --> D[Supabase Service]

  subgraph "Frontend Layer"
    B
  end

  subgraph "Service Layer (Provided by Supabase)"
    D
  end
```

## 2. Technology Description
- Frontend: React@18 + TypeScript@5 + Vite@5 + TailwindCSS@3
- Backend: Supabase (PostgreSQL + Auth + Storage)
- Charts: Recharts@2 for data visualization
- UI Components: Headless UI + Lucide React icons
- State Management: Zustand for client state
- Form Handling: React Hook Form + Zod validation

## 3. Route Definitions
| Route | Purpose |
|-------|---------|
| / | Dashboard page, displays financial overview and recent transactions |
| /transactions | Transaction management page with editable table and filters |
| /analytics | Analytics page with interactive charts and date range selection |
| /accounts | Account management page for creating and managing financial accounts |
| /import | CSV import page for bulk transaction uploads |
| /settings | Settings page for theme, preferences, and user profile management |
| /login | Login page for user authentication |
| /register | Registration page for new user signup |

## 4. API Definitions

### 4.1 Core API

**Authentication (Handled by Supabase Auth)**
```
POST /auth/v1/signup
POST /auth/v1/token
POST /auth/v1/logout
```

**Accounts Management**
```
GET /rest/v1/accounts
```
Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| id | uuid | Account unique identifier |
| name | string | Account display name |
| type | string | Account type (bank, credit_card, cash, ewallet) |
| balance | decimal | Current account balance |
| include_in_analytics | boolean | Whether to include in charts |

```
POST /rest/v1/accounts
```
Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| name | string | true | Account display name |
| type | string | true | Account type |
| initial_balance | decimal | true | Starting balance |
| include_in_analytics | boolean | false | Include in analytics (default: true) |

**Transactions Management**
```
GET /rest/v1/transactions
```
Query Parameters:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| account_id | uuid | Filter by account |
| date_from | date | Start date filter |
| date_to | date | End date filter |
| category | string | Filter by category |
| limit | integer | Pagination limit |
| offset | integer | Pagination offset |

```
POST /rest/v1/transactions
```
Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| account_id | uuid | true | Source account |
| amount | decimal | true | Transaction amount (negative for expenses) |
| description | string | true | Transaction description |
| category | string | true | Transaction category |
| date | date | true | Transaction date |

## 5. Data Model

### 5.1 Data Model Definition
```mermaid
erDiagram
  USERS ||--o{ ACCOUNTS : owns
  USERS ||--o{ TRANSACTIONS : creates
  USERS ||--o{ CATEGORIES : creates
  ACCOUNTS ||--o{ TRANSACTIONS : contains
  ACCOUNTS ||--o{ TRANSFERS : source
  ACCOUNTS ||--o{ TRANSFERS : destination
  CATEGORIES ||--o{ TRANSACTIONS : categorizes

  USERS {
    uuid id PK
    string email
    string full_name
    jsonb preferences
    timestamp created_at
    timestamp updated_at
  }
  
  ACCOUNTS {
    uuid id PK
    uuid user_id FK
    string name
    string type
    decimal balance
    boolean include_in_analytics
    timestamp created_at
    timestamp updated_at
  }
  
  CATEGORIES {
    uuid id PK
    uuid user_id FK
    string name
    string type
    string color
    timestamp created_at
    timestamp updated_at
  }
  
  TRANSACTIONS {
    uuid id PK
    uuid user_id FK
    uuid account_id FK
    uuid category_id FK
    decimal amount
    string description
    date transaction_date
    timestamp created_at
    timestamp updated_at
  }
  
  TRANSFERS {
    uuid id PK
    uuid user_id FK
    uuid from_account_id FK
    uuid to_account_id FK
    decimal amount
    string description
    timestamp created_at
  }
```

### 5.2 Data Definition Language

**Users Table (handled by Supabase Auth)**
```sql
-- Users table is automatically created by Supabase Auth
-- We extend it with a profiles table
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  full_name TEXT,
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

GRANT SELECT, UPDATE ON profiles TO authenticated;
```

**Accounts Table**
```sql
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('bank', 'credit_card', 'cash', 'ewallet')),
  balance DECIMAL(15,2) DEFAULT 0.00,
  include_in_analytics BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can manage own accounts" ON accounts
  FOR ALL USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_accounts_user_id ON accounts(user_id);
CREATE INDEX idx_accounts_type ON accounts(type);

GRANT ALL ON accounts TO authenticated;
```

**Transactions Table**
```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  amount DECIMAL(15,2) NOT NULL,
  description TEXT NOT NULL,
  transaction_date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can manage own transactions" ON transactions
  FOR ALL USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_account_id ON transactions(account_id);
CREATE INDEX idx_transactions_category_id ON transactions(category_id);
CREATE INDEX idx_transactions_date ON transactions(transaction_date DESC);

GRANT ALL ON transactions TO authenticated;
```

**Categories Table**
```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('income', 'expense')),
  color VARCHAR(7) NOT NULL, -- Hex color code
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can manage own categories" ON categories
  FOR ALL USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_categories_user_id ON categories(user_id);
CREATE INDEX idx_categories_type ON categories(type);

GRANT ALL ON categories TO authenticated;
```

**Transfers Table**
```sql
CREATE TABLE transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  from_account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  to_account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  amount DECIMAL(15,2) NOT NULL CHECK (amount > 0),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE transfers ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can manage own transfers" ON transfers
  FOR ALL USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_transfers_user_id ON transfers(user_id);
CREATE INDEX idx_transfers_from_account ON transfers(from_account_id);
CREATE INDEX idx_transfers_to_account ON transfers(to_account_id);

GRANT ALL ON transfers TO authenticated;
```

**Initial Data**
```sql
-- Default categories for transactions (to be inserted after user registration)
-- These will be created as user-specific categories during app initialization
-- Example categories structure:
INSERT INTO categories (user_id, name, type, color) VALUES
-- Expense categories
(auth.uid(), 'Food & Dining', 'expense', '#ef4444'),
(auth.uid(), 'Transportation', 'expense', '#f97316'),
(auth.uid(), 'Shopping', 'expense', '#8b5cf6'),
(auth.uid(), 'Entertainment', 'expense', '#06b6d4'),
(auth.uid(), 'Bills & Utilities', 'expense', '#84cc16'),
(auth.uid(), 'Healthcare', 'expense', '#ec4899'),
-- Income categories
(auth.uid(), 'Salary', 'income', '#10b981'),
(auth.uid(), 'Investment', 'income', '#3b82f6'),
(auth.uid(), 'Gift', 'income', '#f59e0b');

-- Note: This should be executed in the context of an authenticated user
-- or handled programmatically during user onboarding
```