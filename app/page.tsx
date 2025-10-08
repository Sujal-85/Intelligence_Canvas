"use client"

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import FloraLandingPage from '@/components/hero-section';
import ImageUISection from '@/components/image-ui-section';
import CommunitySection from '@/components/community-section';
import AIModelsSection from '@/components/ai-models-section';
import Footer from '@/components/footer';
import AuthModal from '@/components/auth-modal';
import Header from '@/components/header';
import { User } from '@/lib/auth';
import Image from 'next/image';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const handleGoToApp = () => {
    setShowAuthModal(true);
  };

  const handleAuthenticated = (user: User) => {
    setShowAuthModal(false);
    setIsNavigating(true);
    // Add a small delay to show the loader
    setTimeout(() => {
      router.push('/dashboard');
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Fixed Header */}
      <Header onGoToApp={handleGoToApp} />
      
      {/* Navigation Loader */}
      {isNavigating && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-white text-lg font-medium">Loading Workflow Canvas...</p>
            <p className="text-gray-400 text-sm mt-2">Preparing your creative workspace</p>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthenticated={handleAuthenticated}
      />
      
      <FloraLandingPage onGoToApp={handleGoToApp} />
      <ImageUISection />
      <CommunitySection />
      <AIModelsSection />
      
      {/* Image above footer */}
      <div className="w-full flex justify-center -mt-48">
        <Image
          src="https://user-gen-media-assets.s3.amazonaws.com/gpt4o_images/9cbf7119-7a53-47a5-8d84-cb2b7cd22aca.png"
          alt="Workflow reference image"
          width={1200}
          height={200}
          className="max-w-full h-auto rounded-lg shadow-lg"
        />
      </div>

      {/* New Medium Section */}
      <section className="py-20 -mt-64 bg-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            {/* Left side text */}
            <div className="text-left">
              <h2 className="text-xl md:text-3xl lg:text-3xl text-white font-medium">
                A new medium needs a new canvas.
              </h2>
            </div>

            {/* Right side buttons */}
            <div className="flex items-center space-x-6">
              <Button
                onClick={handleGoToApp}
                className="bg-white text-black hover:bg-gray-100 transition-colors duration-200 px-6 py-3 rounded-lg font-medium"
              >
                Get started for free
              </Button>
              <a 
                href="#" 
                className="text-white hover:text-gray-300 transition-colors duration-200 flex items-center space-x-2 font-medium"
              >
                <span>Book a demo</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>
      
      <Footer />
    </div>
  );
}