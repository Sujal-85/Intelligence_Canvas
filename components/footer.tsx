import React from 'react';
import Link from 'next/link';
import { Twitter, Linkedin, Youtube, Instagram } from 'lucide-react';
import Image from 'next/image';
import { useScrollAnimation } from '@/hooks/use-scroll-animation';

export default function Footer() {
  const { elementRef: footerRef, isVisible: footerVisible } = useScrollAnimation();

  return (
    <footer 
      ref={footerRef}
      className={`bg-black text-gray-400 -mt-12 py-8 transition-all duration-1000 ease-out ${
        footerVisible 
          ? 'opacity-100 translate-y-0' 
          : 'opacity-0 translate-y-8'
      }`}
    >
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
          {/* Left side - Logo and Copyright */}
          <div className="flex items-center space-x-4 mb-6 md:mb-0">
            {/* lookover Logo - 2x2 grid of squares */}
            <Image
                src="/images/logo.png"
                alt="Lookover logo"
                width={30}
                height={30}
                className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 object-cover"
              />
            
            {/* Copyright text */}
            <div className="text-sm">
              <div>Lookover ©2025.</div>
              <div>All rights reserved.</div>
            </div>
          </div>
          
          {/* Right side - Navigation and Social Icons */}
          <div className="flex flex-col items-end space-y-4">
            {/* Navigation links */}
            <nav className="flex space-x-6 text-sm">
              <Link href="/manifesto" className="hover:text-white transition-colors">
                Manifesto
              </Link>
              <Link href="/docs" className="hover:text-white transition-colors">
                Docs
              </Link>
              <Link href="/careers" className="hover:text-white transition-colors">
                Careers
              </Link>
              <Link href="/terms" className="hover:text-white transition-colors">
                Terms
              </Link>
              <Link href="/status" className="hover:text-white transition-colors">
                Status
              </Link>
            </nav>
            
            {/* Social media icons */}
            <div className="flex space-x-4">
              <Link 
                href="https://twitter.com" 
                aria-label="Follow us on X (Twitter)" 
                className="text-gray-600 hover:text-white transition-colors"
              >
                <Twitter size={20} />
              </Link>
              <Link 
                href="https://linkedin.com" 
                aria-label="Connect with us on LinkedIn" 
                className="text-gray-600 hover:text-white transition-colors"
              >
                <Linkedin size={20} />
              </Link>
              <Link 
                href="https://youtube.com" 
                aria-label="Subscribe to our YouTube channel" 
                className="text-gray-600 hover:text-white transition-colors"
              >
                <Youtube size={20} />
              </Link>
              <Link 
                href="https://instagram.com" 
                aria-label="Follow us on Instagram" 
                className="text-gray-600 hover:text-white transition-colors"
              >
                <Instagram size={20} />
              </Link>
              <Link 
                href="https://discord.com" 
                aria-label="Join our Discord server" 
                className="text-gray-600 hover:text-white transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}