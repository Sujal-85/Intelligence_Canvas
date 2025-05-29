"use client"

import type React from "react"

import { useCallback, useRef, useState, useEffect } from "react"
import ReactFlow, {
  type Node,
  type Edge,
  addEdge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Connection,
  type ReactFlowInstance,
  BackgroundVariant,
  type OnConnectStartParams,
  useReactFlow,
  SelectionMode,
} from "reactflow"
import { CustomNode } from "./custom-node"
import { Button } from "@/components/ui/button"
import { Share, Download, Type, Video, Navigation, MousePointer, HelpCircle, Copy, Trash2 } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"

const nodeTypes = {
  text: CustomNode,
  image: CustomNode,
  video: CustomNode,
  process: CustomNode,
  decision: CustomNode,
  output: CustomNode,
}

const initialNodes: Node[] = [
  {
    id: "1",
    type: "image",
    position: { x: 100, y: 100 },
    data: {
      label: "IMAGE",
      description: "Learn about Image blocks",
      content: 'Try "A neon-lit cyberpunk alley at night"',
    },
  },
  {
    id: "2",
    type: "text",
    position: { x: 400, y: 50 },
    data: {
      label: "TEXT",
      description: "Describe this image in a few sentences",
      content: "",
    },
  },
  {
    id: "3",
    type: "text",
    position: { x: 700, y: 100 },
    data: {
      label: "TEXT 2",
      description: "A monologue of a wanderer in a post-apocalyptic world",
      content: "",
    },
  },
  {
    id: "4",
    type: "text",
    position: { x: 1100, y: 150 },
    data: {
      label: "TEXT 3",
      description: "A script for a tense negotiation in a futuristic setting",
      content: "",
    },
  },
  {
    id: "5",
    type: "text",
    position: { x: 700, y: 400 },
    data: {
      label: "TEXT 1",
      description: "An excerpt from a dystopian novel set in the future",
      content: "",
    },
  },
]

const initialEdges: Edge[] = [
  {
    id: "e1-2",
    source: "1",
    target: "2",
    style: { stroke: "#6b7280", strokeWidth: 2 },
    type: "default",
  },
  {
    id: "e2-3",
    source: "2",
    target: "3",
    style: { stroke: "#6b7280", strokeWidth: 2 },
    type: "default",
  },
  {
    id: "e3-4",
    source: "3",
    target: "4",
    style: { stroke: "#6b7280", strokeWidth: 2 },
    type: "default",
  },
  {
    id: "e3-5",
    source: "3",
    target: "5",
    style: { stroke: "#6b7280", strokeWidth: 2 },
    type: "default",
  },
]

const quickCreateOptions = [
  { id: "text", label: "Text", icon: Type, shortcut: "T" },
  { id: "video", label: "Video", icon: Video, shortcut: "V" },
]

interface WorkflowCanvasProps {
  onRegisterAddNode: (fn: (nodeType: string) => void) => void
}

interface ClipboardData {
  nodes: Node[]
  edges: Edge[]
}

export function WorkflowCanvas({ onRegisterAddNode }: WorkflowCanvasProps) {
  const reactFlowWrapper = useRef<HTMLDivElement>(null)
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance | null>(null)
  const { toast } = useToast()

  // Clipboard state
  const [clipboard, setClipboard] = useState<ClipboardData | null>(null)

  // State for edge creation popup
  const [showEdgePopup, setShowEdgePopup] = useState(false)
  const [edgePopupPosition, setEdgePopupPosition] = useState({ x: 0, y: 0 })
  const [pendingConnection, setPendingConnection] = useState<{ sourceNode: string; sourceHandle?: string } | null>(null)

  // Selection state
  const [selectedNodes, setSelectedNodes] = useState<string[]>([])
  const [selectedEdges, setSelectedEdges] = useState<string[]>([])

  const { getNodes, getEdges } = useReactFlow()

  const addNodeToCenter = useCallback(
    (nodeType: string) => {
      if (!reactFlowInstance || !nodeType || typeof nodeType !== "string") {
        return
      }

      const viewport = reactFlowInstance.getViewport()
      const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom
      const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom

      const newNode: Node = {
        id: `${nodeType}-${Date.now()}`,
        type: nodeType,
        position: { x: centerX - 100, y: centerY - 50 },
        data: {
          label: nodeType.toUpperCase(),
          description: `New ${nodeType} block`,
          content: "",
        },
      }

      setNodes((nds) => [...nds, newNode])
    },
    [reactFlowInstance, setNodes],
  )

  useEffect(() => {
    if (reactFlowInstance) {
      onRegisterAddNode(addNodeToCenter)
    }
  }, [addNodeToCenter, onRegisterAddNode, reactFlowInstance])

  // Copy selected nodes and their edges
  const copySelection = useCallback(() => {
    const selectedNodeIds = nodes.filter((node) => node.selected).map((node) => node.id)

    if (selectedNodeIds.length === 0) {
      toast({
        title: "Nothing to copy",
        description: "Please select nodes to copy",
        variant: "destructive",
      })
      return
    }

    const selectedNodesData = nodes.filter((node) => selectedNodeIds.includes(node.id))

    // Get edges that connect selected nodes (both source and target must be selected)
    const selectedEdgesData = edges.filter(
      (edge) => selectedNodeIds.includes(edge.source) && selectedNodeIds.includes(edge.target),
    )

    setClipboard({
      nodes: selectedNodesData,
      edges: selectedEdgesData,
    })

    toast({
      title: "Copied to clipboard",
      description: `${selectedNodesData.length} nodes and ${selectedEdgesData.length} edges copied`,
    })
  }, [nodes, edges, toast])

  // Paste nodes and edges
  const pasteSelection = useCallback(() => {
    if (!clipboard || !reactFlowInstance) {
      toast({
        title: "Nothing to paste",
        description: "Copy some nodes first",
        variant: "destructive",
      })
      return
    }

    // Get current viewport center for pasting
    const viewport = reactFlowInstance.getViewport()
    const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom
    const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom

    // Calculate offset from original position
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
      },
    )

    const originalCenterX = (originalBounds.minX + originalBounds.maxX) / 2
    const originalCenterY = (originalBounds.minY + originalBounds.maxY) / 2
    const offsetX = centerX - originalCenterX
    const offsetY = centerY - originalCenterY

    // Create new nodes with updated IDs and positions
    const nodeIdMap = new Map<string, string>()
    const newNodes: Node[] = clipboard.nodes.map((node) => {
      const newId = `${node.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      nodeIdMap.set(node.id, newId)

      return {
        ...node,
        id: newId,
        position: {
          x: node.position.x + offsetX,
          y: node.position.y + offsetY,
        },
        selected: true, // Select the pasted nodes
      }
    })

    // Create new edges with updated node IDs
    const newEdges: Edge[] = clipboard.edges.map((edge) => ({
      ...edge,
      id: `e${nodeIdMap.get(edge.source)}-${nodeIdMap.get(edge.target)}`,
      source: nodeIdMap.get(edge.source) || edge.source,
      target: nodeIdMap.get(edge.target) || edge.target,
      selected: true, // Select the pasted edges
    }))

    // Clear current selection
    setNodes((nds) => nds.map((node) => ({ ...node, selected: false })))
    setEdges((eds) => eds.map((edge) => ({ ...edge, selected: false })))

    // Add new nodes and edges
    setNodes((nds) => [...nds, ...newNodes])
    setEdges((eds) => [...eds, ...newEdges])

    toast({
      title: "Pasted successfully",
      description: `${newNodes.length} nodes and ${newEdges.length} edges pasted`,
    })
  }, [clipboard, reactFlowInstance, setNodes, setEdges, toast])

  // Delete selected nodes and edges
  const deleteSelection = useCallback(() => {
    const selectedNodeIds = nodes.filter((node) => node.selected).map((node) => node.id)
    const selectedEdgeIds = edges.filter((edge) => edge.selected).map((edge) => edge.id)

    if (selectedNodeIds.length === 0 && selectedEdgeIds.length === 0) {
      toast({
        title: "Nothing to delete",
        description: "Please select nodes or edges to delete",
        variant: "destructive",
      })
      return
    }

    // Remove selected nodes
    setNodes((nds) => nds.filter((node) => !selectedNodeIds.includes(node.id)))

    // Remove selected edges and edges connected to deleted nodes
    setEdges((eds) =>
      eds.filter(
        (edge) =>
          !selectedEdgeIds.includes(edge.id) &&
          !selectedNodeIds.includes(edge.source) &&
          !selectedNodeIds.includes(edge.target),
      ),
    )

    toast({
      title: "Deleted successfully",
      description: `${selectedNodeIds.length} nodes and related edges deleted`,
    })
  }, [nodes, edges, setNodes, setEdges, toast])

  // Select all nodes and edges
  const selectAll = useCallback(() => {
    setNodes((nds) => nds.map((node) => ({ ...node, selected: true })))
    setEdges((eds) => eds.map((edge) => ({ ...edge, selected: true })))

    toast({
      title: "All selected",
      description: `${nodes.length} nodes and ${edges.length} edges selected`,
    })
  }, [nodes.length, edges.length, setNodes, setEdges, toast])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Prevent default browser behavior for our shortcuts
      if ((event.ctrlKey || event.metaKey) && ["c", "v", "a"].includes(event.key.toLowerCase())) {
        event.preventDefault()
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault()
        deleteSelection()
      }

      if (event.ctrlKey || event.metaKey) {
        switch (event.key.toLowerCase()) {
          case "c":
            copySelection()
            break
          case "v":
            pasteSelection()
            break
          case "a":
            selectAll()
            break
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [copySelection, pasteSelection, deleteSelection, selectAll])

  // Track selection changes
  const onSelectionChange = useCallback(
    ({ nodes: selectedNodes, edges: selectedEdges }: { nodes: Node[]; edges: Edge[] }) => {
      setSelectedNodes(selectedNodes.map((node) => node.id))
      setSelectedEdges(selectedEdges.map((edge) => edge.id))
    },
    [],
  )

  const onConnect = useCallback(
    (params: Edge | Connection) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            style: { stroke: "#6b7280", strokeWidth: 2 },
            type: "default",
          },
          eds,
        ),
      ),
    [setEdges],
  )

  const onConnectStart = useCallback((event: React.MouseEvent | React.TouchEvent, params: OnConnectStartParams) => {
    setPendingConnection({
      sourceNode: params.nodeId || "",
      sourceHandle: params.handleId || undefined,
    })
  }, [])

  const onConnectEnd = useCallback(
    (event: MouseEvent | TouchEvent) => {
      if (!reactFlowInstance || !pendingConnection) return

      const targetIsPane = (event.target as Element)?.classList?.contains("react-flow__pane")

      if (targetIsPane && reactFlowWrapper.current) {
        const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect()
        const position = {
          x: (event as MouseEvent).clientX - reactFlowBounds.left,
          y: (event as MouseEvent).clientY - reactFlowBounds.top,
        }

        setEdgePopupPosition(position)
        setShowEdgePopup(true)
      } else {
        setPendingConnection(null)
      }
    },
    [reactFlowInstance, pendingConnection],
  )

  const handleCreateAndConnect = useCallback(
    (nodeType: string) => {
      if (!reactFlowInstance || !pendingConnection) return

      const flowPosition = reactFlowInstance.project(edgePopupPosition)

      const newNode: Node = {
        id: `${nodeType}-${Date.now()}`,
        type: nodeType,
        position: { x: flowPosition.x - 100, y: flowPosition.y - 50 },
        data: {
          label: nodeType.toUpperCase(),
          description: `New ${nodeType} block`,
          content: "",
        },
      }

      setNodes((nds) => [...nds, newNode])

      const newEdge: Edge = {
        id: `e${pendingConnection.sourceNode}-${newNode.id}`,
        source: pendingConnection.sourceNode,
        target: newNode.id,
        sourceHandle: pendingConnection.sourceHandle,
        style: { stroke: "#6b7280", strokeWidth: 2 },
        type: "default",
      }

      setEdges((eds) => [...eds, newEdge])

      setShowEdgePopup(false)
      setPendingConnection(null)
    },
    [reactFlowInstance, pendingConnection, edgePopupPosition, setNodes, setEdges],
  )

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
  }, [])

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()

      const type = event.dataTransfer.getData("application/reactflow")

      if (typeof type === "undefined" || !type) {
        return
      }

      if (reactFlowWrapper.current && reactFlowInstance) {
        const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect()
        const position = reactFlowInstance.project({
          x: event.clientX - reactFlowBounds.left,
          y: event.clientY - reactFlowBounds.top,
        })

        const newNode: Node = {
          id: `${type}-${Date.now()}`,
          type,
          position,
          data: {
            label: type.toUpperCase(),
            description: `New ${type} block`,
            content: "",
          },
        }

        setNodes((nds) => nds.concat(newNode))
      }
    },
    [reactFlowInstance, setNodes],
  )

  return (
    <div className="flex-1 relative">
      {/* Top bar */}
      <div className="absolute top-4 left-16 right-4 z-10 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <h1 className="text-white font-medium">Untitled</h1>
          {selectedNodes.length > 0 && (
            <span className="text-xs text-blue-400 bg-blue-900/30 px-2 py-1 rounded">
              {selectedNodes.length} selected
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {/* Selection controls */}
          {selectedNodes.length > 0 && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="bg-gray-800 border-gray-600 text-white hover:bg-gray-700"
                onClick={copySelection}
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="bg-red-800 border-red-600 text-white hover:bg-red-700"
                onClick={deleteSelection}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </>
          )}

          <Button variant="outline" size="sm" className="bg-gray-800 border-gray-600 text-white hover:bg-gray-700">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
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

      {/* Edge Creation Popup */}
      {showEdgePopup && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => {
              setShowEdgePopup(false)
              setPendingConnection(null)
            }}
          />

          <div
            className="absolute z-50 w-64 bg-gray-800 border border-gray-600 rounded-lg p-4 shadow-lg"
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
                    className="w-full flex items-center justify-between p-3 bg-gray-700 hover:bg-gray-600 rounded-lg cursor-pointer transition-colors group"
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
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <div className="flex items-center space-x-2">
                    <Navigation className="w-3 h-3" />
                    <span>Navigate</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <MousePointer className="w-3 h-3" />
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
          nodeTypes={nodeTypes}
          fitView
          className="bg-gray-900"
          defaultEdgeOptions={{
            style: { stroke: "#6b7280", strokeWidth: 2 },
            type: "default",
          }}
          // Selection and interaction settings
          multiSelectionKeyCode={null} // Allow multi-selection without modifier key
          selectionKeyCode={null} // Allow selection without modifier key
          panOnDrag={[1, 2]} // Pan with left and middle mouse buttons
          selectionMode={SelectionMode.Partial} // Partial selection mode
          selectNodesOnDrag={false} // Don't select nodes when dragging
          nodesDraggable={true} // Enable node dragging
          nodesConnectable={true} // Enable node connections
          elementsSelectable={true} // Enable element selection
          // Default cursor behavior
          style={{ cursor: "default" }}
        >
          <Controls
            className="bg-gray-800 border-gray-600"
            style={{
              button: {
                backgroundColor: "#374151",
                color: "#ffffff",
                border: "1px solid #4b5563",
              },
            }}
          />
          <MiniMap className="bg-gray-800 border border-gray-600" nodeColor="#4b5563" maskColor="rgba(0, 0, 0, 0.2)" />
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#374151" />
        </ReactFlow>
      </div>
    </div>
  )
}
