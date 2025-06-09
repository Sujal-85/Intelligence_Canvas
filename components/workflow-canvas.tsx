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
import { Button } from "@/components/ui/button";
import { Share, Download, Type, Video, Navigation, HelpCircle, Copy, Trash2, Save } from "lucide-react";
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
import { CornerDownLeft } from "lucide-react";
import Image from "next/image";

const nodeTypes = {
  text: CustomNode,
  image: CustomNode,
  video: CustomNode,
  process: CustomNode,
  decision: CustomNode,
  output: CustomNode,
};

const initialNodes: Node[] = [];
const initialEdges: Edge[] = [];

const quickCreateOptions = [
  { id: "text", label: "Text", icon: Type, shortcut: "T" },
  { id: "image", label: "Image", icon: Video, shortcut: "I" },
  { id: "video", label: "Video", icon: Video, shortcut: "V" },
];

interface WorkflowCanvasProps {
  onRegisterAddNode: (fn: (nodeType: string) => void) => void;
}

interface ClipboardData {
  nodes: Node[];
  edges: Edge[];
}

export function WorkflowCanvas({ onRegisterAddNode }: WorkflowCanvasProps) {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance | null>(null);
  const [title, setTitle] = useState("Untitled");
  const { toast } = useToast();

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

  const { getNodes, getEdges, project, setViewport } = useReactFlow();

  // Local storage key
  const flowKey = "workflow-flow";

  // Restore flow from localStorage on mount
  useEffect(() => {
    const restoreFlow = async () => {
      const flow = JSON.parse(localStorage.getItem(flowKey) || "{}");
      if (flow && flow.nodes) {
        setNodes(flow.nodes || []);
        setEdges(flow.edges || []);
        const { x = 0, y = 0, zoom = 1 } = flow.viewport || {};
        setViewport({ x, y, zoom });
        if (flow.title) {
          setTitle(flow.title);
        }
        toast({
          title: "Flow Restored",
          description: "Workflow restored from local storage.",
        });
      }
    };
    restoreFlow();
  }, [setNodes, setEdges, setViewport, toast]);

  // Save flow to localStorage
  const onSave = useCallback(() => {
    if (reactFlowInstance) {
      const flow = reactFlowInstance.toObject();
      const flowWithTitle = { ...flow, title };
      localStorage.setItem(flowKey, JSON.stringify(flowWithTitle));
      toast({
        title: "Save successfully",
        description: `Successfully saved ${flow.nodes.length} nodes to local storage.`,
      });
    }
  }, [reactFlowInstance, title, toast]);

  // Handle media file selection (image or video)
  const handleMediaUpload = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>, type: "image" | "video", callback: (base64: string) => void) => {
      const file = event.target.files?.[0];
      const validType = type === "image" ? file?.type.startsWith("image/") : file?.type.startsWith("video/");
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
    (nodeType: string, position: { x: number; y: number }) => {
      if (!reactFlowInstance || !nodeType || typeof nodeType !== "string") {
        return;
      }

      const newNode: Node = {
        id: `${nodeType}-${Date.now()}`,
        type: nodeType,
        position: { x: position.x - 100, y: position.y - 50 },
        data: {
          label: nodeType.toUpperCase(),
          description: `New ${nodeType} block`,
          content: "",
        },
      };

      if (nodeType === "image" || nodeType === "video") {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = nodeType === "image" ? "image/*" : "video/*";
        input.onchange = (e: Event) => {
          const target = e.target as HTMLInputElement;
          handleMediaUpload({ target } as React.ChangeEvent<HTMLInputElement>, nodeType, (base64: string) => {
            setNodes((nds) => [...nds, { ...newNode, data: { ...newNode.data, content: base64 } }]);
            onSave();
          });
        };
        input.click();
      } else {
        setNodes((nds) => [...nds, newNode]);
        onSave();
      }
    },
    [reactFlowInstance, setNodes, onSave, handleMediaUpload]
  );

  const addNodeToCenter = useCallback(
    (nodeType: string) => {
      if (!reactFlowInstance) return;
      const viewport = reactFlowInstance.getViewport();
      const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom;
      const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom;
      addNodeAtPosition(nodeType, { x: centerX, y: centerY });
    },
    [reactFlowInstance, addNodeAtPosition]
  );

  useEffect(() => {
    if (reactFlowInstance) {
      onRegisterAddNode(addNodeToCenter);
    }
  }, [addNodeToCenter, onRegisterAddNode, reactFlowInstance]);

  // Handle pane click to show context menu on right-click
  const onPaneClick = useCallback((event: React.MouseEvent) => {
    if (event.button === 2) { // Right-click
      event.preventDefault();
      setContextMenuPosition({ x: event.clientX, y: event.clientY });
      setShowContextMenu(true);
    }
  }, []);

  // Handle node click to create image or video node with file upload
  const onNodeClick = useCallback(
    (event: React.MouseEvent, node: Node) => {
      if (!reactFlowInstance || node.type !== "text" || node.selected) return;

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
          onSave();
        });
      };
      input.click();
    },
    [reactFlowInstance, setNodes, setEdges, handleMediaUpload, onSave]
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
  }, [copySelection, pasteSelection, deleteSelection, selectAll]);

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
        onSave();
        return newEdges;
      }),
    [setEdges, onSave]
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

      if (nodeType === "image" || nodeType === "video") {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = nodeType === "image" ? "image/*" : "video/*";
        input.onchange = (e: Event) => {
          const target = e.target as HTMLInputElement;
          handleMediaUpload({ target } as React.ChangeEvent<HTMLInputElement>, nodeType, (base64: string) => {
            const flowPosition = reactFlowInstance.project(edgePopupPosition);

            const newNode: Node = {
              id: `${nodeType}-${Date.now()}`,
              type: nodeType,
              position: { x: flowPosition.x - 100, y: flowPosition.y - 50 },
              data: {
                label: nodeType.toUpperCase(),
                description: `New ${nodeType} block`,
                content: base64,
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
            onSave();
          });
        };
        input.click();
      } else {
        const flowPosition = reactFlowInstance.project(edgePopupPosition);

        const newNode: Node = {
          id: `${nodeType}-${Date.now()}`,
          type: nodeType,
          position: { x: flowPosition.x - 100, y: flowPosition.y - 50 },
          data: {
            label: nodeType.toUpperCase(),
            description: `New ${nodeType} block`,
            content: "",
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
        onSave();
      }
    },
    [reactFlowInstance, pendingConnection, edgePopupPosition, setNodes, setEdges, handleMediaUpload, onSave]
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

        if (type === "image" || type === "video") {
          const input = document.createElement("input");
          input.type = "file";
          input.accept = type === "image" ? "image/*" : "video/*";
          input.onchange = (e: Event) => {
            const target = e.target as HTMLInputElement;
            handleMediaUpload({ target } as React.ChangeEvent<HTMLInputElement>, type, (base64: string) => {
              const newNode: Node = {
                id: `${type}-${Date.now()}`,
                type,
                position,
                data: {
                  label: type.toUpperCase(),
                  description: `New ${type} block`,
                  content: base64,
                },
              };
              setNodes((nds) => nds.concat(newNode));
              onSave();
            });
          };
          input.click();
        } else {
          const newNode: Node = {
            id: `${type}-${Date.now()}`,
            type,
            position,
            data: {
              label: type.toUpperCase(),
              description: `New ${type} block`,
              content: "",
            },
          };
          setNodes((nds) => nds.concat(newNode));
          onSave();
        }
      }
    },
    [reactFlowInstance, setNodes, handleMediaUpload, onSave]
  );

  return (
    <div className="flex-1 relative">
      {/* Top bar */}
      <div className="absolute top-4 left-0 right-4 z-10 flex items-center justify-between">
        <div className="flex items-center border-none space-x-2">
          {/* Dropdown Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="bg-black hover:bg-black border-none"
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
            onChange={(e) => setTitle(e.target.value)}
            className="text-white font-medium bg-black border-none w-20 h-8"
            placeholder="Enter title"
          />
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
              <Button
                variant="outline"
                size="sm"
                className="bg-gradient-to-b from-gray-800 to-gray-900 border-gray-600 text-gray-100 hover:from-gray-700 hover:to-gray-800 font-medium rounded-md shadow-sm transition-all duration-200 ease-in-out flex items-center px-3 py-2"
                onClick={copySelection}
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy
              </Button>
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
          <Button
            variant="outline"
            size="sm"
            className="bg-gradient-to-b from-gray-800 to-gray-900 border-gray-600 text-gray-100 hover:from-gray-700 hover:to-gray-800 font-medium rounded-md shadow-sm transition-all duration-200 ease-in-out flex items-center px-3 py-2"
            onClick={onSave}
          >
            <Save className="w-4 h-4 mr-2" />
            Save
          </Button>
          <Button
            size="sm"
            className="bg-gradient-to-b from-blue-600 to-blue-700 text-gray-100 hover:from-blue-500 hover:to-blue-600 font-medium rounded-md shadow-sm transition-all duration-200 ease-in-out flex items-center px-3 py-2"
          >
            <Share className="w-4 h-4 mr-2" />
            Share
          </Button>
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
          onNodeClick={(e, node) => {
            setShowContextMenu(false); // Close context menu when clicking a node
            onNodeClick(e, node);
          }}
          nodeTypes={nodeTypes}
          className="bg-gray-900"
          defaultEdgeOptions={{
            style: { stroke: "#6b7280", strokeWidth: 2 },
            type: "default",
          }}
          multiSelectionKeyCode={null}
          selectionKeyCode={null}
          panOnDrag={[1, 2]}
          selectionMode={SelectionMode.Partial}
          selectNodesOnDrag={false}
          nodesDraggable={true}
          nodesConnectable={true}
          elementsSelectable={true}
          style={{ cursor: "default" }}
          onContextMenu={(e) => e.preventDefault()} // Prevent browser context menu
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1.5} color="#374151" style={{ backgroundColor: "black" }} />
        </ReactFlow>
      </div>
    </div>
  );
}