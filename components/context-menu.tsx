"use client"

import { useState, useEffect, useRef } from "react"
import { Edit, Trash2, Copy, Share, Download, Eye } from "lucide-react"

interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onCopy?: () => void;
  onShare?: () => void;
  onDownload?: () => void;
  onView?: () => void;
  showEdit?: boolean;
  showDelete?: boolean;
  showCopy?: boolean;
  showShare?: boolean;
  showDownload?: boolean;
  showView?: boolean;
}

export function ContextMenu({
  x,
  y,
  onClose,
  onEdit,
  onDelete,
  onCopy,
  onShare,
  onDownload,
  onView,
  showEdit = true,
  showDelete = true,
  showCopy = false,
  showShare = false,
  showDownload = false,
  showView = false,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  // Adjust position if menu would go off screen
  const adjustedX = Math.min(x, window.innerWidth - 200);
  const adjustedY = Math.min(y, window.innerHeight - 200);

  const menuItems = [
    { icon: Edit, label: 'Edit', onClick: onEdit, show: showEdit },
    { icon: Eye, label: 'View', onClick: onView, show: showView },
    { icon: Copy, label: 'Copy', onClick: onCopy, show: showCopy },
    { icon: Share, label: 'Share', onClick: onShare, show: showShare },
    { icon: Download, label: 'Download', onClick: onDownload, show: showDownload },
    { icon: Trash2, label: 'Delete', onClick: onDelete, show: showDelete },
  ].filter(item => item.show);

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-[#0D0D0D] border border-gray-800 rounded-lg shadow-lg py-1 min-w-[160px]"
      style={{
        left: adjustedX,
        top: adjustedY,
      }}
    >
      {menuItems.map((item, index) => (
        <button
          key={index}
          onClick={() => {
            item.onClick();
            onClose();
          }}
          className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-gray-300 hover:text-white hover:bg-[#1e1e1e] transition-colors"
        >
          <item.icon size={16} />
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}
