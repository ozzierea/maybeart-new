import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Lock, Eye, EyeOff, Check, X } from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { cn } from '../../utils/helpers'

const ResetPassword = () => {
  const navigate = useNavigate()
  const { token } = useParams()

  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  // Password requirements
  const requirements = [
    { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
    { id: 'uppercase', label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
    { id: 'lowercase', label: 'One lowercase letter', test: (p) => /[a-z]/.test(p) },
    { id: 'number', label: 'One number', test: (p) => /[0-9]/.test(p) },
    { id: 'special', label: 'One special character', test: (p) => /[!@#$%^&*(),.?":{}|<>]/.test(p) },
  ]

  const getPasswordStrength = () => {
    const passed = requirements.filter((r) => r.test(formData.password)).length
    if (passed === 0) return { label: '', color: '', width: '0%' }
    if (passed <= 2) return { label: 'Weak', color: 'bg-error', width: '33%' }
    if (passed <= 4) return { label: 'Medium', color: 'bg-warning', width: '66%' }
    return { label: 'Strong', color: 'bg-success', width: '100%' }
  }

  const strength = getPasswordStrength()

  const validateForm = () => {
    const newErrors = {}

    if (!formData.password) {
      newErrors.password = 'Password is required'
    } else {
      const failedReqs = requirements.filter((r) => !r.test(formData.password))
      if (failedReqs.length > 0) {
        newErrors.password = 'Password does not meet all requirements'
      }
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateForm()) return

    setLoading(true)

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500))

    toast.success('Password reset successfully! Please login with your new password.')
    navigate('/login')

    setLoading(false)
  }

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-white">Reset Password</h2>
        <p className="text-gray-400 mt-2">Create your new password</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* New Password */}
        <div>
          <Input
            label="New Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter new password"
            value={formData.password}
            onChange={handleChange('password')}
            iconLeft={Lock}
            iconRight={showPassword ? EyeOff : Eye}
            onIconRightClick={() => setShowPassword(!showPassword)}
            error={errors.password}
            disabled={loading}
          />

          {/* Password Strength Indicator */}
          {formData.password && (
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-400">Password strength:</span>
                <span
                  className={cn(
                    'text-xs font-medium',
                    strength.label === 'Weak' && 'text-error',
                    strength.label === 'Medium' && 'text-warning',
                    strength.label === 'Strong' && 'text-success'
                  )}
                >
                  {strength.label}
                </span>
              </div>
              <div className="h-1.5 bg-dark-600 rounded-full overflow-hidden">
                <div
                  className={cn('h-full transition-all duration-300', strength.color)}
                  style={{ width: strength.width }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Password Requirements */}
        {formData.password && (
          <div className="p-4 bg-dark-700 rounded-xl border border-white/10">
            <p className="text-xs text-gray-400 mb-3">Password requirements:</p>
            <div className="space-y-2">
              {requirements.map((req) => {
                const passed = req.test(formData.password)
                return (
                  <div key={req.id} className="flex items-center gap-2">
                    {passed ? (
                      <Check className="w-4 h-4 text-success" />
                    ) : (
                      <X className="w-4 h-4 text-gray-500" />
                    )}
                    <span
                      className={cn(
                        'text-sm',
                        passed ? 'text-success' : 'text-gray-400'
                      )}
                    >
                      {req.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Confirm Password */}
        <Input
          label="Confirm Password"
          type={showConfirmPassword ? 'text' : 'password'}
          placeholder="Confirm new password"
          value={formData.confirmPassword}
          onChange={handleChange('confirmPassword')}
          iconLeft={Lock}
          iconRight={showConfirmPassword ? EyeOff : Eye}
          onIconRightClick={() => setShowConfirmPassword(!showConfirmPassword)}
          error={errors.confirmPassword}
          disabled={loading}
        />

        {/* Submit Button */}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
        >
          Reset Password
        </Button>
      </form>
    </div>
  )
}

export default ResetPassword
