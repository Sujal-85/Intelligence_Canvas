"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Menu, X } from 'lucide-react';

interface HeaderProps {
  onGoToApp?: () => void;
}

const Header = ({ onGoToApp }: HeaderProps) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header 
      className={`fixed w-[1300px] top-5 left-1/2 transform -translate-x-1/2 rounded-3xl z-50 transition-all duration-300 ${
        isScrolled 
          ? 'bg-gradient-to-r from-white/10 via-gray-600/20 to-black/30 backdrop-blur-md border border-white/10' 
          : 'bg-gradient-to-r from-white/10 via-gray-600/20 to-black/30 backdrop-blur-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <Image
                src="/images/logo.png"
                alt="Lookover logo"
                width={30}
                height={30}
                className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 object-cover"
              />
            <span className="text-lg sm:text-xl font-bold tracking-wider text-white font-serif">
              Lookover
            </span>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-6 xl:space-x-8">
            <a 
              href="#" 
              className="text-gray-300 hover:text-white transition-colors duration-200 text-sm"
            >
              Pricing
            </a>
            <a 
              href="#" 
              className="text-gray-300 hover:text-white transition-colors duration-200 text-sm"
            >
              Teams
            </a>
            <a 
              href="#community" 
              className="text-gray-300 hover:text-white transition-colors duration-200 text-sm"
            >
              Community
            </a>
            <a 
              href="#" 
              className="text-gray-300 hover:text-white transition-colors duration-200 text-sm"
            >
              Docs
            </a>
            <a 
              href="#" 
              className="text-gray-300 hover:text-white transition-colors duration-200 text-sm"
            >
              Manifesto
            </a>
            <a 
              href="#" 
              className="text-gray-300 hover:text-white transition-colors duration-200 text-sm"
            >
              Careers
            </a>
            <Button
              onClick={onGoToApp}
              className="bg-gray-200 text-black hover:bg-gray-100 transition-colors duration-200 px-4 py-2 rounded-lg text-sm font-medium"
            >
              Get started for free
            </Button>
          </nav>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-white p-2"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-gradient-to-r from-white/20 via-gray-800/30 to-black/40 backdrop-blur-md border-t border-white/10">
            <nav className="px-4 py-4 space-y-4">
              <a 
                href="#" 
                className="block text-gray-300 hover:text-white transition-colors duration-200 text-sm py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Pricing
              </a>
              <a 
                href="#" 
                className="block text-gray-300 hover:text-white transition-colors duration-200 text-sm py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Teams
              </a>
              <a 
                href="#community" 
                className="block text-gray-300 hover:text-white transition-colors duration-200 text-sm py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Community
              </a>
              <a 
                href="#" 
                className="block text-gray-300 hover:text-white transition-colors duration-200 text-sm py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Docs
              </a>
              <a 
                href="#" 
                className="block text-gray-300 hover:text-white transition-colors duration-200 text-sm py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Manifesto
              </a>
              <a 
                href="#" 
                className="block text-gray-300 hover:text-white transition-colors duration-200 text-sm py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Careers
              </a>
              <Button
                onClick={() => {
                  onGoToApp?.();
                  setIsMobileMenuOpen(false);
                }}
                className="w-full bg-gray-200 text-black hover:bg-gray-100 transition-colors duration-200 px-4 py-2 rounded-lg text-sm font-medium"
              >
                Get started for free
              </Button>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
