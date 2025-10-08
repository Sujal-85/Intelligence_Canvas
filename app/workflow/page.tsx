"use client"

import { useRef, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { WorkflowCanvas } from "@/components/workflow-canvas"
import { SimpleSidebar } from "@/components/simple-sidebar"
import { ReactFlowProvider } from "reactflow"
import { storeUserSession, getCurrentUser } from "@/lib/auth"
import { projectManager, Project } from "@/lib/project-manager"
import { PageLoader } from "@/components/loading-spinner"
import "reactflow/dist/style.css"

export default function WorkflowPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const addNodeRef = useRef<((nodeType: string, content?: string) => void) | null>(null);
  const loadTemplateRef = useRef<((template: any) => void) | null>(null);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const hasCreatedProject = useRef(false);

  // Handle Google OAuth callback and project loading
  useEffect(() => {
    const init = async () => {
      const sessionData = searchParams.get('session');

      if (sessionData) {
        try {
          const session = JSON.parse(atob(sessionData));
          if (session.user && session.accessToken) {
            // Store the session data
            storeUserSession(session.user, session.accessToken);

            // Remove the session parameter from URL
            const newUrl = new URL(window.location.href);
            newUrl.searchParams.delete('session');
            window.history.replaceState({}, '', newUrl.toString());
          }
        } catch (error) {
          console.error('Error parsing session data:', error);
          router.push('/?error=invalid_session');
          return;
        }
      }

      // Check if user is authenticated
      const currentUser = getCurrentUser();
      if (!currentUser) {
        router.push('/?error=not_authenticated');
        return;
      }

      // Handle project loading
      const projectId = searchParams.get('project');
      if (!projectId) {
        router.push('/dashboard');
        return;
      }

      // Load or create project
      if (projectId === 'new') {
        // Create new project only if we haven't created one yet
        if (!hasCreatedProject.current) {
          hasCreatedProject.current = true;
          const newProject = await projectManager.createProject("Untitled", currentUser.name || "User");
          setCurrentProject(newProject);
          // Update URL with new project ID
          const newUrl = new URL(window.location.href);
          newUrl.searchParams.set('project', newProject.id);
          window.history.replaceState({}, '', newUrl.toString());
        }
      } else {
        // Reset the creation flag when loading an existing project
        hasCreatedProject.current = false;
        const project = await projectManager.getProject(projectId);
        if (project) {
          setCurrentProject(project);
        } else {
          // Project not found, redirect to dashboard
          router.push('/dashboard');
        }
      }
    };

    void init();
  }, [searchParams, router]);

  // Function to handle adding nodes - this will be called by Sidebar
  const handleAddNode = (nodeType: string, content?: string) => {
    if (addNodeRef.current) {
      addNodeRef.current(nodeType, content)
    }
  }

  // Function to handle loading templates - this will be called by Sidebar
  const handleLoadTemplate = (template: any) => {
    if (loadTemplateRef.current) {
      loadTemplateRef.current(template)
    }
  }

  // Function to register the addNode function from WorkflowCanvas
  const registerAddNodeFn = (fn: (nodeType: string, content?: string) => void) => {
    addNodeRef.current = fn
  }

  // Function to register the loadTemplate function from WorkflowCanvas
  const registerLoadTemplateFn = (fn: (template: any) => void) => {
    loadTemplateRef.current = fn
  }

  // Function to save workflow data
  const handleSaveWorkflow = async (workflowData: any) => {
    if (currentProject) {
      console.log(`Saving workflow data for project ${currentProject.id}:`, workflowData);
      try {
        await projectManager.updateProjectData(currentProject.id, workflowData);
      } catch (error) {
        console.error('Failed to update workflow data:', error);
      }
    }
  };

  // Function to update project title
  const handleUpdateProjectTitle = (newTitle: string) => {
    if (currentProject) {
      const updatedProject = {
        ...currentProject,
        title: newTitle,
      };
      projectManager.saveProject(updatedProject);
      setCurrentProject(updatedProject);
    }
  };

  if (!currentProject) {
    return <PageLoader text="Loading project..." />;
  }

  return (
    <div className="min-h-screen w-full bg-black flex flex-col-reverse lg:flex-row">
      <ReactFlowProvider>
        <div className="mt-10 lg:mt-8 lg:w-[96px] lg:shrink-0 bg-transparent flex justify-center lg:justify-start">
          <SimpleSidebar onAddNode={handleAddNode} />
        </div>
        <WorkflowCanvas 
          onRegisterAddNode={registerAddNodeFn}
          onRegisterLoadTemplate={registerLoadTemplateFn}
          onSaveWorkflow={handleSaveWorkflow}
          projectData={{ ...(currentProject.data || {}), id: currentProject.id, canEdit: currentProject.canEdit, role: currentProject.currentUserRole }}
          projectTitle={currentProject.title}
          onUpdateProjectTitle={handleUpdateProjectTitle}
        />
      </ReactFlowProvider>
    </div>
  )
}
