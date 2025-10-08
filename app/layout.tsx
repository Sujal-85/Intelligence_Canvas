import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import AIFab from "@/components/ai-fab"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Workflow Creator",
  description: "Drag-and-drop workflow creator tool",
    generator: 'v0.dev'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        {children}
        <AIFab />
      </body>
    </html>
  )
}
