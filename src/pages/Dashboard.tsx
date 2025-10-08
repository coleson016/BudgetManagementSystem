import React, { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, DollarSign, CreditCard, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatRelativeTime } from '../lib/utils';
import { formatCurrency, formatCurrencyParts, formatCurrencySmart } from '../lib/currency';
import type { Database } from '../lib/supabase';

type Account = Database['public']['Tables']['accounts']['Row'];
type Transaction = Database['public']['Tables']['transactions']['Row'] & {
  account: Pick<Account, 'name' | 'type'>;
  category: { name: string; color: string } | null;
};

interface DashboardStats {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  accountsCount: number;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalBalance: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    accountsCount: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [userCurrency, setUserCurrency] = useState<string>('MYR');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch user profile for currency preference
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('currency')
        .eq('id', user!.id)
        .single();

      if (profileError) {
        console.warn('Could not fetch user currency, using default:', profileError);
      } else if (profile?.currency) {
        setUserCurrency(profile.currency);
      }

      // Fetch accounts for total balance and count
      const { data: accounts, error: accountsError } = await supabase
        .from('accounts')
        .select('balance')
        .eq('user_id', user!.id);

      if (accountsError) throw accountsError;

      // Calculate total balance and accounts count
      const totalBalance = accounts?.reduce((sum, account) => sum + account.balance, 0) || 0;
      const accountsCount = accounts?.length || 0;

      // Fetch transactions for current month
      const currentMonth = new Date();
      const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const lastDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

      const { data: monthlyTransactions, error: transactionsError } = await supabase
        .from('transactions')
        .select('amount')
        .eq('user_id', user!.id)
        .gte('transaction_date', firstDayOfMonth.toISOString().split('T')[0])
        .lte('transaction_date', lastDayOfMonth.toISOString().split('T')[0]);

      if (transactionsError) throw transactionsError;

      // Calculate monthly income and expenses based on amount (positive = income, negative = expense)
      const monthlyIncome = monthlyTransactions
        ?.filter(t => t.amount > 0)
        .reduce((sum, t) => sum + t.amount, 0) || 0;
      
      const monthlyExpenses = monthlyTransactions
        ?.filter(t => t.amount < 0)
        .reduce((sum, t) => sum + Math.abs(t.amount), 0) || 0;

      // Fetch recent transactions
      const { data: transactions, error: recentError } = await supabase
        .from('transactions')
        .select(`
          *,
          account:accounts(name, type),
          category:categories(name, color)
        `)
        .eq('user_id', user!.id)
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(5);

      if (recentError) throw recentError;

      setStats({
        totalBalance,
        monthlyIncome,
        monthlyExpenses,
        accountsCount,
      });

      setRecentTransactions(transactions || []);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
        <p className="text-red-800 dark:text-red-200">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="mt-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  const netIncome = stats.monthlyIncome - stats.monthlyExpenses;

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Welcome back, {user?.user_metadata?.full_name || 'User'}!
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Here's your financial overview for today.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Balance */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4 flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Total Balance
              </p>
              <div className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-white">
                {(() => {
                  const { shouldBreak, symbol, amount, fullText } = formatCurrencySmart(stats.totalBalance, userCurrency);
                  return shouldBreak ? (
                    <>
                      <div>{symbol}</div>
                      <div>{amount}</div>
                    </>
                  ) : (
                    <div>{fullText}</div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Income */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4 flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Monthly Income
              </p>
              <div className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-white">
                {(() => {
                  const { shouldBreak, symbol, amount, fullText } = formatCurrencySmart(stats.monthlyIncome, userCurrency);
                  return shouldBreak ? (
                    <>
                      <div>{symbol}</div>
                      <div>{amount}</div>
                    </>
                  ) : (
                    <div>{fullText}</div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Expenses */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <TrendingDown className="h-8 w-8 text-red-600" />
            </div>
            <div className="ml-4 flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Monthly Expenses
              </p>
              <div className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-white">
                {(() => {
                  const { shouldBreak, symbol, amount, fullText } = formatCurrencySmart(stats.monthlyExpenses, userCurrency);
                  return shouldBreak ? (
                    <>
                      <div>{symbol}</div>
                      <div>{amount}</div>
                    </>
                  ) : (
                    <div>{fullText}</div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>

        {/* Accounts Count */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <CreditCard className="h-8 w-8 text-blue-600" />
            </div>
            <div className="ml-4 flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Accounts
              </p>
              <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-white break-words">
                {stats.accountsCount}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Net Income Card */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Net Income This Month
            </p>
            <div className={`text-xl sm:text-2xl lg:text-3xl font-bold ${
              netIncome >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {(() => {
                const { shouldBreak, symbol, amount, fullText } = formatCurrencySmart(netIncome, userCurrency);
                return shouldBreak ? (
                  <>
                    <div>{symbol}</div>
                    <div>{amount}</div>
                  </>
                ) : (
                  <div>{fullText}</div>
                );
              })()}
            </div>
          </div>
          <div className={`p-3 rounded-full ${
            netIncome >= 0 ? 'bg-green-100 dark:bg-green-900' : 'bg-red-100 dark:bg-red-900'
          }`}>
            {netIncome >= 0 ? (
              <ArrowUpRight className="h-8 w-8 text-green-600" />
            ) : (
              <ArrowDownRight className="h-8 w-8 text-red-600" />
            )}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">
            Recent Transactions
          </h2>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {recentTransactions.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">
                No transactions yet. Start by adding your first transaction!
              </p>
            </div>
          ) : (
            recentTransactions.map((transaction) => (
              <div key={transaction.id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: transaction.category?.color || '#6b7280' }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {transaction.description}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {transaction.account?.name} • {transaction.category?.name || 'Uncategorized'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 min-w-0">
                    <p className={`text-sm font-medium ${
                      transaction.amount > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      <span className="inline-block">{transaction.amount > 0 ? '+' : ''}{formatCurrency(Math.abs(transaction.amount), userCurrency)}</span>
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatRelativeTime(transaction.transaction_date)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;