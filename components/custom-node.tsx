"use client"

import { useState, useRef, useEffect } from "react"
import { Handle, Position, type NodeProps } from "reactflow"
import {
  Type,
  ImageIcon,
  Video,
  Play,
  GitBranch,
  FileOutput,
  Plus,
  Link,
  Download,
  Copy,
  Edit3,
  MoreHorizontal,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"

const iconMap = {
  text: Type,
  image: ImageIcon,
  video: Video,
  process: Play,
  decision: GitBranch,
  output: FileOutput,
}

export function CustomNode({ data, type, id }: NodeProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [isControlsHovered, setIsControlsHovered] = useState(false)
  const [isLeftHandleHovered, setIsLeftHandleHovered] = useState(false)
  const [isRightHandleHovered, setIsRightHandleHovered] = useState(false)
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const nodeRef = useRef<HTMLDivElement>(null)

  const Icon = iconMap[type as keyof typeof iconMap] || Type

  // Combined hover state - true if any part is hovered
  const showControls = isHovered || isControlsHovered || isLeftHandleHovered || isRightHandleHovered

  // Clear any existing timeout when component unmounts
  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current)
      }
    }
  }, [])

  // Handle mouse leave with delay
  const handleMouseLeave = () => {
    // Clear any existing timeout
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current)
    }

    // Only set a timeout if no other part is being hovered
    if (!isControlsHovered && !isLeftHandleHovered && !isRightHandleHovered) {
      hoverTimeoutRef.current = setTimeout(() => {
        setIsHovered(false)
      }, 100) // Small delay to allow moving to controls
    }
  }

  return (
    // Expanded hover area wrapper
    <div
      className="relative cursor-pointer"
      style={{
        padding: "16px 40px", // Padding to expand the hover area
        margin: "-16px -40px", // Negative margin to keep the node visually in the same place
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      ref={nodeRef}
    >
      {/* Control Panel - appears on hover */}
      {showControls && (
        <div
          className="absolute -top-12 left-0 right-0 z-10"
          onMouseEnter={() => setIsControlsHovered(true)}
          onMouseLeave={() => setIsControlsHovered(false)}
        >
          <div className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 shadow-lg">
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-gray-400 hover:text-white">
                <Link className="w-3 h-3" />
              </Button>
              <span className="text-xs text-gray-400">1.1</span>
              <span className="text-xs text-gray-300">Flux Dev</span>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-gray-400 hover:text-white">
                <Download className="w-3 h-3" />
              </Button>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-gray-400 hover:text-white">
                <Copy className="w-3 h-3" />
              </Button>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-gray-400 hover:text-white">
                <Edit3 className="w-3 h-3" />
              </Button>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-gray-400 hover:text-white">
                <Trash2 className="w-3 h-3" />
              </Button>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-gray-400 hover:text-white">
                <MoreHorizontal className="w-3 h-3" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Node */}
      <div className="bg-gray-700 border border-gray-600 rounded-lg p-4 min-w-[200px] max-w-[300px] shadow-lg relative hover:border-gray-500 transition-colors">
        {/* Left Handle - positioned at the exact border for edge connections */}
        <Handle
          type="target"
          position={Position.Left}
          id="left"
          className="w-6 h-6 bg-gray-700 border-2 border-gray-500 rounded-full flex items-center justify-center hover:bg-gray-600 hover:border-gray-400 transition-all duration-200 cursor-crosshair shadow-lg opacity-0 hover:opacity-100"
          style={{
            background: "#374151",
            border: "2px solid #6b7280",
            borderRadius: "50%",
            width: "24px",
            height: "24px",
            left: "-32px",
            top: "50%",
            transform: "translateY(-50%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "crosshair",
            transition: "opacity 0.2s ease",
            opacity: showControls ? 1 : 0,
          }}
          onMouseDown={(e) => {
            // Stop propagation to prevent node dragging
            e.stopPropagation()
          }}
          onMouseEnter={() => setIsLeftHandleHovered(true)}
          onMouseLeave={() => setIsLeftHandleHovered(false)}
        >
          <Plus className="w-3 h-3 text-gray-300 pointer-events-none" />
        </Handle>

        {/* Right Handle - positioned at the exact border for edge connections */}
        <Handle
          type="source"
          position={Position.Right}
          id="right"
          className="w-6 h-6 bg-gray-700 border-2 border-gray-500 rounded-full flex items-center justify-center hover:bg-gray-600 hover:border-gray-400 transition-all duration-200 cursor-crosshair shadow-lg opacity-0 hover:opacity-100"
          style={{
            background: "#374151",
            border: "2px solid #6b7280",
            borderRadius: "50%",
            width: "24px",
            height: "24px",
            right: "-32px",
            top: "50%",
            transform: "translateY(-50%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "crosshair",
            transition: "opacity 0.2s ease",
            opacity: showControls ? 1 : 0,
          }}
          onMouseDown={(e) => {
            // Stop propagation to prevent node dragging
            e.stopPropagation()
          }}
          onMouseEnter={() => setIsRightHandleHovered(true)}
          onMouseLeave={() => setIsRightHandleHovered(false)}
        >
          <Plus className="w-3 h-3 text-gray-300 pointer-events-none" />
        </Handle>

        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <Icon className="w-4 h-4 text-gray-300" />
            <span className="text-xs font-medium text-gray-300 uppercase tracking-wide">{data.label}</span>
          </div>

          {data.description && <p className="text-sm text-gray-200 leading-relaxed">{data.description}</p>}

          {data.content && <div className="mt-3 p-2 bg-gray-600 rounded text-xs text-gray-300">{data.content}</div>}
        </div>
      </div>
    </div>
  )
}
