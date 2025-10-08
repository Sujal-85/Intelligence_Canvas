"use client"

import { Loader2 } from "lucide-react"

interface LoadingSpinnerProps {
  size?: number;
  className?: string;
  text?: string;
}

export function LoadingSpinner({ size = 24, className = "", text }: LoadingSpinnerProps) {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <Loader2 size={size} className="animate-spin text-blue-500" />
      {text && (
        <p className="mt-2 text-sm text-gray-400">{text}</p>
      )}
    </div>
  )
}

export function PageLoader({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="h-screen w-full bg-[#0D0D0D] flex items-center justify-center">
      <LoadingSpinner size={32} text={text} />
    </div>
  )
}

export function NavigationLoader({ destination }: { destination: string }) {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="bg-[#0D0D0D] border border-gray-800 rounded-lg p-6 flex flex-col items-center">
        <LoadingSpinner size={32} text={`Navigating to ${destination}...`} />
      </div>
    </div>
  )
}
