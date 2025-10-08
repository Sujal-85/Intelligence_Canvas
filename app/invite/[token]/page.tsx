"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { getCurrentUser } from "@/lib/auth"
import { PageLoader } from "@/components/loading-spinner"

export default function InviteAcceptPage({ params }: { params: { token: string } }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<"pending" | "done" | "error">("pending")
  const [message, setMessage] = useState<string>("Accepting invitation...")

  useEffect(() => {
    const run = async () => {
      const user = getCurrentUser()
      if (!user) {
        router.push('/?error=not_authenticated')
        return
      }
      const action = searchParams?.get('action') || 'accept'
      try {
        const res = await fetch(`/api/invitations/${encodeURIComponent(params.token)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, userId: user.id }),
        })
        if (!res.ok) {
          const t = await res.text().catch(() => '')
          throw new Error(t || 'Failed to handle invitation')
        }
        setStatus('done')
        setMessage('Invitation accepted. Redirecting...')
        setTimeout(() => router.push('/dashboard'), 800)
      } catch (e: any) {
        setStatus('error')
        setMessage(e?.message || 'Failed to accept invitation')
      }
    }
    run()
  }, [params.token, router, searchParams])

  return <PageLoader text={message} />
}
