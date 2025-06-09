import { useState, useRef, useEffect } from "react";
import { Handle, Position, type NodeProps, useReactFlow } from "reactflow";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const iconMap = {
  text: Type,
  image: ImageIcon,
  video: Video,
  process: Play,
  decision: GitBranch,
  output: FileOutput,
};

export function CustomNode({ data, type, id, position }: NodeProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isControlsHovered, setIsControlsHovered] = useState(false);
  const [isLeftHandleHovered, setIsLeftHandleHovered] = useState(false);
  const [isRightHandleHovered, setIsRightHandleHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editLabel, setEditLabel] = useState(data.label);
  const [editDescription, setEditDescription] = useState(data.description || "");
  const [examplePrompt, setExamplePrompt] = useState(data.prompt || "A descriptive piece about a secret garden party");
  const [submittedPrompt, setSubmittedPrompt] = useState<string | null>(data.prompt || null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0 });
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const nodeRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { setNodes, getNodes, setEdges, getEdges } = useReactFlow();

  const Icon = iconMap[type as keyof typeof iconMap] || Type;

  const showControls = isHovered || isControlsHovered || isLeftHandleHovered || isRightHandleHovered;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditing && (e.key === "Backspace" || e.key === "Delete")) {
        const activeElement = document.activeElement;
        if (
          activeElement instanceof HTMLInputElement ||
          activeElement instanceof HTMLTextAreaElement
        ) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      document.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [isEditing]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    if (!isControlsHovered && !isLeftHandleHovered && !isRightHandleHovered) {
      hoverTimeoutRef.current = setTimeout(() => {
        setIsHovered(false);
      }, 100);
    }
  };

  const handleContextMenu = (event: React.MouseEvent) => {
    if (type === "image" || type === "text") {
      event.preventDefault();
      const rect = nodeRef.current?.getBoundingClientRect();
      if (rect) {
        setDropdownPosition({
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        });
      }
      setShowDropdown(true);
    }
  };

  const handleCopy = () => {
    const nodes = getNodes();
    const currentNode = nodes.find((node) => node.id === id);
    if (currentNode) {
      const newNode = {
        ...currentNode,
        id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        position: {
          x: currentNode.position.x + 50,
          y: currentNode.position.y + 50,
        },
      };
      setNodes([...nodes, newNode]);
    }
    setShowDropdown(false);
  };

  const handleDownload = () => {
    const nodeData = JSON.stringify({ id, type, data, position }, null, 2);
    const blob = new Blob([nodeData], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `node-${id}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setShowDropdown(false);
  };

  const handleEdit = () => {
    setIsEditing(true);
    setShowDropdown(false);
  };

  const handleSaveEdit = () => {
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === id
          ? { ...node, data: { ...node.data, label: editLabel, description: editDescription } }
          : node
      )
    );
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditLabel(data.label);
    setEditDescription(data.description || "");
    setIsEditing(false);
  };

  const handleDelete = () => {
    setNodes((nodes) => nodes.filter((node) => node.id !== id));
    setShowDropdown(false);
  };

  const handleLink = () => {
    alert("Link functionality not implemented yet.");
    setShowDropdown(false);
  };

  const handleMore = () => {
    alert("More options not implemented yet.");
    setShowDropdown(false);
  };

  const handleWriteText = () => {
    const nodes = getNodes();
    const newNodeId = `node-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    
    const safePosition = position || { x: 0, y: 0 };
    
    const newNode = {
      id: newNodeId,
      type: "text",
      position: {
        x: safePosition.x + 350,
        y: safePosition.y,
      },
      data: {
        label: "Text Block",
        description: "",
        prompt: "",
      },
    };

    setNodes([...nodes, newNode]);

    const edges = getEdges();
    const newEdge = {
      id: `edge-${id}-${newNodeId}`,
      source: id,
      sourceHandle: "right",
      target: newNodeId,
      targetHandle: "left",
      type: "default",
    };
    setEdges([...edges, newEdge]);
  };

  const handleSubmitPrompt = () => {
    if (examplePrompt.trim()) {
      setSubmittedPrompt(examplePrompt);
      setNodes((nodes) =>
        nodes.map((node) =>
          node.id === id
            ? { ...node, data: { ...node.data, prompt: examplePrompt } }
            : node
        )
      );
    }
  };

  const handleResetPrompt = () => {
    setSubmittedPrompt(null);
    setExamplePrompt("A descriptive piece about a secret garden party");
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === id
          ? { ...node, data: { ...node.data, prompt: "" } }
          : node
      )
    );
  };

  const handleCreateStyle = () => {
    alert("Create a Style functionality not implemented yet.");
    setShowDropdown(false);
  };

  const handlePaste = () => {
    alert("Paste functionality not implemented yet.");
    setShowDropdown(false);
  };

  const handleDuplicate = () => {
    handleCopy(); // Duplicate uses the same logic as Copy
  };

  const handleRename = () => {
    handleEdit(); // Rename uses the same logic as Edit
  };

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(JSON.stringify({ id, type, data, position }));
    setShowDropdown(false);
  };

  const handleSetAsThumbnail = () => {
    alert("Set as Thumbnail functionality not implemented yet.");
    setShowDropdown(false);
  };

  if (type === "image") {
    return (
      <div
        className="relative cursor-pointer"
        style={{
          padding: "16px 40px",
          margin: "-16px -40px",
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={handleMouseLeave}
        onContextMenu={handleContextMenu}
        ref={nodeRef}
      >
        {showControls && !isEditing && (
          <div
            className="absolute -top-16 left-0 right-0 z-10"
            onMouseEnter={() => setIsControlsHovered(true)}
            onMouseLeave={() => setIsControlsHovered(false)}
          >
            <div className="bg-[#161616] border border-gray-600 rounded-lg px-3 py-2 shadow-lg">
              <div className="flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleLink}
                >
                  <Link className="w-3 h-3" />
                </Button>
                <span className="text-xs text-gray-400">1.1</span>
                <span className="text-xs text-gray-300">Flux Dev</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleDownload}
                >
                  <Download className="w-3 h-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleCopy}
                >
                  <Copy className="w-3 h-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleEdit}
                >
                  <Edit3 className="w-3 h-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleDelete}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleMore}
                >
                  <MoreHorizontal className="w-3 h-3" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {isEditing && (
          <div className="absolute -top-12 left-0 right-0 z-10 bg-[#161616] rounded-lg px-3 py-2 shadow-lg">
            <div className="space-y-2">
              <Input
                ref={inputRef}
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                placeholder="Node Label"
                className="text-gray-300"
              />
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Node Description"
                className="text-gray-300"
              />
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-400 hover:text-white"
                  onClick={handleSaveEdit}
                >
                  Save
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-400 hover:text-white"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {showDropdown && (
          <div
            ref={dropdownRef}
            className="absolute z-20 bg-[#161616] rounded-lg shadow-lg border border-gray-700"
            style={{
              top: dropdownPosition.y,
              left: dropdownPosition.x,
              minWidth: "200px",
            }}
          >
            <div className="py-1">
              <button
                onClick={handleCreateStyle}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Create a Style
              </button>
              <button
                onClick={handleCopy}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Copy <span className="text-xs text-gray-500">⌘C</span>
              </button>
              <button
                onClick={handlePaste}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Paste <span className="text-xs text-gray-500">⌘V</span>
              </button>
              <button
                onClick={handleDuplicate}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Duplicate <span className="text-xs text-gray-500">⌘D</span>
              </button>
              <button
                onClick={handleDownload}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Download <span className="text-xs text-gray-500">⌘↓</span>
              </button>
              <button
                onClick={handleRename}
                className = "w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Rename <span className="text-xs text-gray-500">⌘E</span>
              </button>
              <button
                onClick={handleDelete}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Delete <span className="text-xs text-gray-500">⌫, del</span>
              </button>
              <button
                onClick={handleCopyToClipboard}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Copy to clipboard
              </button>
              <button
                onClick={handleSetAsThumbnail}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Set as Thumbnail
              </button>
            </div>
          </div>
        )}

        <div className="relative">
          <div className="absolute -top-2 left-8 transform -translate-x-1/2 -translate-y-full text-gray-400 text-[16px] uppercase">
            IMAGE
          </div>
          <div
            className="relative rounded-3xl shadow-lg"
            style={{
              width: "300px",
              height: "350px",
              background: data.content ? "none" : "#f5c518",
              backgroundImage: data.content ? `url(${data.content})` : "none",
              backgroundSize: "cover",
              backgroundPosition: "center",
              borderRadius: "12px",
              border: "none",
            }}
          >
            <div
              className="absolute bottom-2 right-2 bg-black bg-opacity-50 rounded-full p-1"
              style={{
                width: "24px",
                height: "24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Plus className="w-4 h-4 text-white" />
            </div>

            <Handle
              type="target"
              position={Position.Left}
              id="left"
              className="w-6 h-6 bg-gray-700 border-2 border-gray-500 rounded-full flex items-center justify-center hover:bg-gray-600 hover:border-gray-400 transition-all duration-200 cursor-crosshair shadow-lg opacity-0 hover:opacity-100"
              style={{
                background: "black",
                border: "2px solid white",
                borderRadius: "50%",
                width: "24px",
                height: "24px",
                left: "-2px",
                top: "50%",
                transform: "translateY(-50%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "crosshair",
                transition: "opacity 0.2s ease",
                opacity: showControls ? 1 : 0,
              }}
              onMouseDown={(e) => e.stopPropagation()}
              onMouseEnter={() => setIsLeftHandleHovered(true)}
              onMouseLeave={() => setIsLeftHandleHovered(false)}
            >
              <Plus className="w-3 h-3 text-white pointer-events-none" />
            </Handle>

            <Handle
              type="source"
              position={Position.Right}
              id="right"
              className="w-6 h-6 bg-gray-700 border-2 border-gray-500 rounded-full flex items-center justify-center hover:bg-gray-600 hover:border-gray-400 transition-all duration-200 cursor-crosshair shadow-lg opacity-0 hover:opacity-100"
              style={{
                background: "black",
                border: "2px solid white",
                borderRadius: "50%",
                width: "24px",
                height: "24px",
                right: "-2px",
                top: "50%",
                transform: "translateY(-50%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "crosshair",
                transition: "opacity 0.2s ease",
                opacity: showControls ? 1 : 0,
              }}
              onMouseDown={(e) => e.stopPropagation()}
              onMouseEnter={() => setIsRightHandleHovered(true)}
              onMouseLeave={() => setIsRightHandleHovered(false)}
            >
              <Plus className="w-3 h-3 text-white pointer-events-none" />
            </Handle>
          </div>
        </div>
      </div>
    );
  }

  if (type === "text") {
    return (
      <div
        className="relative cursor-pointer"
        style={{
          padding: "16px 40px",
          margin: "-16px -40px",
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={handleMouseLeave}
        onContextMenu={handleContextMenu}
        ref={nodeRef}
      >
        {showControls && !isEditing && (
          <div
            className="absolute -top-16 left-0 right-0 z-10"
            onMouseEnter={() => setIsControlsHovered(true)}
            onMouseLeave={() => setIsControlsHovered(false)}
          >
            <div className="bg-[#161616] border border-gray-600 rounded-lg px-3 py-2 shadow-lg">
              <div className="flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleLink}
                >
                  <Link className="w-3 h-3" />
                </Button>
                <span className="text-xs text-gray-400">1.1</span>
                <span className="text-xs text-gray-300">Flux Dev</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleDownload}
                >
                  <Download className="w-3 h-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleCopy}
                >
                  <Copy className="w-3 h-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleEdit}
                >
                  <Edit3 className="w-3 h-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleDelete}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleMore}
                >
                  <MoreHorizontal className="w-3 h-3" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {isEditing && (
          <div className="absolute -top-12 left-0 right-0 z-10 bg-[#161616] border border-gray-600 rounded-lg px-3 py-2 shadow-lg">
            <div className="space-y-2">
              <Input
                ref={inputRef}
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                placeholder="Node Label"
                className="text-gray-300"
              />
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Node Description"
                className="text-gray-300"
              />
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-400 hover:text-white"
                  onClick={handleSaveEdit}
                >
                  Save
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-400 hover:text-white"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {showDropdown && (
          <div
            ref={dropdownRef}
            className="absolute z-20 bg-[#161616] rounded-lg shadow-lg border border-gray-700"
            style={{
              top: dropdownPosition.y,
              left: dropdownPosition.x,
              minWidth: "200px",
            }}
          >
            <div className="py-1">
              <button
                onClick={handleCreateStyle}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Create a Style
              </button>
              <button
                onClick={handleCopy}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Copy <span className="text-xs text-gray-500">⌘C</span>
              </button>
              <button
                onClick={handlePaste}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Paste <span className="text-xs text-gray-500">⌘V</span>
              </button>
              <button
                onClick={handleDuplicate}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Duplicate <span className="text-xs text-gray-500">⌘D</span>
              </button>
              <button
                onClick={handleDownload}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Download <span className="text-xs text-gray-500">⌘↓</span>
              </button>
              <button
                onClick={handleRename}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Rename <span className="text-xs text-gray-500">⌘E</span>
              </button>
              <button
                onClick={handleDelete}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Delete <span className="text-xs text-gray-500">⌫, del</span>
              </button>
              <button
                onClick={handleCopyToClipboard}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Copy to clipboard
              </button>
              <button
                onClick={handleSetAsThumbnail}
                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#262626] hover:rounded-xl hover:text-white flex justify-between items-center"
              >
                Set as Thumbnail
              </button>
            </div>
          </div>
        )}

        <div className="relative">
          <div className="absolute -top-2 left-8 transform -translate-x-1/2 -translate-y-full text-gray-400 text-[16px] uppercase">
            TEXT
          </div>
          <div
            className="relative bg-[#161616] rounded-3xl shadow-lg border border-gray-600"
            style={{
              width: "300px",
              height: "350px",
              padding: "24px",
            }}
          >
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-5 h-5 bg-[#262626] rounded-full flex items-center justify-center">
                <span className="text-[10px] text-gray-300">i</span>
              </div>
              <span className="text-gray-400 text-[10px] hover:text-white">Learn about Text Blocks</span>
            </div>

            <div className="mb-6">
              <h3 className="text-gray-400 text-[10px] mb-4">Try to...</h3>
              
              {submittedPrompt ? (
                <div className="text-gray-300 text-[10px] p-2 bg-[#262626] rounded-lg cursor-pointer" onClick={handleResetPrompt}>
                  {submittedPrompt}
                </div>
              ) : (
                <div className="space-y-3">
                  <button
                    onClick={handleWriteText}
                    className="flex items-center space-x-2 text-left text-gray-300 hover:text-white transition-colors w-full"
                  >
                    <Type className="w-4 h-4" />
                    <span className="text-[10px]">Write or paste text</span>
                  </button>
                  
                  <button className="flex items-center space-x-2 text-left text-gray-300 hover:text-white transition-colors w-full">
                    <GitBranch className="w-4 h-4" />
                    <span className="text-[10px]">Combine ideas</span>
                  </button>
                  
                  <button className="flex items-center space-x-2 text-left text-gray-300 hover:text-white transition-colors w-full">
                    <FileOutput className="w-4 h-4" />
                    <span className="text-[10px]">Elaborate</span>
                  </button>
                  
                  <button className="flex items-center space-x-2 text-left text-gray-300 hover:text-white transition-colors w-full">
                    <Type className="w-4 h-4" />
                    <span className="text-[10px]">Ask a question about an image</span>
                  </button>
                  
                  <button className="flex items-center space-x-2 text-left text-gray-300 hover:text-white transition-colors w-full">
                    <Video className="w-4 h-4" />
                    <span className="text-[10px]">Turn text into a video</span>
                  </button>
                </div>
              )}
            </div>

            <div className="absolute bottom-4 left-4 right-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] text-gray-400">Try</span>
                  <Input
                    onChange={(e) => setExamplePrompt(e.target.value)}
                    placeholder="A descriptive piece about a secret garden party."
                    className="bg-[#161616] border-none text-white text-[10px] h-8"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] flex-col text-gray-400">1×</span>
                  <button
                    onClick={handleSubmitPrompt}
                    className="w-8 h-8 bg-[#262626] rounded-full flex items-center justify-center hover:bg-[#161616] transition-colors"
                  >
                    <span className="text-white text-[10px]">↑</span>
                  </button>
                </div>
              </div>
            </div>

            <Handle
              type="target"
              position={Position.Left}
              id="left"
              className="w-6 h-6 bg-gray-700 border-2 border-gray-500 rounded-full flex items-center justify-center hover:bg-gray-600 hover:border-gray-400 transition-all duration-200 cursor-crosshair shadow-lg opacity-0 hover:opacity-100"
              style={{
                background: "black",
                border: "2px solid white",
                borderRadius: "50%",
                width: "24px",
                height: "24px",
                left: "-2px",
                top: "50%",
                transform: "translateY(-50%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "crosshair",
                transition: "opacity 0.2s ease",
                opacity: showControls ? 1 : 0,
              }}
              onMouseDown={(e) => e.stopPropagation()}
              onMouseEnter={() => setIsLeftHandleHovered(true)}
              onMouseLeave={() => setIsLeftHandleHovered(false)}
            >
              <Plus className="w-3 h-3 text-white pointer-events-none" />
            </Handle>

            <Handle
              type="source"
              position={Position.Right}
              id="right"
              className="w-6 h-6 bg-gray-700 border-2 border-gray-500 rounded-full flex items-center justify-center hover:bg-gray-600 hover:border-gray-400 transition-all duration-200 cursor-crosshair shadow-lg opacity-0 hover:opacity-100"
              style={{
                background: "black",
                border: "2px solid white",
                borderRadius: "50%",
                width: "24px",
                height: "24px",
                right: "-2px",
                top: "50%",
                transform: "translateY(-50%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "crosshair",
                transition: "opacity 0.2s ease",
                opacity: showControls ? 1 : 0,
              }}
              onMouseDown={(e) => e.stopPropagation()}
              onMouseEnter={() => setIsRightHandleHovered(true)}
              onMouseLeave={() => setIsRightHandleHovered(false)}
            >
              <Plus className="w-3 h-3 text-white pointer-events-none" />
            </Handle>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative cursor-pointer"
      style={{
        padding: "16px 40px",
        margin: "-50px -40px",
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      ref={nodeRef}
    >
      {showControls && !isEditing && (
        <div
          className="absolute -top-12 left-0 right-0 z-10"
          onMouseEnter={() => setIsControlsHovered(true)}
          onMouseLeave={() => setIsControlsHovered(false)}
        >
          <div className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 shadow-lg">
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                onClick={handleLink}
              >
                <Link className="w-3 h-3" />
              </Button>
              <span className="text-xs text-gray-400">1.1</span>
              <span className="text-xs text-gray-300">Flux Dev</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                onClick={handleDownload}
              >
                <Download className="w-3 h-3" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                onClick={handleCopy}
              >
                <Copy className="w-3 h-3" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                onClick={handleEdit}
              >
                <Edit3 className="w-3 h-3" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                onClick={handleDelete}
              >
                <Trash2 className="w-3 h-3" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                onClick={handleMore}
              >
                <MoreHorizontal className="w-3 h-3" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {isEditing && (
        <div className="absolute -top-12 left-0 right-0 z-10 bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 shadow-lg">
          <div className="space-y-2">
            <Input
              ref={inputRef}
              value={editLabel}
              onChange={(e) => setEditLabel(e.target.value)}
              placeholder="Node Label"
              className="text-gray-300"
            />
            <Textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              placeholder="Node Description"
              className="text-gray-300"
            />
            <div className="flex space-x-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white"
                onClick={handleSaveEdit}
              >
                Save
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white"
                onClick={handleCancelEdit}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-gray-700 border border-gray-600 rounded-lg p-4 min-w-[200px] max-w-[300px] shadow-lg relative hover:border-gray-500 transition-colors">
        <Handle
          type="target"
          position={Position.Left}
          id="left"
          className="w-6 h-6 bg-gray-700 border-2 border-gray-500 rounded-full flex items-center justify-center"
          style={{
            background: "#374151",
            border: "2px solid #6b7280",
            borderRadius: "50%",
            width: "24px",
            height: "24px",
            left: "-6px",
            top: "50%",
            transform: "translateY(-50%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "crosshair",
            transition: "opacity 0.2s ease",
            opacity: showControls ? 1 : 0,
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onMouseEnter={() => setIsLeftHandleHovered(true)}
          onMouseLeave={() => setIsLeftHandleHovered(false)}
        >
          <Plus className="w-3 h-3 text-gray-300 pointer-events-none" />
        </Handle>

        <Handle
          type="source"
          position={Position.Right}
          id="right"
          className="w-6 h-6 bg-gray-700 border-2 border-gray-500 rounded-full flex items-center justify-center"
          style={{
            background: "#374151",
            border: "2px solid #6b7280",
            borderRadius: "50%",
            width: "24px",
            height: "24px",
            right: "-6px",
            top: "50%",
            transform: "translateY(-50%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "crosshair",
            transition: "opacity 0.2s ease",
            opacity: showControls ? 1 : 0,
          }}
          onMouseDown={(e) => e.stopPropagation()}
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
          {type === "video" && data.content && (
            <video
              src={data.content}
              controls
              className="mt-3 w-full h-auto rounded max-h-32 object-contain"
            />
          )}
          {type !== "image" && type !== "video" && data.content && (
            <div className="mt-3 p-2 bg-gray-600 rounded text-xs text-gray-300">{data.content}</div>
          )}
        </div>
      </div>
    </div>
  );
}