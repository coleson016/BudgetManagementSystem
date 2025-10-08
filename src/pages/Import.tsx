import React, { useState, useRef } from 'react';
import { Upload, Download, FileText, CheckCircle, AlertCircle, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency } from '../lib/utils';
import type { Database } from '../lib/supabase';

type Account = Database['public']['Tables']['accounts']['Row'];
type Category = Database['public']['Tables']['categories']['Row'];
type TransactionInsert = Database['public']['Tables']['transactions']['Insert'];

interface CSVRow {
  [key: string]: string;
}

interface FieldMapping {
  description: string;
  amount: string;
  date: string;
  type?: string;
  account_id?: string;
  category_id?: string;
}

interface ParsedTransaction {
  description: string;
  amount: number;
  date: string;
  type: 'income' | 'expense';
  account_id: string;
  category_id?: string;
  original: CSVRow;
  errors: string[];
}

const Import: React.FC = () => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvData, setCsvData] = useState<CSVRow[]>([]);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [fieldMapping, setFieldMapping] = useState<FieldMapping>({
    description: '',
    amount: '',
    date: '',
    type: '',
    account_id: '',
    category_id: '',
  });
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [parsedTransactions, setParsedTransactions] = useState<ParsedTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [step, setStep] = useState<'upload' | 'mapping' | 'preview' | 'complete'>('upload');
  const [defaultAccount, setDefaultAccount] = useState('');
  const [defaultCategory, setDefaultCategory] = useState('');
  const [defaultType, setDefaultType] = useState<'income' | 'expense'>('expense');

  React.useEffect(() => {
    if (user) {
      fetchAccountsAndCategories();
    }
  }, [user]);

  const fetchAccountsAndCategories = async () => {
    try {
      const [accountsResult, categoriesResult] = await Promise.all([
        supabase
          .from('accounts')
          .select('*')
          .eq('user_id', user!.id)
          .order('name'),
        supabase
          .from('categories')
          .select('*')
          .eq('user_id', user!.id)
          .order('name'),
      ]);

      if (accountsResult.error) throw accountsResult.error;
      if (categoriesResult.error) throw categoriesResult.error;

      setAccounts(accountsResult.data || []);
      setCategories(categoriesResult.data || []);

      // Set default account
      if (accountsResult.data && accountsResult.data.length > 0) {
        setDefaultAccount(accountsResult.data[0].id);
      }

      // Set default category
      if (categoriesResult.data && categoriesResult.data.length > 0) {
        setDefaultCategory(categoriesResult.data[0].id);
      }
    } catch (err) {
      console.error('Error fetching accounts and categories:', err);
      setError('Failed to load accounts and categories');
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a CSV file');
      return;
    }

    setLoading(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const lines = text.split('\n').filter(line => line.trim());
        
        if (lines.length < 2) {
          throw new Error('CSV file must have at least a header row and one data row');
        }

        const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
        const data: CSVRow[] = [];

        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
          const row: CSVRow = {};
          
          headers.forEach((header, index) => {
            row[header] = values[index] || '';
          });
          
          data.push(row);
        }

        setCsvHeaders(headers);
        setCsvData(data);
        setStep('mapping');
      } catch (err) {
        console.error('Error parsing CSV:', err);
        setError('Failed to parse CSV file. Please check the format.');
      } finally {
        setLoading(false);
      }
    };

    reader.readAsText(file);
  };

  const handleMappingSubmit = () => {
    if (!fieldMapping.description || !fieldMapping.amount || !fieldMapping.date) {
      setError('Please map at least Description, Amount, and Date fields');
      return;
    }

    setError(null);
    parseTransactions();
  };

  const parseTransactions = () => {
    const parsed: ParsedTransaction[] = [];

    csvData.forEach((row, index) => {
      const errors: string[] = [];
      
      // Parse description
      const description = row[fieldMapping.description]?.trim();
      if (!description) {
        errors.push('Missing description');
      }

      // Parse amount
      let amount = 0;
      const amountStr = row[fieldMapping.amount]?.replace(/[^\d.-]/g, '') || '0';
      amount = parseFloat(amountStr);
      if (isNaN(amount) || amount <= 0) {
        errors.push('Invalid amount');
      }

      // Parse date
      const dateStr = row[fieldMapping.date]?.trim();
      let date = '';
      if (dateStr) {
        try {
          const parsedDate = new Date(dateStr);
          if (isNaN(parsedDate.getTime())) {
            errors.push('Invalid date format');
          } else {
            date = parsedDate.toISOString().split('T')[0];
          }
        } catch {
          errors.push('Invalid date format');
        }
      } else {
        errors.push('Missing date');
      }

      // Parse type
      let type: 'income' | 'expense' = defaultType;
      if (fieldMapping.type && row[fieldMapping.type]) {
        const typeStr = row[fieldMapping.type].toLowerCase().trim();
        if (typeStr.includes('income') || typeStr.includes('credit') || typeStr.includes('+')) {
          type = 'income';
        } else if (typeStr.includes('expense') || typeStr.includes('debit') || typeStr.includes('-')) {
          type = 'expense';
        }
      }

      // Parse account
      let account_id = defaultAccount;
      if (fieldMapping.account_id && row[fieldMapping.account_id]) {
        const accountName = row[fieldMapping.account_id].trim();
        const foundAccount = accounts.find(acc => 
          acc.name.toLowerCase().includes(accountName.toLowerCase())
        );
        if (foundAccount) {
          account_id = foundAccount.id;
        }
      }

      // Parse category
      let category_id = defaultCategory;
      if (fieldMapping.category_id && row[fieldMapping.category_id]) {
        const categoryName = row[fieldMapping.category_id].trim();
        const foundCategory = categories.find(cat => 
          cat.name.toLowerCase().includes(categoryName.toLowerCase())
        );
        if (foundCategory) {
          category_id = foundCategory.id;
        }
      }

      parsed.push({
        description: description || `Transaction ${index + 1}`,
        amount: Math.abs(amount), // Always positive, type determines income/expense
        date,
        type,
        account_id,
        category_id,
        original: row,
        errors,
      });
    });

    setParsedTransactions(parsed);
    setStep('preview');
  };

  const handleImport = async () => {
    const validTransactions = parsedTransactions.filter(t => t.errors.length === 0);
    
    if (validTransactions.length === 0) {
      setError('No valid transactions to import');
      return;
    }

    setImporting(true);
    setError(null);

    try {
      const transactionsToInsert: TransactionInsert[] = validTransactions.map(t => ({
        user_id: user!.id,
        description: t.description,
        amount: t.amount,
        type: t.type,
        account_id: t.account_id,
        category_id: t.category_id || null,
        date: t.date,
      }));

      const { error } = await supabase
        .from('transactions')
        .insert(transactionsToInsert);

      if (error) throw error;

      setSuccess(`Successfully imported ${validTransactions.length} transactions`);
      setStep('complete');
    } catch (err) {
      console.error('Error importing transactions:', err);
      setError('Failed to import transactions');
    } finally {
      setImporting(false);
    }
  };

  const resetImport = () => {
    setCsvData([]);
    setCsvHeaders([]);
    setFieldMapping({
      description: '',
      amount: '',
      date: '',
      type: '',
      account_id: '',
      category_id: '',
    });
    setParsedTransactions([]);
    setStep('upload');
    setError(null);
    setSuccess(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const downloadTemplate = () => {
    const template = 'Description,Amount,Date,Type,Account,Category\n' +
                    'Grocery Shopping,45.67,2024-01-15,expense,Checking,Food\n' +
                    'Salary,3000.00,2024-01-01,income,Checking,Salary\n' +
                    'Gas Station,32.50,2024-01-10,expense,Credit Card,Transportation';
    
    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transaction_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Import Transactions
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Import transactions from CSV files
          </p>
        </div>
        <button
          onClick={downloadTemplate}
          className="flex items-center space-x-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <Download className="h-4 w-4" />
          <span>Download Template</span>
        </button>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-400 mr-2" />
            <p className="text-red-800 dark:text-red-200">{error}</p>
            <button
              onClick={() => setError(null)}
              className="ml-auto text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md p-4">
          <div className="flex items-center">
            <CheckCircle className="h-5 w-5 text-green-400 mr-2" />
            <p className="text-green-800 dark:text-green-200">{success}</p>
            <button
              onClick={() => setSuccess(null)}
              className="ml-auto text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Progress Steps */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          {['upload', 'mapping', 'preview', 'complete'].map((stepName, index) => {
            const isActive = step === stepName;
            const isCompleted = ['upload', 'mapping', 'preview', 'complete'].indexOf(step) > index;
            
            return (
              <div key={stepName} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  isActive ? 'bg-purple-600 text-white' :
                  isCompleted ? 'bg-green-600 text-white' :
                  'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                }`}>
                  {isCompleted ? <CheckCircle className="h-4 w-4" /> : index + 1}
                </div>
                <span className={`ml-2 text-sm font-medium ${
                  isActive ? 'text-purple-600 dark:text-purple-400' :
                  isCompleted ? 'text-green-600 dark:text-green-400' :
                  'text-gray-500 dark:text-gray-400'
                }`}>
                  {stepName.charAt(0).toUpperCase() + stepName.slice(1)}
                </span>
                {index < 3 && (
                  <div className={`w-16 h-0.5 mx-4 ${
                    isCompleted ? 'bg-green-600' : 'bg-gray-200 dark:bg-gray-700'
                  }`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      {step === 'upload' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="text-center">
            <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Upload CSV File
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Select a CSV file containing your transaction data
            </p>
            
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-md flex items-center space-x-2 mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload className="h-5 w-5" />
              <span>{loading ? 'Processing...' : 'Choose File'}</span>
            </button>
            
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
              Supported format: CSV files with headers
            </p>
          </div>
        </div>
      )}

      {step === 'mapping' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
            Map CSV Fields
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Map your CSV columns to transaction fields
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description *
                </label>
                <select
                  value={fieldMapping.description}
                  onChange={(e) => setFieldMapping({ ...fieldMapping, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select column</option>
                  {csvHeaders.map((header) => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Amount *
                </label>
                <select
                  value={fieldMapping.amount}
                  onChange={(e) => setFieldMapping({ ...fieldMapping, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select column</option>
                  {csvHeaders.map((header) => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date *
                </label>
                <select
                  value={fieldMapping.date}
                  onChange={(e) => setFieldMapping({ ...fieldMapping, date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select column</option>
                  {csvHeaders.map((header) => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Type (Optional)
                </label>
                <select
                  value={fieldMapping.type}
                  onChange={(e) => setFieldMapping({ ...fieldMapping, type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select column</option>
                  {csvHeaders.map((header) => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Account (Optional)
                </label>
                <select
                  value={fieldMapping.account_id}
                  onChange={(e) => setFieldMapping({ ...fieldMapping, account_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select column</option>
                  {csvHeaders.map((header) => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Category (Optional)
                </label>
                <select
                  value={fieldMapping.category_id}
                  onChange={(e) => setFieldMapping({ ...fieldMapping, category_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select column</option>
                  {csvHeaders.map((header) => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          
          {/* Default Values */}
          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <h4 className="text-md font-medium text-gray-900 dark:text-white mb-4">
              Default Values
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Default Type
                </label>
                <select
                  value={defaultType}
                  onChange={(e) => setDefaultType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Default Account
                </label>
                <select
                  value={defaultAccount}
                  onChange={(e) => setDefaultAccount(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                >
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Default Category
                </label>
                <select
                  value={defaultCategory}
                  onChange={(e) => setDefaultCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          
          <div className="flex justify-between mt-6">
            <button
              onClick={resetImport}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
            >
              Start Over
            </button>
            <button
              onClick={handleMappingSubmit}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-md"
            >
              Preview Import
            </button>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              Preview Import
            </h3>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {parsedTransactions.filter(t => t.errors.length === 0).length} valid, {parsedTransactions.filter(t => t.errors.length > 0).length} with errors
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Errors
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {parsedTransactions.slice(0, 10).map((transaction, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {transaction.errors.length === 0 ? (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-red-500" />
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {transaction.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {formatCurrency(transaction.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        transaction.type === 'income' 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                      }`}>
                        {transaction.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {transaction.date}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 dark:text-red-400">
                      {transaction.errors.join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {parsedTransactions.length > 10 && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
              Showing first 10 transactions. {parsedTransactions.length - 10} more will be imported.
            </p>
          )}
          
          <div className="flex justify-between mt-6">
            <button
              onClick={() => setStep('mapping')}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
            >
              Back to Mapping
            </button>
            <button
              onClick={handleImport}
              disabled={importing || parsedTransactions.filter(t => t.errors.length === 0).length === 0}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {importing ? 'Importing...' : 'Import Transactions'}
            </button>
          </div>
        </div>
      )}

      {step === 'complete' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="text-center">
            <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Import Complete!
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Your transactions have been successfully imported.
            </p>
            
            <div className="flex justify-center space-x-4">
              <button
                onClick={resetImport}
                className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-md"
              >
                Import More
              </button>
              <button
                onClick={() => window.location.href = '/transactions'}
                className="border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 px-6 py-2 rounded-md"
              >
                View Transactions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Import;