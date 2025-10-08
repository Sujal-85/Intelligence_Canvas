import { useState, useRef, useEffect } from "react";
import { Handle, Position, type NodeProps, useReactFlow } from "reactflow";
import {
  Type,
  ImageIcon,
  Video,
  AudioLines,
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
  Wand2,
  Loader2,
  CheckCircle,
  AlertCircle,
  Settings,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const iconMap = {
  text: Type,
  image: ImageIcon,
  video: Video,
  audio: AudioLines,
  process: Play,
  decision: GitBranch,
  output: FileOutput,
};

// AI Models for different node types
const AI_MODELS = {
  text: [
    { id: "llama-3.1-8b", name: "Llama 3.1 8B", description: "Fast, efficient text generation" },
    { id: "llama-3.1-70b", name: "Llama 3.1 70B", description: "High-quality text generation" },
    { id: "gemma-7b", name: "Gemma 7B", description: "Google's efficient language model" },
    { id: "mistral-7b", name: "Mistral 7B", description: "Fast and accurate text generation" },
    { id: "phi-3-mini", name: "Phi-3 Mini", description: "Microsoft's compact model" }
  ],
  image: [
    { id: "pollinations", name: "Pollinations", description: "Free AI image generation" },
    { id: "stability", name: "Stability AI", description: "Professional image generation" }
  ],
  video: [
    { id: "stability", name: "Stability AI", description: "Professional video generation" },
    { id: "runway", name: "Runway ML", description: "Advanced video generation" }
  ],
  audio: [
    { id: "pollinations", name: "Pollinations TTS", description: "Free text-to-speech" }
  ]
};

export function CustomNode({ data, type, id }: NodeProps) {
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

  // AI Generation state
  const [selectedModel, setSelectedModel] = useState(data.selectedModel || "");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<'idle' | 'processing' | 'completed' | 'error'>('idle');
  const [generatedContent, setGeneratedContent] = useState(data.generatedContent || null);
  const [showAISettings, setShowAISettings] = useState(false);
  const { toast } = useToast();

  // Image nodes will be rendered inside a fixed-size frame with object-fit: contain

  const Icon = iconMap[type as keyof typeof iconMap] || Type;
  const availableModels = AI_MODELS[type as keyof typeof AI_MODELS] || [];

  const showControls = isHovered || isControlsHovered || isLeftHandleHovered || isRightHandleHovered;

  // Update node data when state changes
  useEffect(() => {
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === id
          ? {
              ...node,
              data: {
                ...node.data,
                selectedModel,
                generatedContent,
                generationStatus,
                prompt: examplePrompt,
              }
            }
          : node
      )
    );
  }, [selectedModel, generatedContent, generationStatus, examplePrompt, setNodes, id]);

  // AI Generation function
  const handleAIGeneration = async () => {
    // Validate prompt input
    if (!examplePrompt.trim()) {
      toast({
        title: "Prompt Required",
        description: "Please enter a prompt to generate content",
        variant: "destructive"
      });
      return;
    }

    // Validate model selection
    if (!selectedModel) {
      toast({
        title: "Model Required",
        description: "Please select an AI model",
        variant: "destructive"
      });
      return;
    }

    // Set generation states
    setIsGenerating(true);
    setGenerationStatus('processing');

    try {
      let response;
      const baseUrl = '/api/ai';

      // Handle different types of AI generation based on node type
      switch (type) {
        case 'text':
          // Text-to-Text Generation
          // Uses large language models to generate creative text content
          response = await fetch(`${baseUrl}/text-to-text`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: examplePrompt,
              model: selectedModel,     // Selected language model (e.g., Llama, Gemma)
              temperature: 0.7,         // Controls randomness (0.0 = deterministic, 1.0 = creative)
              maxTokens: 1000           // Maximum length of generated text
            })
          });
          break;

        case 'image':
          // Text-to-Image Generation
          // Converts text descriptions into AI-generated images
          response = await fetch(`${baseUrl}/text-to-image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: examplePrompt,
              service: selectedModel,    // Image generation service (e.g., Stability AI)
              width: 1024,              // Output image width
              height: 1024              // Output image height
            })
          });
          break;

        case 'video':
          // Text-to-Video Generation
          // Creates AI-generated video clips from text descriptions
          response = await fetch(`${baseUrl}/text-to-video`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: examplePrompt,
              service: selectedModel,    // Video generation service
              duration: 4,              // Video duration in seconds
              fps: 8,                   // Frames per second
              width: 1024,              // Video width
              height: 576               // Video height (16:9 aspect ratio)
            })
          });
          break;

        default:
          throw new Error(`Unsupported node type: ${type}`);
      }

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = `API request failed: ${response.status} ${response.statusText}`;
        
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.message || errorData.error || errorMessage;
        } catch (parseError) {
          // If error text is not JSON, use it as is
          errorMessage = errorText || errorMessage;
        }
        
        toast({
          title: "Generation Error",
          description: errorMessage,
          variant: "destructive"
        });
        
        throw new Error(errorMessage);
      }

      const result = await response.json();
      console.log('Generation result:', result);
      
      if (result.success) {
        setGeneratedContent(result);
        setGenerationStatus('completed');
        toast({
          title: result.mock ? "Demo Generation Complete" : "Generation Complete",
          description: result.mock 
            ? `Demo ${type} content generated (mock response)`
            : `Successfully generated ${type} content`,
        });

        // Write generated content into this node for media types
        if (type === 'image' && result.image) {
          setNodes((nodes) => nodes.map((n) => n.id === id ? { ...n, data: { ...n.data, content: result.image, generatedFrom: { type: 'text', nodeId: id, prompt: examplePrompt } } } : n));
        }
        if (type === 'video') {
          const videoUrl = result.video || 'https://samplelib.com/lib/preview/mp4/sample-5s.mp4';
          setNodes((nodes) => nodes.map((n) => n.id === id ? { ...n, data: { ...n.data, content: videoUrl, generatedFrom: { type: 'text', nodeId: id, prompt: examplePrompt } } } : n));
        }
      } else {
        throw new Error(result.error || 'Generation failed');
      }

    } catch (error) {
      // Log and handle any errors that occurred during generation
      console.error('Generation error:', error);
      setGenerationStatus('error');
      
      // Show error notification to user
      toast({
        title: "Generation Failed",
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: "destructive"
      });
    } finally {
      // Reset generation state regardless of success/failure
      setIsGenerating(false);
    }
  };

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
          x: (currentNode.position?.x || 0) + 50,
          y: (currentNode.position?.y || 0) + 50,
        },
      };
      setNodes([...nodes, newNode]);
    }
    setShowDropdown(false);
  };

  const handleDownload = () => {
    const nodeData = JSON.stringify({ id, type, data }, null, 2);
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
    
    const safePosition = { x: 0, y: 0 };
    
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
    navigator.clipboard.writeText(JSON.stringify({ id, type, data }));
    setShowDropdown(false);
  };

  const handleSetAsThumbnail = () => {
    alert("Set as Thumbnail functionality not implemented yet.");
    setShowDropdown(false);
  };

  // Local upload handler for current node type (image/video/audio)
  const handleUploadCurrent = () => {
    const accept = type === 'image' ? 'image/*' : type === 'video' ? 'video/*' : type === 'audio' ? 'audio/*' : '';
    if (!accept) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        setNodes((nodes) => nodes.map((node) =>
          node.id === id
            ? { ...node, data: { ...node.data, content: base64, generatedFrom: { type: 'upload' } } }
            : node
        ));
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  // Generate media directly from a Text node
  const generateFromText = async (target: 'image' | 'video' | 'audio') => {
    if (!examplePrompt.trim()) {
      toast({ title: "Prompt Required", description: "Enter a prompt first", variant: "destructive" });
      return;
    }
    setIsGenerating(true);
    setGenerationStatus('processing');
    try {
      let url = '';
      let body: any = {};
      if (target === 'image') {
        url = '/api/ai/text-to-image';
        body = { prompt: examplePrompt, service: 'pollinations', width: 1024, height: 1024 };
      } else if (target === 'video') {
        url = '/api/ai/text-to-video';
        body = { prompt: examplePrompt, duration: 4, fps: 8, width: 1024, height: 576 };
      } else {
        url = '/api/ai/text-to-audio';
        body = { text: examplePrompt };
      }
      const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok || !result?.success) {
        throw new Error(result?.error || 'Generation failed');
      }
      setGeneratedContent(result);
      setGenerationStatus('completed');
      toast({ title: 'Generation Complete', description: `Generated ${target} from text` });

      // Push to directly connected downstream nodes of matching type
      const outs = getEdges().filter((e) => e.source === id);
      const outNodeIds = new Set(outs.map((e) => e.target));
      const updates = (nodes: any[]) => nodes.map((n) => {
        if (!outNodeIds.has(n.id) || String(n.type) !== target) return n;
        if (target === 'image' && result.image) {
          return { ...n, data: { ...n.data, content: result.image, generatedFrom: { type: 'text', nodeId: id, prompt: examplePrompt } } };
        }
        if (target === 'video' && (result.video || result.preview)) {
          const videoUrl = result.video || 'https://samplelib.com/lib/preview/mp4/sample-5s.mp4';
          return { ...n, data: { ...n.data, content: videoUrl, generatedFrom: { type: 'text', nodeId: id, prompt: examplePrompt } } };
        }
        if (target === 'audio' && result.audio) {
          return { ...n, data: { ...n.data, content: result.audio, generatedFrom: { type: 'text', nodeId: id, prompt: examplePrompt } } };
        }
        return n;
      });
      setNodes(updates);
    } catch (error: any) {
      console.error('Generation error:', error);
      setGenerationStatus('error');
      toast({ title: 'Generation Failed', description: error?.message || 'An error occurred', variant: 'destructive' });
    } finally {
      setIsGenerating(false);
    }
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
                <span className="text-xs text-gray-400">1.1</span>
                <span className="text-xs text-gray-300">Flux Dev</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleLink}
                >
                  <Link className="w-3 h-3" />
                </Button>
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
                className="bg-[#161616] border border-gray-600 text-gray-300"
                placeholder="Node Label"
              />
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Node Description"
                className="bg-[#161616] border border-gray-600 text-gray-300"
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
            className="relative bg-[#161616] rounded-3xl shadow-lg border border-gray-600 overflow-hidden"
            style={{
              width: "300px",
              height: "350px",
              padding: "24px",
              borderRadius: "12px",
            }}
          >
            {/* Provenance badge */}
            {data.generatedFrom && (
              <div className="absolute top-2 left-2 bg-gray-700 text-white text-[10px] px-2 py-0.5 rounded">
                {data.generatedFrom.type === 'text' ? 'From Text' : data.generatedFrom.type === 'image' ? 'From Image' : 'Uploaded'}
              </div>
            )}
            {data.content && (
              <img
                src={data.content}
                alt={data.label || "Image Node"}
                className="w-full h-full object-contain"
                style={{ objectFit: "contain" }}
                draggable={false}
              />
            )}
            {/* AI Generation Controls for Image */}
            {!data.content && (
              <div className="absolute bottom-4 left-4 right-4 rounded-lg p-2 bg-[#161616] border border-gray-600">
                <div className="space-y-2">
                  <Select value={selectedModel} onValueChange={setSelectedModel}>
                    <SelectTrigger className="h-6 text-[10px] bg-[#161616] border-gray-600">
                      <SelectValue placeholder="Select AI model" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableModels.map((model) => (
                        <SelectItem key={model.id} value={model.id}>
                          <div className="flex flex-col">
                            <span className="text-xs font-medium">{model.name}</span>
                            <span className="text-[10px] text-gray-500">{model.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <div className="flex items-center space-x-2">
                    <Button variant="outline" size="sm" onClick={handleUploadCurrent} className="h-6 px-2 text-[10px] border-gray-600 hover:bg-[#262626]">Upload</Button>
                    <Input
                      value={examplePrompt}
                      onChange={(e) => setExamplePrompt(e.target.value)}
                      placeholder="Describe the image you want to generate..."
                      className="bg-[#161616] border-none text-white text-[10px] h-6 flex-1"
                    />
                    <button
                      onClick={handleAIGeneration}
                      disabled={isGenerating || !selectedModel}
                      className="w-6 h-6 bg-[#262626] rounded flex items-center justify-center hover:bg-[#161616] transition-colors disabled:opacity-50"
                    >
                      {isGenerating ? (
                        <Loader2 className="w-3 h-3 text-white animate-spin" />
                      ) : (
                        <Sparkles className="w-3 h-3 text-white" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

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
              className="w-6 h-6 bg-[#161616] border-2 border-gray-600 rounded-full flex items-center justify-center hover:bg-[#262626] hover:border-gray-500 transition-all duration-200 cursor-crosshair shadow-lg"
              style={{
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
              className="w-6 h-6 bg-[#161616] border-2 border-gray-600 rounded-full flex items-center justify-center hover:bg-[#262626] hover:border-gray-500 transition-all duration-200 cursor-crosshair shadow-lg"
              style={{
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
                <span className="text-xs text-gray-400">1.1</span>
                <span className="text-xs text-gray-300">Flux Dev</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                  onClick={handleLink}
                >
                  <Link className="w-3 h-3" />
                </Button>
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
              {/* AI Model Selection */}
              <div className="mb-2 text-white">
                <Select value={selectedModel} onValueChange={setSelectedModel}>
                  <SelectTrigger className="h-10 text-[10px] bg-[#161616] border-gray-600 focus:outline-none focus:ring-0 focus:border-gray-600">
                    <SelectValue placeholder="Select AI model" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#161616] border-gray-600 focus:outline-none">
                    {availableModels.map((model) => (
                      <SelectItem key={model.id} value={model.id}>
                        <div className="flex flex-col">
                          <span className="text-xs text-white font-medium">{model.name}</span>
                          <span className="text-[10px] text-gray-500">{model.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] text-gray-400">Try</span>
                  <Input
                    // value={examplePrompt}
                    onChange={(e) => setExamplePrompt(e.target.value)}
                    placeholder="A descriptive piece about a secret garden party."
                    className="bg-[#161616] border-none text-white text-[10px] h-8 focus:outline-none focus:ring-0 focus:outline-none"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] flex-col text-gray-400">1×</span>
                  <button
                    onClick={selectedModel ? handleAIGeneration : handleSubmitPrompt}
                    disabled={isGenerating}
                    className="w-8 h-8 bg-[#262626] rounded-full flex items-center justify-center hover:bg-[#161616] transition-colors disabled:opacity-50"
                  >
                    {isGenerating ? (
                      <Loader2 className="w-3 h-3 text-white animate-spin" />
                    ) : selectedModel ? (
                      <Sparkles className="w-3 h-3 text-white" />
                    ) : (
                      <span className="text-white text-[10px]">↑</span>
                    )}
                  </button>
                </div>
              </div>

              {/* Generated Content Display */}
              {/* {generatedContent && (
                <div className="mt-2 p-2 bg-[#262626] rounded-lg">
                  {generatedContent.mock && (
                    <div className="mb-2 p-1 bg-yellow-900/20 border border-yellow-600/30 rounded text-[9px] text-yellow-300">
                      🎭 Demo Mode - Mock Response
                    </div>
                  )}
                  {generatedContent.text && (
                    <div className="max-h-32 overflow-y-auto">
                      <p className="text-[10px] text-gray-300 whitespace-pre-wrap">{generatedContent.text}</p>
                    </div>
                  )}
                  {generatedContent.image && (
                    <img 
                      src={generatedContent.image} 
                      alt="Generated" 
                      className="w-full h-auto rounded max-h-20 object-contain"
                    />
                  )}
                  {generatedContent.mock && !generatedContent.image && (type as string) === 'image' && (
                    <div className="w-full h-16 bg-gray-700 rounded flex items-center justify-center">
                      <span className="text-[10px] text-gray-400">🎨 Image would be generated here</span>
                    </div>
                  )}
                  {generatedContent.video && (
                    <video 
                      src={generatedContent.video} 
                      controls 
                      className="w-full h-auto rounded max-h-20"
                    />
                  )}
                  {generatedContent.mock && !generatedContent.video && (type as string) === 'video' && (
                    <div className="w-full h-16 bg-gray-700 rounded flex items-center justify-center">
                      <span className="text-[10px] text-gray-400">🎬 Video would be generated here</span>
                    </div>
                  )}
                </div>
              )} */}
            </div>

            <Handle
              type="target"
              position={Position.Left}
              id="left"
              className="w-6 h-6 bg-[#161616] border-2 border-gray-600 rounded-full flex items-center justify-center hover:bg-[#262626] hover:border-gray-500 transition-all duration-200 cursor-crosshair shadow-lg"
              style={{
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
              className="w-6 h-6 bg-[#161616] border-2 border-gray-600 rounded-full flex items-center justify-center hover:bg-[#262626] hover:border-gray-500 transition-all duration-200 cursor-crosshair shadow-lg"
              style={{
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
          <div className="bg-[#161616] border border-gray-600 rounded-lg px-3 py-2 shadow-lg">
            <div className="flex items-center space-x-2">
              <span className="text-xs text-gray-400">1.1</span>
              <span className="text-xs text-gray-300">Flux Dev</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                onClick={handleLink}
              >
                <Link className="w-3 h-3" />
              </Button>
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

      <div className="bg-[#161616] border border-gray-600 rounded-lg p-4 min-w-[200px] max-w-[300px] shadow-lg relative hover:border-gray-500 transition-colors">
        <Handle
          type="target"
          position={Position.Left}
          id="left"
          className="w-6 h-6 bg-[#161616] border-2 border-gray-600 rounded-full flex items-center justify-center hover:bg-[#262626] hover:border-gray-500 transition-all duration-200 cursor-crosshair shadow-lg"
          style={{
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
          className="w-6 h-6 bg-[#161616] border-2 border-gray-600 rounded-full flex items-center justify-center hover:bg-[#262626] hover:border-gray-500 transition-all duration-200 cursor-crosshair shadow-lg"
          style={{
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
          
          {/* AI Generation Controls for Video */}
          {type === "video" && !data.content && (
            <div className="mt-3 p-2 bg-[#161616] border border-gray-600 rounded space-y-2">
              <Select value={selectedModel} onValueChange={setSelectedModel}>
                <SelectTrigger className="h-8 text-xs bg-[#161616] border-gray-600">
                  <SelectValue placeholder="Select AI model" />
                </SelectTrigger>
                <SelectContent>
                  {availableModels.map((model) => (
                    <SelectItem key={model.id} value={model.id}>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{model.name}</span>
                        <span className="text-xs text-gray-500">{model.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm" onClick={handleUploadCurrent} className="h-8 px-2 text-xs border-gray-600 hover:bg-[#262626]">Upload</Button>
                <Input
                  value={examplePrompt}
                  onChange={(e) => setExamplePrompt(e.target.value)}
                  placeholder="Describe the video you want to generate..."
                  className="bg-[#161616] border-none text-white text-xs h-8 flex-1"
                />
                <button
                  onClick={handleAIGeneration}
                  disabled={isGenerating || !selectedModel}
                  className="w-8 h-8 bg-[#262626] rounded flex items-center justify-center hover:bg-[#161616] transition-colors disabled:opacity-50"
                >
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 text-white animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-white" />
                  )}
                </button>
              </div>
            </div>
          )}
          
          {type === "video" && data.content && (
            <>
              {data.generatedFrom && (
                <div className="inline-block text-[10px] mt-2 bg-gray-700 text-white px-2 py-0.5 rounded">{data.generatedFrom.type === 'text' ? 'From Text' : data.generatedFrom.type === 'image' ? 'From Image' : 'Uploaded'}</div>
              )}
            <video
              src={data.content}
              controls
              className="mt-3 w-full h-auto rounded max-h-32 object-contain"
            />
            </>
          )}
          {/* AI Generation Controls for Audio */}
          {type === "audio" && !data.content && (
            <div className="mt-3 p-2 bg-[#161616] border border-gray-600 rounded space-y-2">
              <Select value={selectedModel} onValueChange={setSelectedModel}>
                <SelectTrigger className="h-8 text-xs bg-[#161616] border-gray-600">
                  <SelectValue placeholder="Select TTS model" />
                </SelectTrigger>
                <SelectContent>
                  {availableModels.map((model) => (
                    <SelectItem key={model.id} value={model.id}>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{model.name}</span>
                        <span className="text-xs text-gray-500">{model.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm" onClick={handleUploadCurrent} className="h-8 px-2 text-xs border-gray-600 hover:bg-[#262626]">Upload</Button>
                <Input
                  value={examplePrompt}
                  onChange={(e) => setExamplePrompt(e.target.value)}
                  placeholder="What should the audio say?"
                  className="bg-[#161616] border-none text-white text-xs h-8 flex-1"
                />
                <button
                  onClick={async () => {
                    // Audio generation from within audio node
                    if (!examplePrompt.trim()) return;
                    setIsGenerating(true);
                    setGenerationStatus('processing');
                    try {
                      const response = await fetch('/api/ai/text-to-audio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: examplePrompt }) });
                      const result = await response.json();
                      if (!response.ok || !result?.success) throw new Error(result?.error || 'TTS failed');
                      setGeneratedContent(result);
                      setGenerationStatus('completed');
                      setNodes((nodes) => nodes.map((n) => n.id === id ? { ...n, data: { ...n.data, content: result.audio, generatedFrom: { type: 'text', nodeId: id, prompt: examplePrompt } } } : n));
                    } catch (err: any) {
                      console.error(err);
                      setGenerationStatus('error');
                      toast({ title: 'Generation Failed', description: err?.message || 'An error occurred', variant: 'destructive' });
                    } finally {
                      setIsGenerating(false);
                    }
                  }}
                  disabled={isGenerating}
                  className="w-8 h-8 bg-[#262626] rounded flex items-center justify-center hover:bg-[#161616] transition-colors disabled:opacity-50"
                >
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 text-white animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-white" />
                  )}
                </button>
              </div>
            </div>
          )}
          {type === "audio" && data.content && (
            <>
              {data.generatedFrom && (
                <div className="inline-block text-[10px] mt-2 bg-gray-700 text-white px-2 py-0.5 rounded">{data.generatedFrom.type === 'text' ? 'From Text' : data.generatedFrom.type === 'image' ? 'From Image' : 'Uploaded'}</div>
              )}
              <audio
                src={data.content}
                controls
                className="mt-3 w-full"
              />
            </>
          )}
          {type !== "image" && type !== "video" && type !== "audio" && data.content && (
            <div className="mt-3 p-2 bg-gray-600 rounded text-xs text-gray-300">{data.content}</div>
          )}
        </div>
      </div>
    </div>
  );
}