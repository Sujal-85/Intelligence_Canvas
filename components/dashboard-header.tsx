"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Search, Users, Plus, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NavigationLoader } from "@/components/loading-spinner"

interface DashboardHeaderProps {
  selectedView: string;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  currentUser: any;
}

export function DashboardHeader({ 
  selectedView, 
  searchQuery, 
  onSearchChange, 
  currentUser 
}: DashboardHeaderProps) {
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);

  const handleNewProject = () => {
    if (isNavigating) return; // Prevent double clicks
    
    setIsNavigating(true);
    router.push('/workflow?project=new');
    
    // Reset navigation state after a delay to allow for navigation
    setTimeout(() => {
      setIsNavigating(false);
    }, 2000);
  };

  return (
    <div className="bg-black p-4">
      <div className="flex items-center justify-between">
        {/* Left side - Empty space for balance */}
        <div className="flex-1"></div>
        
        {/* Center - Search Bar */}
        <div className="relative w-full max-w-lg mx-auto">
          <div className="absolute inset-y-0 -left-20 right-0 flex items-center justify-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="block w-full py-2 rounded-lg bg-[#1e1e1e] text-white placeholder-gray-400 focus:outline-none text-center"
          />
        </div>

        {/* Right side - User count and New Project */}
        <div className="flex items-center space-x-4 flex-1 justify-end">
          {/* User count */}
          <div className="flex items-center space-x-2 text-gray-300">
            <Users size={16} />
            <span className="text-sm">1</span>
          </div>

          {/* New Project Button */}
          <Button
            size="sm"
            className="bg-[#1e1e1e] hover:bg-[#2e2e2e] cursor-pointer text-white"
            onClick={handleNewProject}
            disabled={isNavigating}
          >
            {isNavigating ? (
              <Loader2 size={16} className="mr-2 animate-spin" />
            ) : (
              <Plus size={16} className="mr-2" />
            )}
            {isNavigating ? "Creating..." : "New project"}
          </Button>
        </div>
      </div>
      
      {/* Navigation Loader */}
      {isNavigating && <NavigationLoader destination="Workflow" />}
    </div>
  )
}
