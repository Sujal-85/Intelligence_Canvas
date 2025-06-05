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
  CornerDownRight, // Added import for Enter key icon
  HelpCircle,
  History,
  Layers,
  Rocket,
  MessageCircle,
  X,
  CornerDownLeft,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

// Updated nodeTypes with descriptions
const nodeTypes = [
  { id: "text", label: "Text", icon: Type, shortcut: "T", description: "Generate and edit text " },
  { id: "image", label: "Image", icon: ImageIcon, shortcut: "I", description: "Generate, edit and upload images" },
  { id: "video", label: "Video", icon: Video, shortcut: "V", description: "Generate, edit and upload videos" },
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
  { icon: HelpCircle, label: "Help" },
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
      <div className="w-14 h-96 rounded-full bg-[#1A1A1A] flex flex-col mt-32 ml-4 items-center py-2 px-8 space-y-2 relative z-20">
        {/* Add button */}
        <Button
          variant="ghost"
          size="icon"
          className="w-10 h-10 rounded-full bg-white text-black border border-gray-600"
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
          <div className="fixed mt-32 ml-4 left-16 rounded-2xl top-0 w-80 h-100 bg-[#1A1A1A] border-r border-gray-700 z-40 p-4">
            <div className="space-y-4">
              {/* Header with close button */}
              <div className="flex items-center justify-between">
                <h2 className="text-[12px] text-Poppins Bold font-medium text-gray-300 uppercase tracking-wide">ADD BLOCK</h2>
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
                    className="w-full flex items-center justify-between p-1 bg-[#161616] hover:bg-[#262626] rounded-lg cursor-pointer transition-colors group"
                  >
                    <div className="flex flex-col space-y-1">
                      <div className="flex items-center space-x-3 rounded-lg">
                        <nodeType.icon className="w-18 h-18 text-gray-300 bg-[#161616]" />
                        <span className="text-sm text-gray-200 transform transition-transform duration-200 group-hover:-translate-y-1">
                          {nodeType.label}
                        </span>
                      </div>
                      {/* Description text below the label */}
                      <span className="text-xs text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pl-7">
                        {nodeType.description}
                      </span>
                    </div>
                    <span className="text-xs text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      {nodeType.shortcut}
                    </span>
                  </button>
                ))}
              </div>

              <Separator className="bg-gray-600 w-full" />

              {/* Navigation section */}
              <div className="space-y-2">
                <div className="flex items-center justify-start text-xs text-gray-400">
                  <div className="flex items-center space-x-2">
                    <Navigation className="w-3 h-3" />
                    <span>Navigate</span>
                  </div>
                  <div className="flex items-center ml-2 space-x-2">
                    <CornerDownLeft className="w-3 h-3" /> {/* Replaced MousePointer with CornerDownRight */}
                    <span>Select</span>
                  </div>
                </div>
              </div>

              <Separator className="bg-gray-600 " />

              {/* Learn about blocks */}
              <div className="flex items-center space-x-2 text-xs text-gray-400 hover:text-gray-300 cursor-pointer">
                <HelpCircle className="w-3 h-3" />
                <span>Learn about Blocks</span>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  )
}