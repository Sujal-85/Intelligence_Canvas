"use client"

import { useState } from "react"
import { Check } from "lucide-react"
import Link from "next/link"
import Header from "@/components/header"
import { useRouter } from "next/navigation"

export default function PricingPage() {
  const router = useRouter();
  const [isYearly, setIsYearly] = useState(false)

  const pricingPlans = [
    {
      name: "Pro",
      description: "For full Editor access",
      monthlyPrice: 16,
      yearlyPrice: 144, // 16 * 9 (25% discount)
      credits: "20,000",
      features: [
        "Access to all 40+ AI models",
        "Team workspace & collaboration", 
        "Custom Styles"
      ],
      buttonText: "Get Pro",
      buttonVariant: "secondary" as const,
      popular: false
    },
    {
      name: "Agency", 
      description: "For high-output creatives",
      monthlyPrice: 48,
      yearlyPrice: 432, // 48 * 9 (25% discount)
      credits: "80,000",
      bonusCredits: "240,000",
      features: [
        "Everything in Pro, plus:",
        "Buy more credits"
      ],
      buttonText: "Get Agency",
      buttonVariant: "primary" as const,
      popular: true
    },
    {
      name: "Enterprise",
      description: "Master creative AI tools with custom pricing, onboarding, and support",
      monthlyPrice: null,
      yearlyPrice: null,
      credits: null,
      features: [
        "Advanced team management",
        "Custom credit limits", 
        "Custom AI workflows",
        "White-glove support"
      ],
      buttonText: "Get in touch",
      buttonVariant: "secondary" as const,
      popular: false
    }
  ]

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white">
      {/* Shared landing header */}
      <Header onGoToApp={() => router.push('/dashboard')} />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 pt-32 pb-16">
        {/* Header Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Your team's new all-in-one creative solution
          </h1>
          <p className="text-xl text-gray-400">
            Simple plans that scale with your team
          </p>
        </div>

        {/* Pricing Toggle */}
        <div className="flex justify-center mb-12">
          <div className="bg-[#1e1e1e] rounded-lg p-1 flex items-center">
            <button
              onClick={() => setIsYearly(false)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                !isYearly 
                  ? 'bg-[#2e2e2e] text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setIsYearly(true)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                isYearly 
                  ? 'bg-[#2e2e2e] text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Yearly
              <span className="ml-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                Save 25%
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {pricingPlans.map((plan, index) => (
            <div
              key={plan.name}
              className={`relative bg-[#1e1e1e] border border-gray-700/50 rounded-xl p-8 transition-all duration-300 hover:border-gray-600/50 ${
                plan.popular 
                  ? 'ring-2 ring-green-500/50 bg-[#1a1a1a]' 
                  : 'hover:bg-[#2e2e2e]'
              }`}
            >
              {/* Popular Badge */}
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="bg-green-500 text-white text-xs font-medium px-3 py-1 rounded-full">
                    Most Popular
                  </span>
                </div>
              )}

              {/* Plan Header */}
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-white mb-2">{plan.name}</h3>
                <p className="text-gray-400 text-sm">{plan.description}</p>
              </div>

              {/* Price */}
              <div className="text-center mb-8">
                {plan.monthlyPrice ? (
                  <>
                    <div className="text-4xl font-bold text-white mb-2">
                      ${isYearly ? plan.yearlyPrice : plan.monthlyPrice}
                    </div>
                    <div className="text-gray-400 text-sm">
                      per seat / {isYearly ? 'year' : 'month'}
                    </div>
                  </>
                ) : (
                  <div className="text-2xl font-bold text-white mb-2">
                    Custom Pricing
                  </div>
                )}
              </div>

              {/* Credits */}
              {plan.credits && (
                <div className="mb-8">
                  <div className="flex items-center justify-center space-x-2 mb-2">
                    <div className="w-4 h-4 bg-gray-600 rounded-sm"></div>
                    <span className="text-white font-medium">{plan.credits}</span>
                    <span className="text-gray-400 text-sm">per seat / month</span>
                  </div>
                  {plan.bonusCredits && (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="w-4 h-4 bg-gray-600 rounded-sm"></div>
                      <span className="text-white font-medium">{plan.bonusCredits}</span>
                      <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                        Best value
                      </span>
                      <span className="text-gray-400 text-sm">per seat / month</span>
                    </div>
                  )}
                </div>
              )}

              {/* Features */}
              <div className="mb-8">
                <ul className="space-y-3">
                  {plan.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-gray-300 text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* CTA Button */}
              <button
                className={`w-full py-3 px-6 rounded-lg font-medium transition-all duration-200 ${
                  plan.buttonVariant === 'primary'
                    ? 'bg-green-500 hover:bg-green-600 text-white'
                    : 'bg-[#2e2e2e] hover:bg-[#3e3e3e] text-white'
                }`}
              >
                {plan.buttonText}
              </button>
            </div>
          ))}
        </div>

        {/* Additional Info */}
        <div className="text-center mt-16">
          <p className="text-gray-400 text-sm">
            All plans include 24/7 support and a 30-day money-back guarantee
          </p>
        </div>
      </main>
    </div>
  )
}

