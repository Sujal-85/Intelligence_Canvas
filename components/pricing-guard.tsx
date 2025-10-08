"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Shield, Lock, CreditCard } from "lucide-react"

interface PricingGuardProps {
  children: React.ReactNode
  requiredPlan?: "pro" | "agency" | "enterprise"
  feature?: string
}

export function PricingGuard({ children, requiredPlan = "pro", feature }: PricingGuardProps) {
  const router = useRouter()
  const [hasAccess, setHasAccess] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check if user has a paid plan
    const checkAccess = () => {
      // For demo purposes, we'll check localStorage for a subscription
      // In a real app, this would check your backend/authentication service
      const userPlan = localStorage.getItem('arteo_user_plan')
      const hasValidPlan = userPlan && ['pro', 'agency', 'enterprise'].includes(userPlan)
      
      setHasAccess(hasValidPlan)
      setIsLoading(false)
    }

    checkAccess()
  }, [])

  const handleUpgrade = () => {
    router.push('/pricing')
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  if (!hasAccess) {
    return (
      <div className="flex-1 p-8 overflow-y-auto bg-[#0D0D0D] dashboard-sidebar-scroll">
        <div className="max-w-2xl mx-auto text-center py-16">
          {/* Icon */}
          <div className="w-20 h-20 mx-auto mb-6 bg-[#1e1e1e] rounded-3xl flex items-center justify-center border border-gray-700/50">
            <Lock className="w-10 h-10 text-gray-400" />
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-white mb-4">
            {feature ? `${feature} requires a paid plan` : 'This feature requires a paid plan'}
          </h2>

          {/* Description */}
          <p className="text-gray-400 mb-8 max-w-md mx-auto">
            Upgrade to {requiredPlan === 'pro' ? 'Pro' : requiredPlan === 'agency' ? 'Agency' : 'Enterprise'} to access this feature and unlock the full potential of our AI workflow platform.
          </p>

          {/* Features List */}
          <div className="bg-[#1e1e1e] border border-gray-700/50 rounded-xl p-6 mb-8">
            <h3 className="text-lg font-semibold text-white mb-4">What you'll get with {requiredPlan === 'pro' ? 'Pro' : requiredPlan === 'agency' ? 'Agency' : 'Enterprise'}:</h3>
            <ul className="space-y-3 text-left">
              {requiredPlan === 'pro' && (
                <>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>Access to all 40+ AI models</span>
                  </li>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>Team workspace & collaboration</span>
                  </li>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>Custom Styles</span>
                  </li>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>20,000 credits per seat/month</span>
                  </li>
                </>
              )}
              {requiredPlan === 'agency' && (
                <>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>Everything in Pro, plus:</span>
                  </li>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>80,000 credits per seat/month</span>
                  </li>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>240,000 bonus credits (Best value)</span>
                  </li>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>Buy more credits</span>
                  </li>
                </>
              )}
              {requiredPlan === 'enterprise' && (
                <>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>Advanced team management</span>
                  </li>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>Custom credit limits</span>
                  </li>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>Custom AI workflows</span>
                  </li>
                  <li className="flex items-center space-x-3 text-gray-300">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span>White-glove support</span>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={handleUpgrade}
              className="inline-flex items-center justify-center space-x-2 bg-green-500 hover:bg-green-600 text-white px-8 py-3 rounded-lg font-medium transition-all duration-200 hover:scale-105 shadow-lg"
            >
              <CreditCard className="w-5 h-5" />
              <span>Upgrade to {requiredPlan === 'pro' ? 'Pro' : requiredPlan === 'agency' ? 'Agency' : 'Enterprise'}</span>
            </button>
            <button
              onClick={() => router.back()}
              className="inline-flex items-center justify-center space-x-2 bg-[#1e1e1e] hover:bg-[#2e2e2e] text-white px-8 py-3 rounded-lg font-medium transition-all duration-200"
            >
              <span>Go Back</span>
            </button>
          </div>

          {/* Additional Info */}
          <p className="text-gray-500 text-sm mt-6">
            30-day money-back guarantee • Cancel anytime
          </p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

