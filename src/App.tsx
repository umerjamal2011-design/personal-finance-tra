import React, { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { toast } from 'sonner'
import { 
  Plus, 
  CreditCard, 
  TrendUp, 
  TrendDown, 
  User,
  ClockCounterClockwise,
  CurrencyDollar,
  ArrowUpRight,
  ArrowDownRight,
  CalendarBlank,
  MagnifyingGlass,
  Funnel,
  CaretDown,
  CaretRight,
  Receipt,
  Bank,
  List
} from '@phosphor-icons/react'

// Professional accounting interfaces
interface Account {
  id: string
  name: string
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'
  category: 'CASH' | 'BANK' | 'RECEIVABLE' | 'PAYABLE' | 'CLIENT' | 'VENDOR' | 'OTHER'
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
  const [accounts, setAccounts] = useKV<Account[]>('accounting-accounts', [])
  const [transactions, setTransactions] = useKV<Transaction[]>('accounting-transactions', [])

  // UI state
  const [activeTab, setActiveTab] = useState('dashboard')
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false)
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false)
  const [selectedAccountId, setSelectedAccountId] = useState<string>('')
  const [expandedAccounts, setExpandedAccounts] = useState<Set<string>>(new Set())
  const [searchTerm, setSearchTerm] = useState('')

  // Form state for new account
  const [newAccountName, setNewAccountName] = useState('')
  const [newAccountType, setNewAccountType] = useState<'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'>('ASSET')
  const [newAccountCategory, setNewAccountCategory] = useState<'CASH' | 'BANK' | 'RECEIVABLE' | 'PAYABLE' | 'CLIENT' | 'VENDOR' | 'OTHER'>('CASH')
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
    const timer = setTimeout(() => setIsLoading(false), 800)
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

  // Get transactions for a specific account
  const getAccountTransactions = (accountId: string) => {
    return (transactions || []).filter(t => t.accountId === accountId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }

  // Toggle account expansion
  const toggleAccountExpansion = (accountId: string) => {
    const newExpanded = new Set(expandedAccounts)
    if (newExpanded.has(accountId)) {
      newExpanded.delete(accountId)
    } else {
      newExpanded.add(accountId)
    }
    setExpandedAccounts(newExpanded)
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

    // Update account balance based on transaction type
    const balanceChange = transactionType === 'DEBIT' ? amount : -amount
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

  // Group accounts by type
  const groupedAccounts = {
    ASSET: filteredAccounts.filter(acc => acc.type === 'ASSET'),
    LIABILITY: filteredAccounts.filter(acc => acc.type === 'LIABILITY'),
    EQUITY: filteredAccounts.filter(acc => acc.type === 'EQUITY'),
    REVENUE: filteredAccounts.filter(acc => acc.type === 'REVENUE'),
    EXPENSE: filteredAccounts.filter(acc => acc.type === 'EXPENSE')
  }

  // Loading screen
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary border-t-transparent mx-auto mb-6"></div>
          <h2 className="text-xl font-semibold text-foreground mb-2">Loading Accounting System</h2>
          <p className="text-muted-foreground">Preparing your financial data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Accounting Dashboard</h1>
          <p className="text-lg text-muted-foreground">Professional financial management and transaction tracking</p>
        </div>

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <CurrencyDollar size={16} />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="accounts" className="flex items-center gap-2">
              <Bank size={16} />
              Chart of Accounts
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <ClockCounterClockwise size={16} />
              Transaction History
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            {/* Financial Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
              <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Assets</p>
                      <p className="text-2xl font-bold text-primary">${totalAssets.toFixed(2)}</p>
                    </div>
                    <TrendUp className="h-8 w-8 text-primary" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-destructive/10 to-destructive/5 border-destructive/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Liabilities</p>
                      <p className="text-2xl font-bold text-destructive">${totalLiabilities.toFixed(2)}</p>
                    </div>
                    <TrendDown className="h-8 w-8 text-destructive" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-accent/10 to-accent/5 border-accent/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Equity</p>
                      <p className="text-2xl font-bold text-accent">${totalEquity.toFixed(2)}</p>
                    </div>
                    <CreditCard className="h-8 w-8 text-accent" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border-emerald-500/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Revenue</p>
                      <p className="text-2xl font-bold text-emerald-600">${totalRevenue.toFixed(2)}</p>
                    </div>
                    <ArrowUpRight className="h-8 w-8 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-orange-500/10 to-orange-500/5 border-orange-500/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Expenses</p>
                      <p className="text-2xl font-bold text-orange-600">${totalExpenses.toFixed(2)}</p>
                    </div>
                    <ArrowDownRight className="h-8 w-8 text-orange-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Account Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <List size={20} />
                  Account Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="space-y-3">
                    <h4 className="font-semibold text-primary">Assets ({assetAccounts.length})</h4>
                    {assetAccounts.slice(0, 3).map(account => (
                      <div key={account.id} className="flex justify-between items-center p-2 bg-primary/5 rounded">
                        <span className="text-sm">{account.name}</span>
                        <span className="font-medium">${account.balance.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <h4 className="font-semibold text-destructive">Liabilities ({liabilityAccounts.length})</h4>
                    {liabilityAccounts.slice(0, 3).map(account => (
                      <div key={account.id} className="flex justify-between items-center p-2 bg-destructive/5 rounded">
                        <span className="text-sm">{account.name}</span>
                        <span className="font-medium">${account.balance.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <h4 className="font-semibold text-accent">Revenue ({revenueAccounts.length})</h4>
                    {revenueAccounts.slice(0, 3).map(account => (
                      <div key={account.id} className="flex justify-between items-center p-2 bg-accent/5 rounded">
                        <span className="text-sm">{account.name}</span>
                        <span className="font-medium">${account.balance.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Chart of Accounts Tab */}
          <TabsContent value="accounts" className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <h2 className="text-2xl font-bold">Chart of Accounts</h2>
              <div className="flex gap-4 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <MagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Search accounts..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button onClick={() => setIsAddAccountModalOpen(true)} className="flex items-center gap-2">
                  <Plus size={16} />
                  Add Account
                </Button>
              </div>
            </div>

            <div className="space-y-6">
              {Object.entries(groupedAccounts).map(([type, typeAccounts]) => (
                typeAccounts.length > 0 && (
                  <Card key={type}>
                    <CardHeader className={`
                      ${type === 'ASSET' ? 'bg-primary/5' : ''}
                      ${type === 'LIABILITY' ? 'bg-destructive/5' : ''}
                      ${type === 'EQUITY' ? 'bg-accent/5' : ''}
                      ${type === 'REVENUE' ? 'bg-emerald-500/5' : ''}
                      ${type === 'EXPENSE' ? 'bg-orange-500/5' : ''}
                    `}>
                      <CardTitle className={`
                        flex items-center gap-2
                        ${type === 'ASSET' ? 'text-primary' : ''}
                        ${type === 'LIABILITY' ? 'text-destructive' : ''}
                        ${type === 'EQUITY' ? 'text-accent' : ''}
                        ${type === 'REVENUE' ? 'text-emerald-600' : ''}
                        ${type === 'EXPENSE' ? 'text-orange-600' : ''}
                      `}>
                        {type === 'ASSET' && <TrendUp size={20} />}
                        {type === 'LIABILITY' && <TrendDown size={20} />}
                        {type === 'EQUITY' && <CreditCard size={20} />}
                        {type === 'REVENUE' && <ArrowUpRight size={20} />}
                        {type === 'EXPENSE' && <ArrowDownRight size={20} />}
                        {type} ACCOUNTS ({typeAccounts.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="space-y-0">
                        {typeAccounts.map((account) => (
                          <Collapsible
                            key={account.id}
                            open={expandedAccounts.has(account.id)}
                            onOpenChange={() => toggleAccountExpansion(account.id)}
                          >
                            <CollapsibleTrigger className="w-full">
                              <div className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors border-b last:border-b-0">
                                <div className="flex items-center gap-3">
                                  {expandedAccounts.has(account.id) ? 
                                    <CaretDown className="h-4 w-4 text-muted-foreground" /> : 
                                    <CaretRight className="h-4 w-4 text-muted-foreground" />
                                  }
                                  <div className="text-left">
                                    <p className="font-semibold">{account.name}</p>
                                    <p className="text-sm text-muted-foreground">
                                      {account.category} • {getAccountTransactions(account.id).length} transactions
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <div className="text-right">
                                    <p className="text-xl font-bold">${account.balance.toFixed(2)}</p>
                                  </div>
                                  <Button
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setSelectedAccountId(account.id)
                                      setIsTransactionModalOpen(true)
                                    }}
                                    className="flex items-center gap-1"
                                  >
                                    <Plus size={14} />
                                    Transaction
                                  </Button>
                                </div>
                              </div>
                            </CollapsibleTrigger>
                            <CollapsibleContent>
                              <div className="p-4 bg-muted/20">
                                {account.description && (
                                  <p className="text-sm text-muted-foreground mb-4">{account.description}</p>
                                )}
                                <div className="space-y-3">
                                  <h5 className="font-medium">Recent Transactions</h5>
                                  {getAccountTransactions(account.id).slice(0, 5).length === 0 ? (
                                    <p className="text-muted-foreground text-sm">No transactions yet</p>
                                  ) : (
                                    <div className="space-y-2">
                                      {getAccountTransactions(account.id).slice(0, 5).map((transaction) => (
                                        <div key={transaction.id} className="flex items-center justify-between p-3 bg-card border rounded-lg">
                                          <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-full ${
                                              transaction.type === 'DEBIT' ? 'bg-primary/10' : 'bg-accent/10'
                                            }`}>
                                              {transaction.type === 'DEBIT' ? 
                                                <ArrowUpRight className="h-4 w-4 text-primary" /> :
                                                <ArrowDownRight className="h-4 w-4 text-accent" />
                                              }
                                            </div>
                                            <div>
                                              <p className="font-medium">{transaction.description}</p>
                                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <CalendarBlank size={12} />
                                                {new Date(transaction.timestamp).toLocaleDateString()}
                                                {transaction.reference && (
                                                  <>
                                                    <span>•</span>
                                                    <span>Ref: {transaction.reference}</span>
                                                  </>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                          <div className="text-right">
                                            <p className={`font-semibold ${
                                              transaction.type === 'DEBIT' ? 'text-primary' : 'text-accent'
                                            }`}>
                                              {transaction.type === 'DEBIT' ? '+' : '-'}${transaction.amount.toFixed(2)}
                                            </p>
                                            <Badge variant="outline" className="text-xs">
                                              {transaction.type}
                                            </Badge>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </CollapsibleContent>
                          </Collapsible>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )
              ))}
            </div>
          </TabsContent>

          {/* Transaction History Tab */}
          <TabsContent value="history" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Complete Transaction History</h2>
            </div>

            <Card>
              <CardContent className="p-0">
                {(transactions || []).length === 0 ? (
                  <p className="text-muted-foreground text-center py-12">No transactions recorded yet</p>
                ) : (
                  <div className="space-y-0">
                    {(transactions || [])
                      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                      .map((transaction) => {
                        const account = (accounts || []).find(acc => acc.id === transaction.accountId)
                        return (
                          <div key={transaction.id} className="flex items-center justify-between p-6 border-b last:border-b-0 hover:bg-muted/30 transition-colors">
                            <div className="flex items-center gap-4">
                              <div className={`p-3 rounded-full ${
                                transaction.type === 'DEBIT' ? 'bg-primary/10' : 'bg-accent/10'
                              }`}>
                                {transaction.type === 'DEBIT' ? 
                                  <ArrowUpRight className="h-5 w-5 text-primary" /> :
                                  <ArrowDownRight className="h-5 w-5 text-accent" />
                                }
                              </div>
                              <div className="space-y-1">
                                <div className="flex items-center gap-3">
                                  <p className="font-semibold">{transaction.description}</p>
                                  <Badge variant="outline">{transaction.type}</Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                  Account: {account?.name || 'Unknown Account'}
                                </p>
                                {transaction.reference && (
                                  <p className="text-sm text-muted-foreground">Reference: {transaction.reference}</p>
                                )}
                                {transaction.category && (
                                  <p className="text-sm text-muted-foreground">Category: {transaction.category}</p>
                                )}
                              </div>
                            </div>
                            <div className="text-right space-y-1">
                              <p className={`text-xl font-bold ${
                                transaction.type === 'DEBIT' ? 'text-primary' : 'text-accent'
                              }`}>
                                {transaction.type === 'DEBIT' ? '+' : '-'}${transaction.amount.toFixed(2)}
                              </p>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <CalendarBlank size={14} />
                                {new Date(transaction.timestamp).toLocaleDateString()} {new Date(transaction.timestamp).toLocaleTimeString()}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add Account Modal */}
        <Dialog open={isAddAccountModalOpen} onOpenChange={setIsAddAccountModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Bank size={20} />
                Create New Account
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="account-name">Account Name *</Label>
                <Input
                  id="account-name"
                  placeholder="e.g., Petty Cash, Accounts Receivable, Office Supplies"
                  value={newAccountName}
                  onChange={(e) => setNewAccountName(e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="account-type">Account Type *</Label>
                <Select value={newAccountType} onValueChange={(value: any) => setNewAccountType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ASSET">Asset</SelectItem>
                    <SelectItem value="LIABILITY">Liability</SelectItem>
                    <SelectItem value="EQUITY">Equity</SelectItem>
                    <SelectItem value="REVENUE">Revenue</SelectItem>
                    <SelectItem value="EXPENSE">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="account-category">Category</Label>
                <Select value={newAccountCategory} onValueChange={(value: any) => setNewAccountCategory(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="BANK">Bank</SelectItem>
                    <SelectItem value="RECEIVABLE">Receivable</SelectItem>
                    <SelectItem value="PAYABLE">Payable</SelectItem>
                    <SelectItem value="CLIENT">Client</SelectItem>
                    <SelectItem value="VENDOR">Vendor</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="initial-balance">Opening Balance</Label>
                <Input
                  id="initial-balance"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={newAccountBalance}
                  onChange={(e) => setNewAccountBalance(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="account-description">Description</Label>
                <Textarea
                  id="account-description"
                  placeholder="Optional description of this account..."
                  value={newAccountDescription}
                  onChange={(e) => setNewAccountDescription(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsAddAccountModalOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={addAccount} className="flex-1">
                  Create Account
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Transaction Modal */}
        <Dialog open={isTransactionModalOpen} onOpenChange={setIsTransactionModalOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Receipt size={20} />
                Add Transaction
                {selectedAccountId && (
                  <span className="text-sm font-normal text-muted-foreground">
                    - {(accounts || []).find(acc => acc.id === selectedAccountId)?.name}
                  </span>
                )}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="transaction-type">Transaction Type *</Label>
                <Select value={transactionType} onValueChange={(value: any) => setTransactionType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DEBIT">Debit (Increase Asset/Expense, Decrease Liability/Revenue/Equity)</SelectItem>
                    <SelectItem value="CREDIT">Credit (Decrease Asset/Expense, Increase Liability/Revenue/Equity)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="transaction-amount">Amount *</Label>
                <Input
                  id="transaction-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={transactionAmount}
                  onChange={(e) => setTransactionAmount(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="transaction-description">Description *</Label>
                <Input
                  id="transaction-description"
                  placeholder="e.g., Client payment received, Office rent paid, Equipment purchase"
                  value={transactionDescription}
                  onChange={(e) => setTransactionDescription(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="transaction-reference">Reference Number</Label>
                <Input
                  id="transaction-reference"
                  placeholder="e.g., INV-001, CHK-1234, TRANSFER-567"
                  value={transactionReference}
                  onChange={(e) => setTransactionReference(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="transaction-category">Category</Label>
                <Input
                  id="transaction-category"
                  placeholder="e.g., Office Supplies, Marketing, Professional Services"
                  value={transactionCategory}
                  onChange={(e) => setTransactionCategory(e.target.value)}
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsTransactionModalOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={addTransaction} className="flex-1">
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