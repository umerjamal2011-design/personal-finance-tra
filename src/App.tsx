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
  User
} from '@phosphor-icons/react'

// Professional accounting interfaces
interface Account {
  id: string
  name: string
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'
  category: 'CASH' | 'BANK' | 'RECEIVABLE' | 'PAYABLE' | 'CLIENT' | 'VENDOR' | 'INVESTMENT' | 'OTHER'
  balance: number
  description?: string
  createdAt: string
}

interface Transaction {
  id: string
  accountId: string
  amount: number
  type: 'DEBIT' | 'CREDIT'
  description: string
  reference?: string
  timestamp: string
  category?: string
}

function App() {
  // Persistent state using useKV
  const [accounts, setAccounts] = useKV<Account[]>('financial-accounts', [])
  const [transactions, setTransactions] = useKV<Transaction[]>('financial-transactions', [])

  // UI state
  const [activeTab, setActiveTab] = useState('overview')
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false)
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false)
  const [selectedAccountId, setSelectedAccountId] = useState<string>('')
  const [searchTerm, setSearchTerm] = useState('')

  // Form state for new account
  const [newAccountName, setNewAccountName] = useState('')
  const [newAccountType, setNewAccountType] = useState<'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'>('ASSET')
  const [newAccountCategory, setNewAccountCategory] = useState<'CASH' | 'BANK' | 'RECEIVABLE' | 'PAYABLE' | 'CLIENT' | 'VENDOR' | 'INVESTMENT' | 'OTHER'>('CASH')
  const [newAccountBalance, setNewAccountBalance] = useState('')
  const [newAccountDescription, setNewAccountDescription] = useState('')

  // Form state for new transaction
  const [transactionAmount, setTransactionAmount] = useState('')
  const [transactionType, setTransactionType] = useState<'DEBIT' | 'CREDIT'>('DEBIT')
  const [transactionDescription, setTransactionDescription] = useState('')
  const [transactionReference, setTransactionReference] = useState('')
  const [transactionCategory, setTransactionCategory] = useState('')

  // Loading state
  const [isLoading, setIsLoading] = useState(true)

  // Simulate initial loading
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1000)
    return () => clearTimeout(timer)
  }, [])

  // Calculate financial summaries
  const assetAccounts = (accounts || []).filter(acc => acc.type === 'ASSET')
  const liabilityAccounts = (accounts || []).filter(acc => acc.type === 'LIABILITY')
  const equityAccounts = (accounts || []).filter(acc => acc.type === 'EQUITY')
  const revenueAccounts = (accounts || []).filter(acc => acc.type === 'REVENUE')
  const expenseAccounts = (accounts || []).filter(acc => acc.type === 'EXPENSE')

  const totalAssets = assetAccounts.reduce((sum, acc) => sum + acc.balance, 0)
  const totalLiabilities = liabilityAccounts.reduce((sum, acc) => sum + acc.balance, 0)
  const totalEquity = equityAccounts.reduce((sum, acc) => sum + acc.balance, 0)
  const totalRevenue = revenueAccounts.reduce((sum, acc) => sum + acc.balance, 0)
  const totalExpenses = expenseAccounts.reduce((sum, acc) => sum + acc.balance, 0)
  const netWorth = totalAssets - totalLiabilities

  // Get transactions for a specific account
  const getAccountTransactions = (accountId: string) => {
    return (transactions || []).filter(t => t.accountId === accountId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }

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
    
    // Reset form
    setNewAccountName('')
    setNewAccountType('ASSET')
    setNewAccountCategory('CASH')
    setNewAccountBalance('')
    setNewAccountDescription('')
    setIsAddAccountModalOpen(false)
    
    toast.success('Account created successfully')
  }

  // Add transaction to specific account
  const addTransaction = () => {
    if (!selectedAccountId || !transactionAmount || !transactionDescription.trim()) {
      toast.error('Please fill in all required fields')
      return
    }

    const amount = parseFloat(transactionAmount)
    if (amount <= 0) {
      toast.error('Transaction amount must be positive')
      return
    }

    const account = (accounts || []).find(acc => acc.id === selectedAccountId)
    if (!account) {
      toast.error('Invalid account selected')
      return
    }

    // Create transaction record
    const newTransaction: Transaction = {
      id: Date.now().toString(),
      accountId: selectedAccountId,
      amount,
      type: transactionType,
      description: transactionDescription.trim(),
      reference: transactionReference.trim() || undefined,
      timestamp: new Date().toISOString(),
      category: transactionCategory.trim() || undefined
    }

    // Update account balance based on transaction type and account type
    let balanceChange = 0
    if (account.type === 'ASSET' || account.type === 'EXPENSE') {
      balanceChange = transactionType === 'DEBIT' ? amount : -amount
    } else {
      balanceChange = transactionType === 'CREDIT' ? amount : -amount
    }

    setAccounts(currentAccounts => 
      (currentAccounts || []).map(acc => 
        acc.id === selectedAccountId 
          ? { ...acc, balance: acc.balance + balanceChange }
          : acc
      )
    )

    // Add transaction to history
    setTransactions(currentTransactions => [...(currentTransactions || []), newTransaction])

    // Reset form
    setTransactionAmount('')
    setTransactionType('DEBIT')
    setTransactionDescription('')
    setTransactionReference('')
    setTransactionCategory('')
    setIsTransactionModalOpen(false)

    toast.success(`Transaction of $${amount.toFixed(2)} recorded successfully`)
  }

  // Filter accounts by search term
  const filteredAccounts = (accounts || []).filter(account =>
    account.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    account.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    account.category.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Get account icon based on category
  const getAccountIcon = (category: string) => {
    switch (category) {
      case 'CASH': return <Wallet className="h-5 w-5" />
      case 'BANK': return <Bank className="h-5 w-5" />
      case 'INVESTMENT': return <PiggyBank className="h-5 w-5" />
      case 'CLIENT': case 'VENDOR': return <User className="h-5 w-5" />
      default: return <Buildings className="h-5 w-5" />
    }
  }

  // Loading screen
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent mx-auto mb-6"></div>
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Loading Financial Dashboard</h2>
          <p className="text-slate-600">Preparing your accounts and transactions...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto p-6 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Financial Dashboard</h1>
          <p className="text-lg text-slate-600">Comprehensive accounting and financial management</p>
        </div>

        {/* Net Worth Card */}
        <Card className="mb-8 bg-gradient-to-r from-blue-600 to-purple-700 text-white border-0 shadow-xl">
          <CardContent className="p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm font-medium mb-1">Total Net Worth</p>
                <p className="text-4xl font-bold">${netWorth.toLocaleString()}</p>
                <p className="text-blue-100 text-sm mt-2">
                  {netWorth >= 0 ? 'Positive Financial Position' : 'Requires Attention'}
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <div className="text-center">
                  <p className="text-2xl font-bold">${totalAssets.toLocaleString()}</p>
                  <p className="text-blue-100 text-sm">Assets</p>
                </div>
                <div className="text-blue-200 text-2xl">-</div>
                <div className="text-center">
                  <p className="text-2xl font-bold">${totalLiabilities.toLocaleString()}</p>
                  <p className="text-blue-100 text-sm">Liabilities</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="grid w-full grid-cols-3 mb-6 bg-white shadow-lg">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <CurrencyDollar size={16} />
              Overview
            </TabsTrigger>
            <TabsTrigger value="accounts" className="flex items-center gap-2">
              <Bank size={16} />
              Accounts
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <ClockCounterClockwise size={16} />
              History
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Financial Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="bg-white shadow-lg border-0 hover:shadow-xl transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Total Assets</p>
                      <p className="text-2xl font-bold text-emerald-600">${totalAssets.toLocaleString()}</p>
                    </div>
                    <TrendUp className="h-8 w-8 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white shadow-lg border-0 hover:shadow-xl transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Total Liabilities</p>
                      <p className="text-2xl font-bold text-red-600">${totalLiabilities.toLocaleString()}</p>
                    </div>
                    <TrendDown className="h-8 w-8 text-red-600" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white shadow-lg border-0 hover:shadow-xl transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Revenue</p>
                      <p className="text-2xl font-bold text-blue-600">${totalRevenue.toLocaleString()}</p>
                    </div>
                    <ArrowUpRight className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white shadow-lg border-0 hover:shadow-xl transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">Expenses</p>
                      <p className="text-2xl font-bold text-orange-600">${totalExpenses.toLocaleString()}</p>
                    </div>
                    <ArrowDownRight className="h-8 w-8 text-orange-600" />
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
                          const account = (accounts || []).find(acc => acc.id === transaction.accountId)
                          return (
                            <div key={transaction.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-full ${
                                  transaction.type === 'DEBIT' ? 'bg-emerald-100' : 'bg-blue-100'
                                }`}>
                                  {transaction.type === 'DEBIT' ? 
                                    <ArrowUpRight className="h-4 w-4 text-emerald-600" /> :
                                    <ArrowDownRight className="h-4 w-4 text-blue-600" />
                                  }
                                </div>
                                <div>
                                  <p className="font-medium text-slate-900">{transaction.description}</p>
                                  <p className="text-sm text-slate-600">{account?.name}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className={`font-semibold ${
                                  transaction.type === 'DEBIT' ? 'text-emerald-600' : 'text-blue-600'
                                }`}>
                                  {transaction.type === 'DEBIT' ? '+' : '-'}${transaction.amount.toLocaleString()}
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
          <TabsContent value="accounts" className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">Chart of Accounts</h2>
              <div className="flex gap-4 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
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
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
                >
                  <Plus size={16} />
                  Add Account
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'].map((type) => {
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
                    case 'EQUITY': return {
                      header: 'bg-purple-50 border-b border-purple-100',
                      title: 'text-purple-700',
                      icon: 'bg-purple-100',
                      button: 'bg-purple-600 hover:bg-purple-700'
                    }
                    case 'REVENUE': return {
                      header: 'bg-blue-50 border-b border-blue-100',
                      title: 'text-blue-700',
                      icon: 'bg-blue-100',
                      button: 'bg-blue-600 hover:bg-blue-700'
                    }
                    case 'EXPENSE': return {
                      header: 'bg-orange-50 border-b border-orange-100',
                      title: 'text-orange-700',
                      icon: 'bg-orange-100',
                      button: 'bg-orange-600 hover:bg-orange-700'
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
                      <CardTitle className={`flex items-center justify-between ${styles.title}`}>
                        <div className="flex items-center gap-2">
                          {type === 'ASSET' && <TrendUp size={20} />}
                          {type === 'LIABILITY' && <TrendDown size={20} />}
                          {type === 'EQUITY' && <CreditCard size={20} />}
                          {type === 'REVENUE' && <ArrowUpRight size={20} />}
                          {type === 'EXPENSE' && <ArrowDownRight size={20} />}
                          {type} ACCOUNTS
                        </div>
                        <span className="text-lg font-bold">${typeTotal.toLocaleString()}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="space-y-0">
                        {typeAccounts.map((account) => (
                          <div key={account.id} className="flex items-center justify-between p-4 border-b last:border-b-0 hover:bg-slate-50 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-lg ${styles.icon}`}>
                                {getAccountIcon(account.category)}
                              </div>
                              <div>
                                <p className="font-semibold text-slate-900">{account.name}</p>
                                <p className="text-sm text-slate-600">
                                  {account.category} • {getAccountTransactions(account.id).length} transactions
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <p className="text-lg font-bold text-slate-900">${account.balance.toLocaleString()}</p>
                              </div>
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedAccountId(account.id)
                                  setIsTransactionModalOpen(true)
                                }}
                                className={`flex items-center gap-1 ${styles.button} text-white`}
                              >
                                <Plus size={14} />
                                Transaction
                              </Button>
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
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-slate-900">Transaction History</h2>
            </div>

            <Card className="bg-white shadow-lg border-0">
              <CardContent className="p-0">
                <ScrollArea className="h-96">
                  {(transactions || []).length === 0 ? (
                    <div className="text-center py-12">
                      <Receipt className="h-16 w-16 text-slate-400 mx-auto mb-4" />
                      <p className="text-slate-600 text-lg mb-2">No transactions recorded yet</p>
                      <p className="text-slate-500">Start by adding accounts and recording transactions</p>
                    </div>
                  ) : (
                    <div className="space-y-0">
                      {(transactions || [])
                        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                        .map((transaction) => {
                          const account = (accounts || []).find(acc => acc.id === transaction.accountId)
                          return (
                            <div key={transaction.id} className="flex items-center justify-between p-6 border-b last:border-b-0 hover:bg-slate-50 transition-colors">
                              <div className="flex items-center gap-4">
                                <div className={`p-3 rounded-full ${
                                  transaction.type === 'DEBIT' ? 'bg-emerald-100' : 'bg-blue-100'
                                }`}>
                                  {transaction.type === 'DEBIT' ? 
                                    <ArrowUpRight className="h-5 w-5 text-emerald-600" /> :
                                    <ArrowDownRight className="h-5 w-5 text-blue-600" />
                                  }
                                </div>
                                <div className="space-y-1">
                                  <div className="flex items-center gap-3">
                                    <p className="font-semibold text-slate-900">{transaction.description}</p>
                                    <Badge variant="outline" className="text-xs">
                                      {transaction.type}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-slate-600">
                                    Account: {account?.name || 'Unknown Account'}
                                  </p>
                                  {transaction.reference && (
                                    <p className="text-sm text-slate-500">Reference: {transaction.reference}</p>
                                  )}
                                </div>
                              </div>
                              <div className="text-right space-y-1">
                                <p className={`text-xl font-bold ${
                                  transaction.type === 'DEBIT' ? 'text-emerald-600' : 'text-blue-600'
                                }`}>
                                  {transaction.type === 'DEBIT' ? '+' : '-'}${transaction.amount.toLocaleString()}
                                </p>
                                <div className="flex items-center gap-2 text-sm text-slate-500">
                                  <CalendarBlank size={14} />
                                  {new Date(transaction.timestamp).toLocaleDateString()} {new Date(transaction.timestamp).toLocaleTimeString()}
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
          </TabsContent>
        </Tabs>

        {/* Add Account Modal */}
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
                  placeholder="e.g., Cash, Checking Account, Credit Card"
                  value={newAccountName}
                  onChange={(e) => setNewAccountName(e.target.value)}
                  className="bg-white border-slate-200"
                />
              </div>
              
              <div>
                <Label htmlFor="account-type" className="text-slate-700">Account Type *</Label>
                <Select value={newAccountType} onValueChange={(value: any) => setNewAccountType(value)}>
                  <SelectTrigger className="bg-white border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="ASSET">Asset</SelectItem>
                    <SelectItem value="LIABILITY">Liability</SelectItem>
                    <SelectItem value="EQUITY">Equity</SelectItem>
                    <SelectItem value="REVENUE">Revenue</SelectItem>
                    <SelectItem value="EXPENSE">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="account-category" className="text-slate-700">Category</Label>
                <Select value={newAccountCategory} onValueChange={(value: any) => setNewAccountCategory(value)}>
                  <SelectTrigger className="bg-white border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="BANK">Bank</SelectItem>
                    <SelectItem value="INVESTMENT">Investment</SelectItem>
                    <SelectItem value="RECEIVABLE">Receivable</SelectItem>
                    <SelectItem value="PAYABLE">Payable</SelectItem>
                    <SelectItem value="CLIENT">Client</SelectItem>
                    <SelectItem value="VENDOR">Vendor</SelectItem>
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

        {/* Transaction Modal */}
        <Dialog open={isTransactionModalOpen} onOpenChange={setIsTransactionModalOpen}>
          <DialogContent className="sm:max-w-lg bg-white">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-slate-900">
                <Receipt size={20} />
                Add Transaction
                {selectedAccountId && (
                  <span className="text-sm font-normal text-slate-600">
                    - {(accounts || []).find(acc => acc.id === selectedAccountId)?.name}
                  </span>
                )}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="transaction-type" className="text-slate-700">Transaction Type *</Label>
                <Select value={transactionType} onValueChange={(value: any) => setTransactionType(value)}>
                  <SelectTrigger className="bg-white border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="DEBIT">Debit (+)</SelectItem>
                    <SelectItem value="CREDIT">Credit (-)</SelectItem>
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

              <div>
                <Label htmlFor="transaction-description" className="text-slate-700">Description *</Label>
                <Input
                  id="transaction-description"
                  placeholder="e.g., Payment received, Expense paid"
                  value={transactionDescription}
                  onChange={(e) => setTransactionDescription(e.target.value)}
                  className="bg-white border-slate-200"
                />
              </div>

              <div>
                <Label htmlFor="transaction-reference" className="text-slate-700">Reference Number</Label>
                <Input
                  id="transaction-reference"
                  placeholder="e.g., INV-001, CHK-1234"
                  value={transactionReference}
                  onChange={(e) => setTransactionReference(e.target.value)}
                  className="bg-white border-slate-200"
                />
              </div>

              <div>
                <Label htmlFor="transaction-category" className="text-slate-700">Category</Label>
                <Input
                  id="transaction-category"
                  placeholder="e.g., Office Supplies, Marketing"
                  value={transactionCategory}
                  onChange={(e) => setTransactionCategory(e.target.value)}
                  className="bg-white border-slate-200"
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsTransactionModalOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={addTransaction} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
                  Record Transaction
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

export default App