"use client"

import { useEffect, useRef } from "react"

interface ProjectContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onOpen: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onToggleFavorite: () => void;
  onTogglePrivacy: () => void;
  onDelete: () => void;
  isFavorite?: boolean;
  isPublic?: boolean;
  canRemoveFromFolder?: boolean;
}

export function ProjectContextMenu({
  x,
  y,
  onClose,
  onOpen,
  onRename,
  onDuplicate,
  onToggleFavorite,
  onTogglePrivacy,
  onDelete,
  isFavorite = false,
  isPublic = false,
  canRemoveFromFolder = false,
}: ProjectContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  const adjustedX = Math.min(x, window.innerWidth - 190);
  const adjustedY = Math.min(y, window.innerHeight - 280);

  const Item = ({ label, onClick, disabled = false, danger = false }: { label: string; onClick?: () => void; disabled?: boolean; danger?: boolean }) => (
    <button
      onClick={() => {
        if (disabled) return;
        if (onClick) onClick();
        onClose();
      }}
      className={`w-full text-left px-3 py-2 text-sm rounded-md ${
        disabled
          ? 'text-gray-600 cursor-not-allowed'
          : danger
            ? 'text-red-400 hover:text-red-300 hover:bg-[#1e1e1e]'
            : 'text-gray-200 hover:text-white hover:bg-[#1e1e1e]'
      }`}
      disabled={disabled}
    >
      {label}
    </button>
  );

  const Divider = () => <div className="my-2 h-px bg-[#1e1e1e]" />;

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-[#0D0D0D] border border-[#1e1e1e] rounded-xl shadow-xl py-2 w-[200px]"
      style={{ left: adjustedX, top: adjustedY }}
    >
      <div className="px-2">
        <Item label="Open" onClick={onOpen} />
        <Item label="Rename" onClick={onRename} />
        <Item label="Duplicate" onClick={onDuplicate} />
        <Item label="Remove from folder" disabled={!canRemoveFromFolder} />
      </div>
      <Divider />
      <div className="px-2">
        <Item label={isFavorite ? 'Unfavorite' : 'Favorite'} onClick={onToggleFavorite} />
        <Item label={isPublic ? 'Make project private' : 'Make project public'} onClick={onTogglePrivacy} />
      </div>
      <Divider />
      <div className="px-2">
        <Item label="Delete" onClick={onDelete} danger />
      </div>
    </div>
  );
}


