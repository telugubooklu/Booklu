"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/db/client";
import { updateBookshelfStatus } from "./actions";

export default function BookshelfDropdown({ bookId, hasBuyLink, initialStatus }: { bookId: string, hasBuyLink: boolean, initialStatus?: string }) {
  const [isPending, setIsPending] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(initialStatus || '');
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleStatusUpdate = async (status: string) => {
    setIsPending(true);
    setMessage(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setIsPending(false);
      router.push(`/login?redirectTo=/book/${bookId}`);
      return;
    }

    const result = await updateBookshelfStatus(bookId, status);
    if (result.success) {
      setCurrentStatus(status);
      setIsOpen(false);
    } else {
      setMessage(result.error || "Could not update bookshelf right now.");
    }
    setIsPending(false);
  };

  const getStatusText = () => {
    switch(currentStatus) {
      case 'planning': return 'To Read';
      case 'reading': return 'Currently Reading';
      case 'completed': return 'Completed Reading';
      case 'dnf': return 'Did not Finish';
      default: return 'Add to bookshelf';
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {message && (
        <div className="absolute -top-14 left-0 right-0 z-30 rounded-lg border border-[#8A3B43]/25 bg-white shadow-lg px-3 py-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] md:text-xs text-[#8A3B43] font-medium leading-snug">{message}</p>
            <button
              type="button"
              onClick={() => setMessage(null)}
              className="text-[#8A3B43]/70 hover:text-[#8A3B43] text-xs leading-none"
              aria-label="Dismiss message"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full bg-[#8A3B43] text-white font-semibold py-3.5 hover:bg-[#8A3B43]/90 transition-colors text-sm flex items-center justify-between px-5 group ${!hasBuyLink && !isOpen ? 'rounded-b-xl' : 'border-b border-white/10'}`}
      >
        <span className="tracking-wide">{isPending ? "Updating..." : getStatusText()}</span>
        <span className={`text-white text-sm font-light pl-4 flex items-center justify-center border-l border-white/20 leading-none pb-0.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}>▼</span>
      </button>
      
      {isOpen && (
        <div className="absolute left-0 top-full w-full bg-white border border-[#8A3B43]/20 rounded-b-xl shadow-xl transition-all duration-200 z-20 flex flex-col overflow-hidden">
          <button onClick={() => handleStatusUpdate('planning')} className={`text-left px-5 py-3 text-xs md:text-sm font-medium hover:bg-gray-50 hover:text-[#8A3B43] border-b border-gray-100 transition-colors ${currentStatus === 'planning' ? 'text-[#8A3B43] bg-gray-50' : 'text-foreground'}`}>To Read</button>
          <button onClick={() => handleStatusUpdate('reading')} className={`text-left px-5 py-3 text-xs md:text-sm font-medium hover:bg-gray-50 hover:text-[#8A3B43] border-b border-gray-100 transition-colors ${currentStatus === 'reading' ? 'text-[#8A3B43] bg-gray-50' : 'text-foreground'}`}>Currently Reading</button>
          <button onClick={() => handleStatusUpdate('completed')} className={`text-left px-5 py-3 text-xs md:text-sm font-medium hover:bg-gray-50 hover:text-[#8A3B43] border-b border-gray-100 transition-colors ${currentStatus === 'completed' ? 'text-[#8A3B43] bg-gray-50' : 'text-foreground'}`}>Completed Reading</button>
          <button onClick={() => handleStatusUpdate('dnf')} className={`text-left px-5 py-3 text-xs md:text-sm font-medium hover:bg-gray-50 hover:text-[#8A3B43] transition-colors ${currentStatus === 'dnf' ? 'text-[#8A3B43] bg-gray-50' : 'text-foreground'}`}>Did not Finish</button>
        </div>
      )}
    </div>
  );
}