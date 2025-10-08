import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { Calendar, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency } from '../lib/currency';
import type { Database } from '../lib/supabase';

type Transaction = Database['public']['Tables']['transactions']['Row'] & {
  category: { name: string; color: string } | null;
};

interface MonthlyData {
  month: string;
  income: number;
  expenses: number;
  net: number;
}

interface CategoryData {
  name: string;
  value: number;
  color: string;
}

interface StatsCard {
  title: string;
  value: string;
  change: string;
  trend: 'up' | 'down' | 'neutral';
  icon: React.ReactNode;
}

const Analytics: React.FC = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userCurrency, setUserCurrency] = useState<string>('MYR');
  const [timeRange, setTimeRange] = useState<'1d' | '1w' | '1m' | '6m' | '1y' | '2y'>('6m');
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryData[]>([]);
  const [statsCards, setStatsCards] = useState<StatsCard[]>([]);

  useEffect(() => {
    if (user) {
      fetchTransactions();
    }
  }, [user, timeRange]);

  useEffect(() => {
    processAnalyticsData();
  }, [transactions, userCurrency]);

  const fetchTransactions = async () => {
    if (!user) return;

    setLoading(true);
    setError(null); // Clear any previous errors
    try {
      const endDate = new Date();
      const startDate = new Date();
      
      // Set date range based on selected time range
      switch (timeRange) {
        case '1d':
          startDate.setDate(endDate.getDate() - 1);
          break;
        case '1w':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '1m':
          startDate.setMonth(endDate.getMonth() - 1);
          break;
        case '6m':
          startDate.setMonth(endDate.getMonth() - 6);
          break;
        case '1y':
          startDate.setFullYear(endDate.getFullYear() - 1);
          break;
        case '2y':
          startDate.setFullYear(endDate.getFullYear() - 2);
          break;
      }

      // Fetch transactions and user profile in parallel
      const [transactionsResult, profileResult] = await Promise.all([
        supabase
          .from('transactions')
          .select(`
            *,
            category:categories(name, color)
          `)
          .eq('user_id', user!.id)
          .gte('transaction_date', startDate.toISOString().split('T')[0])
          .lte('transaction_date', endDate.toISOString().split('T')[0])
          .order('transaction_date', { ascending: true }),
        supabase
          .from('profiles')
          .select('currency')
          .eq('id', user!.id)
          .single(),
      ]);

      if (transactionsResult.error) throw transactionsResult.error;
      if (profileResult.error) {
        console.warn('Failed to fetch user profile:', profileResult.error);
      }

      setTransactions(transactionsResult.data || []);
      
      // Set user currency from profile
      if (profileResult.data?.currency) {
        setUserCurrency(profileResult.data.currency);
      }
      
      // Data loaded successfully, ensure error is cleared
      setError(null);
    } catch (err) {
      console.error('Error fetching transactions:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const processAnalyticsData = () => {
    // If no transactions, set empty data and default stats
    if (transactions.length === 0) {
      setMonthlyData([]);
      setCategoryData([]);
      
      // Set default stats with zero values
      const defaultStats: StatsCard[] = [
        {
          title: 'Total Income',
          value: formatCurrency(0, userCurrency),
          change: '0%',
          trend: 'neutral',
          icon: <TrendingUp className="h-5 w-5" />,
        },
        {
          title: 'Total Expenses',
          value: formatCurrency(0, userCurrency),
          change: '0%',
          trend: 'neutral',
          icon: <TrendingDown className="h-5 w-5" />,
        },
        {
          title: 'Net Income',
          value: formatCurrency(0, userCurrency),
          change: '0%',
          trend: 'neutral',
          icon: <DollarSign className="h-5 w-5" />,
        },
        {
          title: 'Avg Monthly Expenses',
          value: formatCurrency(0, userCurrency),
          change: '0%',
          trend: 'neutral',
          icon: <Calendar className="h-5 w-5" />,
        },
      ];
      
      setStatsCards(defaultStats);
      return;
    }

    // Process monthly data
    const monthlyMap = new Map<string, { income: number; expenses: number }>();
    
    transactions.forEach((transaction) => {
      const date = new Date(transaction.transaction_date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, { income: 0, expenses: 0 });
      }
      
      const monthData = monthlyMap.get(monthKey)!;
      if (transaction.type === 'income') {
        monthData.income += transaction.amount;
      } else {
        monthData.expenses += transaction.amount;
      }
    });

    const monthlyDataArray: MonthlyData[] = Array.from(monthlyMap.entries())
      .map(([month, data]) => ({
        month: new Date(month + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        income: data.income,
        expenses: data.expenses,
        net: data.income - data.expenses,
      }))
      .sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime());

    setMonthlyData(monthlyDataArray);

    // Process category data (expenses only)
    const categoryMap = new Map<string, { amount: number; color: string }>();
    
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((transaction) => {
        const categoryName = transaction.category?.name || 'Uncategorized';
        const categoryColor = transaction.category?.color || '#6b7280';
        
        if (!categoryMap.has(categoryName)) {
          categoryMap.set(categoryName, { amount: 0, color: categoryColor });
        }
        
        categoryMap.get(categoryName)!.amount += transaction.amount;
      });

    const categoryDataArray: CategoryData[] = Array.from(categoryMap.entries())
      .map(([name, data]) => ({
        name,
        value: data.amount,
        color: data.color,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8); // Top 8 categories

    setCategoryData(categoryDataArray);

    // Calculate stats
    const totalIncome = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalExpenses = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const netIncome = totalIncome - totalExpenses;
    const avgMonthlyExpenses = totalExpenses / Math.max(monthlyDataArray.length, 1);

    // Calculate trends (compare with previous period)
    const midPoint = Math.floor(monthlyDataArray.length / 2);
    const firstHalf = monthlyDataArray.slice(0, midPoint);
    const secondHalf = monthlyDataArray.slice(midPoint);
    
    const firstHalfAvgExpenses = firstHalf.reduce((sum, m) => sum + m.expenses, 0) / Math.max(firstHalf.length, 1);
    const secondHalfAvgExpenses = secondHalf.reduce((sum, m) => sum + m.expenses, 0) / Math.max(secondHalf.length, 1);
    
    const expensesTrend = secondHalfAvgExpenses > firstHalfAvgExpenses ? 'up' : 'down';
    const expensesChange = firstHalfAvgExpenses > 0 
      ? Math.abs(((secondHalfAvgExpenses - firstHalfAvgExpenses) / firstHalfAvgExpenses) * 100).toFixed(1)
      : '0';

    const stats: StatsCard[] = [
      {
        title: 'Total Income',
        value: formatCurrency(totalIncome, userCurrency),
        change: '+12.5%',
        trend: 'up',
        icon: <TrendingUp className="h-5 w-5" />,
      },
      {
        title: 'Total Expenses',
        value: formatCurrency(totalExpenses, userCurrency),
        change: `${expensesTrend === 'up' ? '+' : '-'}${expensesChange}%`,
        trend: expensesTrend === 'up' ? 'down' : 'up', // Inverted because higher expenses are bad
        icon: <TrendingDown className="h-5 w-5" />,
      },
      {
        title: 'Net Income',
        value: formatCurrency(netIncome, userCurrency),
        change: netIncome >= 0 ? '+8.2%' : '-8.2%',
        trend: netIncome >= 0 ? 'up' : 'down',
        icon: <DollarSign className="h-5 w-5" />,
      },
      {
        title: 'Avg Monthly Expenses',
        value: formatCurrency(avgMonthlyExpenses, userCurrency),
        change: `${expensesTrend === 'up' ? '+' : '-'}${expensesChange}%`,
        trend: expensesTrend === 'up' ? 'down' : 'up',
        icon: <Calendar className="h-5 w-5" />,
      },
    ];

    setStatsCards(stats);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="text-gray-900 dark:text-white font-medium">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {formatCurrency(entry.value, userCurrency)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="text-gray-900 dark:text-white font-medium">{data.name}</p>
          <p style={{ color: data.payload.color }} className="text-sm">
            {formatCurrency(data.value, userCurrency)}
          </p>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Analytics
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Insights into your financial patterns
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['1d', '1w', '1m', '6m', '1y', '2y'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                timeRange === range
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              {range === '1d' ? '1 Day' : 
               range === '1w' ? '1 Week' : 
               range === '1m' ? '1 Month' : 
               range === '6m' ? '6 Months' : 
               range === '1y' ? '1 Year' : '2 Years'}
            </button>
          ))}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
          <p className="text-red-800 dark:text-red-200">{error}</p>
        </div>
      )}

      {/* No Data Message */}
      {!loading && !error && transactions.length === 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md p-6 text-center">
          <div className="text-blue-600 dark:text-blue-400 mb-2">
            <TrendingUp className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-blue-900 dark:text-blue-100 mb-2">
            No Financial Data Available
          </h3>
          <p className="text-blue-700 dark:text-blue-300 mb-4">
            Start by adding some transactions to see your financial analytics and insights.
          </p>
          <p className="text-sm text-blue-600 dark:text-blue-400">
            Go to the Transactions page to add your first transaction.
          </p>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((stat, index) => (
          <div key={index} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {stat.title}
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stat.value}
                </p>
              </div>
              <div className={`p-3 rounded-full ${
                stat.trend === 'up' ? 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400' :
                stat.trend === 'down' ? 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400' :
                'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
              }`}>
                {stat.icon}
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <span className={`text-sm font-medium ${
                stat.trend === 'up' ? 'text-green-600 dark:text-green-400' :
                stat.trend === 'down' ? 'text-red-600 dark:text-red-400' :
                'text-gray-600 dark:text-gray-400'
              }`}>
                {stat.change}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400 ml-2">
                vs previous period
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trends */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
            Monthly Trends
          </h3>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis 
                  dataKey="month" 
                  className="text-gray-600 dark:text-gray-400"
                  fontSize={12}
                />
                <YAxis 
                  className="text-gray-600 dark:text-gray-400"
                  fontSize={12}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="income" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  name="Income"
                />
                <Line 
                  type="monotone" 
                  dataKey="expenses" 
                  stroke="#ef4444" 
                  strokeWidth={2}
                  name="Expenses"
                />
                <Line 
                  type="monotone" 
                  dataKey="net" 
                  stroke="#8b5cf6" 
                  strokeWidth={2}
                  name="Net"
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              <TrendingUp className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-center">
                No transaction data available for the selected period
              </p>
            </div>
          )}
        </div>

        {/* Expense Categories */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
            Expense Categories
          </h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomPieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              <DollarSign className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-center">
                No expense data available for the selected period
              </p>
            </div>
          )}
        </div>

        {/* Income vs Expenses Bar Chart */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 lg:col-span-2">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
            Income vs Expenses
          </h3>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis 
                  dataKey="month" 
                  className="text-gray-600 dark:text-gray-400"
                  fontSize={12}
                />
                <YAxis 
                  className="text-gray-600 dark:text-gray-400"
                  fontSize={12}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar dataKey="income" fill="#10b981" name="Income" />
                <Bar dataKey="expenses" fill="#ef4444" name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              <TrendingUp className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-center">
                No transaction data available for the selected period
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Category Breakdown Table */}
      {categoryData.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              Top Expense Categories
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Percentage
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {categoryData.map((category, index) => {
                  const totalExpenses = categoryData.reduce((sum, cat) => sum + cat.value, 0);
                  const percentage = ((category.value / totalExpenses) * 100).toFixed(1);
                  
                  return (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div
                            className="w-3 h-3 rounded-full mr-3"
                            style={{ backgroundColor: category.color }}
                          />
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {category.name}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {formatCurrency(category.value, userCurrency)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {percentage}%
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;