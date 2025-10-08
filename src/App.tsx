import React, { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { Plus, CreditCard, TrendUp, TrendDown, CurrencyDollar } from '@phosphor-icons/react'

interface Account {
  id: string
  name: string
  balance: number
}

interface Loan {
  id: string
  entity: string
  amount: number
  type: 'LIABILITY' | 'ASSET'
  status: 'Active' | 'Settled'
}

function App() {
  // Persistent state using useKV
  const [accounts, setAccounts] = useKV<Account[]>('accounts', [])
  const [loans, setLoans] = useKV<Loan[]>('loans', [])

  // Local form state
  const [newAccountName, setNewAccountName] = useState('')
  const [newAccountBalance, setNewAccountBalance] = useState('')
  const [newLoanEntity, setNewLoanEntity] = useState('')
  const [newLoanAmount, setNewLoanAmount] = useState('')
  const [newLoanType, setNewLoanType] = useState<'LIABILITY' | 'ASSET'>('LIABILITY')

  // Payment modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [selectedAccountId, setSelectedAccountId] = useState('')

  // Loading state
  const [isLoading, setIsLoading] = useState(true)

  // Simulate initial loading
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1000)
    return () => clearTimeout(timer)
  }, [])

  // Calculate totals
  const totalNetWorth = (accounts || []).reduce((sum, account) => sum + account.balance, 0)
  const activeLoans = (loans || []).filter(loan => loan.status === 'Active')
  const totalLiabilities = activeLoans
    .filter(loan => loan.type === 'LIABILITY')
    .reduce((sum, loan) => sum + loan.amount, 0)
  const totalAssets = activeLoans
    .filter(loan => loan.type === 'ASSET')
    .reduce((sum, loan) => sum + loan.amount, 0)

  // Add new account
  const addAccount = () => {
    if (!newAccountName.trim() || !newAccountBalance) {
      toast.error('Please fill in all fields')
      return
    }

    const balance = parseFloat(newAccountBalance)
    if (balance < 0) {
      toast.error('Account balance must be non-negative')
      return
    }

    const newAccount: Account = {
      id: Date.now().toString(),
      name: newAccountName.trim(),
      balance: balance
    }

    setAccounts(currentAccounts => [...(currentAccounts || []), newAccount])
    setNewAccountName('')
    setNewAccountBalance('')
    toast.success('Account added successfully')
  }

  // Add new loan
  const addLoan = () => {
    if (!newLoanEntity.trim() || !newLoanAmount) {
      toast.error('Please fill in all fields')
      return
    }

    const amount = parseFloat(newLoanAmount)
    if (amount <= 0) {
      toast.error('Loan amount must be positive')
      return
    }

    const newLoan: Loan = {
      id: Date.now().toString(),
      entity: newLoanEntity.trim(),
      amount: amount,
      type: newLoanType,
      status: 'Active'
    }

    setLoans(currentLoans => [...(currentLoans || []), newLoan])
    setNewLoanEntity('')
    setNewLoanAmount('')
    setNewLoanType('LIABILITY')
    toast.success('Loan added successfully')
  }

  // Open payment modal
  const openPaymentModal = (loan: Loan) => {
    setSelectedLoan(loan)
    setPaymentAmount('')
    setSelectedAccountId('')
    setIsPaymentModalOpen(true)
  }

  // Process payment
  const processPayment = () => {
    if (!selectedLoan || !paymentAmount || !selectedAccountId) {
      toast.error('Please fill in all fields')
      return
    }

    const payment = parseFloat(paymentAmount)
    if (payment <= 0) {
      toast.error('Payment amount must be positive')
      return
    }

    if (payment > selectedLoan.amount) {
      toast.error('Payment amount cannot exceed loan amount')
      return
    }

    const selectedAccount = (accounts || []).find(acc => acc.id === selectedAccountId)
    if (!selectedAccount) {
      toast.error('Selected account not found')
      return
    }

    // For liabilities, check if account has sufficient balance
    if (selectedLoan.type === 'LIABILITY' && selectedAccount.balance < payment) {
      toast.error('Insufficient account balance')
      return
    }

    // Update loan amount
    const newLoanAmount = selectedLoan.amount - payment
    const newStatus = newLoanAmount === 0 ? 'Settled' : 'Active'

    // Update accounts
    setAccounts(currentAccounts =>
      (currentAccounts || []).map(account =>
        account.id === selectedAccountId
          ? {
              ...account,
              balance: selectedLoan.type === 'LIABILITY'
                ? account.balance - payment
                : account.balance + payment
            }
          : account
      )
    )

    // Update loans
    setLoans(currentLoans =>
      (currentLoans || []).map(loan =>
        loan.id === selectedLoan.id
          ? { ...loan, amount: newLoanAmount, status: newStatus }
          : loan
      )
    )

    setIsPaymentModalOpen(false)
    toast.success(`Payment of $${payment.toFixed(2)} processed successfully`)
  }

  // Loading screen
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your financial data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Personal Finance Tracker</h1>
          <p className="text-muted-foreground">Manage your accounts, assets, and liabilities</p>
        </div>

        {/* Net Worth Summary */}
        <Card className="mb-8 bg-gradient-to-r from-primary/10 to-accent/10">
          <CardContent className="p-6">
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-muted-foreground mb-2">Total Net Worth</h2>
              <p className="text-5xl font-bold text-primary">
                ${totalNetWorth.toFixed(2)}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* My Accounts Section */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard size={24} />
                  My Accounts
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Add Account Form */}
                <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
                  <h3 className="font-semibold">Add New Account</h3>
                  <div>
                    <Label htmlFor="account-name">Account Name</Label>
                    <Input
                      id="account-name"
                      placeholder="e.g., Main Bank Account"
                      value={newAccountName}
                      onChange={(e) => setNewAccountName(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="account-balance">Initial Balance</Label>
                    <Input
                      id="account-balance"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={newAccountBalance}
                      onChange={(e) => setNewAccountBalance(e.target.value)}
                    />
                  </div>
                  <Button onClick={addAccount} className="w-full">
                    <Plus size={16} className="mr-2" />
                    Add Account
                  </Button>
                </div>

                <Separator />

                {/* Accounts List */}
                <div className="space-y-3">
                  {(accounts || []).length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No accounts added yet</p>
                  ) : (
                    (accounts || []).map((account) => (
                      <div
                        key={account.id}
                        className="flex justify-between items-center p-3 bg-card border rounded-lg"
                      >
                        <div>
                          <p className="font-medium">{account.name}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-primary">
                            ${account.balance.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Liabilities and Assets Sections */}
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Liabilities Section */}
            <Card className="border-red-200">
              <CardHeader className="bg-red-50">
                <CardTitle className="flex items-center gap-2 text-red-700">
                  <TrendDown size={24} />
                  Liabilities (I Owe)
                </CardTitle>
                <p className="text-2xl font-bold text-red-600">
                  ${totalLiabilities.toFixed(2)}
                </p>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {activeLoans
                  .filter(loan => loan.type === 'LIABILITY')
                  .map((loan) => (
                    <div
                      key={loan.id}
                      className="flex justify-between items-center p-3 bg-red-50 border border-red-200 rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{loan.entity}</p>
                        <p className="text-sm text-muted-foreground">
                          Amount Owed: ${loan.amount.toFixed(2)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openPaymentModal(loan)}
                        className="border-red-300 text-red-700 hover:bg-red-100"
                      >
                        Record Payment
                      </Button>
                    </div>
                  ))}
                {activeLoans.filter(loan => loan.type === 'LIABILITY').length === 0 && (
                  <p className="text-muted-foreground text-center py-4">No active liabilities</p>
                )}
              </CardContent>
            </Card>

            {/* Assets Section */}
            <Card className="border-green-200">
              <CardHeader className="bg-green-50">
                <CardTitle className="flex items-center gap-2 text-green-700">
                  <TrendUp size={24} />
                  Assets (Owed to Me)
                </CardTitle>
                <p className="text-2xl font-bold text-green-600">
                  ${totalAssets.toFixed(2)}
                </p>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {activeLoans
                  .filter(loan => loan.type === 'ASSET')
                  .map((loan) => (
                    <div
                      key={loan.id}
                      className="flex justify-between items-center p-3 bg-green-50 border border-green-200 rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{loan.entity}</p>
                        <p className="text-sm text-muted-foreground">
                          Amount Owed: ${loan.amount.toFixed(2)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openPaymentModal(loan)}
                        className="border-green-300 text-green-700 hover:bg-green-100"
                      >
                        Record Payment
                      </Button>
                    </div>
                  ))}
                {activeLoans.filter(loan => loan.type === 'ASSET').length === 0 && (
                  <p className="text-muted-foreground text-center py-4">No active assets</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Add New Loan Section */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CurrencyDollar size={24} />
              Add New Loan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="loan-entity">Person/Entity</Label>
                <Input
                  id="loan-entity"
                  placeholder="e.g., Ali, Mother"
                  value={newLoanEntity}
                  onChange={(e) => setNewLoanEntity(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="loan-amount">Amount</Label>
                <Input
                  id="loan-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={newLoanAmount}
                  onChange={(e) => setNewLoanAmount(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="loan-type">Loan Type</Label>
                <Select value={newLoanType} onValueChange={(value: 'LIABILITY' | 'ASSET') => setNewLoanType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LIABILITY">LIABILITY (I Owe)</SelectItem>
                    <SelectItem value="ASSET">ASSET (Owed to Me)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button onClick={addLoan} className="w-full">
                  <Plus size={16} className="mr-2" />
                  Add New Loan
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Modal */}
        <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                Record Payment - {selectedLoan?.entity}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">
                  Outstanding Amount: ${selectedLoan?.amount.toFixed(2)}
                </p>
                <Badge variant={selectedLoan?.type === 'LIABILITY' ? 'destructive' : 'default'}>
                  {selectedLoan?.type === 'LIABILITY' ? 'LIABILITY (I Owe)' : 'ASSET (Owed to Me)'}
                </Badge>
              </div>
              
              <div>
                <Label htmlFor="payment-amount">Payment Amount</Label>
                <Input
                  id="payment-amount"
                  type="number"
                  min="0"
                  max={selectedLoan?.amount}
                  step="0.01"
                  placeholder="0.00"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="payment-account">Select Account</Label>
                <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an account" />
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

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button onClick={processPayment} className="flex-1">
                  Process Payment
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