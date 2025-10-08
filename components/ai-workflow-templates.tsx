import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, 
  Palette, 
  Film, 
  MessageSquare, 
  Video, 
  Zap, 
  Play,
  Download,
  Copy,
  BookOpen,
  Clock,
  Wand2,
  Blocks
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  nodes: Array<{
    type: string;
    position: { x: number; y: number };
    data: any;
  }>;
  edges: Array<{
    source: string;
    target: string;
  }>;
  tags: string[];
  estimatedTime: string;
}

const AI_WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: "creative-story",
    name: "Creative Story Generator",
    description: "Generate a complete story from a simple prompt, then create illustrations and animate them",
    category: "Content Creation",
    difficulty: "Beginner",
    nodes: [
      {
        type: "text-to-text",
        position: { x: 100, y: 100 },
        data: {
          label: "Story Generator",
          prompt: "Write a short fantasy story about a magical forest",
          nodeType: "text-to-text",
          model: "llama-3.1-8b"
        }
      },
      {
        type: "text-to-image",
        position: { x: 400, y: 100 },
        data: {
          label: "Story Illustration",
          prompt: "Create an illustration for the story",
          nodeType: "text-to-image",
          model: "pollinations"
        }
      },
      {
        type: "image-to-video",
        position: { x: 700, y: 100 },
        data: {
          label: "Animate Story",
          prompt: "Add gentle movement and atmosphere",
          nodeType: "image-to-video",
          model: "stability"
        }
      }
    ],
    edges: [
      { source: "text-to-text-1", target: "text-to-image-2" },
      { source: "text-to-image-2", target: "image-to-video-3" }
    ],
    tags: ["storytelling", "illustration", "animation"],
    estimatedTime: "5-10 minutes"
  },
  {
    id: "marketing-campaign",
    name: "Marketing Campaign Creator",
    description: "Generate marketing copy, create visuals, and produce promotional videos",
    category: "Marketing",
    difficulty: "Intermediate",
    nodes: [
      {
        type: "text-to-text",
        position: { x: 100, y: 100 },
        data: {
          label: "Campaign Copy",
          prompt: "Write compelling marketing copy for a new product launch",
          nodeType: "text-to-text",
          model: "llama-3.1-70b"
        }
      },
      {
        type: "text-to-image",
        position: { x: 400, y: 100 },
        data: {
          label: "Product Visuals",
          prompt: "Create professional product photography style images",
          nodeType: "text-to-image",
          model: "pollinations"
        }
      },
      {
        type: "text-to-video",
        position: { x: 700, y: 100 },
        data: {
          label: "Promo Video",
          prompt: "Create a 15-second promotional video with dynamic visuals",
          nodeType: "text-to-video",
          model: "stability"
        }
      }
    ],
    edges: [
      { source: "text-to-text-1", target: "text-to-image-2" },
      { source: "text-to-text-1", target: "text-to-video-3" }
    ],
    tags: ["marketing", "copywriting", "visuals", "video"],
    estimatedTime: "10-15 minutes"
  },
  {
    id: "educational-content",
    name: "Educational Content Suite",
    description: "Create comprehensive educational materials with text, diagrams, and explanatory videos",
    category: "Education",
    difficulty: "Intermediate",
    nodes: [
      {
        type: "text-to-text",
        position: { x: 100, y: 100 },
        data: {
          label: "Lesson Content",
          prompt: "Write a comprehensive lesson about quantum physics for beginners",
          nodeType: "text-to-text",
          model: "gemma-7b"
        }
      },
      {
        type: "text-to-image",
        position: { x: 400, y: 100 },
        data: {
          label: "Concept Diagrams",
          prompt: "Create clear, educational diagrams explaining quantum concepts",
          nodeType: "text-to-image",
          model: "pollinations"
        }
      },
      {
        type: "text-to-video",
        position: { x: 700, y: 100 },
        data: {
          label: "Explainer Video",
          prompt: "Create an animated explainer video with clear narration",
          nodeType: "text-to-video",
          model: "stability"
        }
      }
    ],
    edges: [
      { source: "text-to-text-1", target: "text-to-image-2" },
      { source: "text-to-text-1", target: "text-to-video-3" }
    ],
    tags: ["education", "diagrams", "explanation", "video"],
    estimatedTime: "15-20 minutes"
  },
  {
    id: "product-design",
    name: "Product Design Workflow",
    description: "From concept to visual prototype with AI-generated descriptions and renders",
    category: "Design",
    difficulty: "Advanced",
    nodes: [
      {
        type: "text-to-text",
        position: { x: 100, y: 100 },
        data: {
          label: "Product Concept",
          prompt: "Describe a sustainable smart home device with detailed specifications",
          nodeType: "text-to-text",
          model: "llama-3.1-70b"
        }
      },
      {
        type: "text-to-image",
        position: { x: 400, y: 100 },
        data: {
          label: "Product Renders",
          prompt: "Create photorealistic product renders in modern home settings",
          nodeType: "text-to-image",
          model: "pollinations"
        }
      },
      {
        type: "text-to-video",
        position: { x: 700, y: 100 },
        data: {
          label: "Product Demo",
          prompt: "Create a product demonstration video showing features and usage",
          nodeType: "text-to-video",
          model: "stability"
        }
      }
    ],
    edges: [
      { source: "text-to-text-1", target: "text-to-image-2" },
      { source: "text-to-text-1", target: "text-to-video-3" }
    ],
    tags: ["product design", "renders", "demo", "specifications"],
    estimatedTime: "20-30 minutes"
  }
];

interface AIWorkflowTemplatesProps {
  onLoadTemplate: (template: WorkflowTemplate) => void;
  onClose: () => void;
}

export function AIWorkflowTemplates({ onLoadTemplate, onClose }: AIWorkflowTemplatesProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all");
  const { toast } = useToast();

  const categories = ["all", ...Array.from(new Set(AI_WORKFLOW_TEMPLATES.map(t => t.category)))];
  const difficulties = ["all", "Beginner", "Intermediate", "Advanced"];

  const filteredTemplates = AI_WORKFLOW_TEMPLATES.filter(template => {
    const categoryMatch = selectedCategory === "all" || template.category === selectedCategory;
    const difficultyMatch = selectedDifficulty === "all" || template.difficulty === selectedDifficulty;
    return categoryMatch && difficultyMatch;
  });

  const handleLoadTemplate = (template: WorkflowTemplate) => {
    onLoadTemplate(template);
    toast({
      title: "Template Loaded",
      description: `${template.name} has been loaded into your workflow`,
    });
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "Beginner":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "Intermediate":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "Advanced":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Content Creation":
        return <BookOpen className="w-4 h-4" />;
      case "Marketing":
        return <Zap className="w-4 h-4" />;
      case "Education":
        return <Sparkles className="w-4 h-4" />;
      case "Design":
        return <Palette className="w-4 h-4" />;
      default:
        return <Sparkles className="w-4 h-4" />;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-lg max-w-6xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                AI Workflow Templates
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Get started quickly with pre-built AI workflows
              </p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <span className="sr-only">Close</span>
            <span className="text-2xl">×</span>
          </Button>
        </div>

        {/* Filters */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Category:</span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-sm"
              >
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category === "all" ? "All Categories" : category}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Difficulty:</span>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-sm"
              >
                {difficulties.map(difficulty => (
                  <option key={difficulty} value={difficulty}>
                    {difficulty === "all" ? "All Levels" : difficulty}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Templates Grid */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredTemplates.map((template) => (
              <Card key={template.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2">
                      {getCategoryIcon(template.category)}
                      <div>
                        <CardTitle className="text-lg">{template.name}</CardTitle>
                        <CardDescription className="text-sm">
                          {template.description}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge className={getDifficultyColor(template.difficulty)}>
                      {template.difficulty}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Tags */}
                    <div className="flex flex-wrap gap-2">
                      {template.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>

                    {/* Workflow Preview */}
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                      <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-2">
                        <span>Workflow Preview</span>
                        <span>{template.nodes.length} nodes</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {template.nodes.map((node, index) => (
                          <div key={index} className="flex items-center space-x-1">
                            <div className="w-3 h-3 bg-blue-500 rounded-full" />
                            <span className="text-xs text-gray-600 dark:text-gray-400">
                              {node.type.replace(/-/g, ' ')}
                            </span>
                            {index < template.nodes.length - 1 && (
                              <span className="text-gray-400">→</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                        <Clock className="w-4 h-4" />
                        <span>{template.estimatedTime}</span>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleLoadTemplate(template)}
                          className="flex items-center space-x-2"
                        >
                          <Play className="w-4 h-4" />
                          <span>Load Template</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {filteredTemplates.length} template{filteredTemplates.length !== 1 ? 's' : ''} available
            </p>
            <Button onClick={onClose} variant="outline">
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
