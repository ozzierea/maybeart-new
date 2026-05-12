import { useState, useCallback } from 'react'
import {
  Lock,
  Save,
  Eye,
  EyeOff,
} from 'lucide-react'
import { toast } from '../components/ui/Toast'
import { useAuth } from '../hooks/useAuth'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'

// Moved OUTSIDE component to prevent re-creation on every render (fixes focus loss bug)
const PasswordField = ({ label, value, onChange, placeholder, show, onToggle }) => (
  <div>
    <label className="block text-sm font-medium text-gray-300 mb-2">{label}</label>
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-dark-700 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary pr-12"
      />
      <button
        type="button"
        onClick={onToggle}
        onMouseDown={(e) => e.preventDefault()}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors z-10 p-1"
      >
        {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
      </button>
    </div>
  </div>
)

const Settings = () => {
  const { changePassword } = useAuth()
  const [loading, setLoading] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [form, setForm] = useState({
    newPassword: '',
    confirmPassword: '',
  })

  const handleChange = useCallback((field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!form.newPassword || !form.confirmPassword) {
      toast.error('Please fill in all fields')
      return
    }

    if (form.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters')
      return
    }

    if (form.newPassword !== form.confirmPassword) {
      toast.error('New password and confirm password do not match')
      return
    }

    setLoading(true)
    try {
      const result = await changePassword(form.newPassword)
      if (result?.success) {
        setForm({ newPassword: '', confirmPassword: '' })
      }
    } catch (error) {
      toast.error(error.message || 'Failed to change password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-gray-400 mt-1">Change your admin password</p>
      </div>

      {/* Change Password */}
      <Card title="Change Password" icon={Lock}>
        <form onSubmit={handleSubmit} className="space-y-5 max-w-md">
          <PasswordField
            label="New Password"
            value={form.newPassword}
            onChange={(v) => handleChange('newPassword', v)}
            placeholder="Enter new password"
            show={showNew}
            onToggle={() => setShowNew(!showNew)}
          />
          <PasswordField
            label="Confirm New Password"
            value={form.confirmPassword}
            onChange={(v) => handleChange('confirmPassword', v)}
            placeholder="Confirm new password"
            show={showConfirm}
            onToggle={() => setShowConfirm(!showConfirm)}
          />
          <div className="pt-2">
            <Button type="submit" variant="primary" icon={Save} loading={loading}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

export default Settings
