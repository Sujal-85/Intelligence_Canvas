"use client";

import React from 'react';
import Image from 'next/image';
import { useScrollAnimation } from '@/hooks/use-scroll-animation';

export default function AIModelsSection() {
  const { elementRef: headerRef, isVisible: headerVisible } = useScrollAnimation();
  const { elementRef: imageRef, isVisible: imageVisible } = useScrollAnimation();

  return (
    <section id="ai-models" className="py-20 bg-black">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div 
          ref={headerRef}
          className={`text-left ml-24 mb-16 transition-all duration-1000 ease-out ${
            headerVisible 
              ? 'opacity-100 translate-y-0' 
              : 'opacity-0 translate-y-8'
          }`}
        >
          <h2 className="text-3xl md:text-4xl lg:text-4xl text-white mb-6">
            AI is complicated. We made it simple.
          </h2>
          <p className="text-2xl text-gray-400 mb-4">
            We curate the best text, image, and video models.
          </p>
          <p className="text-xl text-white">
            You bring your idea to life.
          </p>
        </div>

        {/* AI Models Image */}
        {/* <div 
          ref={imageRef}
          className={`max-w-7xl mx-auto transition-all duration-1000 ease-out delay-300 ${
            imageVisible 
              ? 'opacity-100 translate-y-0 scale-100' 
              : 'opacity-0 translate-y-8 scale-95'
          }`}
        >
          <Image
            src="https://www.florafauna.ai/_next/image?url=%2Flanding-page-riv%2Fimg%2Fbento-image.png&w=1920&q=75"
            alt="AI Models"
            width={1920}
            height={1080}
            className="h-auto w-full rounded-xl shadow-2xl"
            priority
          />
        </div> */}
      </div>
    </section>
  );
}
