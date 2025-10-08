"use client";

import React from 'react';
import Image from 'next/image';
import { useScrollAnimation } from '@/hooks/use-scroll-animation';

export default function CommunitySection() {
  const { elementRef: headerRef, isVisible: headerVisible } = useScrollAnimation();
  const { elementRef: cardsRef, isVisible: cardsVisible } = useScrollAnimation();

  return (
    <section id="community" className="py-16 bg-black">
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
            Find your Flow.
          </h2>
          <p className="text-xl text-gray-400 mb-6">
            Explore the Community to find a workflow that<br/>fits your needs.
          </p>
          <button className="bg-white text-black px-6 py-3 rounded-xl font-medium hover:bg-gray-100 transition-all hover:scale-105">
            Explore Community
          </button>
        </div>

        {/* Content Cards Grid */}
        <div 
          ref={cardsRef}
          className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto transition-all duration-1000 ease-out delay-300 ${
            cardsVisible 
              ? 'opacity-100 translate-y-0 scale-100' 
              : 'opacity-0 translate-y-8 scale-95'
          }`}
        >
          {/* Card 1 - Sneaker Design */}
          <div className=" rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow">
            <div className="aspect-square relative">
              <Image
                src="https://ik.imagekit.io/ff5bkg98p/node-inputs/2025/8/13/502913/749591ad-15eb-435f-8b2e-87a2ccb00746_YzwKSXvev.png?tr=w-350,h-350"
                alt="Sneaker Design Iteration"
                fill
                className="object-cover"
              />
            </div>
            <div className="p-4">
              <h3 className="font-medium text-white mb-1">Sneaker Design Iteration</h3>
              <p className="text-sm text-white">@lookover</p>
            </div>
          </div>

          {/* Card 2 - Character Concept */}
          <div className=" rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow">
            <div className="aspect-square relative">
              <Image
                src="https://ik.imagekit.io/ff5bkg98p/node-inputs/2025/8/13/502926/4120af16-5ac5-4934-a138-14bef07873bc_JkHur5rkv.jpeg?tr=w-350,h-350"
                alt="Ideogram Character Concept"
                fill
                className="object-cover"
              />
            </div>
            <div className="p-4">
              <h3 className="font-medium text-white mb-1">Ideogram Character Consi...</h3>
              <p className="text-sm text-white">@lookover</p>
            </div>
          </div>

          {/* Card 3 - Scene Enhancement */}
          <div className=" rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow">
            <div className="aspect-square relative">
              <Image
                src="https://ik.imagekit.io/ff5bkg98p/8030d387-5d31-49c6-b1ca-406f1461e2e8_PfARDqvwo.png?tr=w-350,h-350"
                alt="Aleph Adaptive Scene Enhancement"
                fill
                className="object-cover"
              />
            </div>
            <div className="p-4">
              <h3 className="font-medium text-white mb-1">Aleph - Adaptive Scene E...</h3>
              <p className="text-sm text-white">@lookover</p>
            </div>
          </div>

          {/* Card 4 - Storyboard to Video */}
          <div className=" rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow">
            <div className="aspect-square relative">
              <Image
                src="https://ik.imagekit.io/ff5bkg98p/0fbd8c80-7b84-4778-8d82-b4996cee3feb_xKeElxmkR.png?tr=w-350,h-350"
                alt="Storyboard Sketch to Veo3"
                fill
                className="object-cover"
              />
            </div>
            <div className="p-4">
              <h3 className="font-medium text-white mb-1">Storyboard Sketch to Veo3</h3>
              <p className="text-sm text-white">@lookover</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
