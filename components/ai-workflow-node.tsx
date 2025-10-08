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
  Sparkles,
  Loader2,
  CheckCircle,
  AlertCircle,
  Settings,
  Wand2,
  Palette,
  Film,
  MessageSquare,
  Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const iconMap = {
  "text-to-text": MessageSquare,
  "text-to-image": Palette,
  "image-to-video": Film,
  "text-to-video": Video,
  "ai-processor": Sparkles,
  "ai-output": FileOutput,
};

const AI_MODELS = {
  "text-to-text": [
    { id: "llama-3.1-8b", name: "Llama 3.1 8B", description: "Fast, efficient text generation" },
    { id: "llama-3.1-70b", name: "Llama 3.1 70B", description: "High-quality text generation" },
    { id: "gemma-7b", name: "Gemma 7B", description: "Google's efficient language model" },
    { id: "mistral-7b", name: "Mistral 7B", description: "Fast and accurate text generation" },
    { id: "phi-3-mini", name: "Phi-3 Mini", description: "Microsoft's compact model" }
  ],
  "text-to-image": [
    { id: "pollinations", name: "Pollinations", description: "Free AI image generation" },
    { id: "stability", name: "Stability AI", description: "Professional image generation" }
  ],
  "image-to-video": [
    { id: "stability", name: "Stability AI", description: "Professional video generation" },
    { id: "runway", name: "Runway ML", description: "Advanced video generation" }
  ],
  "text-to-video": [
    { id: "stability", name: "Stability AI", description: "Professional video generation" },
    { id: "runway", name: "Runway ML", description: "Advanced video generation" }
  ]
};

interface AIWorkflowNodeProps extends NodeProps {
  data: {
    label: string;
    description?: string;
    content?: string;
    prompt?: string;
    nodeType: string;
    model?: string;
    settings?: any;
    output?: any;
    status?: 'idle' | 'processing' | 'completed' | 'error';
  };
}

export function AIWorkflowNode({ data, type, id, position }: AIWorkflowNodeProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editLabel, setEditLabel] = useState(data.label);
  const [prompt, setPrompt] = useState(data.prompt || "");
  const [selectedModel, setSelectedModel] = useState(data.model || "");
  const [settings, setSettings] = useState(data.settings || {});
  const [output, setOutput] = useState(data.output || null);
  const [status, setStatus] = useState(data.status || 'idle');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
  const { setNodes, getNodes } = useReactFlow();
  const { toast } = useToast();
  const nodeRef = useRef<HTMLDivElement>(null);

  const Icon = iconMap[data.nodeType as keyof typeof iconMap] || Sparkles;
  const availableModels = AI_MODELS[data.nodeType as keyof typeof AI_MODELS] || [];

  // Update node data when local state changes
  useEffect(() => {
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === id
          ? {
              ...node,
              data: {
                ...node.data,
                label: editLabel,
                prompt,
                model: selectedModel,
                settings,
                output,
                status
              }
            }
          : node
      )
    );
  }, [editLabel, prompt, selectedModel, settings, output, status, setNodes, id]);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast({
        title: "Prompt Required",
        description: "Please enter a prompt to generate content",
        variant: "destructive"
      });
      return;
    }

    if (!selectedModel) {
      toast({
        title: "Model Required",
        description: "Please select an AI model",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    setStatus('processing');

    try {
      let response;
      const baseUrl = '/api/ai';

      switch (data.nodeType) {
        case 'text-to-text':
          response = await fetch(`${baseUrl}/text-to-text`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt,
              model: selectedModel,
              temperature: settings.temperature || 0.7,
              maxTokens: settings.maxTokens || 1000,
              systemPrompt: settings.systemPrompt || ""
            })
          });
          break;

        case 'text-to-image':
          response = await fetch(`${baseUrl}/text-to-image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt,
              service: selectedModel,
              width: settings.width || 1024,
              height: settings.height || 1024,
              seed: settings.seed,
              model: settings.imageModel || "flux"
            })
          });
          break;

        case 'image-to-video':
          response = await fetch(`${baseUrl}/image-to-video`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageBase64: settings.inputImage,
              prompt,
              service: selectedModel,
              duration: settings.duration || 4,
              fps: settings.fps || 8,
              motion: settings.motion || 0.5,
              seed: settings.seed
            })
          });
          break;

        case 'text-to-video':
          response = await fetch(`${baseUrl}/text-to-video`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt,
              service: selectedModel,
              duration: settings.duration || 4,
              fps: settings.fps || 8,
              width: settings.width || 1024,
              height: settings.height || 576,
              motion: settings.motion || 0.5,
              seed: settings.seed,
              negativePrompt: settings.negativePrompt || ""
            })
          });
          break;

        default:
          throw new Error(`Unsupported node type: ${data.nodeType}`);
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      console.log('Generation result:', result);
      
      if (result.success) {
        setOutput(result);
        setStatus('completed');
        toast({
          title: "Generation Complete",
          description: `Successfully generated ${data.nodeType} content`,
        });
      } else {
        throw new Error(result.error || 'Generation failed');
      }

    } catch (error) {
      console.error('Generation error:', error);
      setStatus('error');
      toast({
        title: "Generation Failed",
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyOutput = () => {
    if (output) {
      const textToCopy = typeof output === 'string' ? output : JSON.stringify(output, null, 2);
      navigator.clipboard.writeText(textToCopy);
      toast({
        title: "Copied",
        description: "Output copied to clipboard",
      });
    }
  };

  const handleDownload = () => {
    if (output && (data.nodeType === 'text-to-image' || data.nodeType === 'image-to-video' || data.nodeType === 'text-to-video')) {
      // Create download link for media files
      const link = document.createElement('a');
      link.href = output.image || output.video || output;
      link.download = `${data.nodeType || 'ai-node'}-${Date.now()}.${data.nodeType?.includes('image') ? 'png' : 'mp4'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: "Downloaded",
        description: "File downloaded successfully",
      });
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'processing':
        return <Loader2 className="w-4 h-4 animate-spin" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'processing':
        return 'bg-blue-500/20 border-blue-500/50';
      case 'completed':
        return 'bg-green-500/20 border-green-500/50';
      case 'error':
        return 'bg-red-500/20 border-red-500/50';
      default:
        return 'bg-gray-500/20 border-gray-500/50';
    }
  };

  return (
    <div
      ref={nodeRef}
      className={`relative min-w-[280px] bg-white dark:bg-gray-900 rounded-lg border-2 shadow-lg transition-all duration-200 ${
        isHovered ? 'border-blue-400 shadow-xl' : 'border-gray-300 dark:border-gray-600'
      } ${getStatusColor()}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 bg-blue-500 border-2 border-white"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      />

      {/* Node Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <Icon className="w-5 h-5 text-blue-600" />
          {isEditing ? (
            <Input
              value={editLabel}
              onChange={(e) => setEditLabel(e.target.value)}
              onBlur={() => setIsEditing(false)}
              onKeyDown={(e) => e.key === 'Enter' && setIsEditing(false)}
              className="h-6 text-sm font-medium"
              autoFocus
            />
          ) : (
            <h3 
              className="text-sm font-medium text-gray-900 dark:text-white cursor-pointer"
              onClick={() => setIsEditing(true)}
            >
              {editLabel}
            </h3>
          )}
        </div>
        
        <div className="flex items-center space-x-1">
          {getStatusIcon()}
          <Badge variant="outline" className="text-xs">
            {data.nodeType?.replace(/-/g, ' ') || 'AI Node'}
          </Badge>
        </div>
      </div>

      {/* Node Content */}
      <div className="p-3 space-y-3">
        {/* Prompt Input */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            Prompt
          </label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={`Enter your ${data.nodeType || 'AI'} prompt...`}
            className="min-h-[80px] text-sm resize-none"
          />
        </div>

        {/* Model Selection */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            AI Model
          </label>
          <Select value={selectedModel} onValueChange={setSelectedModel}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a model" />
            </SelectTrigger>
            <SelectContent>
              {availableModels.map((model) => (
                <SelectItem key={model.id} value={model.id}>
                  <div className="flex flex-col">
                    <span className="font-medium">{model.name}</span>
                    <span className="text-xs text-gray-500">{model.description}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Settings Toggle */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowSettings(!showSettings)}
          className="w-full"
        >
          <Settings className="w-4 h-4 mr-2" />
          Advanced Settings
        </Button>

        {/* Advanced Settings */}
        {showSettings && (
          <div className="space-y-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
            {data.nodeType === 'text-to-text' && (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    Temperature: {settings.temperature || 0.7}
                  </label>
                  <Slider
                    value={[settings.temperature || 0.7]}
                    onValueChange={([value]) => setSettings({ ...settings, temperature: value })}
                    max={1}
                    min={0}
                    step={0.1}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    Max Tokens: {settings.maxTokens || 1000}
                  </label>
                  <Slider
                    value={[settings.maxTokens || 1000]}
                    onValueChange={([value]) => setSettings({ ...settings, maxTokens: value })}
                    max={4000}
                    min={100}
                    step={100}
                    className="w-full"
                  />
                </div>
              </>
            )}

            {(data.nodeType === 'text-to-image' || data.nodeType === 'text-to-video') && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                      Width
                    </label>
                    <Input
                      type="number"
                      value={settings.width || 1024}
                      onChange={(e) => setSettings({ ...settings, width: parseInt(e.target.value) })}
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                      Height
                    </label>
                    <Input
                      type="number"
                      value={settings.height || 1024}
                      onChange={(e) => setSettings({ ...settings, height: parseInt(e.target.value) })}
                      className="h-8 text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    Seed (optional)
                  </label>
                  <Input
                    type="number"
                    value={settings.seed || ''}
                    onChange={(e) => setSettings({ ...settings, seed: e.target.value ? parseInt(e.target.value) : undefined })}
                    placeholder="Random"
                    className="h-8 text-sm"
                  />
                </div>
              </>
            )}

            {(data.nodeType === 'image-to-video' || data.nodeType === 'text-to-video') && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                      Duration (s)
                    </label>
                    <Input
                      type="number"
                      value={settings.duration || 4}
                      onChange={(e) => setSettings({ ...settings, duration: parseInt(e.target.value) })}
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                      FPS
                    </label>
                    <Input
                      type="number"
                      value={settings.fps || 8}
                      onChange={(e) => setSettings({ ...settings, fps: parseInt(e.target.value) })}
                      className="h-8 text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    Motion: {settings.motion || 0.5}
                  </label>
                  <Slider
                    value={[settings.motion || 0.5]}
                    onValueChange={([value]) => setSettings({ ...settings, motion: value })}
                    max={1}
                    min={0}
                    step={0.1}
                    className="w-full"
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* Generate Button */}
        <Button
          onClick={handleGenerate}
          disabled={isGenerating || !prompt.trim() || !selectedModel}
          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Wand2 className="w-4 h-4 mr-2" />
              Generate
            </>
          )}
        </Button>

        {/* Output Display */}
        {output && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                Output
              </label>
              <div className="flex space-x-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyOutput}
                  className="h-6 px-2"
                >
                  <Copy className="w-3 h-3" />
                </Button>
                {(data.nodeType === 'text-to-image' || data.nodeType === 'image-to-video' || data.nodeType === 'text-to-video') && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownload}
                    className="h-6 px-2"
                  >
                    <Download className="w-3 h-3" />
                  </Button>
                )}
              </div>
            </div>
            
            <div className="bg-gray-100 dark:bg-gray-800 rounded-md p-2 max-h-32 overflow-y-auto">
              {data.nodeType === 'text-to-text' && (
                <p className="text-sm text-gray-700 dark:text-gray-300">{output.text}</p>
              )}
              {data.nodeType === 'text-to-image' && (
                <>
                  {output.image ? (
                    <img 
                      src={output.image} 
                      alt="Generated" 
                      className="w-full h-auto rounded"
                    />
                  ) : (
                    <div className="text-sm text-gray-500">
                      Image generation completed. Check console for details.
                    </div>
                  )}
                </>
              )}
              {(data.nodeType === 'image-to-video' || data.nodeType === 'text-to-video') && (
                <>
                  {output.video ? (
                    <video 
                      src={output.video} 
                      controls 
                      className="w-full h-auto rounded"
                    />
                  ) : (
                    <div className="text-sm text-gray-500">
                      Video generation completed. Check console for details.
                      {output.message && <div className="text-xs mt-1">{output.message}</div>}
                    </div>
                  )}
                </>
              )}
              {output.message && data.nodeType !== 'image-to-video' && data.nodeType !== 'text-to-video' && (
                <p className="text-xs text-gray-500 mt-1">{output.message}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 bg-green-500 border-2 border-white"
      />
    </div>
  );
}

