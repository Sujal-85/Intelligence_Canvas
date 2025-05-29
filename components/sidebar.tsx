"use client"

import { useState } from "react"
import {
  Plus,
  Type,
  ImageIcon,
  Video,
  Play,
  GitBranch,
  FileOutput,
  Navigation,
  MousePointer,
  HelpCircle,
  History,
  Layers,
  Rocket,
  MessageCircle,
  Settings,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

const nodeTypes = [
  { id: "text", label: "Text", icon: Type, shortcut: "T" },
  { id: "image", label: "Image", icon: ImageIcon, shortcut: "I" },
  { id: "video", label: "Video", icon: Video, shortcut: "V" },
  { id: "process", label: "Process", icon: Play, shortcut: "P" },
  { id: "decision", label: "Decision", icon: GitBranch, shortcut: "D" },
  { id: "output", label: "Output", icon: FileOutput, shortcut: "O" },
]

const sidebarTools = [
  { icon: Layers, label: "Components" },
  { icon: History, label: "History" },
  { icon: Layers, label: "Layers" },
  { icon: Rocket, label: "Deploy" },
  { icon: MessageCircle, label: "Comments" },
  { icon: Settings, label: "Settings" },
]

interface SidebarProps {
  onAddNode: (nodeType: string) => void
}

export function Sidebar({ onAddNode }: SidebarProps) {
  const [showAddBlock, setShowAddBlock] = useState(false)

  const handleAddNode = (nodeType: string) => {
    onAddNode(nodeType)
    setShowAddBlock(false) // Close the overlay after adding a node
  }

  return (
    <>
      {/* Narrow sidebar */}
      <div className="w-12 bg-gray-900 flex flex-col items-center py-4 space-y-2 relative z-20">
        {/* Add button */}
        <Button
          variant="ghost"
          size="icon"
          className="w-8 h-8 rounded-full bg-gray-700 hover:bg-gray-600 text-white border border-gray-600"
          onClick={() => setShowAddBlock(!showAddBlock)}
        >
          <Plus className="w-4 h-4" />
        </Button>

        {/* Tool icons */}
        {sidebarTools.map((tool, index) => (
          <Button
            key={index}
            variant="ghost"
            size="icon"
            className="w-8 h-8 text-gray-400 hover:text-white hover:bg-gray-700"
          >
            <tool.icon className="w-4 h-4" />
          </Button>
        ))}

        {/* User avatar at bottom */}
        <div className="flex-1" />
        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-medium">
          A
        </div>
      </div>

      {/* Add Block Overlay */}
      {showAddBlock && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black bg-opacity-50 z-30" onClick={() => setShowAddBlock(false)} />

          {/* Overlay panel */}
          <div className="fixed left-12 top-0 w-80 h-full bg-gray-800 border-r border-gray-700 z-40 p-4">
            <div className="space-y-4">
              {/* Header with close button */}
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-gray-300 uppercase tracking-wide">ADD BLOCK</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-6 h-6 text-gray-400 hover:text-white"
                  onClick={() => setShowAddBlock(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {/* Node types */}
              <div className="space-y-2">
                {nodeTypes.slice(0, 3).map((nodeType) => (
                  <button
                    key={nodeType.id}
                    onClick={() => handleAddNode(nodeType.id)}
                    className="w-full flex items-center justify-between p-3 bg-gray-700 hover:bg-gray-600 rounded-lg cursor-pointer transition-colors group"
                  >
                    <div className="flex items-center space-x-3">
                      <nodeType.icon className="w-4 h-4 text-gray-300" />
                      <span className="text-sm text-gray-200">{nodeType.label}</span>
                    </div>
                    <span className="text-xs text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      {nodeType.shortcut}
                    </span>
                  </button>
                ))}
              </div>

              <Separator className="bg-gray-600" />

              {/* Navigation section */}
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

              {/* Learn about blocks */}
              <div className="flex items-center space-x-2 text-xs text-gray-400 hover:text-gray-300 cursor-pointer">
                <HelpCircle className="w-3 h-3" />
                <span>Learn about Blocks</span>
              </div>

              {/* Suggestion box */}
              <div className="mt-6 p-3 bg-gray-700 rounded-lg">
                <p className="text-xs text-gray-300">Try "A neon-lit cyberpunk alley at night"</p>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  )
}
