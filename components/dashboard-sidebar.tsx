"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { 
  ChevronDown, 
  Globe, 
  Grid3X3, 
  Trash2, 
  Settings, 
  HelpCircle,
  Users,
  Heart,
  Folder,
  Lock,
  Plus,
  CreditCard
} from "lucide-react"
import Image from "next/image"
import { ProfileContextMenu } from "@/components/profile-context-menu"
import "../styles/scrollbar.css"
import { getCurrentUser, storeUserSession, getSessionToken } from "@/lib/auth"

interface DashboardSidebarProps {
  currentUser: any;
  selectedView: string;
  onViewChange: (view: string) => void;
  projectCounts?: {
    all: number;
    private: number;
    public: number;
    favorites?: number;
  };
  showProfileMenu?: boolean;
  onProfileMenuClose?: () => void;
}

export function DashboardSidebar({ currentUser: initialUser, selectedView, onViewChange, projectCounts, showProfileMenu, onProfileMenuClose }: DashboardSidebarProps) {
  const router = useRouter();
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(initialUser);

  const navigationItems = [
    { label: "Shared with me", icon: Globe, count: null, onClick: () => onViewChange('Shared') },
    { label: "Community", icon: Globe, count: null },
    { label: "Pricing", icon: CreditCard, count: null, onClick: () => router.push('/pricing') },
  ];

  const workspaceItems = [
    { label: "All", icon: Grid3X3, count: projectCounts?.all || 0 },
  ];

  const privateItems = [
    { label: "All", icon: Grid3X3, count: projectCounts?.private || 0 },
  ];

  return (
    <div className="w-full max-w-[20rem] lg:w-80 bg-[#0D0D0D] flex flex-col h-full">
      {/* User Profile Section */}
      <div className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {currentUser?.photo ? (
              <img
                src={currentUser.photo}
                alt="Avatar"
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
                <span className="text-white font-semibold text-sm">
                  {currentUser?.name?.charAt(0) || 'U'}
                </span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">
                {currentUser?.name || 'User'}
              </p>
              <p className="text-gray-400 text-xs">1 Member</p>
            </div>
          </div>
          <button
            onClick={() => setIsProfileMenuOpen(true)}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <ChevronDown size={16} />
          </button>
        </div>
      </div>

      {/* Navigation Section */}
      <div className="flex-1 overflow-y-auto dashboard-sidebar-scroll">
        <div className="p-4">
          {/* Navigation Items */}
          <div className="space-y-1">
            {navigationItems.map((item) => (
              <button
                key={item.label}
                onClick={item.onClick as any}
                className="w-full flex items-center cursor-pointer space-x-3 px-3 py-2.5 text-gray-300 hover:text-white hover:bg-[#1a1a1a] rounded-lg transition-all duration-200 hover:scale-[1.02] group"
              >
                <div className="p-1.5 bg-gray-800/50 group-hover:bg-gray-700/50 rounded-md transition-colors">
                  <item.icon size={16} />
                </div>
                <span className="text-sm font-medium">{item.label}</span>
                {item.count !== null && (
                  <span className="ml-auto text-xs text-gray-400 bg-gray-700 px-2 py-1 rounded-full">
                    {item.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Favorites Section */}
          <div className="mt-6">
            <h3 className="text-gray-400 text-xs font-medium uppercase tracking-wider mb-2">
              Favorites
            </h3>
            <button
              onClick={() => onViewChange('Favorites')}
              className={`w-full flex items-center cursor-pointer space-x-3 px-3 py-2.5 rounded-lg transition-all duration-200 hover:scale-[1.02] group ${
                selectedView === 'Favorites'
                  ? 'bg-[#1e1e1e] text-white shadow-lg'
                  : 'text-gray-300 hover:text-white hover:bg-[#1a1a1a]'
              }`}
            >
              <div className={`p-1.5 rounded-md transition-colors ${
                selectedView === 'Favorites'
                  ? 'bg-white/20'
                  : 'bg-gray-800/50 group-hover:bg-gray-700/50'
              }`}>
                <Heart size={16} />
              </div>
              <span className="text-sm font-medium">Favorites</span>
              {(projectCounts?.favorites || 0) > 0 && (
                <span className="ml-auto text-xs text-gray-400 bg-gray-700 px-2 py-1 rounded-full">
                  {projectCounts?.favorites}
                </span>
              )}
            </button>
          </div>

          {/* Workspace Section */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400 text-xs font-medium uppercase tracking-wider">
                Workspace
              </h3>
              <button
                onClick={() => router.push('/workflow?project=new')}
                className="p-1 rounded-md text-white hover:text-blue-400"
                title="New project"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>
            <div className="space-y-1">
              {workspaceItems.map((item) => (
                <button
                  key={item.label}
                  onClick={() => onViewChange(item.label)}
                  className={`w-full flex items-center cursor-pointer space-x-3 px-3 py-2.5 rounded-lg transition-all duration-200 hover:scale-[1.02] group ${
                    selectedView === item.label
                      ? 'bg-[#1e1e1e] text-white shadow-lg'
                      : 'text-gray-300 hover:text-white hover:bg-[#1a1a1a]'
                  }`}
                >
                  <div className={`p-1.5 rounded-md transition-colors ${
                    selectedView === item.label
                      ? 'bg-white/20'
                      : 'bg-gray-800/50 group-hover:bg-gray-700/50'
                  }`}>
                    <item.icon size={16} />
                  </div>
                  <span className="text-sm font-medium">{item.label}</span>
                  {item.count > 0 && (
                    <span className="ml-auto text-xs text-gray-400 bg-gray-700 px-2 py-1 rounded-full">
                      {item.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Private Section */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400 text-xs font-medium uppercase tracking-wider">
                Private
              </h3>
              <button
                onClick={() => router.push('/workflow?project=new')}
                className="p-1 rounded-md text-white hover:text-blue-400"
                title="New project"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>
            <div className="space-y-1">
              {privateItems.map((item) => (
                <button
                  key={item.label}
                  onClick={() => onViewChange(item.label)}
                  className={`w-full flex items-center cursor-pointer space-x-3 px-3 py-2.5 rounded-lg transition-all duration-200 hover:scale-[1.02] group ${
                    selectedView === item.label
                      ? 'bg-[#1e1e1e] text-white shadow-lg'
                      : 'text-gray-300 hover:text-white hover:bg-[#1a1a1a]'
                  }`}
                >
                  <div className={`p-1.5 rounded-md transition-colors ${
                    selectedView === item.label
                      ? 'bg-white/20'
                      : 'bg-gray-800/50 group-hover:bg-gray-700/50'
                  }`}>
                    <item.icon size={16} />
                  </div>
                  <span className="text-sm font-medium">{item.label}</span>
                  {item.count > 0 && (
                    <span className="ml-auto text-xs text-gray-400 bg-gray-700 px-2 py-1 rounded-full">
                      {item.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Preview Image */}
      <div className="p-4 border-t border-[#1e1e1e]">
        <div className="bg-[#1e1e1e] rounded-lg overflow-hidden">
          <div className="relative h-32">
            <img 
              src="https://ik.imagekit.io/ff5bkg98p/announcements/2025/8/27/21/a2b7527e-ee4d-4c55-8dcd-4ad3ec85158a_LMelCrfYh.jpg"
              alt="Preview"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-[#1e1e1e]flex items-center justify-center">
              <div className="text-center text-white">
                <div className="w-12 h-12 mx-auto mb-2 bg-white/20 rounded-full flex items-center justify-center">
                  <span className="text-2xl">👁️</span>
                </div>
                <p className="text-sm font-medium">Magnific is here</p>
                <p className="text-xs opacity-80">Extreme detail. Creative and precision upscalers.</p>
              </div>
            </div>
          </div>
          <div className="p-3">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <div className="flex items-center space-x-1">
                <Grid3X3 size={12} />
                <span>106</span>
              </div>
              <div className="flex items-center space-x-2">
                <button className="hover:text-white transition-colors">
                  <Trash2 size={12} />
                </button>
                <button className="hover:text-white transition-colors">
                  <Settings size={12} />
                </button>
                <button className="hover:text-white transition-colors">
                  <HelpCircle size={12} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons Section */}
      <div className="p-4 border-t border-[#1e1e1e]">
        <div className="flex items-center justify-center">
          {/* Logout Button */}
          <button className="flex items-center space-x-2 px-4 py-2.5 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-red-400 hover:text-red-300 rounded-lg transition-all duration-200 hover:scale-105 border border-red-500/30 hover:border-red-500/50">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="text-sm font-medium">Logout</span>
          </button>
        </div>
      </div>

      {/* Profile Context Menu */}
      <ProfileContextMenu 
        isOpen={isProfileMenuOpen || !!showProfileMenu}
        onClose={() => {
          setIsProfileMenuOpen(false)
          if (onProfileMenuClose) {
            onProfileMenuClose()
          }
        }}
        currentUser={currentUser}
        onUpdateUser={async (userData) => {
          if (!currentUser?.id) return;
          try {
            const response = await fetch(`/api/users/${currentUser.id}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(userData),
            });
            if (response.ok) {
              const { data } = await response.json();
              setCurrentUser(data);
              storeUserSession(data, getSessionToken() || '');
              window.dispatchEvent(new CustomEvent('userUpdated', { detail: data }));
            }
          } catch (error) {
            console.error('Failed to update user profile:', error);
          }
          setIsProfileMenuOpen(false);
          if (onProfileMenuClose) {
            onProfileMenuClose();
          }
        }}
      />
    </div>
  )
}
