"use client"

import { useState, useEffect, useRef } from "react"
import {
  Plus,
  Type,
  ImageIcon,
  Video,
  Play,
  GitBranch,
  FileOutput,
  Navigation,
  HelpCircle,
  History,
  Layers,
  MessageCircle,
  X,
  CornerDownLeft,
  Upload,
  Paintbrush,
  Blocks,
  Shapes,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import './scrollbar.css';

// Updated nodeTypes with descriptions
const nodeTypes = [
  { id: "text", label: "Text", icon: Type, shortcut: "T", description: "Generate and edit text" },
  { id: "image", label: "Image", icon: ImageIcon, shortcut: "I", description: "Generate, edit and upload images" },
  { id: "video", label: "Video", icon: Video, shortcut: "V", description: "Generate, edit and upload videos" },
  { id: "process", label: "Process", icon: Play, shortcut: "P" },
  { id: "decision", label: "Decision", icon: GitBranch, shortcut: "D" },
  { id: "output", label: "Output", icon: FileOutput, shortcut: "O" },
]

const sidebarTools = [
  { icon: Shapes, label: "Components", isMediaTool: true },
  { icon: History, label: "History" },
  { icon: Blocks, label: "Layers" },
  { icon: Paintbrush, label: "Deploy" },
  { icon: MessageCircle, label: "Comments" },
  { icon: HelpCircle, label: "Help" },
]

// Flows categories
const flowsCategories = [
  { label: "Popular", count: 23, icon: Layers },
  { label: "Concepting", count: 19, icon: Layers },
  { label: "Design", count: 16, icon: Type },
  { label: "Marketing", count: 4, icon: Layers },
  { label: "Moving Image", count: 4, icon: Layers },
]

// Styles data for the UI
const stylesData = [
  { name: "Fisheye", image: "fisheye.jpg" },
  { name: "Motion Blur", image: "motion-blur.jpg" },
  { name: "Monochrome", image: "monochrome.jpg" },
  { name: "Sketch", image: "sketch.jpg" },
  { name: "Pearl", image: "pearl.jpg" },
  { name: "Landscape", image: "landscape.jpg" },
  { name: "Fisheye", image: "fisheye.jpg" },
  { name: "Motion Blur", image: "motion-blur.jpg" },
  { name: "Monochrome", image: "monochrome.jpg" },
  { name: "Sketch", image: "sketch.jpg" },
]

// Sample image history data (for demonstration)
const imageHistory = [
  { id: "1", name: "Sunset.jpg", url: "sunset.jpg", size: 1200000, lastViewed: "2025-06-01" },
  { id: "2", name: "Forest.png", url: "forest.png", size: 800000, lastViewed: "2025-06-02" },
  { id: "3", name: "Cityscape.jpg", url: "cityscape.jpg", size: 1500000, lastViewed: "2025-06-03" },
]

interface SidebarProps {
  onAddNode: (nodeType: string, content?: string) => void
}

interface UploadedFile {
  id: string
  name: string
  type: string
  url: string
  dataUrl: string // Base64 data URL for localStorage
  size: number
  lastModified: number
}

interface ImageHistory {
  id: string
  name: string
  url: string
  size: number
  lastViewed: string
}

export function Sidebar({ onAddNode }: SidebarProps) {
  const [showAddBlock, setShowAddBlock] = useState(false)
  const [showMediaUpload, setShowMediaUpload] = useState(false)
  const [showFlows, setShowFlows] = useState(false)
  const [showStyles, setShowStyles] = useState(false)
  const [showImageHistory, setShowImageHistory] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [activeTab, setActiveTab] = useState<'myfiles' | 'savedblocks' | 'unsplash'>('myfiles')
  const [stylesTab, setStylesTab] = useState<'all' | 'mystyles'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Load files from localStorage on component mount
  useEffect(() => {
    const savedFiles = localStorage.getItem('uploadedFiles')
    if (savedFiles) {
      try {
        const parsedFiles = JSON.parse(savedFiles)
        setUploadedFiles(parsedFiles)
      } catch (error) {
        console.error('Error loading files from localStorage:', error)
      }
    }
  }, [])

  // Save files to localStorage whenever uploadedFiles changes
  useEffect(() => {
    if (uploadedFiles.length >= 0) {
      localStorage.setItem('uploadedFiles', JSON.stringify(uploadedFiles))
    }
  }, [uploadedFiles])

  const handleAddNode = (nodeType: string) => {
    if (nodeType === 'image') {
      // Trigger file input click for image uploads
      fileInputRef.current?.click()
    } else {
      onAddNode(nodeType)
      setShowAddBlock(false)
    }
  }

  const handleToolClick = (tool: { label: string; isMediaTool?: boolean }, index: number) => {
    if (tool.isMediaTool) {
      setShowMediaUpload(true)
      setShowFlows(false)
      setShowStyles(false)
      setShowImageHistory(false)
    } else if (tool.label === "History" && index === 1) {
      setShowImageHistory(true)
      setShowMediaUpload(false)
      setShowFlows(false)
      setShowStyles(false)
    } else if (tool.label === "Layers" && index === 2) {
      setShowFlows(true)
      setShowMediaUpload(false)
      setShowStyles(false)
      setShowImageHistory(false)
    } else if (tool.label === "Deploy" && index === 3) {
      setShowStyles(true)
      setShowMediaUpload(false)
      setShowFlows(false)
      setShowImageHistory(false)
    } else {
      setShowMediaUpload(false)
      setShowFlows(false)
      setShowStyles(false)
      setShowImageHistory(false)
    }
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files) {
      Array.from(files).forEach(file => {
        if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
          console.warn(`Unsupported file type: ${file.type}`)
          return
        }
        const maxSize = 50 * 1024 * 1024
        if (file.size > maxSize) {
          console.warn(`File too large: ${file.name}`)
          return
        }
        const fileUrl = URL.createObjectURL(file)
        const fileType = file.type.startsWith('image/') ? 'image' : 'video'
        const reader = new FileReader()
        reader.onload = (e) => {
          const dataUrl = e.target?.result as string
          const newFile: UploadedFile = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            name: file.name,
            type: fileType,
            url: fileUrl,
            dataUrl: dataUrl,
            size: file.size,
            lastModified: file.lastModified
          }
          setUploadedFiles(prev => {
            const updated = [...prev, newFile]
            localStorage.setItem('uploadedFiles', JSON.stringify(updated))
            return updated
          })
          // Create a new image node immediately after upload
          if (fileType === 'image') {
            onAddNode('image', fileUrl)
          }
        }
        reader.readAsDataURL(file)
      })
    }
    event.target.value = ''
    setShowAddBlock(false)
  }

  const handleImageClick = (uploadedFile: UploadedFile | ImageHistory, event: React.MouseEvent) => {
    const nodeType = 'type' in uploadedFile && uploadedFile.type === 'image' ? 'image' : 'video'
    onAddNode(nodeType, uploadedFile.url)
    setShowMediaUpload(false)
    setShowImageHistory(false)
  }

  const handleRemoveFile = (fileId: string, event: React.MouseEvent) => {
    event.stopPropagation()
    setUploadedFiles(prev => {
      const fileToRemove = prev.find(f => f.id === fileId)
      if (fileToRemove && fileToRemove.url.startsWith('blob:')) {
        URL.revokeObjectURL(fileToRemove.url)
      }
      const updated = prev.filter(f => f.id !== fileId)
      localStorage.setItem('uploadedFiles', JSON.stringify(updated))
      return updated
    })
  }

  const getFileExtension = (filename: string) => {
    return filename.split('.').pop()?.toUpperCase() || 'FILE'
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const filteredFiles = uploadedFiles.filter(file =>
    file.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredStyles = stylesData.filter(style =>
    style.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredImageHistory = imageHistory.filter(image =>
    image.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault()
    event.stopPropagation()
  }

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault()
    event.stopPropagation()
    const files = event.dataTransfer.files
    if (files) {
      const mockEvent = {
        target: { files, value: '' }
      } as React.ChangeEvent<HTMLInputElement>
      handleFileUpload(mockEvent)
    }
  }

  return (
    <>
      {/* Narrow sidebar */}
      <div className="w-10 h-[440px] rounded-full bg-[#1A1A1A] flex flex-col mt-32 ml-4 items-center py-2 px-8 space-y-3 relative z-20">
        <Button
          variant="ghost"
          size="icon"
          className="w-12 h-12 rounded-full bg-white text-black border border-gray-600 hover:bg-[#1A1A1A]"
          onClick={() => setShowAddBlock(!showAddBlock)}
        >
          <Plus className="w-4 h-4" />
        </Button>

        {sidebarTools.map((tool, index) => (
          <Button
            key={index}
            variant="ghost"
            size="icon"
            className="w-10 h-10 text-gray-400 hover:text-white hover:bg-[#262626] transition-colors"
            onClick={() => handleToolClick(tool, index)}
            title={tool.label}
          >
            <tool.icon className="w-12 h-12" />
          </Button>
        ))}

        <div className="flex-1" />
        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-medium">
          A
        </div>
      </div>

      {/* Add Block Overlay */}
      {showAddBlock && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-30" onClick={() => setShowAddBlock(false)} />
          <div className="fixed mt-32 ml-4 left-16 rounded-2xl top-0 w-80 h-auto bg-[#1A1A1A] border border-gray-700 z-40 p-4 shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[12px] font-medium text-gray-300 uppercase tracking-wide">ADD BLOCK</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-6 h-6 text-gray-400 hover:text-white transition-colors"
                  onClick={() => setShowAddBlock(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="space-y-2">
                {nodeTypes.slice(0, 3).map((nodeType) => (
                  <button
                    key={nodeType.id}
                    onClick={() => handleAddNode(nodeType.id)}
                    className="w-full flex items-center justify-between p-3 bg-[#161616] hover:bg-[#262626] rounded-lg cursor-pointer transition-all duration-200 group"
                  >
                    <div className="flex flex-col space-y-1">
                      <div className="flex items-center space-x-3">
                        <nodeType.icon className="w-5 h-5 text-gray-300" />
                        <span className="text-sm text-gray-200 transform transition-transform duration-200 group-hover:-translate-y-0.5">
                          {nodeType.label}
                        </span>
                      </div>
                      {nodeType.description && (
                        <span className="text-xs text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pl-8">
                          {nodeType.description}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-[#161616] px-2 py-1 rounded">
                      {nodeType.shortcut}
                    </span>
                  </button>
                ))}
              </div>
              <Separator className="bg-gray-600" />
              <div className="space-y-2">
                <div className="flex items-center justify-start text-xs text-gray-400 space-x-4">
                  <div className="flex items-center space-x-2">
                    <Navigation className="w-3 h-3" />
                    <span>Navigate</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CornerDownLeft className="w-3 h-3" />
                    <span>Select</span>
                  </div>
                </div>
              </div>
              <Separator className="bg-gray-600" />
              <div className="flex items-center space-x-2 text-xs text-gray-400 hover:text-gray-300 cursor-pointer transition-colors p-2 rounded hover:bg-gray-800">
                <HelpCircle className="w-3 h-3" />
                <span>Learn about Blocks</span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Hidden file input for image uploads */}
      <input
        id="image-upload"
        type="file"
        multiple
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
        ref={fileInputRef}
      />

      {/* Media Upload Overlay */}
      {showMediaUpload && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-30" onClick={() => setShowMediaUpload(false)} />
          <div className="fixed mt-44 ml-4 left-20 rounded-2xl top-0 w-[410px] h-[450px] bg-[#0D0D0D] border border-gray-700 z-40 shadow-2xl">
            <div className="p-4 h-full flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2 bg-[#2A2A2A] rounded-lg px-3 py-2 flex-1 mr-4">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input 
                    type="text" 
                    placeholder="Search Assets..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent text-gray-300 placeholder-gray-500 outline-none flex-1 text-sm"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 text-gray-400 hover:text-white transition-colors"
                  onClick={() => setShowMediaUpload(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex space-x-6 border-b border-gray-700 mb-4">
                <button 
                  className={`text-sm pb-2 border-b-2 transition-colors ${
                    activeTab === 'myfiles' 
                      ? 'text-white border-white' 
                      : 'text-gray-400 border-transparent hover:text-gray-300'
                  }`}
                  onClick={() => setActiveTab('myfiles')}
                >
                  My Files
                </button>
                <button 
                  className={`text-sm pb-2 border-b-2 transition-colors ${
                    activeTab === 'savedblocks' 
                      ? 'text-white border-white' 
                      : 'text-gray-400 border-transparent hover:text-gray-300'
                  }`}
                  onClick={() => setActiveTab('savedblocks')}
                >
                  Saved Blocks
                </button>
                <button 
                  className={`text-sm pb-2 border-b-2 transition-colors flex items-center space-x-1 ${
                    activeTab === 'unsplash' 
                      ? 'text-white border-white' 
                      : 'text-gray-400 border-transparent hover:text-gray-300'
                  }`}
                  onClick={() => setActiveTab('unsplash')}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  <span>Unsplash</span>
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {activeTab === 'myfiles' && (
                  <div 
                    className="grid grid-cols-3 gap-4"
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                  >
                    <div 
                      className="bg-[#2A2A2A] rounded-lg flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-600 hover:border-gray-500 cursor-pointer aspect-square transition-colors group"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Plus className="w-6 h-6 text-gray-400 mb-2 group-hover:text-gray-300 transition-colors" />
                      <span className="text-gray-400 text-sm group-hover:text-gray-300 transition-colors">Upload</span>
                    </div>
                    {filteredFiles.map((file) => (
                      <div 
                        key={file.id}
                        className="relative rounded-lg overflow-hidden cursor-pointer hover:opacity-90 aspect-square group transition-all duration-200 hover:scale-105"
                        onClick={(e) => handleImageClick(file, e)}
                      >
                        {file.type === 'image' ? (
                          <img 
                            src={file.dataUrl || file.url}
                            alt={file.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : file.type === 'video' ? (
                          <div className="relative w-full h-full bg-gray-800">
                            <video 
                              src={file.dataUrl || file.url}
                              className="w-full h-full object-cover"
                              muted
                            />
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Play className="w-8 h-8 text-white bg-black bg-opacity-50 rounded-full p-1" />
                            </div>
                          </div>
                        ) : (
                          <div className="w-full h-full bg-gray-600 flex items-center justify-center">
                            <span className="text-white text-xs">{getFileExtension(file.name)}</span>
                          </div>
                        )}
                        <button
                          className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 rounded-full p-1.5 transition-colors shadow-lg"
                          onClick={(e) => handleRemoveFile(file.id, e)}
                          title="Delete image"
                        >
                          <X className="w-3 h-3 text-white" />
                        </button>
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/70 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-white text-xs truncate block font-medium">{file.name}</span>
                          <span className="text-gray-300 text-xs">{formatFileSize(file.size)}</span>
                        </div>
                      </div>
                    ))}
                    {filteredFiles.length === 0 && uploadedFiles.length > 0 && (
                      <div className="col-span-2 text-center text-gray-400 py-8">
                        <ImageIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>No files match your search</p>
                      </div>
                    )}
                  </div>
                )}
                {activeTab === 'savedblocks' && (
                  <div className="text-center text-gray-400 py-12">
                    <Layers className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="text-sm">No saved blocks yet</p>
                    <p className="text-xs mt-2">Create and save blocks to see them here</p>
                  </div>
                )}
                {activeTab === 'unsplash' && (
                  <div className="text-center text-gray-400 py-12">
                    <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="text-sm">Unsplash integration</p>
                    <p className="text-xs mt-2">Search millions of free photos</p>
                    <Button 
                      variant="outline" 
                      className="mt-4 text-xs bg-transparent border-gray-600 text-gray-400 hover:text-white hover:border-gray-500"
                    >
                      Coming Soon
                    </Button>
                  </div>
                )}
              </div>
              {activeTab === 'myfiles' && uploadedFiles.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <p className="text-xs text-gray-400">
                    {uploadedFiles.length} file{uploadedFiles.length !== 1 ? 's' : ''} uploaded
                    {searchQuery && ` • ${filteredFiles.length} matching "${searchQuery}"`}
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Flows Overlay */}
      {showFlows && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-30" onClick={() => setShowFlows(false)} />
          <div className="fixed mt-[220px] ml-4 left-20 rounded-2xl top-0 w-[410px] h-[450px] bg-[#0D0D0D] border border-gray-700 z-40 shadow-2xl">
            <div className="p-4 h-full flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2 bg-[#2A2A2A] rounded-lg px-3 py-2 flex-1 mr-4">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input 
                    type="text" 
                    placeholder="Search Flows..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent text-gray-300 placeholder-gray-500 outline-none flex-1 text-sm"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 text-gray-400 hover:text-white transition-colors"
                  onClick={() => setShowFlows(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <div className="space-y-2">
                  {flowsCategories.map((category, index) => (
                    <button
                      key={index}
                      className="w-full flex items-start justify-between p-3 bg-[#161616] hover:bg-[#262626] rounded-lg cursor-pointer transition-all duration-200 group"
                    >
                      <div className="flex items-center space-x-3">
                        <category.icon className="w-5 h-5 text-gray-300" />
                        <div className="flex flex-col">
                          <span className="text-sm text-gray-200 transform transition-transform duration-200 group-hover:-translate-y-0.5">
                            {category.label}
                          </span>
                          <span className="text-xs text-gray-400">
                            {category.count} Flows
                          </span>
                        </div>
                      </div>
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-700">
                <div className="flex items-center space-x-2 text-xs text-gray-400 hover:text-gray-300 cursor-pointer transition-colors p-2 rounded hover:bg-gray-800">
                  <HelpCircle className="w-3 h-3" />
                  <span>Learn about Flows</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Styles Overlay */}
      {showStyles && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-30" onClick={() => setShowStyles(false)} />
          <div className="fixed mt-[220px] ml-4 left-20 rounded-2xl top-0 w-[440px] h-[435px] bg-[#0D0D0D] border border-gray-700 z-40 shadow-2xl">
            <div className="p-4 h-full bg-[#0D0D0D] rounded-2xl flex flex-col">
              <div className="flex items-center rounded-lg justify-between mb-4">
                <div className="flex items-center space-x-2 bg-[#161616] border border-[#2A2A2A] rounded-lg px-3 py-2 flex-1 mr-4">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input 
                    type="text" 
                    placeholder="Search Styles..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-[#161616] text-gray-300 placeholder-gray-500 outline-none flex-1 text-sm"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 text-gray-400 hover:text-white transition-colors"
                  onClick={() => setShowStyles(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex items-center bg-[#0D0D0D] justify-between mb-4">
                <div className="flex space-x-6">
                  <button 
                    className={`text-sm pb-2 border-b-2 transition-colors uppercase ${
                      stylesTab === 'all' 
                        ? 'text-white border-white' 
                        : 'text-gray-400 border-transparent hover:text-gray-300'
                    }`}
                    onClick={() => setStylesTab('all')}
                  >
                    All
                  </button>
                  <button 
                    className={`text-sm pb-2 border-b-2 transition-colors uppercase ${
                      stylesTab === 'mystyles' 
                        ? 'text-white border-white' 
                        : 'text-gray-400 border-transparent hover:text-gray-300'
                    }`}
                    onClick={() => setStylesTab('mystyles')}
                  >
                    My Styles
                  </button>
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
                    title="Upload Style"
                  >
                    <Upload className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    className="text-xs bg-transparent border-gray-600 text-gray-400 hover:text-white hover:border-gray-500 flex items-center space-x-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Style</span>
                  </Button>
                </div>
              </div>
              <div className="flex-1 bg-[#0D0D0D] overflow-y-auto">
                <div className="grid grid-cols-3 gap-4">
                  {filteredStyles.map((style, index) => (
                    <div
                      key={index}
                      className="relative rounded-lg overflow-hidden cursor-pointer hover:opacity-90 aspect-square group transition-all duration-200"
                    >
                      <div className="w-full h-full bg-[#2A2A2A] flex items-center justify-center">
                        <span className="text-white text-xs">{style.name}</span>
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/70 to-transparent p-2">
                        <span className="text-white text-xs truncate block font-medium">{style.name}</span>
                      </div>
                    </div>
                  ))}
                  {filteredStyles.length === 0 && (
                    <div className="col-span-3 text-center text-gray-400 py-8">
                      <p>No styles match your search</p>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-700">
                <div className="flex items-center space-x-2 text-xs text-gray-400 hover:text-gray-300 cursor-pointer transition-colors p-2 rounded hover:bg-[#262626]">
                  <HelpCircle className="w-3 h-3" />
                  <span>Learn about Styles</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Image History Overlay */}
      {showImageHistory && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-30" onClick={() => setShowImageHistory(false)} />
          <div className="fixed mt-64 ml-4 left-20 rounded-2xl top-0 w-[410px] h-[400px] bg-[#0D0D0D] border border-gray-700 z-40 shadow-2xl">
            <div className="p-4 h-full flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2 bg-[#2A2A2A] rounded-lg px-3 py-2 flex-1 mr-4">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input 
                    type="text" 
                    placeholder="Search Image History..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent text-gray-300 placeholder-gray-500 outline-none flex-1 text-sm"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 text-gray-400 hover:text-white transition-colors"
                  onClick={() => setShowImageHistory(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <div className="grid grid-cols-3 gap-4">
                  {filteredImageHistory.map((image) => (
                    <div 
                      key={image.id}
                      className="relative rounded-lg overflow-hidden bg-[#2A2A2A] cursor-pointer hover:opacity-90 aspect-square group transition-all duration-200 hover:scale-105"
                      onClick={(e) => handleImageClick(image, e)}
                    >
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="text-white text-xs">{image.name}</span>
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/70 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-white text-xs truncate block font-medium">{image.name}</span>
                        <span className="text-gray-300 text-xs">{formatFileSize(image.size)}</span>
                      </div>
                    </div>
                  ))}
                  {filteredImageHistory.length === 0 && imageHistory.length > 0 && (
                    <div className="col-span-3 text-center text-gray-400 py-8">
                      <ImageIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No images match your search</p>
                    </div>
                  )}
                  {imageHistory.length === 0 && (
                    <div className="col-span-3 text-center text-gray-400 py-8">
                      <ImageIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No image history available</p>
                      <p className="text-xs mt-2">Generate or view images to see them here</p>
                    </div>
                  )}
                </div>
              </div>
              {imageHistory.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <p className="text-xs text-gray-400">
                    {imageHistory.length} image{imageHistory.length !== 1 ? 's' : ''} in history
                    {searchQuery && ` • ${filteredImageHistory.length} matching "${searchQuery}"`}
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  )
}