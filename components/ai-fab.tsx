"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { VisuallyHidden } from "@radix-ui/react-visually-hidden"

type ChatMessage = { id: string; role: "user" | "assistant"; text: string }

export default function AIFab() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [thinking, setThinking] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([
        {
          id: "m1",
          role: "assistant",
          text: "Hello! I’m Lookover Assistant. I’m here to help you—what would you like to do today?",
        },
      ])
    }
  }, [open, messages.length])

  // Auto-scroll to bottom whenever messages/thinking change
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages, thinking, open])

  const send = async () => {
    const trimmed = input.trim()
    if (!trimmed) return
    const newUser: ChatMessage = { id: `u-${Date.now()}`, role: "user", text: trimmed }
    setMessages((prev) => [...prev, newUser])
    setInput("")
    try {
      setThinking(true)
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            ...messages.map(m => ({ role: m.role, content: m.text })),
            { role: 'user', content: trimmed },
          ],
          system: 'You are Lookover Assistant. Be warm, clear, supportive, and concise unless asked for depth.',
        })
      })
      const data = await res.json()
      const text = data?.message || 'Sorry, I could not respond right now.'
      const reply: ChatMessage = { id: `a-${Date.now()}`, role: 'assistant', text }
      setMessages((prev) => [...prev, reply])
    } catch (e) {
      const reply: ChatMessage = { id: `a-${Date.now()}`, role: 'assistant', text: 'There was a connection issue. Please try again.' }
      setMessages((prev) => [...prev, reply])
    } finally {
      setThinking(false)
    }
  }

  return (
    <>
      <button
        aria-label="Open FloraFluna AI"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-[#0D0D0D] border border-[#1e1e1e] shadow-2xl hover:shadow-[0_0_24px_rgba(124,58,237,0.35)] hover:scale-105 transition-all flex items-center justify-center"
      >
        <Image src="/images/logo.png" alt="Lookover" width={28} height={28} className="w-7 h-7" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-transparent border-none shadow-none p-0 translate-x-0 translate-y-0 left-auto top-auto right-6 bottom-24 fixed w-[380px]">
          <VisuallyHidden>
            <DialogTitle>Lookover Assistant</DialogTitle>
          </VisuallyHidden>
          <div className="rounded-xl overflow-hidden border border-[#1e1e1e] bg-[#0D0D0D] text-white">
            <div className="px-4 py-3 border-b border-[#1e1e1e] flex items-center space-x-3">
              <Image src="/images/logo.png" alt="Lookover" width={24} height={24} className="w-6 h-6" />
              <div className="text-sm font-medium">Lookover Assistant</div>
              <div className="ml-auto text-xs text-gray-400">{thinking ? 'Thinking…' : 'Online'}</div>
            </div>
            <div className="flex flex-col h-[420px]">
              <div ref={listRef} className="flex-1 p-4 overflow-y-auto space-y-3 no-scrollbar">
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[78%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                        m.role === "user"
                          ? "bg-white/10 text-white rounded-br-sm"
                          : "bg-black/40 border border-[#1e1e1e] text-gray-200 rounded-bl-sm"
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
                {thinking && (
                  <div className="flex justify-start">
                    <div className="px-3 py-2 rounded-2xl bg-black/40 border border-[#1e1e1e] text-gray-300 text-sm">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '120ms' }} />
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '240ms' }} />
                      </span>
                    </div>
                  </div>
                )}
              </div>
              <form
                className="border-t border-[#1e1e1e] px-3 py-2 flex items-center space-x-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  send()
                }}
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Lookover..."
                  className="flex-1 bg-[#111111] border border-[#1e1e1e] rounded-lg px-3 py-2 text-sm outline-none focus:border-gray-500"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-[#1e1e1e] text-white text-sm"
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}


