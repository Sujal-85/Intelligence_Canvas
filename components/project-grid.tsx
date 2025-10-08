"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { projectManager, Project } from "@/lib/project-manager"
import type { User } from "@/lib/auth"
import { ContextMenu } from "@/components/context-menu"
import { ProjectContextMenu } from "@/components/project-context-menu"
import { ProjectEditDialog } from "@/components/project-edit-dialog"
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog"
import { LoadingSpinner, NavigationLoader } from "@/components/loading-spinner"
import { getCurrentUser } from "@/lib/auth"
import "../styles/scrollbar.css"

interface ProjectGridProps {
  selectedView: string;
  searchQuery: string;
  currentUser?: User | null;
}

export function ProjectGrid({ selectedView, searchQuery, currentUser }: ProjectGridProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    projectId: string;
  } | null>(null);
  const [editDialog, setEditDialog] = useState<{
    isOpen: boolean;
    project: Project | null;
  }>({ isOpen: false, project: null });
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    project: Project | null;
  }>({ isOpen: false, project: null });

  // Load projects from API
  const loadProjects = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    let filteredProjects: Project[] = [];
    try {
      if (searchQuery.trim()) {
        filteredProjects = await projectManager.searchProjects(searchQuery);
      } else {
        filteredProjects = await projectManager.getProjectsByView(selectedView);
      }

      // Deduplicate by id and log for debugging
      const unique = new Map<string, Project>();
      for (const p of filteredProjects) {
        if (unique.has(p.id)) {
          console.warn(`Duplicate project ID detected: ${p.id}`);
        }
        unique.set(p.id, p);
      }
      const uniqueProjects = Array.from(unique.values());
      console.log('Unique project IDs:', uniqueProjects.map(p => p.id));
      setProjects(uniqueProjects);
      setErrorMsg(null);
    } catch (error: any) {
      console.error('Failed to load projects', error);
      setErrorMsg(error?.message || 'Failed to load projects');
    } finally {
      setIsLoading(false);
    }
  }, [selectedView, searchQuery, currentUser]);

  useEffect(() => {
    loadProjects();

    // Listen for custom project update events
    const handleProjectUpdate = () => {
      loadProjects();
    };

    window.addEventListener('projectUpdated', handleProjectUpdate);
    
    return () => {
      window.removeEventListener('projectUpdated', handleProjectUpdate);
    };
  }, [loadProjects]);

  const handleRetry = () => {
    loadProjects();
  };

  const handleCreateNewProject = () => {
    router.push('/workflow?project=new');
  };

  const [isNavigating, setIsNavigating] = useState(false);

  const handleProjectClick = (projectId: string) => {
    if (isNavigating) return;
    setIsNavigating(true);
    router.push(`/workflow?project=${projectId}`);
  };

  const handleContextMenu = (e: React.MouseEvent, projectId: string) => {
    e.preventDefault();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      projectId,
    });
  };

  const handleEditProject = () => {
    if (!contextMenu) return;
    const project = projects.find(p => p.id === contextMenu.projectId);
    if (project) {
      setEditDialog({ isOpen: true, project });
    }
  };

  const handleDeleteProject = () => {
    if (!contextMenu) return;
    const project = projects.find(p => p.id === contextMenu.projectId);
    if (project) {
      setDeleteDialog({ isOpen: true, project });
    }
  };

  const handleOpenProject = () => {
    if (!contextMenu) return;
    handleProjectClick(contextMenu.projectId);
  };

  const handleDuplicateProject = async () => {
    if (!contextMenu) return;
    const duplicated = await projectManager.duplicateProject(contextMenu.projectId);
    if (duplicated) {
      setProjects(prev => [duplicated, ...prev]);
    }
  };

  const handleToggleFavorite = async () => {
    if (!contextMenu) return;
    const updated = await projectManager.toggleFavorite(contextMenu.projectId);
    if (updated) {
      setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
    }
  };

  const handleTogglePrivacy = async () => {
    if (!contextMenu) return;
    const updated = await projectManager.togglePrivacy(contextMenu.projectId);
    if (updated) {
      setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
    }
  };

  const handleSaveProject = async (updatedProject: Project) => {
    const saved = await projectManager.saveProject(updatedProject);
    setProjects(prev => 
      prev.map(p => p.id === saved.id ? saved : p)
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteDialog.project) return;
    const ok = await projectManager.deleteProject(deleteDialog.project.id);
    if (ok) {
      setProjects(prev => prev.filter(p => p.id !== deleteDialog.project!.id));
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-black dashboard-sidebar-scroll">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6 pb-4">
            <div>
              <h1 className="text-2xl font-bold text-white mb-2">Projects</h1>
              <p className="text-gray-400 text-sm">Manage and organize your workflow projects</p>
            </div>
            <button
              onClick={handleCreateNewProject}
              className="inline-flex items-center space-x-2 bg-[#1e1e1e] hover:bg-[#2e2e2e] text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 hover:scale-105 shadow-lg"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span>New Project</span>
            </button>
          </div>
        </div>

        {/* Project Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading && (
            <div className="col-span-1 md:col-span-2 lg:col-span-3">
              <div className="flex items-center justify-center py-12">
                <LoadingSpinner size={32} text="Loading your projects..." />
              </div>
            </div>
          )}
          {errorMsg && (
            <div className="col-span-1 md:col-span-2 lg:col-span-3">
              <div className="flex items-center justify-between bg-red-500/10 border border-red-500/30 text-red-300 px-4 py-3 rounded-lg">
                <div className="text-sm">
                  <span className="font-semibold">Failed to load projects:</span> {errorMsg}
                </div>
                <button onClick={handleRetry} className="ml-4 text-sm px-3 py-1 rounded-md bg-red-500 text-white hover:bg-red-600">
                  Retry
                </button>
              </div>
            </div>
          )}
          {/* Create New Project Card */}
          <div 
            key="create-new-project"
            className="group relative bg-[#0D0D0D] border border-gray-700/50 rounded-xl p-6 cursor-pointer hover:border-gray-600/50 transition-all duration-300 hover:scale-[1.02]"
            onClick={handleCreateNewProject}
          >
            <div className="flex flex-col items-center justify-center h-48 text-center">
              <div className="w-16 h-16 bg-gray-800/50 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-blue-400 transition-colors">
                Create New Project
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Start building amazing workflows with our intuitive canvas
              </p>
            </div>
          </div>

          {/* Project Cards */}
          {!isLoading && projects.map((project, index) => {
            // Log duplicate IDs during render
            if (projects.findIndex(p => p.id === project.id) !== index) {
              console.warn(`Duplicate project ID in render: ${project.id}`);
            }
            return (
              <div
                key={project.id}
                className="group relative bg-[#0D0D0D] border border-gray-700/50 rounded-xl overflow-hidden cursor-pointer hover:border-gray-600/50 transition-all duration-300 hover:scale-[1.02]"
                onClick={() => handleProjectClick(project.id)}
                onContextMenu={(e) => handleContextMenu(e, project.id)}
              >
                {/* Project Preview */}
                <div className="relative h-48 bg-gray-800 overflow-hidden">
                  {project.thumbnail ? (
                    <img 
                      src={project.thumbnail} 
                      alt={project.title}
                      className="w-full h-full object-contain object-center"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-800">
                      <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-3 bg-gray-700/50 rounded-2xl flex items-center justify-center">
                          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <p className="text-gray-500 text-sm">No preview</p>
                      </div>
                    </div>
                  )}
                  {/* Overlay with project type */}
                  <div className="absolute top-3 right-3">
                    <div className="bg-black/60 backdrop-blur-sm rounded-full px-3 py-1 border border-white/10">
                      <span className="text-white text-xs font-medium">Workflow</span>
                    </div>
                  </div>
                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-300 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 border border-white/20">
                        <span className="text-white text-sm font-medium">Open Project</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Project Details */}
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg text-white mb-2 transition-colors truncate">
                        {project.title}
                      </h3>
                      {project.description && (
                        <p className="text-gray-400 text-sm leading-relaxed line-clamp-2">
                          {project.description}
                        </p>
                      )}
                    </div>
                    {/* Action Menu */}
                    <button
                      className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-white transition-all duration-200 p-2 hover:bg-gray-700/50 rounded-lg ml-3"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleContextMenu(e, project.id);
                      }}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>

                  {/* Project Metadata */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-4 text-gray-400">
                      <div className="flex items-center space-x-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="text-xs">{formatDate(project.lastEdited)}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span className="text-xs">{project.editedBy}</span>
                      </div>
                    </div>
                    {/* Project Status */}
                    <div className="flex items-center space-x-2">
                      {project.isPublic ? (
                        <div className="flex items-center space-x-1 text-green-400">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9v-9m0-9v9" />
                          </svg>
                          <span className="text-xs font-medium">Public</span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-1 text-gray-500">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                          </svg>
                          <span className="text-xs font-medium">Private</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <ProjectContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          onOpen={handleOpenProject}
          onRename={handleEditProject}
          onDuplicate={handleDuplicateProject}
          onToggleFavorite={handleToggleFavorite}
          onTogglePrivacy={handleTogglePrivacy}
          onDelete={handleDeleteProject}
          isFavorite={projects.find(p => p.id === contextMenu.projectId)?.isFavorite}
          isPublic={projects.find(p => p.id === contextMenu.projectId)?.isPublic}
        />
      )}

      {/* Edit Dialog */}
      <ProjectEditDialog
        project={editDialog.project}
        isOpen={editDialog.isOpen}
        onClose={() => setEditDialog({ isOpen: false, project: null })}
        onSave={handleSaveProject}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmationDialog
        projectName={deleteDialog.project?.title || ""}
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, project: null })}
        onConfirm={handleConfirmDelete}
      />

      {/* Navigation Loader */}
      {isNavigating && <NavigationLoader destination="Workflow" />}
    </div>
  )
}