// WorkflowCanvas.tsx
"use client";

import type React from "react";
import { useCallback, useRef, useState, useEffect } from "react";
import ReactFlow, {
  type Node,
  type Edge,
  addEdge,
  Background,
  useNodesState,
  useEdgesState,
  type Connection,
  type ReactFlowInstance,
  BackgroundVariant,
  type OnConnectStartParams,
  useReactFlow,
  SelectionMode,
} from "reactflow";
import { CustomNode } from "./custom-node";
import { AIWorkflowNode } from "./ai-workflow-node";
import { Button } from "@/components/ui/button";
import { Share, Download, Type, Video, AudioLines, Navigation, HelpCircle, Copy, Trash2, Save, MessageSquare, Palette } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import { CornerDownLeft, ArrowLeft } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { NavigationLoader, LoadingSpinner } from "@/components/loading-spinner";
import { InviteCollaborationModal } from "@/components/invite-collaboration-modal";
import { projectManager } from "../lib/project-manager";
import { getCurrentUser } from "../lib/auth";

// Debounce utility function
function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}

const nodeTypes = {
  text: CustomNode,
  image: CustomNode,
  video: CustomNode,
  audio: CustomNode,
  process: CustomNode,
  decision: CustomNode,
  output: CustomNode,
  // AI Workflow Nodes
  "text-to-text": AIWorkflowNode,
  "text-to-image": AIWorkflowNode,
  "image-to-video": AIWorkflowNode,
  "text-to-video": AIWorkflowNode,
  "ai-processor": AIWorkflowNode,
  "ai-output": AIWorkflowNode,
};

const initialNodes: Node[] = [];
const initialEdges: Edge[] = [];

const quickCreateOptions = [
  { id: "text", label: "Text", icon: Type, shortcut: "T" },
  { id: "image", label: "Image", icon: Video, shortcut: "I" },
  { id: "video", label: "Video", icon: Video, shortcut: "V" },
  { id: "audio", label: "Audio", icon: AudioLines, shortcut: "A" },
  // { id: "text-to-text", label: "AI Text", icon: MessageSquare, shortcut: "TT" },
  // { id: "text-to-image", label: "AI Image", icon: Palette, shortcut: "TI" },
  // { id: "text-to-video", label: "AI Video", icon: Video, shortcut: "TV" },
];

interface WorkflowCanvasProps {
  onRegisterAddNode: (fn: (nodeType: string, content?: string) => void) => void;
  onRegisterLoadTemplate?: (fn: (template: any) => void) => void;
  onSaveWorkflow?: (workflowData: any) => void;
  projectData?: any;
  projectTitle?: string;
  onUpdateProjectTitle?: (title: string) => void;
}

interface ClipboardData {
  nodes: Node[];
  edges: Edge[];
}

export function WorkflowCanvas({ onRegisterAddNode, onRegisterLoadTemplate, projectTitle, onUpdateProjectTitle, projectData, onSaveWorkflow }: WorkflowCanvasProps) {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance | null>(null);
  const [title, setTitle] = useState(projectTitle || "Untitled");
  const [user, setUser] = useState<{ name: string; email: string; photo: string } | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const { toast } = useToast();
  const [isFlowLoading, setIsFlowLoading] = useState<boolean>(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const canEdit = !!((projectData as any)?.canEdit ?? true) && ((projectData as any)?.role !== 'viewer');

  // Pipeline control refs
  const pipelineLocksRef = useRef<Set<string>>(new Set());
  const lastNodeDataRef = useRef<Record<string, string>>({});
  const knownEdgesRef = useRef<Set<string>>(new Set());

  // Clipboard state
  const [clipboard, setClipboard] = useState<ClipboardData | null>(null);

  // State for edge creation popup
  const [showEdgePopup, setShowEdge] = useState(false);
  const [edgePopupPosition, setEdgePopupPosition] = useState({ x: 0, y: 0 });
  const [pendingConnection, setPendingConnection] = useState<{ sourceNode: string; sourceHandle?: string } | null>(null);

  // State for right-click context menu
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 });

  // Selection state
  const [selectedNodes, setSelectedNodes] = useState<string[]>([]);
  const [selectedEdges, setSelectedEdges] = useState<string[]>([]);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const { getNodes, getEdges, project, setViewport } = useReactFlow();

  // Debounced auto-save function
  const debouncedAutoSave = useCallback(
    debounce(async (flowData: any) => {
      if (!projectData?.id) return;
      try {
        await projectManager.updateProjectData(projectData.id, flowData);
        setLastSaved(new Date());
        setAutoSaveStatus('saved');
        setTimeout(() => setAutoSaveStatus('idle'), 2000);
      } catch (error) {
        console.error('Auto-save failed:', error);
        setAutoSaveStatus('error');
        setTimeout(() => setAutoSaveStatus('idle'), 3000);
      }
    }, 1000), // 1 second delay
    [projectData?.id]
  );

  const handleBackToDashboard = () => {
    if (isNavigating) return;
    setIsNavigating(true);
    router.push('/dashboard');
  };

  // Load user data and restore flow from the database on mount
  useEffect(() => {
    const loadUserData = () => {
      const user = getCurrentUser();
      if (user) {
        setUser(user);
      }
    };

    const restoreFlow = async () => {
      if (projectData?.id) {
        setIsFlowLoading(true);
        try {
          const workflowData = await projectManager.getProjectData(projectData.id);
          if (workflowData && workflowData.nodes) {
            setNodes(workflowData.nodes || []);
            setEdges(workflowData.edges || []);
            const { x = 0, y = 0, zoom = 1 } = workflowData.viewport || {};
            setViewport({ x, y, zoom });
            toast({
              title: "Project Loaded",
              description: "Workflow data loaded from the database.",
            });
          } else {
            // If no workflow data, start with a clean slate
            setNodes([]);
            setEdges([]);
            setViewport({ x: 0, y: 0, zoom: 1 });
          }
        } catch (error: any) {
          console.error('Failed to load workflow data', error);
          toast({
            title: "Failed to load workflow",
            description: error?.message || 'An error occurred while loading the workflow',
            variant: "destructive",
          });
        } finally {
          setIsFlowLoading(false);
        }
      }
    };

    loadUserData();
    restoreFlow();
  }, [projectData?.id, setNodes, setEdges, setViewport, toast]);

  // Update title when projectTitle prop changes
  useEffect(() => {
    if (projectTitle && projectTitle !== title) {
      setTitle(projectTitle);
    }
  }, [projectTitle, title]);

  // Auto-save when nodes or edges change
  useEffect(() => {
    if (reactFlowInstance && nodes.length > 0 && canEdit) {
      setAutoSaveStatus('saving');
      
      const flow = reactFlowInstance.toObject();
      const flowWithTitle = { ...flow, title };
      
      // Use debounced auto-save
      debouncedAutoSave(flowWithTitle);
    }
  }, [nodes, edges, reactFlowInstance, title, debouncedAutoSave, canEdit]);

  // Helpers for pipeline
  const getNodeById = useCallback((id: string) => nodes.find(n => n.id === id), [nodes]);
  const getOutgoingEdges = useCallback((sourceId: string) => edges.filter(e => e.source === sourceId), [edges]);
  const getIncomingEdges = useCallback((targetId: string) => edges.filter(e => e.target === targetId), [edges]);

  // Heuristic to decide if a text prompt is about visual/design content
  const isDesignRelated = useCallback((text: string) => {
    const t = (text || '').toLowerCase();
    const keywords = [
      'design', 'logo', 'banner', 'poster', 'flyer', 'thumbnail', 'mockup', 'concept art', 'illustration', 'art',
      'draw', 'sketch', 'render', '3d render', 'wallpaper', 'icon', 'sprite', 'character', 'scene', 'landscape',
      'ui', 'ux', 'interface', 'product shot', 'photoreal', 'photo', 'image', 'picture', 'visual', 'graphic',
      'branding', 'brand', 'cover', 'album cover', 'book cover', 'sticker', 't-shirt', 'tshirt', 'fashion design'
    ];
    return keywords.some(k => t.includes(k));
  }, []);

  const generateImageFromText = useCallback(async (text: string) => {
    const res = await fetch('/api/ai/text-to-image', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: text, width: 1024, height: 1024, service: 'pollinations' }),
    });
    const json = await res.json();
    if (!res.ok || !json?.success) throw new Error(json?.error || 'Failed to generate image');
    return json.image as string;
  }, []);

  const generateAudioFromText = useCallback(async (text: string) => {
    const res = await fetch('/api/ai/text-to-audio', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const json = await res.json();
    if (!res.ok || !json?.success) throw new Error(json?.error || 'Failed to synthesize audio');
    return json.audio as string;
  }, []);

  const generateVideoFromImageOrText = useCallback(async (imageContent?: string, text?: string) => {
    if (imageContent && imageContent.startsWith('data:')) {
      const res = await fetch('/api/ai/image-to-video', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: imageContent, prompt: text || '' }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.error || 'Failed to generate video from image');
      // Some app routes may return null video for mock responses; provide a demo fallback
      return (json.video as string) || 'https://samplelib.com/lib/preview/mp4/sample-5s.mp4';
    }
    const fallbackPrompt = text || 'Create a short video from the previous image context';
    const res = await fetch('/api/ai/text-to-video', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: fallbackPrompt }),
    });
    const json = await res.json();
    if (!res.ok || !json?.success) throw new Error(json?.error || 'Failed to generate video');
    // Provide demo fallback if mock route returns null
    return (json.video as string) || 'https://samplelib.com/lib/preview/mp4/sample-5s.mp4';
  }, []);

  // Save flow to localStorage and project manager
  const onSave = useCallback(async () => {
    if (reactFlowInstance) {
      if (!canEdit) {
        toast({
          title: "View Only",
          description: "You don't have edit access for this project.",
        });
        return;
      }
      setAutoSaveStatus('saving');
      
      try {
        const flow = reactFlowInstance.toObject();
        const flowWithTitle = { ...flow, title };

        if (projectData?.id) {
          await projectManager.updateProjectData(projectData.id, flowWithTitle);
        }
        
        // Save to project manager if callback is provided
        if (onSaveWorkflow) {
          onSaveWorkflow(flowWithTitle);
        }
        
        // Update last saved timestamp
        setLastSaved(new Date());
        
        // Show saved status briefly
        setAutoSaveStatus('saved');
        setTimeout(() => setAutoSaveStatus('idle'), 2000);
        
        toast({
          title: "Project Saved",
          description: `Successfully saved project with ${flow.nodes.length} nodes.`,
        });
      } catch (error) {
        console.error('Manual save failed:', error);
        setAutoSaveStatus('error');
        setTimeout(() => setAutoSaveStatus('idle'), 3000);
        
        toast({
          title: "Save Failed",
          description: "Failed to save project. Please try again.",
          variant: "destructive",
        });
      }
    }
  }, [reactFlowInstance, title, toast, onSaveWorkflow, projectData?.id, canEdit]);

  // Defer save to next tick to avoid cross-component updates during render
  const queueSave = useCallback(() => {
    setTimeout(() => {
      onSave();
    }, 0);
  }, [onSave]);

  // Auto pipeline: Text→Image, Text→Audio, Image→Video
  useEffect(() => {
    if (!canEdit) return;
    // detect changes in node data
    const changedNodes = nodes.filter(n => {
      const snap = JSON.stringify(n.data || {});
      const prev = lastNodeDataRef.current[n.id];
      if (snap !== prev) {
        lastNodeDataRef.current[n.id] = snap;
        return true;
      }
      return false;
    });

    const run = async () => {
      for (const node of changedNodes) {
        const type = String(node.type);
        // TEXT triggers
        if (type === 'text') {
          const prompt = (node.data as any)?.prompt || '';
          if (prompt.trim().length === 0) continue;
          const outs = getOutgoingEdges(node.id);
          for (const e of outs) {
            const tgt = getNodeById(e.target);
            if (!tgt) continue;
            const lockKeyBase = `${node.id}->${tgt.id}`;
            if (String(tgt.type) === 'image') {
              // Only trigger Text→Image when the prompt is design/visual related
              if (!isDesignRelated(prompt)) continue;
              const lockKey = lockKeyBase + '::text-image';
              if (pipelineLocksRef.current.has(lockKey)) continue;
              pipelineLocksRef.current.add(lockKey);
              try {
                const imgUrl = await generateImageFromText(prompt);
                setNodes(nds => nds.map(n => n.id === tgt.id ? { ...n, data: { ...n.data, content: imgUrl, generatedFrom: { type: 'text', nodeId: node.id, prompt } } } : n));
                queueSave();
              } catch (err: any) {
                console.error('Text→Image failed', err);
                toast({ title: 'Generation failed', description: err?.message || 'Text→Image error', variant: 'destructive' });
              } finally {
                pipelineLocksRef.current.delete(lockKey);
              }
            }
            if (String(tgt.type) === 'audio') {
              const lockKey = lockKeyBase + '::text-audio';
              if (pipelineLocksRef.current.has(lockKey)) continue;
              pipelineLocksRef.current.add(lockKey);
              try {
                const audioUrl = await generateAudioFromText(prompt);
                setNodes(nds => nds.map(n => n.id === tgt.id ? { ...n, data: { ...n.data, content: audioUrl, generatedFrom: { type: 'text', nodeId: node.id, prompt } } } : n));
                queueSave();
              } catch (err: any) {
                console.error('Text→Audio failed', err);
                toast({ title: 'Generation failed', description: err?.message || 'Text→Audio error', variant: 'destructive' });
              } finally {
                pipelineLocksRef.current.delete(lockKey);
              }
            }
            if (String(tgt.type) === 'video') {
              const lockKey = lockKeyBase + '::text-video';
              if (pipelineLocksRef.current.has(lockKey)) continue;
              pipelineLocksRef.current.add(lockKey);
              try {
                const videoUrl = await generateVideoFromImageOrText(undefined, prompt);
                setNodes(nds => nds.map(n => n.id === tgt.id ? { ...n, data: { ...n.data, content: videoUrl, generatedFrom: { type: 'text', nodeId: node.id, prompt } } } : n));
                queueSave();
              } catch (err: any) {
                console.error('Text→Video failed', err);
                toast({ title: 'Generation failed', description: err?.message || 'Text→Video error', variant: 'destructive' });
              } finally {
                pipelineLocksRef.current.delete(lockKey);
              }
            }
          }
        }

        // IMAGE triggers
        if (type === 'image') {
          const imageContent = (node.data as any)?.content || '';
          if (!imageContent) continue;
          const outs = getOutgoingEdges(node.id);
          if (!outs.length) continue;
          // get any incoming text to use as prompt
          const incoming = getIncomingEdges(node.id);
          const textSource = incoming
            .map(e => getNodeById(e.source))
            .find(n => n && String(n.type) === 'text');
          const prompt = (textSource?.data as any)?.prompt || '';
          for (const e of outs) {
            const tgt = getNodeById(e.target);
            if (!tgt) continue;
            if (String(tgt.type) === 'video') {
              const lockKey = `${node.id}->${tgt.id}::image-video`;
              if (pipelineLocksRef.current.has(lockKey)) continue;
              pipelineLocksRef.current.add(lockKey);
              try {
                const videoUrl = await generateVideoFromImageOrText(imageContent, prompt);
                setNodes(nds => nds.map(n => n.id === tgt.id ? { ...n, data: { ...n.data, content: videoUrl, generatedFrom: { type: 'image', nodeId: node.id, prompt } } } : n));
                queueSave();
              } catch (err: any) {
                console.error('Image→Video failed', err);
                toast({ title: 'Generation failed', description: err?.message || 'Image→Video error', variant: 'destructive' });
              } finally {
                pipelineLocksRef.current.delete(lockKey);
              }
            }
          }
        }
      }
    };

    if (changedNodes.length) {
      void run();
    }
  }, [nodes, edges, canEdit, getOutgoingEdges, getIncomingEdges, getNodeById, generateImageFromText, generateAudioFromText, generateVideoFromImageOrText, setNodes, queueSave, toast]);

  // Trigger pipeline when new edges are added
  useEffect(() => {
    if (!canEdit) return;
    const edgeKey = (e: Edge) => e.id || `${e.source}->${e.target}`;
    const seen = knownEdgesRef.current;
    const newEdges = edges.filter(e => !seen.has(edgeKey(e)));
    if (newEdges.length === 0) return;

    const runForEdge = async (e: Edge) => {
      const s = getNodeById(e.source);
      const t = getNodeById(e.target);
      if (!s || !t) return;
      const sType = String(s.type);
      const tType = String(t.type);

      // Text -> Image
      if (sType === 'text' && tType === 'image') {
        const prompt = (s.data as any)?.prompt || '';
        if (!prompt?.trim() || !isDesignRelated(prompt)) return;
        const lockKey = `${s.id}->${t.id}::text-image`;
        if (pipelineLocksRef.current.has(lockKey)) return;
        pipelineLocksRef.current.add(lockKey);
        try {
          const imgUrl = await generateImageFromText(prompt);
          setNodes(nds => nds.map(n => n.id === t.id ? { ...n, data: { ...n.data, content: imgUrl } } : n));
          queueSave();
        } catch (err: any) {
          console.error('Text→Image failed', err);
          toast({ title: 'Generation failed', description: err?.message || 'Text→Image error', variant: 'destructive' });
        } finally {
          pipelineLocksRef.current.delete(lockKey);
        }
      }

      // Text -> Audio
      if (sType === 'text' && tType === 'audio') {
        const prompt = (s.data as any)?.prompt || '';
        if (!prompt?.trim()) return;
        const lockKey = `${s.id}->${t.id}::text-audio`;
        if (pipelineLocksRef.current.has(lockKey)) return;
        pipelineLocksRef.current.add(lockKey);
        try {
          const audioUrl = await generateAudioFromText(prompt);
          setNodes(nds => nds.map(n => n.id === t.id ? { ...n, data: { ...n.data, content: audioUrl } } : n));
          queueSave();
        } catch (err: any) {
          console.error('Text→Audio failed', err);
          toast({ title: 'Generation failed', description: err?.message || 'Text→Audio error', variant: 'destructive' });
        } finally {
          pipelineLocksRef.current.delete(lockKey);
        }
      }

      // Image -> Video
      if (sType === 'image' && tType === 'video') {
        const imageContent = (s.data as any)?.content || '';
        if (!imageContent) return;
        // Try to find an upstream text prompt
        const incoming = getIncomingEdges(s.id);
        const textSource = incoming
          .map(e2 => getNodeById(e2.source))
          .find(n => n && String(n.type) === 'text');
        const prompt = (textSource?.data as any)?.prompt || '';

        const lockKey = `${s.id}->${t.id}::image-video`;
        if (pipelineLocksRef.current.has(lockKey)) return;
        pipelineLocksRef.current.add(lockKey);
        try {
          const videoUrl = await generateVideoFromImageOrText(imageContent, prompt);
          setNodes(nds => nds.map(n => n.id === t.id ? { ...n, data: { ...n.data, content: videoUrl } } : n));
          queueSave();
        } catch (err: any) {
          console.error('Image→Video failed', err);
          toast({ title: 'Generation failed', description: err?.message || 'Image→Video error', variant: 'destructive' });
        } finally {
          pipelineLocksRef.current.delete(lockKey);
        }
      }
    };

    // mark new edges and run
    newEdges.forEach(e => seen.add(edgeKey(e)));
    newEdges.forEach(e => { void runForEdge(e); });
  }, [edges, canEdit, getNodeById, getIncomingEdges, generateImageFromText, generateAudioFromText, generateVideoFromImageOrText, setNodes, queueSave, toast]);

  // onSave/queueSave moved above to avoid Temporal Dead Zone issues

  // Handle media file selection (image or video)
  const handleMediaUpload = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>, type: "image" | "video" | "audio", callback: (base64: string) => void) => {
      const file = event.target.files?.[0];
      const validType = !!file && file.type.startsWith(`${type}/`);
      if (file && validType) {
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = reader.result as string;
          callback(base64);
        };
        reader.onerror = () => {
          toast({
            title: "Error",
            description: `Failed to read ${type} file.`,
            variant: "destructive",
          });
        };
        reader.readAsDataURL(file);
      } else {
        toast({
          title: "Invalid File",
          description: `Please select a valid ${type} file.`,
          variant: "destructive",
        });
      }
    },
    [toast]
  );

  const addNodeAtPosition = useCallback(
    (nodeType: string, position: { x: number; y: number }, content?: string) => {
      if (!reactFlowInstance || !nodeType || typeof nodeType !== "string") {
        return;
      }
      if (!canEdit) {
        toast({ title: "View Only", description: "You don't have edit access.", variant: "destructive" });
        return;
      }

      const newNode: Node = {
        id: `${nodeType}-${Date.now()}`,
        type: nodeType,
        position: { x: position.x - 100, y: position.y - 50 },
        data: {
          label: nodeType.toUpperCase(),
          description: `New ${nodeType} block`,
          content: content || "",
          nodeType: nodeType, // Ensure nodeType is set
          prompt: "",
          selectedModel: "",
          generatedContent: null,
          generationStatus: 'idle'
        },
      };

      // Media nodes should not auto-open file picker; add empty node with built-in UI to upload or generate
      if (nodeType === "image" || nodeType === "video" || nodeType === "audio") {
        setNodes((nds) => [...nds, newNode]);
        queueSave();
        return;
      }

      setNodes((nds) => [...nds, newNode]);
      queueSave();
    },
    [reactFlowInstance, setNodes, queueSave, canEdit, toast]
  );

  const addNodeToCenter = useCallback(
    (nodeType: string, content?: string) => {
      if (!reactFlowInstance) return;
      if (!canEdit) {
        toast({ title: "View Only", description: "You don't have edit access.", variant: "destructive" });
        return;
      }
      const viewport = reactFlowInstance.getViewport();
      const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom;
      const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom;
      addNodeAtPosition(nodeType, { x: centerX, y: centerY }, content);
    },
    [reactFlowInstance, addNodeAtPosition, canEdit, toast]
  );

  // Function to load template nodes
  const loadTemplateNodes = useCallback(
    (templateNodes: any[], templateEdges: any[]) => {
      if (!reactFlowInstance) return;
      
      const newNodes: Node[] = templateNodes.map((nodeTemplate, index) => ({
        id: `${nodeTemplate.type}-${Date.now()}-${index}`,
        type: nodeTemplate.type,
        position: {
          x: nodeTemplate.position.x + (index * 50), // Offset each node slightly
          y: nodeTemplate.position.y + (index * 30)
        },
        data: {
          ...nodeTemplate.data,
          label: nodeTemplate.data.label || nodeTemplate.type.toUpperCase(),
          description: nodeTemplate.data.description || `New ${nodeTemplate.type} block`,
          nodeType: nodeTemplate.type, // Ensure nodeType is set
          prompt: nodeTemplate.data.prompt || "",
          selectedModel: nodeTemplate.data.model || "",
          generatedContent: null,
          generationStatus: 'idle'
        },
      }));

      const newEdges: Edge[] = templateEdges.map((edgeTemplate, index) => ({
        id: `e-${Date.now()}-${index}`,
        source: newNodes[0]?.id || 'source', // Simplified for now
        target: newNodes[1]?.id || 'target',
        style: { stroke: "#6b7280", strokeWidth: 2 },
        type: "default",
      }));

      setNodes((nds) => [...nds, ...newNodes]);
      setEdges((eds) => [...eds, ...newEdges]);
      queueSave();
    },
    [reactFlowInstance, setNodes, setEdges, queueSave]
  );

  useEffect(() => {
    if (reactFlowInstance) {
      onRegisterAddNode(addNodeToCenter);
      if (onRegisterLoadTemplate) {
        onRegisterLoadTemplate((template: any) => {
          loadTemplateNodes(template.nodes, template.edges);
        });
      }
    }
  }, [addNodeToCenter, onRegisterAddNode, onRegisterLoadTemplate, loadTemplateNodes, reactFlowInstance]);

  // Handle pane click to show context menu on right-click
  const onPaneClick = useCallback((event: React.MouseEvent) => {
    if (!canEdit) return;
    if (event.button === 2) { // Right-click
      event.preventDefault();
      setContextMenuPosition({ x: event.clientX, y: event.clientY });
      setShowContextMenu(true);
    }
  }, [canEdit]);

  // Handle node click to create image or video node with file upload
  const onNodeClick = useCallback(
    (event: React.MouseEvent, node: Node) => {
      if (!reactFlowInstance || node.type !== "text" || node.selected) return;
      if (!canEdit) return;

      const nodeType = "video";
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "video/*";
      input.onchange = (e: Event) => {
        const target = e.target as HTMLInputElement;
        handleMediaUpload({ target } as React.ChangeEvent<HTMLInputElement>, nodeType, (base64: string) => {
          const newNode: Node = {
            id: `${nodeType}-${Date.now()}`,
            type: nodeType,
            position: { x: node.position.x + 200, y: node.position.y },
            data: {
              label: nodeType.toUpperCase(),
              description: `New ${nodeType} block`,
              content: base64,
            },
          };

          const newEdge: Edge = {
            id: `e${node.id}-${newNode.id}`,
            source: node.id,
            target: newNode.id,
            style: { stroke: "#6b7280", strokeWidth: 2 },
            type: "default",
          };

          setNodes((nds) => [...nds, newNode]);
          setEdges((eds) => [...eds, newEdge]);
          queueSave();
        });
      };
      input.click();
    },
    [reactFlowInstance, setNodes, setEdges, handleMediaUpload, queueSave, canEdit]
  );

  // Copy selected nodes and their edges
  const copySelection = useCallback(() => {
    const selectedNodeIds = nodes.filter((node) => node.selected).map((node) => node.id);

    if (selectedNodeIds.length === 0) {
      toast({
        title: "Nothing to copy",
        description: "Please select nodes to copy",
        variant: "destructive",
      });
      return;
    }

    const selectedNodesData = nodes.filter((node) => selectedNodeIds.includes(node.id));
    const selectedEdgesData = edges.filter(
      (edge) => selectedNodeIds.includes(edge.source) && selectedNodeIds.includes(edge.target)
    );

    setClipboard({
      nodes: selectedNodesData,
      edges: selectedEdgesData,
    });

    toast({
      title: "Copied to clipboard",
      description: `${selectedNodesData.length} nodes and ${selectedEdgesData.length} edges copied`,
    });
  }, [nodes, edges, toast]);

  // Paste nodes and edges
  const pasteSelection = useCallback(() => {
    if (!clipboard || !reactFlowInstance) {
      toast({
        title: "Nothing to paste",
        description: "Copy some nodes first",
        variant: "destructive",
      });
      return;
    }

    const viewport = reactFlowInstance.getViewport();
    const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom;
    const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom;

    const originalBounds = clipboard.nodes.reduce(
      (bounds, node) => ({
        minX: Math.min(bounds.minX, node.position.x),
        minY: Math.min(bounds.minY, node.position.y),
        maxX: Math.max(bounds.maxX, node.position.x),
        maxY: Math.max(bounds.maxY, node.position.y),
      }),
      {
        minX: Number.POSITIVE_INFINITY,
        minY: Number.POSITIVE_INFINITY,
        maxX: Number.NEGATIVE_INFINITY,
        maxY: Number.NEGATIVE_INFINITY,
      }
    );

    const originalCenterX = (originalBounds.minX + originalBounds.maxX) / 2;
    const originalCenterY = (originalBounds.minY + originalBounds.maxY) / 2;
    const offsetX = centerX - originalCenterX;
    const offsetY = centerY - originalCenterY;

    const nodeIdMap = new Map<string, string>();
    const newNodes: Node[] = clipboard.nodes.map((node) => {
      const newId = `${node.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      nodeIdMap.set(node.id, newId);

      return {
        ...node,
        id: newId,
        position: {
          x: node.position.x + offsetX,
          y: node.position.y + offsetY,
        },
        selected: true,
      };
    });

    const newEdges: Edge[] = clipboard.edges.map((edge) => ({
      ...edge,
      id: `e${nodeIdMap.get(edge.source)}-${nodeIdMap.get(edge.target)}`,
      source: nodeIdMap.get(edge.source) || edge.source,
      target: nodeIdMap.get(edge.target) || edge.target,
      selected: true,
    }));

    setNodes((nds) => nds.map((node) => ({ ...node, selected: false })));
    setEdges((eds) => eds.map((edge) => ({ ...edge, selected: false })));

    setNodes((nds) => [...nds, ...newNodes]);
    setEdges((eds) => [...eds, ...newEdges]);
    onSave();

    toast({
      title: "Pasted successfully",
      description: `${newNodes.length} nodes and ${newEdges.length} edges pasted`,
    });
  }, [clipboard, reactFlowInstance, setNodes, setEdges, toast, onSave]);

  // Nudge selected nodes by dx, dy using arrow keys
  const moveSelectedNodesBy = useCallback((dx: number, dy: number) => {
    setNodes((nds) =>
      nds.map((node) =>
        node.selected
          ? {
              ...node,
              position: {
                x: (node.position?.x || 0) + dx,
                y: (node.position?.y || 0) + dy,
              },
            }
          : node
      )
    );
    queueSave();
  }, [setNodes, queueSave]);

  // Delete selected nodes and edges
  const deleteSelection = useCallback(() => {
    const selectedNodeIds = nodes.filter((node) => node.selected).map((node) => node.id);
    const selectedEdgeIds = edges.filter((edge) => edge.selected).map((edge) => edge.id);

    if (selectedNodeIds.length === 0 && selectedEdgeIds.length === 0) {
      toast({
        title: "Nothing to delete",
        description: "Please select nodes or edges to delete",
        variant: "destructive",
      });
      return;
    }

    setNodes((nds) => nds.filter((node) => !selectedNodeIds.includes(node.id)));
    setEdges((eds) =>
      eds.filter(
        (edge) =>
          !selectedEdgeIds.includes(edge.id) &&
          !selectedNodeIds.includes(edge.source) &&
          !selectedNodeIds.includes(edge.target)
      )
    );
    onSave();

    toast({
      title: "Deleted successfully",
      description: `${selectedNodeIds.length} nodes and related edges deleted`,
    });
  }, [nodes, edges, setNodes, setEdges, toast, onSave]);

  // Select all nodes and edges
  const selectAll = useCallback(() => {
    setNodes((nds) => nds.map((node) => ({ ...node, selected: true })));
    setEdges((eds) => eds.map((edge) => ({ ...edge, selected: true })));

    toast({
      title: "All selected",
      description: `${nodes.length} nodes and ${edges.length} edges selected`,
    });
  }, [nodes.length, edges.length, setNodes, setEdges, toast]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const activeElement = document.activeElement;
      const isInputFocused = activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement;

      if ((event.ctrlKey || event.metaKey) && ["c", "v", "a"].includes(event.key.toLowerCase())) {
        event.preventDefault();
      }

      // Arrow key nudging for selected nodes when not typing
      if (!isInputFocused) {
        const step = event.shiftKey ? 50 : 10;
        switch (event.key) {
          case 'ArrowUp':
            event.preventDefault();
            moveSelectedNodesBy(0, -step);
            return;
          case 'ArrowDown':
            event.preventDefault();
            moveSelectedNodesBy(0, step);
            return;
          case 'ArrowLeft':
            event.preventDefault();
            moveSelectedNodesBy(-step, 0);
            return;
          case 'ArrowRight':
            event.preventDefault();
            moveSelectedNodesBy(step, 0);
            return;
        }
      }

      if (event.key === "Delete" && !isInputFocused) {
        event.preventDefault();
        deleteSelection();
      }

      if (event.ctrlKey || event.metaKey) {
        switch (event.key.toLowerCase()) {
          case "c":
            copySelection();
            break;
          case "v":
            pasteSelection();
            break;
          case "a":
            selectAll();
            break;
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [copySelection, pasteSelection, deleteSelection, selectAll, moveSelectedNodesBy]);

  // Track selection changes
  const onSelectionChange = useCallback(
    ({ nodes: selectedNodes, edges: selectedEdges }: { nodes: Node[]; edges: Edge[] }) => {
      setSelectedNodes(selectedNodes.map((node) => node.id));
      setSelectedEdges(selectedEdges.map((edge) => edge.id));
    },
    []
  );

  const onConnect = useCallback(
    (params: Edge | Connection) =>
      setEdges((eds) => {
        const newEdges = addEdge(
          {
            ...params,
            style: { stroke: "#6b7280", strokeWidth: 2 },
            type: "default",
          },
          eds
        );
        queueSave();
        return newEdges;
      }),
    [setEdges, queueSave]
  );

  const onConnectStart = useCallback((event: React.MouseEvent | React.TouchEvent, params: OnConnectStartParams) => {
    setPendingConnection({
      sourceNode: params.nodeId || "",
      sourceHandle: params.handleId || undefined,
    });
  }, []);

  const onConnectEnd = useCallback(
    (event: MouseEvent | TouchEvent) => {
      if (!reactFlowInstance || !pendingConnection) return;

      const targetIsPane = (event.target as Element)?.classList?.contains("react-flow__pane");

      if (targetIsPane && reactFlowWrapper.current) {
        const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
        const position = {
          x: (event as MouseEvent).clientX - reactFlowBounds.left,
          y: (event as MouseEvent).clientY - reactFlowBounds.top,
        };

        setEdgePopupPosition(position);
        setShowEdge(true);
      } else {
        setPendingConnection(null);
      }
    },
    [reactFlowInstance, pendingConnection]
  );

  const handleCreateAndConnect = useCallback(
    (nodeType: string) => {
      if (!reactFlowInstance || !pendingConnection) return;
      const flowPosition = reactFlowInstance.project(edgePopupPosition);

      const newNode: Node = {
        id: `${nodeType}-${Date.now()}`,
        type: nodeType,
        position: { x: flowPosition.x - 100, y: flowPosition.y - 50 },
        data: {
          label: nodeType.toUpperCase(),
          description: `New ${nodeType} block`,
          content: "",
          nodeType,
          prompt: "",
          selectedModel: "",
          generatedContent: null,
          generationStatus: 'idle',
        },
      };

      setNodes((nds) => [...nds, newNode]);

      const newEdge: Edge = {
        id: `e${pendingConnection.sourceNode}-${newNode.id}`,
        source: pendingConnection.sourceNode,
        target: newNode.id,
        sourceHandle: pendingConnection.sourceHandle,
        style: { stroke: "#6b7280", strokeWidth: 2 },
        type: "default",
      };

      setEdges((eds) => [...eds, newEdge]);
      setShowEdge(false);
      setPendingConnection(null);
      queueSave();
    },
    [reactFlowInstance, pendingConnection, edgePopupPosition, setNodes, setEdges, queueSave]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const type = event.dataTransfer.getData("application/reactflow");

      if (typeof type === "undefined" || !type) {
        return;
      }

      if (reactFlowWrapper.current && reactFlowInstance) {
        const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
        const position = reactFlowInstance.project({
          x: event.clientX - reactFlowBounds.left,
          y: event.clientY - reactFlowBounds.top,
        });

        // For media nodes, create empty node; upload can be done within node UI
        const newNode: Node = {
          id: `${type}-${Date.now()}`,
          type,
          position,
          data: {
            label: type.toUpperCase(),
            description: `New ${type} block`,
            content: "",
            nodeType: type,
            prompt: "",
            selectedModel: "",
            generatedContent: null,
            generationStatus: 'idle',
          },
        };
        setNodes((nds) => nds.concat(newNode));
        queueSave();
      }
    },
    [reactFlowInstance, setNodes, handleMediaUpload, queueSave]
  );

  return (
    <div className="flex-1 relative">
      {isFlowLoading && (
        <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center">
          <LoadingSpinner size={32} text="Loading workflow..." />
        </div>
      )}
      {/* Top bar */}
      <div className="absolute top-4 -left-20 right-4 z-10 flex items-center justify-between">
        <div className="flex items-center border-none space-x-2">
                     {/* Back to Dashboard Button */}
           <Button
             variant="outline"
             size="sm"
             onClick={handleBackToDashboard}
             disabled={isNavigating}
             className="text-white cursor-pointer border-none mr-2"
           >
             <ArrowLeft size={16} className="mr-2" />
             Dashboard
           </Button>

           {/* Dropdown Menu */}
           <DropdownMenu>
             <DropdownMenuTrigger asChild>
               <Button
                 variant="outline"
                 size="sm"
                 className="border-none"
               >
                 <Image
                   src="/images/logo.png"
                   alt="Lookover logo"
                   width={30}
                   height={30}
                   className="w-12 h-12 sm:w-12 sm:h-10 lg:w-12 lg:h-12"
                 />
                 <svg
                   xmlns="http://www.w3.org/2000/svg"
                   width="12"
                   height="12"
                   viewBox="0 0 24 24"
                   fill="none"
                   stroke="currentColor"
                   strokeWidth="2"
                   className="text-white"
                 >
                   <path d="M6 9l6 6 6-6" />
                 </svg>
               </Button>
             </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 bg-[#1A1A1A] border-none text-gray-200 rounded-lg">
              <DropdownMenuItem className="h-12 hover:bg-gray-700 rounded-lg">
                Back to home
              </DropdownMenuItem>
              <DropdownMenuItem className="h-12 hover:bg-gray-700 rounded-lg">
                My profile
              </DropdownMenuItem>
              <DropdownMenuItem className="h-12 hover:bg-gray-700 rounded-lg">
                New project
              </DropdownMenuItem>
              <DropdownMenuItem className="h-12 hover:bg-gray-700 rounded-lg">
                Duplicate project
              </DropdownMenuItem>
              <DropdownMenuItem className="h-12 hover:bg-gray-700 rounded-lg">
                Rename project
              </DropdownMenuItem>
              <DropdownMenuItem className="h-12 hover:bg-gray-700 rounded-lg">
                Undo
                <span className="ml-auto text-xs text-gray-400">⌘Z</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="h-12 hover:bg-gray-700 rounded-lg">
                Redo
                <span className="ml-auto text-xs text-gray-400">⌘⇧Z</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="h-12 hover:bg-gray-700 rounded-lg">
                Project settings
              </DropdownMenuItem>
              <DropdownMenuItem className="h-12 hover:bg-gray-700 rounded-lg">
                Zoom to fit
                <span className="ml-auto text-xs text-gray-400">⌘;</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="h-12 hover:bg-gray-700 rounded-lg">
                Zoom in
                <span className="ml-auto text-xs text-gray-400">⌘+</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="h-12 hover:bg-gray-700 rounded-lg">
                Zoom out
                <span className="ml-auto text-xs text-gray-400">⌘-</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

                     {/* Title Input */}
           <Input
             value={title}
             onChange={(e) => {
               const newTitle = e.target.value;
               setTitle(newTitle);
               // Update project title in project manager
               if (onUpdateProjectTitle) {
                 onUpdateProjectTitle(newTitle);
               }
             }}
             className="text-white font-medium border-none outline-none w-[180px] h-8 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 focus:ring-0 focus:ring-offset-0"
             placeholder="Enter title"
             disabled={!canEdit}
           />
           
           {/* Auto-save Status Indicator */}
           <div className="flex items-center space-x-2">
             {autoSaveStatus === 'saving' && (
               <div className="flex items-center space-x-2 text-xs text-yellow-400 bg-yellow-900/20 px-2 py-1 rounded border border-yellow-500/30">
                 <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
                 <span>Auto-saving...</span>
               </div>
             )}
             {autoSaveStatus === 'saved' && (
               <div className="flex items-center space-x-2 text-xs text-green-400 bg-green-900/20 px-2 py-1 rounded border border-green-500/30">
                 <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                 <span>Auto-saved</span>
               </div>
             )}
             {autoSaveStatus === 'error' && (
               <div className="flex items-center space-x-2 text-xs text-red-400 bg-red-900/20 px-2 py-1 rounded border border-red-500/30">
                 <div className="flex items-center space-x-2 text-xs text-red-400 bg-red-900/20 px-2 py-1 rounded border border-red-500/30">
                   <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                   <span>Save failed</span>
                 </div>
               </div>
             )}
             
             {/* Last Saved Timestamp */}
             {lastSaved && (
               <div className="flex items-center space-x-2 text-xs text-gray-400 bg-gray-900/20 px-2 py-1 rounded border border-gray-500/30">
                 <span>Last saved: {lastSaved.toLocaleTimeString()}</span>
               </div>
             )}
           </div>
           
          {selectedNodes.length > 0 && (
            <span className="text-xs text-blue-400 bg-blue-900/30 px-2 py-1 rounded">
              {selectedNodes.length} selected
            </span>
          )}
        </div>
        {/* Rest of the top bar (buttons on the right) */}
        <div className="flex items-center space-x-3">
          {selectedNodes.length > 0 && (
            <>
              {/* <Button
                variant="outline"
                size="sm"
                className="bg-gradient-to-b from-gray-800 to-gray-900 border-gray-600 text-gray-100 hover:from-gray-700 hover:to-gray-800 font-medium rounded-md shadow-sm transition-all duration-200 ease-in-out flex items-center px-3 py-2"
                onClick={copySelection}
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy
              </Button> */}
              <Button
                variant="outline"
                size="sm"
                className="bg-gradient-to-b from-red-800 to-red-900 border-red-600 text-gray-100 hover:from-red-700 hover:to-red-800 font-medium rounded-md shadow-sm transition-all duration-200 ease-in-out flex items-center px-3 py-2"
                onClick={deleteSelection}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            className="bg-gradient-to-b from-gray-800 to-gray-900 border-gray-600 text-gray-100 hover:from-gray-700 hover:to-gray-800 font-medium rounded-md shadow-sm transition-all duration-200 ease-in-out flex items-center px-3 py-2"
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          {/* <Button
            variant="outline"
            size="sm"
            className="bg-gradient-to-b from-gray-800 to-gray-900 border-gray-600 text-gray-100 hover:from-gray-700 hover:to-gray-800 font-medium rounded-md shadow-sm transition-all duration-200 ease-in-out flex items-center px-3 py-2"
            onClick={onSave}
          >
            <Save className="w-4 h-4 mr-2" />
            Save
          </Button> */}
          <Button
            size="sm"
            className="bg-gradient-to-b from-blue-600 to-blue-700 text-gray-100 hover:from-blue-500 hover:to-blue-600 font-medium rounded-md shadow-sm transition-all duration-200 ease-in-out flex items-center px-3 py-2"
          >
            <Share className="w-4 h-4 mr-2" />
            Share
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="bg-gradient-to-b from-gray-800 to-gray-900 border-gray-600 text-gray-100 hover:from-gray-700 hover:to-gray-800 font-medium rounded-md shadow-sm transition-all duration-200 ease-in-out flex items-center px-3 py-2"
            onClick={() => setIsInviteOpen(true)}
          >
            Invite
          </Button>
          
          {/* User Profile Photo */}
          {user && (
            <div className="flex items-center space-x-2 ml-4">
              <div className="flex items-center space-x-2">
                <Image
                  src={user.photo}
                  alt={user.name}
                  width={32}
                  height={32}
                  className="w-8 h-8 rounded-full border-2 border-gray-600"
                />
                <span className="text-sm text-gray-300 hidden sm:block">{user.name}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom status bar */}
      <div className="absolute bottom-4 left-4 z-10 flex items-center space-x-4">
        <div className="flex items-center space-x-2 text-xs text-gray-400">
          <span>🔗 500</span>
        </div>
        <div className="flex items-center space-x-2 text-xs text-gray-400">
          <span>Tasks</span>
          <span className="text-blue-400">0 active</span>
        </div>
        {clipboard && (
          <div className="flex items-center space-x-2 text-xs text-green-400">
            <span>📋 {clipboard.nodes.length} nodes copied</span>
          </div>
        )}
      </div>

      {/* Keyboard shortcuts help */}
      <div className="absolute bottom-4 right-4 z-10 text-xs text-gray-500">
        <div>Ctrl+C: Copy | Ctrl+V: Paste | Ctrl+A: Select All | Del: Delete</div>
      </div>

      {/* Right-Click Context Menu */}
      {showContextMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowContextMenu(false)}
          />
          <DropdownMenu open={showContextMenu}>
            <DropdownMenuContent
              className="w-56 bg-[#1A1A1A] border-none text-gray-200 rounded-lg shadow-lg"
              style={{
                position: "absolute",
                left: contextMenuPosition.x,
                top: contextMenuPosition.y + 10, // Slight offset to avoid cursor overlap
              }}
            >
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="h-12 hover:bg-gray-700 rounded-lg">
                  New Block
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-56 bg-[#1A1A1A] border-none text-gray-200 rounded-lg">
                  {quickCreateOptions.map((option) => (
                    <DropdownMenuItem
                      key={option.id}
                      className="h-12 hover:bg-gray-700 rounded-lg"
                      onClick={() => {
                        if (reactFlowWrapper.current && reactFlowInstance) {
                          const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
                          const position = reactFlowInstance.project({
                            x: contextMenuPosition.x - reactFlowBounds.left,
                            y: contextMenuPosition.y - reactFlowBounds.top,
                          });
                          addNodeAtPosition(option.id, position);
                        }
                        setShowContextMenu(false);
                      }}
                    >
                      <div className="flex items-center space-x-3">
                        <option.icon className="w-4 h-4 text-gray-300" />
                        <span className="text-sm text-gray-200">{option.label}</span>
                      </div>
                      <span className="ml-auto text-xs text-gray-400">{option.shortcut}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuItem
                className={`h-12 rounded-lg ${clipboard ? "hover:bg-gray-700" : "text-gray-500 cursor-not-allowed"}`}
                onClick={() => {
                  if (clipboard) {
                    pasteSelection();
                  }
                  setShowContextMenu(false);
                }}
                disabled={!clipboard}
              >
                Paste
                <span className="ml-auto text-xs text-gray-400">⌘V</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}

      {/* Edge Creation Popup */}
      {showEdgePopup && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => {
              setShowEdge(false);
              setPendingConnection(null);
            }}
          />
          <div
            className="absolute z-50 w-64 bg-[#1A1A1A] border border-gray-600 rounded-lg p-4 shadow-lg"
            style={{
              left: edgePopupPosition.x,
              top: edgePopupPosition.y,
              transform: "translate(-50%, -50%)",
            }}
          >
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-300 uppercase tracking-wide">TURN INTO</h3>
              <div className="space-y-2">
                {quickCreateOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => handleCreateAndConnect(option.id)}
                    className="w-full flex items-center justify-between p-3 bg-[#161616] hover:bg-[#262626] rounded-lg cursor-pointer transition-colors group"
                  >
                    <div className="flex items-center space-x-3">
                      <option.icon className="w-4 h-4 text-gray-300" />
                      <span className="text-sm text-gray-200">{option.label}</span>
                    </div>
                    <span className="text-xs text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      {option.shortcut}
                    </span>
                  </button>
                ))}
              </div>
              <Separator className="bg-gray-600" />
              <div className="space-y-2">
                <div className="flex items-center justify-start text-xs text-gray-400">
                  <div className="flex items-center space-x-2">
                    <Navigation className="w-3 h-3" />
                    <span>Navigate</span>
                  </div>
                  <div className="flex items-center ml-2 space-x-2">
                    <CornerDownLeft className="w-3 h-3" />
                    <span>Select</span>
                  </div>
                </div>
              </div>
              <Separator className="bg-gray-600" />
              <div className="flex items-center space-x-2 text-xs text-gray-400 hover:text-gray-300 cursor-pointer">
                <HelpCircle className="w-3 h-3" />
                <span>Learn about Blocks</span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* React Flow Canvas */}
      <div ref={reactFlowWrapper} className="w-full h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onConnectStart={onConnectStart}
          onConnectEnd={onConnectEnd}
          onInit={setReactFlowInstance}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onSelectionChange={onSelectionChange}
          onPaneClick={onPaneClick}
          onNodeClick={() => {
            setShowContextMenu(false); // Close context menu when clicking a node
          }}
          nodeTypes={nodeTypes}
          className="bg-gray-900"
          defaultEdgeOptions={{
            style: { stroke: "#6b7280", strokeWidth: 2 },
            type: "default",
          }}
          multiSelectionKeyCode={null}
          selectionKeyCode={null}
          panOnDrag={true}
          selectionMode={SelectionMode.Partial}
          selectNodesOnDrag={false}
          nodesDraggable={canEdit}
          nodesConnectable={canEdit}
          elementsSelectable={true}
          style={{ cursor: "default" }}
          onContextMenu={(e) => e.preventDefault()} // Prevent browser context menu
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1.5} color="#374151" style={{ backgroundColor: "black" }} />
                 </ReactFlow>
       </div>

       {/* Navigation Loader */}
      {isNavigating && <NavigationLoader destination="Dashboard" />}

      {/* Invite Collaboration Modal */}
      <InviteCollaborationModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        projectId={projectData?.id}
        projectTitle={title}
        inviterId={(user as any)?.id || (user as any)?._id}
      />
    </div>
  );
}