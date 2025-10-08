"use client"

import { useState, useEffect } from "react"
import { X, User, Settings, LogOut, Edit, Save, Camera } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import "../styles/scrollbar.css"

interface ProfileContextMenuProps {
  isOpen: boolean
  onClose: () => void
  currentUser: any
  onUpdateUser: (userData: any) => void
}

export function ProfileContextMenu({ isOpen, onClose, currentUser, onUpdateUser }: ProfileContextMenuProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [userData, setUserData] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    bio: currentUser?.bio || '',
    avatar: currentUser?.photo || ''
  })

  useEffect(() => {
    if (currentUser) {
      setUserData({
        name: currentUser.name || '',
        email: currentUser.email || '',
        bio: currentUser.bio || '',
        avatar: currentUser.photo || ''
      })
    }
  }, [currentUser])

  const handleSave = () => {
    // Persist avatar under the canonical 'photo' field used across the app
    const { name, email, bio, avatar } = userData
    onUpdateUser({ name, email, bio, photo: avatar })
    setIsEditing(false)
  }

  const handleAvatarUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = () => {
        setUserData(prev => ({
          ...prev,
          avatar: reader.result as string
        }))
      }
      reader.readAsDataURL(file)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('user')
    localStorage.removeItem('accessToken')
    window.location.href = '/'
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0D0D0D] border border-[#1e1e1e] rounded-lg w-full max-w-md max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#1e1e1e]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-[#1e1e1e] rounded-lg flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-white text-lg font-semibold">Profile Settings</h2>
              <p className="text-[#2e2e2e] text-sm">Manage your account information</p>
            </div>
          </div>
          <button onClick={onClose} className="text-[#2e2e2e] hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh] dashboard-sidebar-scroll">
          <div className="space-y-6">
            {/* Avatar Section */}
            <div className="text-center">
              <div className="relative inline-block">
                <div className="w-24 h-24 bg-[#1e1e1e] rounded-full flex items-center justify-center mx-auto mb-4">
                  {userData.avatar ? (
                    <img src={userData.avatar} alt="Avatar" className="w-24 h-24 rounded-full object-cover" />
                  ) : (
                    <span className="text-white text-2xl font-semibold">
                      {userData.name?.charAt(0) || 'U'}
                    </span>
                  )}
                </div>
                {isEditing && (
                  <label className="absolute bottom-0 right-0 bg-[#1e1e1e] hover:bg-[#2e2e2e] rounded-full p-2 cursor-pointer transition-colors">
                    <Camera className="w-4 h-4 text-white" />
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                  </label>
                )}
              </div>
            </div>

            {/* Profile Form */}
            <div className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-[#2e2e2e] text-sm font-medium mb-2">Full Name</label>
                {isEditing ? (
                  <Input
                    value={userData.name}
                    onChange={(e) => setUserData(prev => ({ ...prev, name: e.target.value }))}
                    className="bg-[#1e1e1e] border-[#2e2e2e] text-white placeholder-[#2e2e2e] focus:ring-[#1e1e1e]"
                    placeholder="Enter your full name"
                  />
                ) : (
                  <div className="bg-[#1e1e1e] border border-[#2e2e2e] rounded-lg px-3 py-2 text-white">
                    {userData.name || 'Not set'}
                  </div>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="block text-[#2e2e2e] text-sm font-medium mb-2">Email Address</label>
                {isEditing ? (
                  <Input
                    type="email"
                    value={userData.email}
                    onChange={(e) => setUserData(prev => ({ ...prev, email: e.target.value }))}
                    className="bg-[#1e1e1e] border-[#2e2e2e] text-white placeholder-[#2e2e2e] focus:ring-[#1e1e1e]"
                    placeholder="Enter your email"
                  />
                ) : (
                  <div className="bg-[#1e1e1e] border border-[#2e2e2e] rounded-lg px-3 py-2 text-white">
                    {userData.email || 'Not set'}
                  </div>
                )}
              </div>

              {/* Bio */}
              <div>
                <label className="block text-[#2e2e2e] text-sm font-medium mb-2">Bio</label>
                {isEditing ? (
                  <textarea
                    value={userData.bio}
                    onChange={(e) => setUserData(prev => ({ ...prev, bio: e.target.value }))}
                    className="w-full bg-[#1e1e1e] border border-[#2e2e2e] rounded-lg px-3 py-2 text-white placeholder-[#2e2e2e] focus:ring-[#1e1e1e] focus:outline-none"
                    placeholder="Tell us about yourself"
                    rows={3}
                  />
                ) : (
                  <div className="bg-[#1e1e1e] border border-[#2e2e2e] rounded-lg px-3 py-2 text-white min-h-[60px]">
                    {userData.bio || 'No bio added'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-[#1e1e1e]">
          <div className="flex space-x-1">
            {isEditing ? (
              <>
                <Button onClick={handleSave} className="bg-[#1e1e1e] hover:bg-[#2e2e2e] text-white">
                  <Save className="w-2 h-4 mr-2" />
                  Save
                </Button>
                <Button variant="outline" onClick={() => setIsEditing(false)} className="ml-12 border-[#1e1e1e] text-[#2e2e2e] hover:bg-[#1e1e1e]">
                  Cancel
                </Button>
              </>
            ) : (
              <Button onClick={() => setIsEditing(true)} className="bg-[#1e1e1e] hover:bg-[#2e2e2e] text-white">
                <Edit className="w-2 h-4 mr-2" />
                Edit Profile
              </Button>
            )}
          </div>
          
          <div className="flex space-x-2">
            {/* <Button variant="outline" className="border-[#1e1e1e] text-[#2e2e2e] hover:bg-[#1e1e1e]">
              <Settings className="w-2 h-4  mr-2" />
              Settings
            </Button> */}
            <Button variant="outline" onClick={handleLogout} className="border-red-600 text-red-400 hover:bg-red-600 hover:text-white">
              <LogOut className="w-2 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
