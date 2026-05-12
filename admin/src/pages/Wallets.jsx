import { useState, useEffect } from 'react'
import {
  Wallet,
  RefreshCw,
  Copy,
  DollarSign,
  Percent,
  CheckCircle,
  Loader2,
  Coins,
  TrendingUp,
} from 'lucide-react'
import { toast } from '../components/ui/Toast'
import { api } from '../services/api'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import { formatAddress } from '../utils/formatters'

const Wallets = () => {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [walletAddresses, setWalletAddresses] = useState({
    grants: '',
    operations: '',
    treasury: '',
  })
  const [fees, setFees] = useState({
    sellerPercent: 75,
    grantsPercent: 10,
    operationsPercent: 10,
    treasuryPercent: 5,
  })
  const [walletBalances, setWalletBalances] = useState({})
  const [solPrice, setSolPrice] = useState(0)
  const [tokenInfo, setTokenInfo] = useState({ symbol: 'MBA', totalSupply: 0, price: 0 })
  const [copied, setCopied] = useState(null)

  // Fetch SOL price
  const fetchSolPrice = async () => {
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd')
      const data = await response.json()
      setSolPrice(data?.solana?.usd || 0)
    } catch {
      setSolPrice(0)
    }
  }

  // Fetch wallet balance from Solana RPC (SOL + SPL tokens)
  const fetchWalletBalance = async (address) => {
    if (!address) return { sol: 0, tokens: 0 }
    try {
      const rpcUrl = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.devnet.solana.com'

      // Fetch SOL balance
      const solResponse = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getBalance',
          params: [address],
        }),
      })
      const solData = await solResponse.json()
      const sol = (solData?.result?.value || 0) / 1e9

      // Fetch SPL token accounts to get token balances
      let tokens = 0
      try {
        const tokenResponse = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 2,
            method: 'getTokenAccountsByOwner',
            params: [
              address,
              { programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
              { encoding: 'jsonParsed' },
            ],
          }),
        })
        const tokenData = await tokenResponse.json()
        const tokenAccounts = tokenData?.result?.value || []
        // Sum all token balances
        tokens = tokenAccounts.reduce((sum, account) => {
          const info = account?.account?.data?.parsed?.info
          const amount = parseFloat(info?.tokenAmount?.uiAmountString || '0')
          return sum + amount
        }, 0)
      } catch {
        // Token fetch failed, keep tokens at 0
      }

      return { sol, tokens }
    } catch {
      return { sol: 0, tokens: 0 }
    }
  }

  const fetchSettings = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true)
      else setLoading(true)

      const [settingsRes] = await Promise.all([
        api.settings.getAll(),
        fetchSolPrice(),
      ])

      if (settingsRes.success && settingsRes.data) {
        if (settingsRes.data.wallets) {
          setWalletAddresses(settingsRes.data.wallets)

          // Fetch balances for each wallet
          const balances = {}
          const wallets = settingsRes.data.wallets
          for (const [key, address] of Object.entries(wallets)) {
            if (address) {
              balances[key] = await fetchWalletBalance(address)
            }
          }
          setWalletBalances(balances)
        }
        if (settingsRes.data.fees) {
          setFees(settingsRes.data.fees)
        }
        if (settingsRes.data.token) {
          setTokenInfo({
            symbol: settingsRes.data.token.symbol || 'MBA',
            totalSupply: settingsRes.data.token.totalSupply || 0,
            price: settingsRes.data.token.price || 0,
          })
        }
      }
      if (showToast) toast.success('Wallet data refreshed')
    } catch (error) {
      console.error('Failed to fetch settings:', error)
      if (showToast) toast.error('Failed to refresh wallet data')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  const copyAddress = (address, name) => {
    if (!address) {
      toast.error('No wallet address configured')
      return
    }
    navigator.clipboard.writeText(address)
    setCopied(name)
    setTimeout(() => setCopied(null), 2000)
    toast.success('Address copied to clipboard')
  }

  const walletCards = [
    {
      id: 'grants',
      name: 'Grants Fund',
      address: walletAddresses.grants,
      percentage: fees.grantsPercent,
      color: 'from-purple-500 to-pink-500',
      description: 'Funds community grants for emerging artists',
      icon: '🎨',
    },
    {
      id: 'operations',
      name: 'Operations',
      address: walletAddresses.operations,
      percentage: fees.operationsPercent,
      color: 'from-cyan-500 to-blue-500',
      description: 'Platform operations and development costs',
      icon: '⚙️',
    },
    {
      id: 'treasury',
      name: 'Treasury',
      address: walletAddresses.treasury,
      percentage: fees.treasuryPercent,
      color: 'from-yellow-500 to-orange-500',
      description: 'Platform reserve and stability fund',
      icon: '🏦',
    },
  ]

  // Total SOL across all wallets
  const totalSol = Object.values(walletBalances).reduce((sum, b) => sum + (b?.sol || 0), 0)
  const totalTokens = Object.values(walletBalances).reduce((sum, b) => sum + (b?.tokens || 0), 0)
  const totalSolValue = totalSol * solPrice
  const totalTokenValue = totalTokens * tokenInfo.price

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-8 bg-dark-700 rounded-lg w-32 animate-pulse"></div>
            <div className="h-4 bg-dark-700 rounded w-56 mt-2 animate-pulse"></div>
          </div>
          <div className="h-10 bg-dark-700 rounded-xl w-28 animate-pulse"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-dark-700 rounded w-24"></div>
                <div className="h-8 bg-dark-700 rounded w-32"></div>
                <div className="h-3 bg-dark-700 rounded w-20"></div>
              </div>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <div className="animate-pulse space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 bg-dark-700 rounded-xl"></div>
                  <div className="h-6 bg-dark-700 rounded w-12"></div>
                </div>
                <div className="h-5 bg-dark-700 rounded w-28"></div>
                <div className="h-4 bg-dark-700 rounded w-40"></div>
                <div className="bg-dark-700 rounded-xl h-24"></div>
                <div className="bg-dark-700 rounded-lg h-10"></div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Wallet</h1>
          <p className="text-gray-400 mt-1">Manage and monitor all platform wallets</p>
        </div>
        <Button
          variant="outline"
          icon={RefreshCw}
          onClick={() => fetchSettings(true)}
          loading={refreshing}
        >
          Refresh
        </Button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Total SOL Balance</p>
              <p className="text-2xl font-bold text-white mt-1">{totalSol.toFixed(4)} SOL</p>
              <p className="text-sm text-gray-500 mt-1">
                ${totalSolValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} USD
              </p>
            </div>
            <div className="p-3 rounded-xl bg-primary/10">
              <Coins className="w-6 h-6 text-primary" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Tokens</p>
              <p className="text-2xl font-bold text-white mt-1">{totalTokens.toLocaleString()} {tokenInfo.symbol}</p>
              <p className="text-sm text-gray-500 mt-1">
                ${totalTokenValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} USD
              </p>
            </div>
            <div className="p-3 rounded-xl bg-secondary/10">
              <DollarSign className="w-6 h-6 text-secondary" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">SOL Price</p>
              <p className="text-2xl font-bold text-white mt-1">${solPrice.toFixed(2)}</p>
              <p className="text-sm text-gray-500 mt-1">Current market price</p>
            </div>
            <div className="p-3 rounded-xl bg-success/10">
              <TrendingUp className="w-6 h-6 text-success" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Portfolio Value</p>
              <p className="text-2xl font-bold text-success mt-1">
                ${(totalSolValue + totalTokenValue).toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </p>
              <p className="text-sm text-gray-500 mt-1">SOL + Tokens combined</p>
            </div>
            <div className="p-3 rounded-xl bg-warning/10">
              <Wallet className="w-6 h-6 text-warning" />
            </div>
          </div>
        </Card>
      </div>

      {/* Wallet Cards with Balances */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {walletCards.map((wallet) => {
          const balance = walletBalances[wallet.id] || { sol: 0, tokens: 0 }
          const solValue = balance.sol * solPrice
          return (
            <Card key={wallet.id}>
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${wallet.color} flex items-center justify-center text-2xl`}>
                  {wallet.icon}
                </div>
                <Badge variant="outline">{wallet.percentage}%</Badge>
              </div>
              <h3 className="text-lg font-semibold text-white mb-1">{wallet.name}</h3>
              <p className="text-sm text-gray-400 mb-3">{wallet.description}</p>

              {/* Balance Info */}
              <div className="bg-dark-700 rounded-xl p-3 mb-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">SOL Balance</span>
                  <span className="text-white font-medium">{balance.sol.toFixed(4)} SOL</span>
                </div>
                {wallet.id === 'operations' && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Token Balance</span>
                    <span className="text-white font-medium">{balance.tokens.toLocaleString()} {tokenInfo.symbol}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm border-t border-white/10 pt-2">
                  <span className="text-gray-400">Total Value</span>
                  <span className="text-success font-medium">
                    ${(solValue + (wallet.id === 'operations' ? balance.tokens * tokenInfo.price : 0)).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Wallet Address */}
              {wallet.address ? (
                <div className="flex items-center gap-2 bg-dark-700 rounded-lg px-3 py-2">
                  <code className="text-xs text-gray-300 flex-1 truncate">{wallet.address}</code>
                  <button
                    onClick={() => copyAddress(wallet.address, wallet.id)}
                    className="text-gray-400 hover:text-white transition-colors flex-shrink-0"
                  >
                    {copied === wallet.id ? (
                      <CheckCircle className="w-4 h-4 text-success" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-warning/10 border border-warning/20 rounded-lg px-3 py-2">
                  <p className="text-xs text-warning">No wallet address configured</p>
                </div>
              )}
            </Card>
          )
        })}
      </div>

      {/* Fund Distribution Visual */}
      <Card title="Fund Distribution Per Sale" icon={Percent}>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="flex h-8 rounded-xl overflow-hidden">
              <div className="bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center text-xs font-bold text-white" style={{ width: `${fees.sellerPercent}%` }}>
                {fees.sellerPercent}% Seller
              </div>
              <div className="bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-xs font-bold text-white" style={{ width: `${fees.grantsPercent}%` }}>
                {fees.grantsPercent}%
              </div>
              <div className="bg-gradient-to-r from-cyan-500 to-blue-500 flex items-center justify-center text-xs font-bold text-white" style={{ width: `${fees.operationsPercent}%` }}>
                {fees.operationsPercent}%
              </div>
              <div className="bg-gradient-to-r from-yellow-500 to-orange-500 flex items-center justify-center text-xs font-bold text-white" style={{ width: `${fees.treasuryPercent}%` }}>
                {fees.treasuryPercent}%
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-green-500 to-emerald-500" />
            <span className="text-sm text-gray-400">Seller ({fees.sellerPercent}%)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-purple-500 to-pink-500" />
            <span className="text-sm text-gray-400">Grants ({fees.grantsPercent}%)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500" />
            <span className="text-sm text-gray-400">Operations ({fees.operationsPercent}%)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-yellow-500 to-orange-500" />
            <span className="text-sm text-gray-400">Treasury ({fees.treasuryPercent}%)</span>
          </div>
        </div>
      </Card>

      {/* All Wallet Addresses Table */}
      <Card title="All Connected Wallets" icon={Wallet}>
        <div className="space-y-4">
          {walletCards.map((wallet) => {
            const balance = walletBalances[wallet.id] || { sol: 0, tokens: 0 }
            return (
              <div key={wallet.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${wallet.color} flex items-center justify-center text-lg`}>
                    {wallet.icon}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{wallet.name}</p>
                    <p className="text-xs text-gray-400">
                      {wallet.address ? formatAddress(wallet.address, 8, 8) : 'Not configured'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-medium text-white">{balance.sol.toFixed(4)} SOL</p>
                    {wallet.id === 'operations' && (
                      <p className="text-xs text-gray-400">{balance.tokens.toLocaleString()} {tokenInfo.symbol}</p>
                    )}
                  </div>
                  <Badge variant="outline">{wallet.percentage}% per sale</Badge>
                  {wallet.address && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Copy}
                      onClick={() => copyAddress(wallet.address, wallet.id + '_table')}
                    />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* How Payment Works */}
      <Card className="!bg-primary/5 !border-primary/20">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
            <DollarSign className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-white">How Payment Works</h3>
            <p className="text-sm text-gray-400 mt-1">
              When a buyer purchases an NFT, {fees.sellerPercent}% goes directly to the seller's wallet. The remaining {100 - fees.sellerPercent}% is
              automatically split between the Grants Fund ({fees.grantsPercent}%), Operations ({fees.operationsPercent}%), and Treasury ({fees.treasuryPercent}%).
              For physical NFTs, the seller's share is held in escrow until delivery is confirmed.
            </p>
          </div>
        </div>
      </Card>
    </div>
  )
}

export default Wallets
