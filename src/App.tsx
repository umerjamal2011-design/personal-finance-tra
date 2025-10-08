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
  Funnel
} from '@phosphor-icons/react'

// Enhanced interfaces for comprehensive tracking
interface Account {
  id: string
  name: string
  type: 'PERSONAL' | 'CONTACT_LIABILITY' | 'CONTACT_ASSET'
  balance: number
  contactInfo?: string
  createdAt: string
}

interface Transaction {
  id: string
  fromAccountId: string
  toAccountId: string
  amount: number
  reason: string
  type: 'PAYMENT' | 'LOAN' | 'REPAYMENT' | 'TRANSFER'
  timestamp: string
  description?: string
}

function App() {
  // Persistent state using useKV
  const [accounts, setAccounts] = useKV<Account[]>('finance-accounts', [])
  const [transactions, setTransactions] = useKV<Transaction[]>('finance-transactions', [])

  // UI state
  const [activeTab, setActiveTab] = useState('dashboard')
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false)
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [transactionFilter, setTransactionFilter] = useState('ALL')

  // Form state for new account
  const [newAccountName, setNewAccountName] = useState('')
  const [newAccountType, setNewAccountType] = useState<'PERSONAL' | 'CONTACT_LIABILITY' | 'CONTACT_ASSET'>('PERSONAL')
  const [newAccountBalance, setNewAccountBalance] = useState('')
  const [newAccountContact, setNewAccountContact] = useState('')

  // Form state for new transaction
  const [transactionFromAccount, setTransactionFromAccount] = useState('')
  const [transactionToAccount, setTransactionToAccount] = useState('')
  const [transactionAmount, setTransactionAmount] = useState('')
  const [transactionReason, setTransactionReason] = useState('')
  const [transactionType, setTransactionType] = useState<'PAYMENT' | 'LOAN' | 'REPAYMENT' | 'TRANSFER'>('PAYMENT')
  const [transactionDescription, setTransactionDescription] = useState('')

  // Loading state
  const [isLoading, setIsLoading] = useState(true)

  // Simulate initial loading
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 800)
    return () => clearTimeout(timer)
  }, [])

  // Calculate financial summaries
  const personalAccounts = (accounts || []).filter(acc => acc.type === 'PERSONAL')
  const liabilityAccounts = (accounts || []).filter(acc => acc.type === 'CONTACT_LIABILITY')
  const assetAccounts = (accounts || []).filter(acc => acc.type === 'CONTACT_ASSET')

  const totalPersonalBalance = personalAccounts.reduce((sum, acc) => sum + acc.balance, 0)
  const totalLiabilities = liabilityAccounts.reduce((sum, acc) => sum + Math.abs(acc.balance), 0)
  const totalAssets = assetAccounts.reduce((sum, acc) => sum + acc.balance, 0)
  const netWorth = totalPersonalBalance + totalAssets - totalLiabilities

  // Filter transactions for history view
  const filteredTransactions = (transactions || []).filter(transaction => {
    const matchesSearch = searchTerm === '' || 
      transaction.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.description?.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesFilter = transactionFilter === 'ALL' || transaction.type === transactionFilter
    
    return matchesSearch && matchesFilter
  }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

  // Add new account
  const addAccount = () => {
    if (!newAccountName.trim()) {
      toast.error('Please enter an account name')
      return
    }

    if (newAccountType !== 'PERSONAL' && !newAccountContact.trim()) {
      toast.error('Please enter contact information')
      return
    }

    const balance = newAccountBalance ? parseFloat(newAccountBalance) : 0
    
    const newAccount: Account = {
      id: Date.now().toString(),
      name: newAccountName.trim(),
      type: newAccountType,
      balance: newAccountType === 'CONTACT_LIABILITY' ? -Math.abs(balance) : balance,
      contactInfo: newAccountContact.trim() || undefined,
      createdAt: new Date().toISOString()
    }

    setAccounts(currentAccounts => [...(currentAccounts || []), newAccount])
    
    // Reset form
    setNewAccountName('')
    setNewAccountType('PERSONAL')
    setNewAccountBalance('')
    setNewAccountContact('')
    setIsAddAccountModalOpen(false)
    
    toast.success('Account added successfully')
  }

  // Process transaction
  const processTransaction = () => {
    if (!transactionFromAccount || !transactionToAccount || !transactionAmount || !transactionReason.trim()) {
      toast.error('Please fill in all required fields')
      return
    }

    const amount = parseFloat(transactionAmount)
    if (amount <= 0) {
      toast.error('Transaction amount must be positive')
      return
    }

    const fromAccount = (accounts || []).find(acc => acc.id === transactionFromAccount)
    const toAccount = (accounts || []).find(acc => acc.id === transactionToAccount)

    if (!fromAccount || !toAccount) {
      toast.error('Invalid account selection')
      return
    }

    // Check if from account has sufficient balance for personal accounts
    if (fromAccount.type === 'PERSONAL' && fromAccount.balance < amount) {
      toast.error('Insufficient balance in source account')
      return
    }

    // Create transaction record
    const newTransaction: Transaction = {
      id: Date.now().toString(),
      fromAccountId: transactionFromAccount,
      toAccountId: transactionToAccount,
      amount,
      reason: transactionReason.trim(),
      type: transactionType,
      timestamp: new Date().toISOString(),
      description: transactionDescription.trim() || undefined
    }

    // Update account balances
    setAccounts(currentAccounts => 
      (currentAccounts || []).map(account => {
        if (account.id === transactionFromAccount) {
          return { ...account, balance: account.balance - amount }
        }
        if (account.id === transactionToAccount) {
          return { ...account, balance: account.balance + amount }
        }
        return account
      })
    )

    // Add transaction to history
    setTransactions(currentTransactions => [...(currentTransactions || []), newTransaction])

    // Reset form
    setTransactionFromAccount('')
    setTransactionToAccount('')
    setTransactionAmount('')
    setTransactionReason('')
    setTransactionType('PAYMENT')
    setTransactionDescription('')
    setIsTransactionModalOpen(false)

    toast.success(`Transaction of $${amount.toFixed(2)} processed successfully`)
  }

  // Get account name by ID
  const getAccountName = (accountId: string) => {
    const account = (accounts || []).find(acc => acc.id === accountId)
    return account?.name || 'Unknown Account'
  }

  // Loading screen
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary border-t-transparent mx-auto mb-6"></div>
          <h2 className="text-xl font-semibold text-foreground mb-2">Loading Financial Dashboard</h2>
          <p className="text-muted-foreground">Preparing your financial data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Financial Dashboard</h1>
          <p className="text-lg text-muted-foreground">Complete financial management and transaction tracking</p>
        </div>

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="grid w-full grid-cols-4 mb-6">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <CurrencyDollar size={16} />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="accounts" className="flex items-center gap-2">
              <CreditCard size={16} />
              Accounts
            </TabsTrigger>
            <TabsTrigger value="transactions" className="flex items-center gap-2">
              <ArrowUpRight size={16} />
              Transactions
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <ClockCounterClockwise size={16} />
              History
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            {/* Financial Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Net Worth</p>
                      <p className="text-3xl font-bold text-primary">${netWorth.toFixed(2)}</p>
                    </div>
                    <TrendUp className="h-8 w-8 text-primary" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-accent/10 to-accent/5 border-accent/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Personal Accounts</p>
                      <p className="text-3xl font-bold text-accent">${totalPersonalBalance.toFixed(2)}</p>
                    </div>
                    <CreditCard className="h-8 w-8 text-accent" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-destructive/10 to-destructive/5 border-destructive/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Liabilities</p>
                      <p className="text-3xl font-bold text-destructive">${totalLiabilities.toFixed(2)}</p>
                    </div>
                    <TrendDown className="h-8 w-8 text-destructive" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border-emerald-500/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Assets Owed</p>
                      <p className="text-3xl font-bold text-emerald-600">${totalAssets.toFixed(2)}</p>
                    </div>
                    <ArrowUpRight className="h-8 w-8 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Transactions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ClockCounterClockwise size={20} />
                  Recent Transactions
                </CardTitle>
              </CardHeader>
              <CardContent>
                {filteredTransactions.slice(0, 5).length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No transactions yet</p>
                ) : (
                  <div className="space-y-4">
                    {filteredTransactions.slice(0, 5).map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-primary/10 rounded-full">
                            {transaction.type === 'PAYMENT' ? <ArrowUpRight className="h-4 w-4 text-primary" /> :
                             transaction.type === 'LOAN' ? <TrendDown className="h-4 w-4 text-destructive" /> :
                             transaction.type === 'REPAYMENT' ? <TrendUp className="h-4 w-4 text-accent" /> :
                             <ArrowUpRight className="h-4 w-4 text-muted-foreground" />}
                          </div>
                          <div>
                            <p className="font-medium">{transaction.reason}</p>
                            <p className="text-sm text-muted-foreground">
                              {getAccountName(transaction.fromAccountId)} → {getAccountName(transaction.toAccountId)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">${transaction.amount.toFixed(2)}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(transaction.timestamp).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Accounts Tab */}
          <TabsContent value="accounts" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Account Management</h2>
              <Button onClick={() => setIsAddAccountModalOpen(true)} className="flex items-center gap-2">
                <Plus size={16} />
                Add Account
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Personal Accounts */}
              <Card>
                <CardHeader className="bg-primary/5">
                  <CardTitle className="flex items-center gap-2 text-primary">
                    <CreditCard size={20} />
                    Personal Accounts
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    {personalAccounts.length === 0 ? (
                      <p className="text-muted-foreground text-center py-4">No personal accounts</p>
                    ) : (
                      personalAccounts.map((account) => (
                        <div key={account.id} className="flex justify-between items-center p-3 bg-card border rounded-lg">
                          <div>
                            <p className="font-medium">{account.name}</p>
                          </div>
                          <p className="font-bold text-primary">${account.balance.toFixed(2)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Liability Accounts */}
              <Card>
                <CardHeader className="bg-destructive/5">
                  <CardTitle className="flex items-center gap-2 text-destructive">
                    <TrendDown size={20} />
                    People I Owe
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    {liabilityAccounts.length === 0 ? (
                      <p className="text-muted-foreground text-center py-4">No liabilities</p>
                    ) : (
                      liabilityAccounts.map((account) => (
                        <div key={account.id} className="flex justify-between items-center p-3 bg-card border rounded-lg">
                          <div>
                            <p className="font-medium">{account.name}</p>
                            {account.contactInfo && (
                              <p className="text-sm text-muted-foreground">{account.contactInfo}</p>
                            )}
                          </div>
                          <p className="font-bold text-destructive">${Math.abs(account.balance).toFixed(2)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Asset Accounts */}
              <Card>
                <CardHeader className="bg-accent/5">
                  <CardTitle className="flex items-center gap-2 text-accent">
                    <TrendUp size={20} />
                    People Who Owe Me
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    {assetAccounts.length === 0 ? (
                      <p className="text-muted-foreground text-center py-4">No assets</p>
                    ) : (
                      assetAccounts.map((account) => (
                        <div key={account.id} className="flex justify-between items-center p-3 bg-card border rounded-lg">
                          <div>
                            <p className="font-medium">{account.name}</p>
                            {account.contactInfo && (
                              <p className="text-sm text-muted-foreground">{account.contactInfo}</p>
                            )}
                          </div>
                          <p className="font-bold text-accent">${account.balance.toFixed(2)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">New Transaction</h2>
              <Button onClick={() => setIsTransactionModalOpen(true)} className="flex items-center gap-2">
                <Plus size={16} />
                Add Transaction
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center gap-2"
                    onClick={() => {
                      setTransactionType('PAYMENT')
                      setIsTransactionModalOpen(true)
                    }}
                  >
                    <ArrowUpRight size={20} />
                    Make Payment
                  </Button>
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center gap-2"
                    onClick={() => {
                      setTransactionType('LOAN')
                      setIsTransactionModalOpen(true)
                    }}
                  >
                    <TrendDown size={20} />
                    Record Loan
                  </Button>
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center gap-2"
                    onClick={() => {
                      setTransactionType('REPAYMENT')
                      setIsTransactionModalOpen(true)
                    }}
                  >
                    <TrendUp size={20} />
                    Receive Payment
                  </Button>
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center gap-2"
                    onClick={() => {
                      setTransactionType('TRANSFER')
                      setIsTransactionModalOpen(true)
                    }}
                  >
                    <ArrowUpRight size={20} />
                    Transfer Funds
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <h2 className="text-2xl font-bold">Transaction History</h2>
              <div className="flex gap-4 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <MagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Search transactions..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={transactionFilter} onValueChange={setTransactionFilter}>
                  <SelectTrigger className="w-40">
                    <Funnel className="h-4 w-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Types</SelectItem>
                    <SelectItem value="PAYMENT">Payments</SelectItem>
                    <SelectItem value="LOAN">Loans</SelectItem>
                    <SelectItem value="REPAYMENT">Repayments</SelectItem>
                    <SelectItem value="TRANSFER">Transfers</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                {filteredTransactions.length === 0 ? (
                  <p className="text-muted-foreground text-center py-12">No transactions found</p>
                ) : (
                  <div className="space-y-0">
                    {filteredTransactions.map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between p-6 border-b last:border-b-0 hover:bg-muted/30 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-primary/10 rounded-full">
                            {transaction.type === 'PAYMENT' ? <ArrowUpRight className="h-5 w-5 text-primary" /> :
                             transaction.type === 'LOAN' ? <TrendDown className="h-5 w-5 text-destructive" /> :
                             transaction.type === 'REPAYMENT' ? <TrendUp className="h-5 w-5 text-accent" /> :
                             <ArrowUpRight className="h-5 w-5 text-muted-foreground" />}
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center gap-3">
                              <p className="font-semibold">{transaction.reason}</p>
                              <Badge variant={
                                transaction.type === 'PAYMENT' ? 'default' :
                                transaction.type === 'LOAN' ? 'destructive' :
                                transaction.type === 'REPAYMENT' ? 'secondary' :
                                'outline'
                              }>
                                {transaction.type}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              From: {getAccountName(transaction.fromAccountId)} → To: {getAccountName(transaction.toAccountId)}
                            </p>
                            {transaction.description && (
                              <p className="text-sm text-muted-foreground italic">{transaction.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="text-xl font-bold">${transaction.amount.toFixed(2)}</p>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CalendarBlank size={14} />
                            {new Date(transaction.timestamp).toLocaleDateString()} {new Date(transaction.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    ))}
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
                <User size={20} />
                Add New Account
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="account-name">Account Name</Label>
                <Input
                  id="account-name"
                  placeholder="e.g., Main Bank, John Doe, Credit Card"
                  value={newAccountName}
                  onChange={(e) => setNewAccountName(e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="account-type">Account Type</Label>
                <Select value={newAccountType} onValueChange={(value: any) => setNewAccountType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERSONAL">Personal Account (Bank, Cash, etc.)</SelectItem>
                    <SelectItem value="CONTACT_LIABILITY">Person I Owe Money To</SelectItem>
                    <SelectItem value="CONTACT_ASSET">Person Who Owes Me Money</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {newAccountType !== 'PERSONAL' && (
                <div>
                  <Label htmlFor="contact-info">Contact Information</Label>
                  <Input
                    id="contact-info"
                    placeholder="Phone, email, or other contact details"
                    value={newAccountContact}
                    onChange={(e) => setNewAccountContact(e.target.value)}
                  />
                </div>
              )}

              <div>
                <Label htmlFor="initial-balance">
                  {newAccountType === 'CONTACT_LIABILITY' ? 'Amount You Owe' : 
                   newAccountType === 'CONTACT_ASSET' ? 'Amount They Owe You' : 
                   'Initial Balance'}
                </Label>
                <Input
                  id="initial-balance"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={newAccountBalance}
                  onChange={(e) => setNewAccountBalance(e.target.value)}
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsAddAccountModalOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={addAccount} className="flex-1">
                  Add Account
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
                <ArrowUpRight size={20} />
                Record New Transaction
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="transaction-type">Transaction Type</Label>
                <Select value={transactionType} onValueChange={(value: any) => setTransactionType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PAYMENT">Payment (I'm paying someone)</SelectItem>
                    <SelectItem value="LOAN">Loan (Someone is lending me money)</SelectItem>
                    <SelectItem value="REPAYMENT">Repayment (Someone is paying me back)</SelectItem>
                    <SelectItem value="TRANSFER">Transfer (Between my accounts)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="from-account">From Account</Label>
                  <Select value={transactionFromAccount} onValueChange={setTransactionFromAccount}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {(accounts || []).map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.name} (${account.balance.toFixed(2)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="to-account">To Account</Label>
                  <Select value={transactionToAccount} onValueChange={setTransactionToAccount}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {(accounts || []).map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.name} (${account.balance.toFixed(2)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="transaction-amount">Amount</Label>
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
                <Label htmlFor="transaction-reason">Reason *</Label>
                <Input
                  id="transaction-reason"
                  placeholder="e.g., Lunch payment, Loan repayment, Birthday gift"
                  value={transactionReason}
                  onChange={(e) => setTransactionReason(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="transaction-description">Additional Notes (Optional)</Label>
                <Textarea
                  id="transaction-description"
                  placeholder="Any additional details about this transaction..."
                  value={transactionDescription}
                  onChange={(e) => setTransactionDescription(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsTransactionModalOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={processTransaction} className="flex-1">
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