"use client"

import { useRef } from "react"
import { WorkflowCanvas } from "@/components/workflow-canvas"
import { Sidebar } from "@/components/sidebar"
import { ReactFlowProvider } from "reactflow"
import "reactflow/dist/style.css"

export default function Home() {
  // Use a ref to store the addNode function from WorkflowCanvas
  const addNodeRef = useRef<((nodeType: string) => void) | null>(null)

  // Function to handle adding nodes - this will be called by Sidebar
  const handleAddNode = (nodeType: string) => {
    if (addNodeRef.current) {
      addNodeRef.current(nodeType)
    }
  }

  // Function to register the addNode function from WorkflowCanvas
  const registerAddNodeFn = (fn: (nodeType: string) => void) => {
    addNodeRef.current = fn
  }

  return (
    <div className="h-screen w-full bg-gray-900 flex">
      <ReactFlowProvider>
        <Sidebar onAddNode={handleAddNode} />
        <WorkflowCanvas onRegisterAddNode={registerAddNodeFn} />
      </ReactFlowProvider>
    </div>
  )
}
