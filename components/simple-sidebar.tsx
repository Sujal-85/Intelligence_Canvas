"use client"

import React, { useEffect, useRef, useState } from "react"
import { Plus, Type, ImagePlus, Video as VideoIcon, AudioLines, HelpCircle, User as UserIcon, Images, Upload, X, HardDrive } from "lucide-react"
import { getCurrentUser, User } from "@/lib/auth"

interface SidebarProps {
  onAddNode: (nodeType: string, content?: string) => void
}

type MediaItem = {
  id: string
  name: string
  dataUrl: string
  size?: number
  lastModified?: number | string
}

export function SimpleSidebar({ onAddNode }: SidebarProps) {
  const [user, setUser] = useState<User | null>(null)
  const [showLibrary, setShowLibrary] = useState(false)
  const [activeTab, setActiveTab] = useState<"images" | "videos" | "audio">("images")
  const [images, setImages] = useState<MediaItem[]>([])
  const [videos, setVideos] = useState<MediaItem[]>([])
  const [audios, setAudios] = useState<MediaItem[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const u = getCurrentUser()
    if (u) setUser(u)
    // Listen for user updates (e.g., after Google OAuth completes)
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as User | undefined
      if (detail) {
        setUser(detail)
      } else {
        const refreshed = getCurrentUser()
        if (refreshed) setUser(refreshed)
      }
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('userUpdated', handler as EventListener)
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('userUpdated', handler as EventListener)
      }
    }
  }, [])

  // Load media from API (MongoDB/Cloudinary) for the current user
  useEffect(() => {
    const loadMedia = async () => {
      const u = getCurrentUser()
      if (!u?.id) return
      setIsLoading(true)
      setErrorMsg(null)
      try {
        const [imgRes, vidRes, audRes] = await Promise.all([
          fetch(`/api/media?owner=${encodeURIComponent(u.id)}&type=image`),
          fetch(`/api/media?owner=${encodeURIComponent(u.id)}&type=video`),
          fetch(`/api/media?owner=${encodeURIComponent(u.id)}&type=audio`),
        ])
        if (!imgRes.ok || !vidRes.ok || !audRes.ok) {
          const parts: string[] = []
          if (!imgRes.ok) parts.push(`images ${imgRes.status}`)
          if (!vidRes.ok) parts.push(`videos ${vidRes.status}`)
          if (!audRes.ok) parts.push(`audio ${audRes.status}`)
          throw new Error(`Failed to fetch media (${parts.join(', ')})`)
        }
        const imgJson = await imgRes.json()
        const vidJson = await vidRes.json()
        const audJson = await audRes.json()
        const mapItems = (arr: any[]): MediaItem[] =>
          Array.isArray(arr)
            ? arr.map((a: any) => ({
                id: a._id || a.id,
                name: a.name,
                dataUrl: a.dataUrl || a.url,
                size: a.size,
                lastModified: a.lastModified,
              }))
            : []
        setImages(mapItems(imgJson?.data))
        setVideos(mapItems(vidJson?.data))
        setAudios(mapItems(audJson?.data))
        setErrorMsg(null)
      } catch (e: any) {
        console.error('Failed to load media', e)
        setErrorMsg(e?.message || 'Failed to load media')
      } finally {
        setIsLoading(false)
      }
    }
    loadMedia()
  }, [])

  const handleUploadClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const isImage = file.type.startsWith("image/")
    const isVideo = file.type.startsWith("video/")
    const isAudio = file.type.startsWith("audio/")
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      // Upload to DB via API
      const u = getCurrentUser()
      if (!u?.id) return
      const payload = {
        owner: u.id,
        type: isImage ? 'image' : isVideo ? 'video' : isAudio ? 'audio' : 'unknown',
        name: file.name,
        dataUrl,
        size: file.size,
        lastModified: file.lastModified,
      }
      fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then(async (res) => {
          if (!res.ok) {
            const t = await res.text().catch(() => '')
            throw new Error(t || 'Failed to upload media')
          }
          return res.json()
        })
        .then((json) => {
          const a = json?.data
          const newItem: MediaItem = {
            id: a?._id || a?.id,
            name: a?.name,
            dataUrl: a?.dataUrl || a?.url,
            size: a?.size,
            lastModified: a?.lastModified,
          }
          if (payload.type === 'image') {
            setImages(prev => [newItem, ...prev])
            setActiveTab('images')
          } else if (payload.type === 'video') {
            setVideos(prev => [newItem, ...prev])
            setActiveTab('videos')
          } else if (payload.type === 'audio') {
            setAudios(prev => [newItem, ...prev])
            setActiveTab('audio')
          }
        })
        .catch((err) => {
          console.error('Upload failed', err)
          setErrorMsg(err?.message || 'Upload failed')
        })
        .finally(() => {
          if (fileInputRef.current) fileInputRef.current.value = ""
        })
    }
    reader.readAsDataURL(file)
  }

  const handleMediaClick = (item: MediaItem, type: "images" | "videos" | "audio") => {
    if (type === "images") {
      onAddNode("image", item.dataUrl)
    } else if (type === 'videos') {
      onAddNode("video", item.dataUrl)
    } else {
      onAddNode("audio", item.dataUrl)
    }
    setShowLibrary(false)
  }

  return (
    <div className="fixed left-4 top-1/2 -translate-y-1/2 z-50">
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-black/40 backdrop-blur-md p-3 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
        {/* Primary Add button */}
        <button
          onClick={() => onAddNode("text")}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black hover:bg-white/90 transition-colors shadow-lg"
          title="Add Text"
        >
          <Plus size={22} />
        </button>

        {/* Tool icons */}
        <div className="h-px w-10 bg-white/10 my-1" />
        <button
          onClick={() => onAddNode("text")}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          title="Text"
        >
          <Type size={18} />
        </button>
        <button
          onClick={() => onAddNode("image")}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          title="Image"
        >
          <ImagePlus size={18} />
        </button>
        <button
          onClick={() => onAddNode("video")}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          title="Video"
        >
          <VideoIcon size={18} />
        </button>
        <button
          onClick={() => onAddNode("audio")}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          title="Audio"
        >
          <AudioLines size={18} />
        </button>
        <button
          onClick={() => setShowLibrary(true)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          title="Storage"
        >
          <HardDrive size={18} />
        </button>

        <div className="h-px w-10 bg-white/10 my-1" />
        <button
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          title="Help"
        >
          <HelpCircle size={18} />
        </button>

        {/* Avatar at bottom */}
        <div className="mt-2 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white/80 overflow-hidden">
          {user?.photo ? (
            <img
              src={user.photo}
              alt={user.name}
              className="h-full w-full object-cover rounded-full"
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/placeholder-user.jpg"
              }}
            />
          ) : (
            <UserIcon size={18} />
          )}
        </div>
        {/* Hidden file input for uploads */}
        <input
          ref={fileInputRef}
          type="file"
          accept={activeTab === "images" ? "image/*" : activeTab === 'videos' ? "video/*" : "audio/*"}
          className="hidden"
          onChange={handleFileSelected}
        />
      </div>

      {/* Media Library Overlay */}
      {showLibrary && (
        <div className="fixed left-20 top-1/2 -translate-y-1/2 z-50 w-[390px] max-h-[520px] bg-[#0D0D0D] border border-gray-700 rounded-2xl shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
            <div className="flex items-center space-x-2">
              <button
                className={`text-sm px-3 py-1 rounded-lg ${activeTab === 'images' ? 'bg-white text-black' : 'text-gray-300 hover:text-white hover:bg-white/5'}`}
                onClick={() => setActiveTab('images')}
              >
                Images
              </button>
              <button
                className={`text-sm px-3 py-1 rounded-lg ${activeTab === 'videos' ? 'bg-white text-black' : 'text-gray-300 hover:text-white hover:bg-white/5'}`}
                onClick={() => setActiveTab('videos')}
              >
                Videos
              </button>
              <button
                className={`text-sm px-3 py-1 rounded-lg ${activeTab === 'audio' ? 'bg-white text-black' : 'text-gray-300 hover:text-white hover:bg-white/5'}`}
                onClick={() => setActiveTab('audio')}
              >
                Audio
              </button>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleUploadClick}
                className="flex items-center space-x-1 text-sm px-3 py-1 rounded-lg bg-white/10 text-white hover:bg-white/20"
                title="Upload"
              >
                <Upload size={14} />
                <span>Upload</span>
              </button>
              <button
                onClick={() => setShowLibrary(false)}
                className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/5"
                title="Close"
              >
                <X size={16} />
              </button>
            </div>
          </div>
          <div className="p-3 overflow-y-auto max-h-[460px]">
            {activeTab === 'images' ? (
              images.length > 0 ? (
                <div className="grid grid-cols-3 gap-3">
                  {images.map(item => (
                    <button
                      key={item.id}
                      className="group relative rounded-lg overflow-hidden border border-white/10 hover:border-white/20 hover:scale-[1.02] transition-all"
                      onClick={() => handleMediaClick(item, 'images')}
                      title={item.name}
                    >
                      <img src={item.dataUrl} alt={item.name} className="w-full h-24 object-contain object-center bg-black" />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center text-gray-400 py-16">
                  <Images className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="mb-2">No images yet</p>
                  <button onClick={handleUploadClick} className="text-sm px-3 py-1 rounded-lg bg-white text-black hover:opacity-90">
                    Upload Images
                  </button>
                </div>
              )
            ) : activeTab === 'videos' ? (
              videos.length > 0 ? (
                <div className="grid grid-cols-3 gap-3">
                  {videos.map(item => (
                    <button
                      key={item.id}
                      className="group relative rounded-lg overflow-hidden border border-white/10 hover:border-white/20 hover:scale-[1.02] transition-all"
                      onClick={() => handleMediaClick(item, 'videos')}
                      title={item.name}
                    >
                      <video src={item.dataUrl} className="w-full h-24 object-contain object-center bg-black" muted />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center text-gray-400 py-16">
                  <VideoIcon className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="mb-2">No videos yet</p>
                  <button onClick={handleUploadClick} className="text-sm px-3 py-1 rounded-lg bg-white text-black hover:opacity-90">
                    Upload Videos
                  </button>
                </div>
              )
            ) : (
              audios.length > 0 ? (
                <div className="grid grid-cols-3 gap-3">
                  {audios.map(item => (
                    <button
                      key={item.id}
                      className="group relative rounded-lg overflow-hidden border border-white/10 hover:border-white/20 hover:scale-[1.02] transition-all"
                      onClick={() => handleMediaClick(item, 'audio')}
                      title={item.name}
                    >
                      <div className="w-full h-24 bg-black flex items-center justify-center">
                        <AudioLines className="w-6 h-6 text-white/80" />
                      </div>
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center text-gray-400 py-16">
                  <AudioLines className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="mb-2">No audio yet</p>
                  <button onClick={handleUploadClick} className="text-sm px-3 py-1 rounded-lg bg-white text-black hover:opacity-90">
                    Upload Audio
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default SimpleSidebar
