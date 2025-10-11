import React, { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from 'sonner'
import HelpTooltip from '@/components/HelpTooltip'
import { 
  Plus, 
  CreditCard, 
  TrendUp, 
  TrendDown,
  ClockCounterClockwise,
  CurrencyDollar,
  ArrowUpRight,
  ArrowDownRight,
  CalendarBlank,
  MagnifyingGlass,
  Receipt,
  Bank,
  List,
  PiggyBank,
  Wallet,
  Buildings,
  User,
  ArrowsLeftRight,
  Trash,
  FileX,
  FunnelSimple,
  X,
  ArrowsHorizontal
} from '@phosphor-icons/react'

// Enhanced personal finance interfaces with support for person accounts and debt tracking
interface Account {
  id: string
  name: string
  type: 'ASSET' | 'LIABILITY' | 'PERSON' // Added PERSON type for tracking IOUs
  category: 'CASH' | 'BANK' | 'INVESTMENT' | 'CREDIT_CARD' | 'LOAN' | 'OTHER'
  balance: number
  description?: string
  createdAt: string
}

interface Transaction {
  id: string
  description: string
  amount: number
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'DEBT' // Added DEBT type for IOUs
  category: string // e.g., "Salary", "Groceries", "Utilities"
  timestamp: string
  primaryAccountId: string // The main account affected
  secondaryAccountId?: string // Used only for transfers (the destination account)
  debtDirection?: 'THEY_BORROWED' | 'I_BORROWED' // Used only for DEBT transactions
}

function App() {
  // Persistent state using useKV
  const [accounts, setAccounts] = useKV<Account[]>('financial-accounts', [])
  const [transactions, setTransactions] = useKV<Transaction[]>('financial-transactions', [])

  // UI state
  const [activeTab, setActiveTab] = useState('overview')
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false)
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  // Transaction history filters
  const [filterAccount, setFilterAccount] = useState<string>('all')
  const [filterAccountSecondary, setFilterAccountSecondary] = useState<string>('all')
  const [filterMode, setFilterMode] = useState<'single' | 'between'>('single')
  const [filterType, setFilterType] = useState<string>('all')
  const [filterDateFrom, setFilterDateFrom] = useState('')
  const [filterDateTo, setFilterDateTo] = useState('')
  const [filterAmountMin, setFilterAmountMin] = useState('')
  const [filterAmountMax, setFilterAmountMax] = useState('')

  // Form state for new account
  const [newAccountName, setNewAccountName] = useState('')
  const [newAccountType, setNewAccountType] = useState<'ASSET' | 'LIABILITY' | 'PERSON'>('ASSET')
  const [newAccountCategory, setNewAccountCategory] = useState<'CASH' | 'BANK' | 'INVESTMENT' | 'CREDIT_CARD' | 'LOAN' | 'OTHER'>('CASH')
  const [newAccountBalance, setNewAccountBalance] = useState('')
  const [newAccountDescription, setNewAccountDescription] = useState('')

  // Form state for new transaction
  const [transactionAmount, setTransactionAmount] = useState('')
  const [transactionType, setTransactionType] = useState<'INCOME' | 'EXPENSE' | 'TRANSFER' | 'DEBT'>('INCOME')
  const [transactionDescription, setTransactionDescription] = useState('')
  const [transactionCategory, setTransactionCategory] = useState('')
  const [primaryAccountId, setPrimaryAccountId] = useState('')
  const [secondaryAccountId, setSecondaryAccountId] = useState('')
  const [debtDirection, setDebtDirection] = useState<'THEY_BORROWED' | 'I_BORROWED'>('THEY_BORROWED')

  // Loading state
  const [isLoading, setIsLoading] = useState(true)

  // Simulate initial loading
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1000)
    return () => clearTimeout(timer)
  }, [])

  // Calculate financial summaries with enhanced logic for PERSON accounts
  const assetAccounts = (accounts || []).filter(acc => acc.type === 'ASSET')
  const liabilityAccounts = (accounts || []).filter(acc => acc.type === 'LIABILITY')
  const personAccounts = (accounts || []).filter(acc => acc.type === 'PERSON')

  // Calculate total assets including positive person account balances (money owed to you)
  const totalAssets = assetAccounts.reduce((sum, acc) => sum + acc.balance, 0) +
    personAccounts.filter(acc => acc.balance > 0).reduce((sum, acc) => sum + acc.balance, 0)
  
  // Calculate total liabilities including negative person account balances (money you owe)
  const totalLiabilities = liabilityAccounts.reduce((sum, acc) => sum + acc.balance, 0) +
    personAccounts.filter(acc => acc.balance < 0).reduce((sum, acc) => sum + Math.abs(acc.balance), 0)
  
  const netWorth = totalAssets - totalLiabilities

  // Calculate income and expenses from transactions
  const totalIncome = (transactions || [])
    .filter(t => t.type === 'INCOME')
    .reduce((sum, t) => sum + t.amount, 0)
  
  const totalExpenses = (transactions || [])
    .filter(t => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + t.amount, 0)

  // Get transactions for a specific account
  const getAccountTransactions = (accountId: string) => {
    return (transactions || []).filter(t => 
      t.primaryAccountId === accountId || t.secondaryAccountId === accountId
    ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }

  // Helper function to get account name, handling deleted accounts
  const getAccountName = (accountId: string) => {
    if (accountId?.startsWith('DELETED_')) {
      return '[Deleted Account]'
    }
    const account = (accounts || []).find(acc => acc.id === accountId)
    return account?.name || '[Unknown Account]'
  }

  // Predefined categories for better organization (enhanced with Bad Debt category)
  const incomeCategories = ['Salary', 'Bonus', 'Freelance', 'Investment', 'Gift', 'Other Income']
  const expenseCategories = ['Food', 'Transport', 'Utilities', 'Rent', 'Entertainment', 'Shopping', 'Healthcare', 'Bad Debt', 'Other Expense']
  const debtCategories = ['Personal Loan', 'Meal Split', 'Shared Expense', 'Other IOU']

  // Add new account
  const addAccount = () => {
    if (!newAccountName.trim()) {
      toast.error('Please enter an account name')
      return
    }

    const balance = newAccountBalance ? parseFloat(newAccountBalance) : 0
    
    const newAccount: Account = {
      id: Date.now().toString(),
      name: newAccountName.trim(),
      type: newAccountType,
      category: newAccountCategory,
      balance,
      description: newAccountDescription.trim() || undefined,
      createdAt: new Date().toISOString()
    }

    setAccounts(currentAccounts => [...(currentAccounts || []), newAccount])
    
    // Reset form with proper typing
    setNewAccountName('')
    setNewAccountType('ASSET')
    setNewAccountCategory('CASH')
    setNewAccountBalance('')
    setNewAccountDescription('')
    setIsAddAccountModalOpen(false)
    
    toast.success('Account created successfully')
  }

  // Add transaction with enhanced logic for all transaction types
  const addTransaction = () => {
    if (!transactionAmount || !transactionDescription.trim()) {
      toast.error('Please fill in amount and description')
      return
    }

    const amount = parseFloat(transactionAmount)
    if (amount <= 0) {
      toast.error('Transaction amount must be positive')
      return
    }

    // Create base transaction
    const newTransaction: Transaction = {
      id: Date.now().toString(),
      description: transactionDescription.trim(),
      amount,
      type: transactionType,
      category: transactionCategory.trim() || 'General',
      timestamp: new Date().toISOString(),
      primaryAccountId,
      secondaryAccountId: transactionType === 'TRANSFER' ? secondaryAccountId : undefined,
      debtDirection: transactionType === 'DEBT' ? debtDirection : undefined
    }

    // Handle different transaction types with improved logic
    switch (transactionType) {
      case 'INCOME': {
        if (!primaryAccountId) {
          toast.error('Please select an account to deposit to')
          return
        }
        
        const account = (accounts || []).find(acc => acc.id === primaryAccountId)
        if (!account) {
          toast.error('Invalid account selected')
          return
        }

        // Income increases asset account balances
        setAccounts(currentAccounts => 
          (currentAccounts || []).map(acc => 
            acc.id === primaryAccountId 
              ? { ...acc, balance: acc.balance + amount }
              : acc
          )
        )
        break
      }

      case 'EXPENSE': {
        if (!primaryAccountId) {
          toast.error('Please select an account to pay from')
          return
        }
        
        const account = (accounts || []).find(acc => acc.id === primaryAccountId)
        if (!account) {
          toast.error('Invalid account selected')
          return
        }

        // Handle expense differently based on account type
        let balanceChange = 0
        if (account.type === 'ASSET') {
          // Assets decrease when spending money
          balanceChange = -amount
        } else if (account.type === 'LIABILITY') {
          // Liabilities increase when spending on credit
          balanceChange = amount
        }

        setAccounts(currentAccounts => 
          (currentAccounts || []).map(acc => 
            acc.id === primaryAccountId 
              ? { ...acc, balance: acc.balance + balanceChange }
              : acc
          )
        )
        break
      }

      case 'TRANSFER': {
        if (!primaryAccountId || !secondaryAccountId) {
          toast.error('Please select both from and to accounts')
          return
        }

        if (primaryAccountId === secondaryAccountId) {
          toast.error('Cannot transfer to the same account')
          return
        }

        const fromAccount = (accounts || []).find(acc => acc.id === primaryAccountId)
        const toAccount = (accounts || []).find(acc => acc.id === secondaryAccountId)
        
        if (!fromAccount || !toAccount) {
          toast.error('Invalid accounts selected')
          return
        }

        // Transfer: decrease from account, handle to account based on type
        setAccounts(currentAccounts => 
          (currentAccounts || []).map(acc => {
            if (acc.id === primaryAccountId) {
              return { ...acc, balance: acc.balance - amount }
            } else if (acc.id === secondaryAccountId) {
              // Critical bug fix: Handle liability accounts correctly in transfers
              if (acc.type === 'LIABILITY') {
                return { ...acc, balance: acc.balance - amount } // Paying down debt
              } else {
                return { ...acc, balance: acc.balance + amount } // Moving to asset
              }
            }
            return acc
          })
        )
        break
      }

      case 'DEBT': {
        if (!primaryAccountId) {
          toast.error('Please select a person account')
          return
        }

        const account = (accounts || []).find(acc => acc.id === primaryAccountId)
        if (!account || account.type !== 'PERSON') {
          toast.error('Please select a valid person account for debt tracking')
          return
        }

        // Handle debt direction: positive balance = they owe you, negative = you owe them
        const balanceChange = debtDirection === 'THEY_BORROWED' ? amount : -amount
        setAccounts(currentAccounts =>
          (currentAccounts || []).map(acc =>
            acc.id === primaryAccountId
              ? { ...acc, balance: acc.balance + balanceChange }
              : acc
          )
        )
        break
      }
    }

    // Add transaction to history
    setTransactions(currentTransactions => [...(currentTransactions || []), newTransaction])

    // Reset form
    setTransactionAmount('')
    setTransactionType('INCOME')
    setTransactionDescription('')
    setTransactionCategory('')
    setPrimaryAccountId('')
    setSecondaryAccountId('')
    setDebtDirection('THEY_BORROWED')
    setIsTransactionModalOpen(false)

    const actionText = transactionType === 'DEBT' 
      ? `${debtDirection === 'THEY_BORROWED' ? 'Debt logged' : 'IOU recorded'}` 
      : transactionType.toLowerCase()
    toast.success(`${actionText} of $${amount.toFixed(2)} recorded successfully`)
  }

  // Write-off debt functionality for PERSON accounts
  const writeOffDebt = (accountId: string) => {
    const personAccount = (accounts || []).find(acc => acc.id === accountId)
    if (!personAccount || personAccount.type !== 'PERSON' || personAccount.balance <= 0) {
      toast.error('Invalid account for debt write-off')
      return
    }

    const debtAmount = personAccount.balance

    if (window.confirm(`Are you sure you want to write off this debt of $${debtAmount.toLocaleString()}? This will record it as an expense and cannot be undone.`)) {
      // Create expense transaction for the write-off
      const writeOffTransaction: Transaction = {
        id: Date.now().toString(),
        description: `Bad Debt Write-Off for ${personAccount.name}`,
        amount: debtAmount,
        type: 'EXPENSE',
        category: 'Bad Debt',
        timestamp: new Date().toISOString(),
        primaryAccountId: accountId
      }

      // Add the write-off transaction
      setTransactions(currentTransactions => [...(currentTransactions || []), writeOffTransaction])

      // Set the person account balance to zero
      setAccounts(currentAccounts =>
        (currentAccounts || []).map(acc =>
          acc.id === accountId
            ? { ...acc, balance: 0 }
            : acc
        )
      )

      toast.success(`Debt of $${debtAmount.toLocaleString()} written off as an expense`)
    }
  }

  // Delete account functionality with improved user experience
  const deleteAccount = (accountId: string) => {
    const accountToDelete = (accounts || []).find(acc => acc.id === accountId)
    if (!accountToDelete) {
      toast.error('Account not found')
      return
    }

    const accountTransactions = getAccountTransactions(accountId)
    const hasBalance = accountToDelete.balance !== 0
    const hasTransactions = accountTransactions.length > 0

    // Create appropriate warning message
    let warningMessage = 'Are you sure you want to permanently delete this account?'
    
    if (hasBalance && hasTransactions) {
      warningMessage = `This account has a balance of $${Math.abs(accountToDelete.balance).toLocaleString()} and ${accountTransactions.length} transaction(s). Deleting it will:\n\n• Remove the account and its balance from your net worth calculation\n• Keep all transaction history for record-keeping\n\nAre you sure you want to delete "${accountToDelete.name}"?`
    } else if (hasBalance) {
      warningMessage = `This account has a balance of $${Math.abs(accountToDelete.balance).toLocaleString()}. Deleting it will remove this amount from your net worth calculation.\n\nAre you sure you want to delete "${accountToDelete.name}"?`
    } else if (hasTransactions) {
      warningMessage = `This account has ${accountTransactions.length} transaction(s). The transaction history will be preserved for record-keeping.\n\nAre you sure you want to delete "${accountToDelete.name}"?`
    } else {
      warningMessage = `Are you sure you want to delete "${accountToDelete.name}"? This action cannot be undone.`
    }

    if (window.confirm(warningMessage)) {
      // Remove the account
      setAccounts(currentAccounts => 
        (currentAccounts || []).filter(acc => acc.id !== accountId)
      )

      // Update transactions to mark the account as deleted but preserve history
      if (hasTransactions) {
        setTransactions(currentTransactions =>
          (currentTransactions || []).map(transaction => ({
            ...transaction,
            // Mark transactions with deleted account for display purposes
            primaryAccountId: transaction.primaryAccountId === accountId ? 
              `DELETED_${accountId}` : transaction.primaryAccountId,
            secondaryAccountId: transaction.secondaryAccountId === accountId ? 
              `DELETED_${accountId}` : transaction.secondaryAccountId
          }))
        )
      }

      toast.success(`Account "${accountToDelete.name}" deleted successfully`)
    }
  }

  // Filter accounts by search term
  const filteredAccounts = (accounts || []).filter(account =>
    account.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    account.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    account.category.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Filter transactions based on all filter criteria with enhanced account filtering
  const filteredTransactions = (transactions || []).filter(transaction => {
    // Enhanced Account filter with single/between modes
    if (filterMode === 'single' && filterAccount !== 'all') {
      const isInvolvedInTransaction = 
        transaction.primaryAccountId === filterAccount || 
        transaction.secondaryAccountId === filterAccount
      if (!isInvolvedInTransaction) return false
    } else if (filterMode === 'between') {
      // Between two specific accounts - both must be specified and involved
      if (filterAccount === 'all' || filterAccountSecondary === 'all') {
        // If in between mode but accounts not selected, show nothing
        return false
      }
      
      // Check if transaction involves both selected accounts
      const accountIds = [transaction.primaryAccountId, transaction.secondaryAccountId].filter(Boolean)
      const hasFirstAccount = accountIds.includes(filterAccount)
      const hasSecondAccount = accountIds.includes(filterAccountSecondary)
      
      if (!hasFirstAccount || !hasSecondAccount) {
        return false
      }
    }

    // Type filter
    if (filterType !== 'all' && transaction.type !== filterType) {
      return false
    }

    // Date range filter
    const transactionDate = new Date(transaction.timestamp)
    if (filterDateFrom) {
      const fromDate = new Date(filterDateFrom)
      if (transactionDate < fromDate) return false
    }
    if (filterDateTo) {
      const toDate = new Date(filterDateTo)
      toDate.setHours(23, 59, 59, 999) // Include the entire day
      if (transactionDate > toDate) return false
    }

    // Amount range filter
    if (filterAmountMin && transaction.amount < parseFloat(filterAmountMin)) {
      return false
    }
    if (filterAmountMax && transaction.amount > parseFloat(filterAmountMax)) {
      return false
    }

    return true
  })

  // Clear all filters function
  const clearAllFilters = () => {
    setFilterAccount('all')
    setFilterAccountSecondary('all')
    setFilterMode('single')
    setFilterType('all')
    setFilterDateFrom('')
    setFilterDateTo('')
    setFilterAmountMin('')
    setFilterAmountMax('')
  }

  // Check if any filters are active
  const hasActiveFilters = filterAccount !== 'all' || filterAccountSecondary !== 'all' || 
    filterMode !== 'single' || filterType !== 'all' || 
    filterDateFrom || filterDateTo || filterAmountMin || filterAmountMax

  // Get account icon based on category and type
  const getAccountIcon = (category: string, type?: string) => {
    if (type === 'PERSON') return <User className="h-5 w-5" />
    
    switch (category) {
      case 'CASH': return <Wallet className="h-5 w-5" />
      case 'BANK': return <Bank className="h-5 w-5" />
      case 'INVESTMENT': return <PiggyBank className="h-5 w-5" />
      case 'CREDIT_CARD': return <CreditCard className="h-5 w-5" />
      case 'LOAN': return <Receipt className="h-5 w-5" />
      default: return <Buildings className="h-5 w-5" />
    }
  }

  // Loading screen
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent mx-auto mb-6"></div>
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Loading Finance Tracker</h2>
          <p className="text-slate-600">Setting up your personal finance dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto p-4 sm:p-6 max-w-7xl">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 mb-2">Personal Finance Tracker</h1>
          <p className="text-base sm:text-lg text-slate-600">Simple and intuitive personal finance management</p>
        </div>

        {/* Net Worth Card with Help Tooltip */}
        <Card className="mb-6 sm:mb-8 bg-gradient-to-r from-blue-600 to-purple-700 text-white border-0 shadow-xl">
          <CardContent className="p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 lg:gap-0">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-blue-100 text-sm font-medium">Total Net Worth</p>
                  <HelpTooltip content="Your Net Worth is the value of everything you own (Assets) minus everything you owe (Liabilities). It's a snapshot of your overall financial health." />
                </div>
                <p className="text-2xl sm:text-3xl lg:text-4xl font-bold">${netWorth.toLocaleString()}</p>
                <p className="text-blue-100 text-sm mt-2">
                  {netWorth >= 0 ? 'Positive Financial Position' : 'Requires Attention'}
                </p>
              </div>
              <div className="flex items-center justify-center lg:justify-end space-x-3 sm:space-x-4 pt-4 lg:pt-0 border-t lg:border-t-0 border-blue-400/30">
                <div className="text-center">
                  <p className="text-lg sm:text-xl lg:text-2xl font-bold">${totalAssets.toLocaleString()}</p>
                  <p className="text-blue-100 text-xs sm:text-sm">Assets</p>
                </div>
                <div className="text-blue-200 text-lg sm:text-xl lg:text-2xl">-</div>
                <div className="text-center">
                  <p className="text-lg sm:text-xl lg:text-2xl font-bold">${totalLiabilities.toLocaleString()}</p>
                  <p className="text-blue-100 text-xs sm:text-sm">Liabilities</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4 sm:mb-6">
          <TabsList className="grid w-full grid-cols-3 mb-4 sm:mb-6 bg-white shadow-lg h-auto">
            <TabsTrigger value="overview" className="flex items-center gap-1 sm:gap-2 py-2 sm:py-3 text-xs sm:text-sm">
              <CurrencyDollar size={14} className="sm:w-4 sm:h-4" />
              <span className="hidden xs:inline sm:inline">Overview</span>
              <span className="xs:hidden sm:hidden">Home</span>
            </TabsTrigger>
            <TabsTrigger value="accounts" className="flex items-center gap-1 sm:gap-2 py-2 sm:py-3 text-xs sm:text-sm">
              <Bank size={14} className="sm:w-4 sm:h-4" />
              <span>Accounts</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-1 sm:gap-2 py-2 sm:py-3 text-xs sm:text-sm">
              <ClockCounterClockwise size={14} className="sm:w-4 sm:h-4" />
              <span>History</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4 sm:space-y-6">
            {/* Financial Summary Cards with Help Tooltips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <Card className="bg-white shadow-lg border-0 hover:shadow-xl transition-shadow">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-slate-600">Total Assets</p>
                        <HelpTooltip content="Assets are resources with economic value that you own, such as cash, bank accounts, investments, or money others owe you." />
                      </div>
                      <p className="text-xl sm:text-2xl font-bold text-emerald-600">${totalAssets.toLocaleString()}</p>
                    </div>
                    <TrendUp className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-600 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white shadow-lg border-0 hover:shadow-xl transition-shadow">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-slate-600">Total Liabilities</p>
                        <HelpTooltip content="Liabilities are debts or financial obligations you owe to others, such as credit card debt, loans, or money you borrowed." />
                      </div>
                      <p className="text-xl sm:text-2xl font-bold text-red-600">${totalLiabilities.toLocaleString()}</p>
                    </div>
                    <TrendDown className="h-6 w-6 sm:h-8 sm:w-8 text-red-600 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white shadow-lg border-0 hover:shadow-xl transition-shadow">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-slate-600">Total Income</p>
                        <HelpTooltip content="This shows your total income over time based on the income transactions you've recorded in the app." />
                      </div>
                      <p className="text-xl sm:text-2xl font-bold text-emerald-600">${totalIncome.toLocaleString()}</p>
                    </div>
                    <ArrowUpRight className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-600 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white shadow-lg border-0 hover:shadow-xl transition-shadow">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-slate-600">Total Expenses</p>
                        <HelpTooltip content="This shows your total spending over time based on the expense transactions you've recorded in the app." />
                      </div>
                      <p className="text-xl sm:text-2xl font-bold text-red-600">${totalExpenses.toLocaleString()}</p>
                    </div>
                    <ArrowDownRight className="h-6 w-6 sm:h-8 sm:w-8 text-red-600 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card className="bg-white shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-slate-900">
                  <ClockCounterClockwise size={20} />
                  Recent Transactions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-64">
                  {(transactions || []).length === 0 ? (
                    <div className="text-center py-8">
                      <Receipt className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                      <p className="text-slate-600">No transactions yet</p>
                      <p className="text-sm text-slate-500">Add accounts and start recording transactions</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {(transactions || [])
                        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                        .slice(0, 10)
                        .map((transaction) => {
                          return (
                            <div key={transaction.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-full ${
                                  transaction.type === 'INCOME' ? 'bg-emerald-100' : 
                                  transaction.type === 'EXPENSE' ? 'bg-red-100' : 
                                  transaction.type === 'DEBT' ? 'bg-purple-100' : 'bg-blue-100'
                                }`}>
                                  {transaction.type === 'INCOME' ? 
                                    <ArrowUpRight className="h-4 w-4 text-emerald-600" /> :
                                    transaction.type === 'EXPENSE' ?
                                    <ArrowDownRight className="h-4 w-4 text-red-600" /> :
                                    transaction.type === 'DEBT' ?
                                    <User className="h-4 w-4 text-purple-600" /> :
                                    <ArrowsLeftRight className="h-4 w-4 text-blue-600" />
                                  }
                                </div>
                                <div>
                                  <p className="font-medium text-slate-900">{transaction.description}</p>
                                  <p className="text-sm text-slate-600">{getAccountName(transaction.primaryAccountId)}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className={`font-semibold ${
                                  transaction.type === 'INCOME' ? 'text-emerald-600' : 
                                  transaction.type === 'EXPENSE' ? 'text-red-600' : 
                                  transaction.type === 'DEBT' ? 'text-purple-600' : 'text-blue-600'
                                }`}>
                                  {transaction.type === 'INCOME' ? '+' : 
                                   transaction.type === 'EXPENSE' ? '-' : 
                                   transaction.type === 'DEBT' ? 
                                     (transaction.debtDirection === 'THEY_BORROWED' ? '+' : '-') : ''}${transaction.amount.toLocaleString()}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {new Date(transaction.timestamp).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                          )
                        })}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Accounts Tab */}
          <TabsContent value="accounts" className="space-y-4 sm:space-y-6">
            <div className="flex flex-col gap-4 items-start">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">My Accounts</h2>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial sm:min-w-[250px]">
                  <MagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
                  <Input
                    placeholder="Search accounts..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-white shadow-md border-slate-200"
                  />
                </div>
                <Button 
                  onClick={() => setIsAddAccountModalOpen(true)} 
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-lg justify-center sm:justify-start"
                >
                  <Plus size={16} />
                  Add Account
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {['ASSET', 'LIABILITY', 'PERSON'].map((type) => {
                const typeAccounts = filteredAccounts.filter(acc => acc.type === type)
                const typeTotal = typeAccounts.reduce((sum, acc) => sum + acc.balance, 0)
                
                const getTypeStyles = (type: string) => {
                  switch (type) {
                    case 'ASSET': return {
                      header: 'bg-emerald-50 border-b border-emerald-100',
                      title: 'text-emerald-700',
                      icon: 'bg-emerald-100',
                      button: 'bg-emerald-600 hover:bg-emerald-700'
                    }
                    case 'LIABILITY': return {
                      header: 'bg-red-50 border-b border-red-100',
                      title: 'text-red-700',
                      icon: 'bg-red-100',
                      button: 'bg-red-600 hover:bg-red-700'
                    }
                    case 'PERSON': return {
                      header: 'bg-blue-50 border-b border-blue-100',
                      title: 'text-blue-700',
                      icon: 'bg-blue-100',
                      button: 'bg-blue-600 hover:bg-blue-700'
                    }
                    default: return {
                      header: 'bg-slate-50 border-b border-slate-100',
                      title: 'text-slate-700',
                      icon: 'bg-slate-100',
                      button: 'bg-slate-600 hover:bg-slate-700'
                    }
                  }
                }
                
                const styles = getTypeStyles(type)
                
                return typeAccounts.length > 0 && (
                  <Card key={type} className="bg-white shadow-lg border-0">
                    <CardHeader className={styles.header}>
                      <CardTitle className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${styles.title}`}>
                        <div className="flex items-center gap-2">
                          {type === 'ASSET' && <TrendUp size={20} />}
                          {type === 'LIABILITY' && <TrendDown size={20} />}
                          {type === 'PERSON' && <User size={20} />}
                          <span className="text-sm sm:text-base">{type} ACCOUNTS</span>
                        </div>
                        <span className="text-lg font-bold">
                          ${type === 'PERSON' && typeTotal < 0 ? 
                            `(${Math.abs(typeTotal).toLocaleString()})` : 
                            typeTotal.toLocaleString()
                          }
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="space-y-0">
                        {typeAccounts.map((account) => (
                          <div key={account.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 border-b last:border-b-0 hover:bg-slate-50 transition-colors space-y-3 sm:space-y-0">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className={`p-2 rounded-lg ${styles.icon} flex-shrink-0`}>
                                {getAccountIcon(account.category, account.type)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-slate-900 truncate">{account.name}</p>
                                <p className="text-sm text-slate-600">
                                  {account.type === 'PERSON' ? 
                                    (account.balance > 0 ? 'Owes you' : account.balance < 0 ? 'You owe' : 'Even') :
                                    account.category
                                  } • {getAccountTransactions(account.id).length} transactions
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                              <div className="text-left sm:text-right">
                                <p className={`text-lg font-bold ${
                                  account.type === 'PERSON' ? 
                                    (account.balance > 0 ? 'text-emerald-600' : account.balance < 0 ? 'text-red-600' : 'text-slate-900') :
                                    'text-slate-900'
                                }`}>
                                  {account.type === 'PERSON' && account.balance < 0 ? 
                                    `($${Math.abs(account.balance).toLocaleString()})` :
                                    `$${account.balance.toLocaleString()}`
                                  }
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {/* Write-off button for PERSON accounts with positive balance */}
                                {account.type === 'PERSON' && account.balance > 0 && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => writeOffDebt(account.id)}
                                    className="flex items-center gap-1 border-orange-200 text-orange-700 hover:bg-orange-50 hover:border-orange-300 text-xs sm:text-sm"
                                  >
                                    <FileX size={14} />
                                    <span className="hidden sm:inline">Write-Off</span>
                                  </Button>
                                )}
                                
                                {/* Transaction button */}
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setPrimaryAccountId(account.id)
                                    setIsTransactionModalOpen(true)
                                  }}
                                  className={`flex items-center gap-1 ${styles.button} text-white text-xs sm:text-sm`}
                                >
                                  <Plus size={14} />
                                  <span className="hidden sm:inline">{account.type === 'PERSON' ? 'IOU' : 'Transaction'}</span>
                                </Button>
                                
                                {/* Delete button */}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => deleteAccount(account.id)}
                                  className="flex items-center gap-1 border-red-200 text-red-700 hover:bg-red-50 hover:border-red-300 text-xs sm:text-sm"
                                >
                                  <Trash size={14} />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>

          {/* Transaction History Tab */}
          <TabsContent value="history" className="space-y-6">
            <div className="flex flex-col xl:flex-row gap-6">
              {/* Filters Panel */}
              <Card className="xl:w-80 bg-white shadow-lg border-0">
                <CardHeader className="pb-4">
                  <CardTitle className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-slate-900">
                    <div className="flex items-center gap-2">
                      <FunnelSimple size={20} />
                      <span className="text-lg">Filters</span>
                    </div>
                    {hasActiveFilters && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={clearAllFilters}
                        className="flex items-center gap-1 text-xs border-slate-200 text-slate-600 hover:bg-slate-50 self-start sm:self-auto"
                      >
                        <X size={12} />
                        Clear All
                      </Button>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Filter Mode Selection */}
                  <div>
                    <Label className="text-sm font-medium text-slate-700">Filter Mode</Label>
                    <Select value={filterMode} onValueChange={(value: 'single' | 'between') => {
                      setFilterMode(value)
                      // Reset account filters when switching modes
                      setFilterAccount('all')
                      setFilterAccountSecondary('all')
                    }}>
                      <SelectTrigger className="bg-white border-slate-200 mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="single">Single Account</SelectItem>
                        <SelectItem value="between">Between Two Accounts</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Account Filter(s) based on mode */}
                  {filterMode === 'single' ? (
                    <div>
                      <Label className="text-sm font-medium text-slate-700">Account</Label>
                      <Select value={filterAccount} onValueChange={setFilterAccount}>
                        <SelectTrigger className="bg-white border-slate-200 mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white max-h-60">
                          <SelectItem value="all">All Accounts</SelectItem>
                          {/* Group accounts by type for better organization */}
                          {(accounts || []).filter(acc => acc.type === 'ASSET').length > 0 && (
                            <>
                              <SelectItem value="assets-separator" disabled className="font-semibold text-emerald-700">
                                — ASSET ACCOUNTS —
                              </SelectItem>
                              {(accounts || []).filter(acc => acc.type === 'ASSET').map(account => (
                                <SelectItem key={account.id} value={account.id}>
                                  {account.name} (${account.balance.toLocaleString()})
                                </SelectItem>
                              ))}
                            </>
                          )}
                          {(accounts || []).filter(acc => acc.type === 'LIABILITY').length > 0 && (
                            <>
                              <SelectItem value="liability-separator" disabled className="font-semibold text-red-700">
                                — LIABILITY ACCOUNTS —
                              </SelectItem>
                              {(accounts || []).filter(acc => acc.type === 'LIABILITY').map(account => (
                                <SelectItem key={account.id} value={account.id}>
                                  {account.name} (${account.balance.toLocaleString()})
                                </SelectItem>
                              ))}
                            </>
                          )}
                          {(accounts || []).filter(acc => acc.type === 'PERSON').length > 0 && (
                            <>
                              <SelectItem value="person-separator" disabled className="font-semibold text-blue-700">
                                — PERSON ACCOUNTS —
                              </SelectItem>
                              {(accounts || []).filter(acc => acc.type === 'PERSON').map(account => (
                                <SelectItem key={account.id} value={account.id}>
                                  {account.name} (${account.balance.toLocaleString()})
                                </SelectItem>
                              ))}
                            </>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <>
                      <div>
                        <Label className="text-sm font-medium text-slate-700">First Account</Label>
                        <Select value={filterAccount} onValueChange={setFilterAccount}>
                          <SelectTrigger className="bg-white border-slate-200 mt-1">
                            <SelectValue placeholder="Select first account" />
                          </SelectTrigger>
                          <SelectContent className="bg-white max-h-60">
                            <SelectItem value="all">Select account...</SelectItem>
                            {/* Group accounts by type for better organization */}
                            {(accounts || []).filter(acc => acc.type === 'ASSET').length > 0 && (
                              <>
                                <SelectItem value="assets-separator" disabled className="font-semibold text-emerald-700">
                                  — ASSET ACCOUNTS —
                                </SelectItem>
                                {(accounts || []).filter(acc => acc.type === 'ASSET').map(account => (
                                  <SelectItem key={account.id} value={account.id}>
                                    {account.name} (${account.balance.toLocaleString()})
                                  </SelectItem>
                                ))}
                              </>
                            )}
                            {(accounts || []).filter(acc => acc.type === 'LIABILITY').length > 0 && (
                              <>
                                <SelectItem value="liability-separator" disabled className="font-semibold text-red-700">
                                  — LIABILITY ACCOUNTS —
                                </SelectItem>
                                {(accounts || []).filter(acc => acc.type === 'LIABILITY').map(account => (
                                  <SelectItem key={account.id} value={account.id}>
                                    {account.name} (${account.balance.toLocaleString()})
                                  </SelectItem>
                                ))}
                              </>
                            )}
                            {(accounts || []).filter(acc => acc.type === 'PERSON').length > 0 && (
                              <>
                                <SelectItem value="person-separator" disabled className="font-semibold text-blue-700">
                                  — PERSON ACCOUNTS —
                                </SelectItem>
                                {(accounts || []).filter(acc => acc.type === 'PERSON').map(account => (
                                  <SelectItem key={account.id} value={account.id}>
                                    {account.name} (${account.balance.toLocaleString()})
                                  </SelectItem>
                                ))}
                              </>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label className="text-sm font-medium text-slate-700">Second Account</Label>
                        <Select value={filterAccountSecondary} onValueChange={setFilterAccountSecondary}>
                          <SelectTrigger className="bg-white border-slate-200 mt-1">
                            <SelectValue placeholder="Select second account" />
                          </SelectTrigger>
                          <SelectContent className="bg-white max-h-60">
                            <SelectItem value="all">Select account...</SelectItem>
                            {/* Group available accounts by type (excluding first account) */}
                            {(accounts || []).filter(acc => acc.id !== filterAccount && acc.type === 'ASSET').length > 0 && (
                              <>
                                <SelectItem value="assets-separator" disabled className="font-semibold text-emerald-700">
                                  — ASSET ACCOUNTS —
                                </SelectItem>
                                {(accounts || []).filter(acc => acc.id !== filterAccount && acc.type === 'ASSET').map(account => (
                                  <SelectItem key={account.id} value={account.id}>
                                    {account.name} (${account.balance.toLocaleString()})
                                  </SelectItem>
                                ))}
                              </>
                            )}
                            {(accounts || []).filter(acc => acc.id !== filterAccount && acc.type === 'LIABILITY').length > 0 && (
                              <>
                                <SelectItem value="liability-separator" disabled className="font-semibold text-red-700">
                                  — LIABILITY ACCOUNTS —
                                </SelectItem>
                                {(accounts || []).filter(acc => acc.id !== filterAccount && acc.type === 'LIABILITY').map(account => (
                                  <SelectItem key={account.id} value={account.id}>
                                    {account.name} (${account.balance.toLocaleString()})
                                  </SelectItem>
                                ))}
                              </>
                            )}
                            {(accounts || []).filter(acc => acc.id !== filterAccount && acc.type === 'PERSON').length > 0 && (
                              <>
                                <SelectItem value="person-separator" disabled className="font-semibold text-blue-700">
                                  — PERSON ACCOUNTS —
                                </SelectItem>
                                {(accounts || []).filter(acc => acc.id !== filterAccount && acc.type === 'PERSON').map(account => (
                                  <SelectItem key={account.id} value={account.id}>
                                    {account.name} (${account.balance.toLocaleString()})
                                  </SelectItem>
                                ))}
                              </>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {filterAccount !== 'all' && filterAccountSecondary !== 'all' && (
                        <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <p className="text-sm text-blue-700">
                            <strong>Showing transactions between:</strong><br />
                            <span className="flex items-center gap-2 mt-1">
                              {getAccountName(filterAccount)} 
                              <ArrowsHorizontal size={14} className="text-blue-500" />
                              {getAccountName(filterAccountSecondary)}
                            </span>
                          </p>
                        </div>
                      )}
                    </>
                  )}

                  {/* Transaction Type Filter */}
                  <div>
                    <Label className="text-sm font-medium text-slate-700">Transaction Type</Label>
                    <Select value={filterType} onValueChange={setFilterType}>
                      <SelectTrigger className="bg-white border-slate-200 mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="INCOME">Income</SelectItem>
                        <SelectItem value="EXPENSE">Expense</SelectItem>
                        <SelectItem value="TRANSFER">Transfer</SelectItem>
                        <SelectItem value="DEBT">Debt/IOU</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Date Range Filter */}
                  <div>
                    <Label className="text-sm font-medium text-slate-700">Date Range</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                      <Input
                        type="date"
                        placeholder="From date"
                        value={filterDateFrom}
                        onChange={(e) => setFilterDateFrom(e.target.value)}
                        className="bg-white border-slate-200 text-sm"
                      />
                      <Input
                        type="date"
                        placeholder="To date"
                        value={filterDateTo}
                        onChange={(e) => setFilterDateTo(e.target.value)}
                        className="bg-white border-slate-200 text-sm"
                      />
                    </div>
                  </div>

                  {/* Amount Range Filter */}
                  <div>
                    <Label className="text-sm font-medium text-slate-700">Amount Range</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Min amount"
                        value={filterAmountMin}
                        onChange={(e) => setFilterAmountMin(e.target.value)}
                        className="bg-white border-slate-200 text-sm"
                      />
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Max amount"
                        value={filterAmountMax}
                        onChange={(e) => setFilterAmountMax(e.target.value)}
                        className="bg-white border-slate-200 text-sm"
                      />
                    </div>
                  </div>

                  {/* Filter Summary */}
                  {hasActiveFilters && (
                    <div className="pt-4 border-t border-slate-200">
                      <p className="text-sm text-slate-600 mb-2">Active Filters:</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                        {filterMode === 'between' && (
                          <Badge variant="secondary" className="text-xs justify-self-start">
                            Mode: Between Accounts
                          </Badge>
                        )}
                        {filterAccount !== 'all' && (
                          <Badge variant="secondary" className="text-xs justify-self-start">
                            {filterMode === 'single' ? 'Account' : 'First'}: {getAccountName(filterAccount)}
                          </Badge>
                        )}
                        {filterAccountSecondary !== 'all' && filterMode === 'between' && (
                          <Badge variant="secondary" className="text-xs justify-self-start">
                            Second: {getAccountName(filterAccountSecondary)}
                          </Badge>
                        )}
                        {filterType !== 'all' && (
                          <Badge variant="secondary" className="text-xs justify-self-start">
                            Type: {filterType}
                          </Badge>
                        )}
                        {(filterDateFrom || filterDateTo) && (
                          <Badge variant="secondary" className="text-xs justify-self-start">
                            Date: {filterDateFrom || '...'} to {filterDateTo || '...'}
                          </Badge>
                        )}
                        {(filterAmountMin || filterAmountMax) && (
                          <Badge variant="secondary" className="text-xs justify-self-start">
                            Amount: ${filterAmountMin || '0'} - ${filterAmountMax || '∞'}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Transaction List */}
              <div className="flex-1">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Transaction History</h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Showing {filteredTransactions.length} of {(transactions || []).length} transactions
                      {filterMode === 'between' && filterAccount !== 'all' && filterAccountSecondary !== 'all' && (
                        <span className="block mt-1 text-blue-600 font-medium">
                          Transactions between {getAccountName(filterAccount)} and {getAccountName(filterAccountSecondary)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <Card className="bg-white shadow-lg border-0">
                  <CardContent className="p-0">
                    <ScrollArea className="h-96">
                      {filteredTransactions.length === 0 ? (
                        <div className="text-center py-12">
                          <Receipt className="h-16 w-16 text-slate-400 mx-auto mb-4" />
                          <p className="text-slate-600 text-lg mb-2">
                            {(transactions || []).length === 0 ? 'No transactions recorded yet' : 'No transactions match your filters'}
                          </p>
                          <p className="text-slate-500">
                            {(transactions || []).length === 0 ? 
                              'Start by adding accounts and recording transactions' : 
                              'Try adjusting your filter criteria'
                            }
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-0">
                          {filteredTransactions
                            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                            .map((transaction) => {
                              return (
                                <div key={transaction.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 sm:p-6 border-b last:border-b-0 hover:bg-slate-50 transition-colors space-y-3 sm:space-y-0">
                                  <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1">
                                    <div className={`p-2 sm:p-3 rounded-full flex-shrink-0 ${
                                      transaction.type === 'INCOME' ? 'bg-emerald-100' : 
                                      transaction.type === 'EXPENSE' ? 'bg-red-100' : 
                                      transaction.type === 'DEBT' ? 'bg-purple-100' : 'bg-blue-100'
                                    }`}>
                                      {transaction.type === 'INCOME' ? 
                                        <ArrowUpRight className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600" /> :
                                        transaction.type === 'EXPENSE' ?
                                        <ArrowDownRight className="h-4 w-4 sm:h-5 sm:w-5 text-red-600" /> :
                                        transaction.type === 'DEBT' ?
                                        <User className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" /> :
                                        <ArrowsLeftRight className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                                      }
                                    </div>
                                    <div className="space-y-1 min-w-0 flex-1">
                                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                                        <p className="font-semibold text-slate-900 truncate">{transaction.description}</p>
                                        <Badge variant="outline" className="text-xs self-start sm:self-auto flex-shrink-0">
                                          {transaction.type === 'DEBT' ? 
                                            (transaction.debtDirection === 'THEY_BORROWED' ? 'THEY BORROWED' : 'I BORROWED') :
                                            transaction.type
                                          }
                                        </Badge>
                                      </div>
                                      <p className="text-sm text-slate-600">
                                        {transaction.type === 'TRANSFER' ? (
                                          <>
                                            {getAccountName(transaction.primaryAccountId)} → {getAccountName(transaction.secondaryAccountId || '')}
                                          </>
                                        ) : transaction.type === 'DEBT' ? (
                                          <>
                                            {transaction.debtDirection === 'THEY_BORROWED' ? 
                                              `${getAccountName(transaction.primaryAccountId)} borrowed from you` :
                                              `You borrowed from ${getAccountName(transaction.primaryAccountId)}`
                                            }
                                          </>
                                        ) : (
                                          <>
                                            Account: {getAccountName(transaction.primaryAccountId)}
                                            {transaction.secondaryAccountId && (
                                              <span> → {getAccountName(transaction.secondaryAccountId)}</span>
                                            )}
                                          </>
                                        )}
                                      </p>
                                      {transaction.category && (
                                        <p className="text-sm text-slate-500">Category: {transaction.category}</p>
                                      )}
                                    </div>
                                  </div>
                                  <div className="text-left sm:text-right space-y-1 flex-shrink-0">
                                    <p className={`text-lg sm:text-xl font-bold ${
                                      transaction.type === 'INCOME' ? 'text-emerald-600' : 
                                      transaction.type === 'EXPENSE' ? 'text-red-600' : 
                                      transaction.type === 'DEBT' ? 'text-purple-600' : 'text-blue-600'
                                    }`}>
                                      {transaction.type === 'INCOME' ? '+' : 
                                       transaction.type === 'EXPENSE' ? '-' : 
                                       transaction.type === 'DEBT' ? 
                                         (transaction.debtDirection === 'THEY_BORROWED' ? '+' : '-') : ''}${transaction.amount.toLocaleString()}
                                    </p>
                                    <div className="flex items-center gap-2 text-sm text-slate-500">
                                      <CalendarBlank size={14} />
                                      <span className="truncate">
                                        {new Date(transaction.timestamp).toLocaleDateString()} {new Date(transaction.timestamp).toLocaleTimeString()}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              )
                            })}
                        </div>
                      )}
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Add Account Modal with Enhanced UI and Help Tooltips */}
        <Dialog open={isAddAccountModalOpen} onOpenChange={setIsAddAccountModalOpen}>
          <DialogContent className="sm:max-w-md bg-white">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-slate-900">
                <Bank size={20} />
                Create New Account
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="account-name" className="text-slate-700">Account Name *</Label>
                <Input
                  id="account-name"
                  placeholder="e.g., Cash, Checking Account, Credit Card, John Doe"
                  value={newAccountName}
                  onChange={(e) => setNewAccountName(e.target.value)}
                  className="bg-white border-slate-200"
                />
              </div>
              
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Label htmlFor="account-type" className="text-slate-700">Account Type *</Label>
                  <HelpTooltip content="'Asset' for things you own (e.g., Bank Account), 'Liability' for debts you owe (e.g., Credit Card), and 'Person' for tracking money between you and someone else." />
                </div>
                <Select value={newAccountType} onValueChange={(value: any) => setNewAccountType(value)}>
                  <SelectTrigger className="bg-white border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="ASSET">Asset</SelectItem>
                    <SelectItem value="LIABILITY">Liability</SelectItem>
                    <SelectItem value="PERSON">Person</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Label htmlFor="account-category" className="text-slate-700">Category</Label>
                  <HelpTooltip content="Choose a category that best describes the account. This helps with organization and reporting." />
                </div>
                <Select value={newAccountCategory} onValueChange={(value: any) => setNewAccountCategory(value)}>
                  <SelectTrigger className="bg-white border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="BANK">Bank</SelectItem>
                    <SelectItem value="INVESTMENT">Investment</SelectItem>
                    <SelectItem value="CREDIT_CARD">Credit Card</SelectItem>
                    <SelectItem value="LOAN">Loan</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="initial-balance" className="text-slate-700">Opening Balance</Label>
                <Input
                  id="initial-balance"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={newAccountBalance}
                  onChange={(e) => setNewAccountBalance(e.target.value)}
                  className="bg-white border-slate-200"
                />
              </div>

              <div>
                <Label htmlFor="account-description" className="text-slate-700">Description</Label>
                <Textarea
                  id="account-description"
                  placeholder="Optional description..."
                  value={newAccountDescription}
                  onChange={(e) => setNewAccountDescription(e.target.value)}
                  rows={2}
                  className="bg-white border-slate-200"
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsAddAccountModalOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={addAccount} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
                  Create Account
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Enhanced Transaction Modal with All Transaction Types and Help Tooltips */}
        <Dialog open={isTransactionModalOpen} onOpenChange={setIsTransactionModalOpen}>
          <DialogContent className="sm:max-w-lg bg-white">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-slate-900">
                <Receipt size={20} />
                Add Transaction
                {primaryAccountId && (
                  <span className="font-normal text-slate-600"> for {(accounts || []).find(acc => acc.id === primaryAccountId)?.name}</span>
                )}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Label htmlFor="transaction-type" className="text-slate-700">Transaction Type *</Label>
                  <HelpTooltip content={
                    transactionType === 'INCOME' ? 
                      "Record any money you receive. This will increase the balance of the selected asset account. Ex: Receiving your monthly salary." :
                    transactionType === 'EXPENSE' ?
                      "Record any money you spend. This will decrease an asset's balance or increase a liability's balance. Ex: Buying groceries with your debit card." :
                    transactionType === 'TRANSFER' ?
                      "Record money moved between your own accounts. Ex: Moving money from your Checking account to your Savings account." :
                    transactionType === 'DEBT' ?
                      "Track money borrowed or lent without affecting your cash/bank balances directly. Use this to manage IOUs with a 'Person' account. Ex: Logging that you spotted a friend $20 for lunch." :
                      "Select a transaction type to see specific help."
                  } />
                </div>
                <Select value={transactionType} onValueChange={(value: any) => setTransactionType(value)}>
                  <SelectTrigger className="bg-white border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="INCOME">Income</SelectItem>
                    <SelectItem value="EXPENSE">Expense</SelectItem>
                    <SelectItem value="TRANSFER">Transfer</SelectItem>
                    <SelectItem value="DEBT">Log Debt/IOU</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="transaction-amount" className="text-slate-700">Amount *</Label>
                <Input
                  id="transaction-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={transactionAmount}
                  onChange={(e) => setTransactionAmount(e.target.value)}
                  className="bg-white border-slate-200"
                />
              </div>

              {/* Conditional fields based on transaction type */}
              {transactionType === 'INCOME' && (
                <div>
                  <Label htmlFor="deposit-account" className="text-slate-700">Deposit to Account *</Label>
                  <Select value={primaryAccountId} onValueChange={setPrimaryAccountId}>
                    <SelectTrigger className="bg-white border-slate-200">
                      <SelectValue placeholder="Select account to deposit to" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      {(accounts || []).filter(acc => acc.type === 'ASSET').map(account => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.name} (${account.balance.toLocaleString()})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {transactionType === 'EXPENSE' && (
                <div>
                  <Label htmlFor="pay-from-account" className="text-slate-700">Pay from Account *</Label>
                  <Select value={primaryAccountId} onValueChange={setPrimaryAccountId}>
                    <SelectTrigger className="bg-white border-slate-200">
                      <SelectValue placeholder="Select account to pay from" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      {(accounts || []).map(account => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.name} (${account.balance.toLocaleString()})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {transactionType === 'TRANSFER' && (
                <>
                  <div>
                    <Label htmlFor="from-account" className="text-slate-700">From Account *</Label>
                    <Select value={primaryAccountId} onValueChange={setPrimaryAccountId}>
                      <SelectTrigger className="bg-white border-slate-200">
                        <SelectValue placeholder="Select account to transfer from" />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        {(accounts || []).filter(acc => acc.type === 'ASSET').map(account => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.name} (${account.balance.toLocaleString()})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="to-account" className="text-slate-700">To Account *</Label>
                    <Select value={secondaryAccountId} onValueChange={setSecondaryAccountId}>
                      <SelectTrigger className="bg-white border-slate-200">
                        <SelectValue placeholder="Select account to transfer to" />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        {(accounts || []).filter(acc => acc.id !== primaryAccountId).map(account => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.name} (${account.balance.toLocaleString()})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}

              {transactionType === 'DEBT' && (
                <>
                  <div>
                    <Label htmlFor="person-account" className="text-slate-700">Person Account *</Label>
                    <Select value={primaryAccountId} onValueChange={setPrimaryAccountId}>
                      <SelectTrigger className="bg-white border-slate-200">
                        <SelectValue placeholder="Select person account" />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        {(accounts || []).filter(acc => acc.type === 'PERSON').map(account => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.name} (Balance: ${account.balance.toLocaleString()})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="debt-direction" className="text-slate-700">Direction *</Label>
                    <Select value={debtDirection} onValueChange={(value: any) => setDebtDirection(value)}>
                      <SelectTrigger className="bg-white border-slate-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="THEY_BORROWED">They Borrowed From Me</SelectItem>
                        <SelectItem value="I_BORROWED">I Borrowed From Them</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}

              <div>
                <Label htmlFor="transaction-description" className="text-slate-700">Description *</Label>
                <Input
                  id="transaction-description"
                  placeholder={
                    transactionType === 'INCOME' ? 'e.g., Salary, Gift, Freelance payment' :
                    transactionType === 'EXPENSE' ? 'e.g., Groceries, Gas, Utilities' :
                    transactionType === 'TRANSFER' ? 'e.g., Savings transfer, Account balance' :
                    transactionType === 'DEBT' ? 'e.g., Lunch money, Movie tickets, Shared expense' :
                    'Describe the transaction'
                  }
                  value={transactionDescription}
                  onChange={(e) => setTransactionDescription(e.target.value)}
                  className="bg-white border-slate-200"
                />
              </div>

              <div>
                <Label htmlFor="transaction-category" className="text-slate-700">Category</Label>
                <Select value={transactionCategory} onValueChange={setTransactionCategory}>
                  <SelectTrigger className="bg-white border-slate-200">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {transactionType === 'INCOME' && incomeCategories.map(category => (
                      <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                    {transactionType === 'EXPENSE' && expenseCategories.map(category => (
                      <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                    {transactionType === 'DEBT' && debtCategories.map(category => (
                      <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                    {transactionType === 'TRANSFER' && (
                      <SelectItem value="Transfer">Transfer</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsTransactionModalOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={addTransaction} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
                  {transactionType === 'DEBT' ? 'Log IOU' : 'Record Transaction'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Floating Action Button for Quick Transaction Entry */}
        <Button
          onClick={() => setIsTransactionModalOpen(true)}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all z-50"
        >
          <Plus size={20} className="sm:w-6 sm:h-6" />
        </Button>
      </div>
    </div>
  )
}

export default App