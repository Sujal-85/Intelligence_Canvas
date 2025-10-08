"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { ProjectGrid } from "@/components/project-grid"
import { getCurrentUser, storeUserSession, User, isNewUser, markUserAsNotNew } from "@/lib/auth"
import { projectManager } from "@/lib/project-manager"
import { PageLoader } from "@/components/loading-spinner"
import { InvitationsBanner, type InvitationItem } from "@/components/invitations-banner"

export default function DashboardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [selectedView, setSelectedView] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [projectCounts, setProjectCounts] = useState({
    all: 0,
    private: 0,
    public: 0,
    favorites: 0,
  });

  useEffect(() => {
    // Check if user is authenticated
    const user = getCurrentUser();
    if (!user) {
      router.push('/?error=not_authenticated');
      return;
    }
    setCurrentUser(user);

    // Check if this is a new user and show profile setup
    if (isNewUser()) {
      setShowProfileMenu(true);
    }

    // Load project counts (await async API)
    (async () => {
      try {
        const allProjects = await projectManager.getAllProjects();
        const privateProjects = allProjects.filter(p => !p.isPublic);
        const publicProjects = allProjects.filter(p => p.isPublic);
        const favoriteProjects = allProjects.filter(p => !!p.isFavorite);

        setProjectCounts({
          all: allProjects.length,
          private: privateProjects.length,
          public: publicProjects.length,
          favorites: favoriteProjects.length,
        });
      } catch (e) {
        console.error('Failed to load project counts', e);
      }
    })();

    // Handle invitation actions from URL (accept/decline)
    (async () => {
      const token = searchParams?.get('invite');
      const action = searchParams?.get('action');
      if (token && action && user) {
        try {
          const res = await fetch(`/api/invitations/${encodeURIComponent(token)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, userId: user.id }),
          });
          if (res.ok) {
            const newUrl = new URL(window.location.href);
            newUrl.searchParams.delete('invite');
            newUrl.searchParams.delete('action');
            window.history.replaceState({}, '', newUrl.toString());
            await loadInvitations(user);
          }
        } catch (e) {
          console.error('Failed to handle invitation from URL', e);
        }
      }
    })();

    // Handle share link acceptance from URL (?share=<token>&action=accept)
    (async () => {
      const token = searchParams?.get('share');
      const action = searchParams?.get('action') || 'accept';
      if (token && user) {
        try {
          const res = await fetch(`/api/share-links/${encodeURIComponent(token)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, userId: user.id }),
          });
          if (res.ok) {
            const newUrl = new URL(window.location.href);
            newUrl.searchParams.delete('share');
            newUrl.searchParams.delete('action');
            window.history.replaceState({}, '', newUrl.toString());
            // refresh invitations and projects (new membership)
            await loadInvitations(user);
            // fire projectUpdated to refresh grids
            window.dispatchEvent(new CustomEvent('projectUpdated'));
          }
        } catch (e) {
          console.error('Failed to handle share link from URL', e);
        }
      }
    })();

    // Listen for user updates
    const handleUserUpdate = (event: CustomEvent) => {
      setCurrentUser(event.detail);
    };

    window.addEventListener('userUpdated', handleUserUpdate as EventListener);
    
    return () => {
      window.removeEventListener('userUpdated', handleUserUpdate as EventListener);
    };
  }, [router, searchParams]);

  // Load invitations for the current user
  const loadInvitations = async (user: any) => {
    try {
      const res = await fetch(`/api/invitations?user=${encodeURIComponent(user.id)}`);
      if (!res.ok) return;
      const json = await res.json();
      setInvitations(Array.isArray(json?.data) ? json.data : []);
    } catch (e) {
      console.error('Failed to load invitations', e);
    }
  };

  useEffect(() => {
    if (currentUser) {
      void loadInvitations(currentUser);
    }
  }, [currentUser]);

  const acceptInvitation = async (token: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/invitations/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'accept', userId: currentUser.id }),
      });
      if (res.ok) {
        await loadInvitations(currentUser);
        // Refresh projects UI to show the newly joined project
        try { window.dispatchEvent(new CustomEvent('projectUpdated')); } catch {}
      } else {
        const text = await res.text().catch(() => '');
        console.error('Accept failed:', text);
        alert(`Failed to accept invitation: ${text || res.status}`);
      }
    } catch (e) {
      console.error('Failed to accept invitation', e);
      alert(`Failed to accept invitation: ${(e as any)?.message || 'Unknown error'}`);
    }
  };

  const declineInvitation = async (token: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/invitations/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'decline', userId: currentUser.id }),
      });
      if (res.ok) {
        await loadInvitations(currentUser);
      } else {
        const text = await res.text().catch(() => '');
        console.error('Decline failed:', text);
        alert(`Failed to decline invitation: ${text || res.status}`);
      }
    } catch (e) {
      console.error('Failed to decline invitation', e);
      alert(`Failed to decline invitation: ${(e as any)?.message || 'Unknown error'}`);
    }
  };

  if (!currentUser) {
    return <PageLoader text="Loading dashboard..." />;
  }

  return (
    <div className="dashboard-scale">
    <div className="min-h-screen w-full bg-[#0D0D0D] flex flex-col-reverse lg:flex-row">
      <div className="w-full lg:w-auto flex justify-center lg:justify-start">
      <DashboardSidebar 
        currentUser={currentUser}
        selectedView={selectedView}
        onViewChange={setSelectedView}
        projectCounts={projectCounts}
        showProfileMenu={showProfileMenu}
        onProfileMenuClose={() => {
          setShowProfileMenu(false);
          markUserAsNotNew(); // Mark user as not new after they've seen the profile menu
        }}
      />
      </div>
      <div className="flex-1 flex flex-col">
        <DashboardHeader 
          selectedView={selectedView}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          currentUser={currentUser}
        />
        <InvitationsBanner invitations={invitations} onAccept={acceptInvitation} onDecline={declineInvitation} />
        <ProjectGrid 
          selectedView={selectedView}
          searchQuery={searchQuery}
        />
      </div>
    </div>
    </div>
  )
}
