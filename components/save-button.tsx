"use client"

import { useState } from "react"
import { Save, Check } from "lucide-react"

interface SaveButtonProps {
  onSave: () => void;
  disabled?: boolean;
  className?: string;
}

export function SaveButton({ onSave, disabled = false, className = "" }: SaveButtonProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSave = async () => {
    if (disabled || isSaving) return;
    
    setIsSaving(true);
    try {
      await onSave();
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Save failed:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <button
      onClick={handleSave}
      disabled={disabled || isSaving}
      className={`flex items-center space-x-2 px-3 py-2 rounded-lg font-medium transition-all duration-200 ${
        showSuccess
          ? 'bg-green-600 text-white'
          : 'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-800 disabled:cursor-not-allowed'
      } ${className}`}
    >
      {showSuccess ? (
        <Check size={16} />
      ) : (
        <Save size={16} />
      )}
      <span>{showSuccess ? 'Saved!' : isSaving ? 'Saving...' : 'Save'}</span>
    </button>
  );
}
