"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

export interface InvitationItem {
  _id: string
  token: string
  project: { _id: string; title: string }
  inviter: { _id: string; name: string; email: string }
  inviteeEmail: string
  status: "pending" | "accepted" | "declined"
  createdAt?: string
}

interface InvitationsBannerProps {
  invitations: InvitationItem[]
  onAccept: (token: string) => Promise<void>
  onDecline: (token: string) => Promise<void>
}

export function InvitationsBanner({ invitations, onAccept, onDecline }: InvitationsBannerProps) {
  const [busyToken, setBusyToken] = useState<string | null>(null)

  if (!invitations || invitations.length === 0) return null

  return (
    <div className="mx-4 mt-4 mb-2 rounded-xl border border-white/10 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10">
      <div className="px-5 pt-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center border border-white/10">
              <svg className="w-3.5 h-3.5 text-white/80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5" />
                <path d="M13.73 21a2 2 0 01-3.46 0" />
              </svg>
            </div>
            <h3 className="text-white text-sm font-semibold tracking-wide">Pending Invitations</h3>
          </div>
          <span className="text-[11px] text-white/50 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full">{invitations.length} new</span>
        </div>
      </div>

      <div className="px-5 pb-5 space-y-3">
        {invitations.map((inv) => {
          const inviterName = inv.inviter?.name || inv.inviter?.email || "Someone";
          const projectTitle = inv.project?.title || "a project";
          const created = inv.createdAt ? new Date(inv.createdAt) : null;
          const initial = (inviterName || 'U').trim().charAt(0).toUpperCase();
          const isBusy = busyToken === inv.token;
          return (
            <div key={inv._id} className="group relative overflow-hidden rounded-lg border border-white/10 bg-[#0D0D0D] hover:bg-[#111111] transition-colors">
              {/* subtle gradient highlight on hover */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-gradient-to-r from-white/0 via-white/5 to-white/0 pointer-events-none transition-opacity" />
              <div className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white text-sm font-semibold">
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm text-white truncate">
                      <span className="font-semibold">{inviterName}</span>
                      <span className="text-white/70"> invited you to </span>
                      <span className="font-semibold">{projectTitle}</span>
                    </div>
                    <div className="text-[11px] text-white/50 mt-0.5">
                      {created ? created.toLocaleString() : 'Just now'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white border-0 shadow-sm"
                    disabled={isBusy}
                    onClick={async () => { setBusyToken(inv.token); await onAccept(inv.token); setBusyToken(null); }}
                  >
                    {isBusy ? (
                      <span className="inline-flex items-center gap-2"><svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v3m6.364.636l-2.121 2.121M21 12h-3M6.364 6.364L4.243 8.485M3 12h3m1.757 7.757l2.121-2.121M12 18v3m7.757-1.757l-2.121-2.121"/></svg>Accepting...</span>
                    ) : 'Accept'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-white/15 text-white/80 hover:bg-white/10"
                    disabled={isBusy}
                    onClick={async () => { setBusyToken(inv.token); await onDecline(inv.token); setBusyToken(null); }}
                  >
                    {isBusy ? 'Declining...' : 'Decline'}
                  </Button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
