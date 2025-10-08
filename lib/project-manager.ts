import { getCurrentUser, User } from "./auth";

export interface Project {
  id: string;
  title: string;
  description?: string;
  lastEdited: string;
  editedBy: string;
  thumbnail?: string;
  data?: any; // Workflow data
  createdAt: string;
  isPublic?: boolean;
  ownerId?: string;
  ownerEmail?: string;
  isFavorite?: boolean;
  currentUserRole?: 'owner' | 'admin' | 'editor' | 'viewer';
  canEdit?: boolean;
}

// Normalize raw API/Mongoose documents to our Project interface
function normalizeProject(raw: any): Project {
  const id = raw?.id ?? raw?._id ?? raw?.projectId ?? "";
  const createdAtISO = raw?.createdAt ? new Date(raw.createdAt).toISOString() : new Date().toISOString();
  const lastEditedSrc = raw?.lastEdited ?? raw?.updatedAt ?? raw?.createdAt;
  const lastEditedISO = lastEditedSrc ? new Date(lastEditedSrc).toISOString() : createdAtISO;

  // Resolve current user role from populated members/owner when available
  let currentUserRole: 'owner' | 'admin' | 'editor' | 'viewer' | undefined = undefined;
  try {
    const cur: any = getCurrentUser?.();
    const uid = cur?.id ?? cur?._id;
    if (uid) {
      const ownerVal = (typeof raw?.owner === 'object') ? raw?.owner?._id : raw?.owner;
      if (String(ownerVal) === String(uid)) {
        currentUserRole = 'owner';
      } else if (Array.isArray(raw?.members)) {
        const mem = raw.members.find((m: any) => String((m?.user?._id) ?? m?.user ?? m) === String(uid));
        const roleStr = String(mem?.role || '');
        if (['admin','editor','viewer'].includes(roleStr)) currentUserRole = roleStr as any;
      }
    }
  } catch {}
  const canEdit = currentUserRole === 'owner' || currentUserRole === 'admin' || currentUserRole === 'editor';

  return {
    id,
    title: raw?.title ?? "Untitled",
    description: raw?.description ?? undefined,
    lastEdited: lastEditedISO,
    editedBy: raw?.editedBy ?? raw?.owner?.name ?? "User",
    thumbnail: raw?.thumbnail ?? undefined,
    data: raw?.data ?? undefined,
    createdAt: createdAtISO,
    isPublic: !!raw?.isPublic,
    ownerId: raw?.ownerId ?? (typeof raw?.owner === 'object' ? raw?.owner?._id : raw?.owner) ?? undefined,
    ownerEmail: raw?.owner?.email ?? undefined,
    isFavorite: !!raw?.isFavorite,
    currentUserRole,
    canEdit,
  };
}

class ProjectManager {
  // Get all projects
  async getAllProjects(): Promise<Project[]> {
    let response: Response;
    try {
      const user = getCurrentUser() as any;
      const uid = user?.id ?? user?._id;
      const qs = uid ? `?user=${encodeURIComponent(uid)}` : '';
      response = await fetch(`/api/projects${qs}`);
    } catch (err: any) {
      throw new Error(`Failed to fetch projects: ${err?.message || 'network error'}`);
    }
    if (!response.ok) {
      // Try to extract a meaningful error message from the server
      let message = `Failed to fetch projects (${response.status})`;
      try {
        const text = await response.text();
        if (text) {
          try {
            const json = JSON.parse(text);
            message = json?.error || json?.message || message;
          } catch {
            message = `${message}: ${text}`;
          }
        }
      } catch {
        // ignore
      }
      throw new Error(message);
    }
    try {
      const json = await response.json();
      const data = json?.data;
      return Array.isArray(data) ? data.map(normalizeProject) : [];
    } catch (_) {
      return [];
    }
  }

  // Get project by ID
  async getProject(id: string): Promise<Project | null> {
    const user = getCurrentUser() as any;
    const uid = user?.id ?? user?._id;
    const qs = uid ? `?user=${encodeURIComponent(uid)}` : '';
    const response = await fetch(`/api/projects/${id}${qs}`);
    if (!response.ok) {
      return null;
    }
    const { data } = await response.json();
    return data ? normalizeProject(data) : null;
  }

  // Get project data (workflow data)
  async getProjectData(id: string): Promise<any> {
    const user = getCurrentUser() as any;
    const uid = user?.id ?? user?._id;
    const qs = uid ? `?user=${encodeURIComponent(uid)}` : '';
    const response = await fetch(`/api/workflows/${id}${qs}`);
    if (!response.ok) {
      return null;
    }
    const { data } = await response.json();
    return data;
  }

  // Save project
  async saveProject(project: Partial<Project>): Promise<Project> {
    const user = getCurrentUser();
    const qs = user?.id ? `?user=${encodeURIComponent(user.id)}` : '';
    const url = project.id ? `/api/projects/${project.id}${qs}` : `/api/projects${qs}`;
    const method = project.id ? 'PUT' : 'POST';

    // Prepare payload for API (map id -> _id/owner as needed)
    const payload: any = { ...project };
    delete payload.id; // id is conveyed in URL for updates
    // Ensure owner is present on create
    if (!project.id && !payload.owner) {
      if (payload.ownerId) {
        payload.owner = payload.ownerId;
      } else {
        const user = getCurrentUser() as any;
        if (user?.id || user?._id) payload.owner = user.id ?? user._id;
      }
    }

    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error('Failed to save project');
    }

    const { data } = await response.json();
    return normalizeProject(data);
  }

  // Update project data (for workflow)
  async updateProjectData(id: string, workflowData: any): Promise<void> {
    const user = getCurrentUser() as any;
    const uid = user?.id ?? user?._id;
    const qs = uid ? `?user=${encodeURIComponent(uid)}` : '';
    const response = await fetch(`/api/workflows/${id}${qs}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(workflowData),
    });

    if (!response.ok) {
      let message = 'Failed to update workflow data';
      try {
        const err = await response.json();
        if (err?.error) message = err.error;
      } catch (_) {}
      throw new Error(message);
    }
  }

  // Delete project
  async deleteProject(id: string): Promise<boolean> {
    const response = await fetch(`/api/projects/${id}`, {
      method: 'DELETE',
    });
    return response.ok;
  }

  // Create new project
  async createProject(title: string, editedBy: string): Promise<Project> {
    const currentUser = getCurrentUser();
    const newProject = {
      title: title || 'Untitled',
      description: 'A new workflow project',
      editedBy: editedBy || currentUser?.name || 'User',
      owner: currentUser?.id,
    };

    return this.saveProject(newProject);
  }

  // Search projects
  async searchProjects(query: string): Promise<Project[]> {
    const projects = await this.getAllProjects();
    if (!query.trim()) return projects;

    const lowercaseQuery = query.toLowerCase();
    return projects.filter(
      (project) =>
        project.title.toLowerCase().includes(lowercaseQuery) ||
        project.description?.toLowerCase().includes(lowercaseQuery)
    );
  }

  // Duplicate a project
  async duplicateProject(id: string): Promise<Project | null> {
    const original = await this.getProject(id);
    if (!original) return null;

    const copy: Partial<Project> = {
      ...original,
      title: `${original.title} Copy`,
    };
    delete copy.id;

    return this.saveProject(copy);
  }

  // Toggle favorite
  async toggleFavorite(id: string): Promise<Project | null> {
    const project = await this.getProject(id);
    if (!project) return null;

    project.isFavorite = !project.isFavorite;
    return this.saveProject(project);
  }

  // Toggle privacy
  async togglePrivacy(id: string): Promise<Project | null> {
    const project = await this.getProject(id);
    if (!project) return null;

    project.isPublic = !project.isPublic;
    return this.saveProject(project);
  }

  // Get projects by view (All, Private, etc.)
  async getProjectsByView(view: string): Promise<Project[]> {
    const projects = await this.getAllProjects();
    const user = getCurrentUser();

    switch (view) {
      case 'Favorites':
      case 'Favourites':
      case 'Favourite':
        return projects.filter((p) => !!p.isFavorite && (!user?.id || p.ownerId === user.id));
      case 'Private':
        return projects.filter((p) => !p.isPublic && (!user?.id || p.ownerId === user.id));
      case 'Public':
        return projects.filter((p) => p.isPublic && (!user?.id || p.ownerId === user.id));
      case 'Shared':
        return projects.filter((p) => user?.id ? p.ownerId !== user.id : false);
      default:
        // Default 'All' now shows both owned and shared projects
        return projects;
    }
  }
}

export const projectManager = new ProjectManager();
