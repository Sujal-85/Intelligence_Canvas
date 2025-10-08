"use client"

import { useState, useEffect } from "react"
import { X, Mail, UserPlus, Copy, Check, Users, Globe, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import "../styles/scrollbar.css"

interface InviteCollaborationModalProps {
  isOpen: boolean
  onClose: () => void
  projectId?: string
  projectTitle?: string
  inviterId?: string
}

export function InviteCollaborationModal({ isOpen, onClose, projectId, projectTitle, inviterId }: InviteCollaborationModalProps) {
  const [activeTab, setActiveTab] = useState<'invite' | 'collaboration'>('invite')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('viewer')
  // Outgoing invites (sender view)
  const [outgoingInvites, setOutgoingInvites] = useState<Array<any>>([])
  const [outgoingLoading, setOutgoingLoading] = useState<boolean>(false)
  const [copied, setCopied] = useState(false)
  const [projectVisibility, setProjectVisibility] = useState('private')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  // Share link state
  const [shareRole, setShareRole] = useState<'viewer' | 'editor' | 'admin'>('viewer')
  const [shareLink, setShareLink] = useState<string | null>(null)
  const [isGeneratingLink, setIsGeneratingLink] = useState<boolean>(false)
  const [shareError, setShareError] = useState<string | null>(null)
  // Members state
  const [members, setMembers] = useState<Array<{ user: any; role: 'viewer' | 'editor' | 'admin' }>>([])
  const [membersLoading, setMembersLoading] = useState<boolean>(false)
  const [savingSettings, setSavingSettings] = useState<boolean>(false)

  const handleInvite = async () => {
    const trimmed = email.trim()
    if (!trimmed) return
    setErrorMsg(null)
    // If projectId and inviterId provided, call API; otherwise, fallback to local UI only
    if (projectId && inviterId) {
      try {
        setIsSubmitting(true)
        const res = await fetch('/api/invitations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectId, inviteeEmail: trimmed, inviterId, role })
        })
        if (!res.ok) {
          const t = await res.text().catch(() => '')
          throw new Error(t || 'Failed to send invitation')
        }
        // Refresh pending invites list and clear input
        await loadOutgoingInvites()
        setEmail('')
      } catch (e: any) {
        console.error('Invite failed', e)
        setErrorMsg(e?.message || 'Failed to send invitation')
      } finally {
        setIsSubmitting(false)
      }
    } else {
      // No-op without project/inviter: require project to actually send
    }
  }

  const handleGenerateShareLink = async () => {
    if (!projectId || !inviterId) {
      setShareError('Open a project to generate a share link')
      return
    }
    try {
      setIsGeneratingLink(true)
      setShareError(null)
      const res = await fetch('/api/share-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, createdBy: inviterId, role: shareRole })
      })
      if (!res.ok) {
        const t = await res.text().catch(() => '')
        throw new Error(t || 'Failed to generate share link')
      }
      const { data } = await res.json()
      const url = `${window.location.origin}/dashboard?share=${encodeURIComponent(data.token)}&action=accept`
      setShareLink(url)
    } catch (e: any) {
      setShareError(e?.message || 'Failed to generate share link')
    } finally {
      setIsGeneratingLink(false)
    }
  }

  const handleCopyLink = async () => {
    if (!shareLink) {
      await handleGenerateShareLink()
    }
    if (shareLink) {
      navigator.clipboard.writeText(shareLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  // Members management
  const loadMembers = async () => {
    if (!projectId || !inviterId) return
    try {
      setMembersLoading(true)
      const res = await fetch(`/api/projects/${projectId}/members?user=${encodeURIComponent(inviterId)}`)
      if (!res.ok) return
      const json = await res.json()
      setMembers(Array.isArray(json?.data) ? json.data : [])
    } catch (e) {
      // ignore
    } finally {
      setMembersLoading(false)
    }
  }

  // Outgoing invites for sender (pending)
  const loadOutgoingInvites = async () => {
    if (!projectId || !inviterId) return
    try {
      setOutgoingLoading(true)
      const res = await fetch(`/api/invitations?projectId=${encodeURIComponent(projectId)}&inviterId=${encodeURIComponent(inviterId)}&status=pending`)
      if (!res.ok) return
      const json = await res.json()
      setOutgoingInvites(Array.isArray(json?.data) ? json.data : [])
    } catch (e) {
      // ignore
    } finally {
      setOutgoingLoading(false)
    }
  }

  const updateMemberRole = async (userId: string, newRole: 'viewer' | 'editor' | 'admin') => {
    if (!projectId || !inviterId) return
    try {
      const res = await fetch(`/api/projects/${projectId}/members?user=${encodeURIComponent(inviterId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role: newRole })
      })
      if (res.ok) {
        await loadMembers()
      }
    } catch (e) {
      // ignore
    }
  }

  const removeMember = async (userId: string) => {
    if (!projectId || !inviterId) return
    try {
      const res = await fetch(`/api/projects/${projectId}/members?user=${encodeURIComponent(inviterId)}&userId=${encodeURIComponent(userId)}`, {
        method: 'DELETE'
      })
      if (res.ok) {
        await loadMembers()
      }
    } catch (e) {
      // ignore
    }
  }

  useEffect(() => {
    if (isOpen && projectId && inviterId) {
      loadMembers()
      loadOutgoingInvites()
      // Load project visibility
      ;(async () => {
        try {
          const res = await fetch(`/api/projects/${projectId}?user=${encodeURIComponent(inviterId)}`)
          if (res.ok) {
            const { data } = await res.json()
            if (typeof data?.isPublic === 'boolean') {
              setProjectVisibility(data.isPublic ? 'public' : 'private')
            }
          }
        } catch (_) {}
      })()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, projectId, inviterId])


  const handleSaveSettings = async () => {
    if (!projectId || !inviterId) {
      onClose()
      return
    }
    try {
      setSavingSettings(true)
      const res = await fetch(`/api/projects/${projectId}?user=${encodeURIComponent(inviterId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: projectVisibility === 'public' })
      })
      if (!res.ok) {
        const t = await res.text().catch(() => '')
        throw new Error(t || 'Failed to save settings')
      }
      onClose()
      // refresh projects in UI
      window.dispatchEvent(new CustomEvent('projectUpdated'))
    } catch (e) {
      setErrorMsg((e as any)?.message || 'Failed to save settings')
    } finally {
      setSavingSettings(false)
    }
  }

  if (!isOpen) return null

  return (
         <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
       <div className="bg-[#0D0D0D] border border-[#1e1e1e] rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
                 <div className="flex items-center justify-between p-6 border-b border-[#1e1e1e]">
                     <div className="flex items-center space-x-3">
             <div className="w-10 h-10 bg-[#1e1e1e] rounded-lg flex items-center justify-center">
               <UserPlus className="w-5 h-5 text-white" />
             </div>
            <div>
              <h2 className="text-white text-lg font-semibold">Invite & Collaborate</h2>
              <p className="text-gray-400 text-sm">Share your projects with team members</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
                 <div className="flex border-b border-[#1e1e1e]">
          <button
            onClick={() => setActiveTab('invite')}
                         className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
               activeTab === 'invite'
                 ? 'text-white border-b-2 border-[#1e1e1e]'
                 : 'text-gray-400 hover:text-white'
             }`}
          >
            <Mail className="w-4 h-4 inline mr-2" />
            Invite People
          </button>
          <button
            onClick={() => setActiveTab('collaboration')}
                         className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
               activeTab === 'collaboration'
                 ? 'text-white border-b-2 border-[#1e1e1e]'
                 : 'text-gray-400 hover:text-white'
             }`}
          >
            <Users className="w-4 h-4 inline mr-2" />
            Collaboration
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh] dashboard-sidebar-scroll">
          {activeTab === 'invite' ? (
            <div className="space-y-6">
              {/* Project Visibility */}
              <div>
                <h3 className="text-white font-medium mb-3">Project Visibility</h3>
                <div className="space-y-2">
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="visibility"
                      value="private"
                      checked={projectVisibility === 'private'}
                      onChange={(e) => setProjectVisibility(e.target.value)}
                      className="text-[#1e1e1e]"
                    />
                                         <Lock className="w-4 h-4 text-[#2e2e2e]" />
                     <span className="text-white">Private - Only invited users</span>
                  </label>
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="visibility"
                      value="public"
                      checked={projectVisibility === 'public'}
                      onChange={(e) => setProjectVisibility(e.target.value)}
                      className="text-[#1e1e1e]"
                    />
                                         <Globe className="w-4 h-4 text-[#2e2e2e]" />
                     <span className="text-white">Public - Anyone with link</span>
                  </label>
                </div>
              </div>

              {/* Invite by Email */}
              <div>
                <h3 className="text-white font-medium mb-3">Invite by Email</h3>
                <div className="flex space-x-3">
                  <input
                    type="email"
                    placeholder="Enter email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                                         className="flex-1 px-3 py-2 bg-[#1e1e1e] border border-[#2e2e2e] rounded-lg text-white placeholder-white focus:outline-none focus:ring-2 focus:ring-[#1e1e1e]"
                  />
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                                         className="px-3 py-2 bg-[#1e1e1e] border border-[#2e2e2e] rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#1e1e1e]"
                  >
                    <option value="viewer">Viewer</option>
                    <option value="editor">Editor</option>
                    <option value="admin">Admin</option>
                  </select>
                  <Button
                    onClick={handleInvite}
                    disabled={!email.trim() || isSubmitting || !projectId || !inviterId}
                    className="bg-[#1e1e1e] hover:bg-[#2e2e2e] text-white"
                  >
                    {isSubmitting ? 'Sending...' : 'Invite'}
                  </Button>
                </div>
                {(!projectId || !inviterId) && (
                  <p className="text-xs text-[#2e2e2e] mt-2">Open a project to send email invitations.</p>
                )}
              </div>

              {/* Share Link */}
              <div>
                <h3 className="text-white font-medium mb-3">Share Link</h3>
                {!projectId || !inviterId ? (
                  <p className="text-sm text-[#2e2e2e]">Open a project to generate a share link.</p>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <select
                        value={shareRole}
                        onChange={(e) => setShareRole(e.target.value as any)}
                        className="px-3 py-2 bg-[#1e1e1e] border border-[#2e2e2e] rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#1e1e1e]"
                      >
                        <option value="viewer">Viewer</option>
                        <option value="editor">Editor</option>
                        <option value="admin">Admin</option>
                      </select>
                      <Button onClick={handleGenerateShareLink} disabled={isGeneratingLink} className="bg-[#1e1e1e] hover:bg-[#2e2e2e] text-white">
                        {isGeneratingLink ? 'Generating...' : 'Generate Link'}
                      </Button>
                    </div>
                    {shareError && <p className="text-sm text-red-400">{shareError}</p>}
                    <div className="flex space-x-3">
                      <input
                        type="text"
                        readOnly
                        value={shareLink || ''}
                        placeholder="Click Generate to create a link"
                        className="flex-1 px-3 py-2 bg-[#1e1e1e] border border-[#2e2e2e] rounded-lg text-white"
                      />
                      <Button onClick={handleCopyLink} disabled={!shareLink} className="bg-[#1e1e1e] hover:bg-[#2e2e2e] text-white">
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Outgoing Invitations (Pending) */}
              <div>
                <h3 className="text-white font-medium mb-3">Pending Invitations</h3>
                {!projectId || !inviterId ? (
                  <p className="text-sm text-[#2e2e2e]">Open a project to view invitations.</p>
                ) : outgoingLoading ? (
                  <p className="text-sm text-[#2e2e2e]">Loading pending invitations...</p>
                ) : outgoingInvites.length === 0 ? (
                  <p className="text-sm text-[#2e2e2e]">No pending invitations.</p>
                ) : (
                  <div className="space-y-2">
                    {outgoingInvites.map((inv: any) => (
                      <div key={inv._id} className="flex items-center justify-between p-3 bg-[#1e1e1e] rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-[#2e2e2e] rounded-full flex items-center justify-center">
                            <span className="text-white text-sm font-medium">{inv.inviteeEmail?.charAt(0)?.toUpperCase?.() || 'U'}</span>
                          </div>
                          <div>
                            <p className="text-white text-sm">{inv.inviteeEmail}</p>
                            <p className="text-[#2e2e2e] text-xs capitalize">{inv.role}</p>
                          </div>
                        </div>
                        <span className="text-xs px-2 py-1 rounded-full bg-yellow-900 text-yellow-300">pending</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Members list & management */}
              <div>
                <h3 className="text-white font-medium mb-3">Team Members</h3>
                {!projectId || !inviterId ? (
                  <p className="text-sm text-[#2e2e2e]">Open a project to manage collaborators.</p>
                ) : (
                  <div className="space-y-2">
                    {membersLoading && <p className="text-sm text-[#2e2e2e]">Loading members...</p>}
                    {!membersLoading && members.length === 0 && (
                      <p className="text-sm text-[#2e2e2e]">No members yet.</p>
                    )}
                    {members.map((m, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-[#1e1e1e] rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-[#2e2e2e] rounded-full flex items-center justify-center">
                            <span className="text-white text-sm font-medium">{(m.user?.name || m.user?.email || 'U')?.charAt(0)?.toUpperCase?.()}</span>
                          </div>
                          <div>
                            <p className="text-white text-sm">{m.user?.name || m.user?.email || 'User'}</p>
                            <p className="text-[#2e2e2e] text-xs">{m.user?.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={m.role}
                            onChange={(e) => updateMemberRole(m.user?._id || m.user, e.target.value as any)}
                            className="px-2 py-1 bg-[#101010] border border-[#2e2e2e] rounded text-white text-xs"
                          >
                            <option value="viewer">Viewer</option>
                            <option value="editor">Editor</option>
                            <option value="admin">Admin</option>
                          </select>
                          <button onClick={() => removeMember(m.user?._id || m.user)} className="text-[#2e2e2e] hover:text-red-400">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {/* Collaboration Settings */}
              <div>
                <h3 className="text-white font-medium mb-3">Collaboration Settings</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-[#1e1e1e] rounded-lg">
                    <div>
                      <p className="text-white text-sm">Real-time collaboration</p>
                      <p className="text-[#2e2e2e] text-xs">Multiple users can edit simultaneously</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1e1e1e]"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-[#1e1e1e] rounded-lg">
                    <div>
                      <p className="text-white text-sm">Comments & feedback</p>
                      <p className="text-[#2e2e2e] text-xs">Allow team members to comment</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1e1e1e]"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-[#1e1e1e] rounded-lg">
                    <div>
                      <p className="text-white text-sm">Version history</p>
                      <p className="text-[#2e2e2e] text-xs">Track changes and revert if needed</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1e1e1e]"></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Team Activity */}
              <div>
                <h3 className="text-white font-medium mb-3">Recent Activity</h3>
                <div className="space-y-2">
                  <div className="flex items-center space-x-3 p-2 text-sm">
                    <div className="w-6 h-6 bg-[#1e1e1e] rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">J</span>
                    </div>
                                         <span className="text-[#2e2e2e]">John Doe joined the project</span>
                     <span className="text-[#2e2e2e] text-xs">2 min ago</span>
                  </div>
                  <div className="flex items-center space-x-3 p-2 text-sm">
                    <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">S</span>
                    </div>
                                         <span className="text-[#2e2e2e]">Sarah updated workflow nodes</span>
                     <span className="text-[#2e2e2e] text-xs">5 min ago</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
                 <div className="flex items-center justify-end space-x-3 p-6 border-t border-[#1e1e1e]">
          <Button
            variant="outline"
            onClick={onClose}
                         className="border-[#1e1e1e] text-[#2e2e2e] hover:bg-[#1e1e1e]"
          >
            Cancel
          </Button>
          <Button
            className="bg-[#1e1e1e] hover:bg-[#2e2e2e] text-white"
            onClick={handleSaveSettings}
            disabled={savingSettings}
          >
            {savingSettings ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </div>
    </div>
  )
}
