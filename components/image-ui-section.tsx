"use client";

import React from 'react';
import Image from 'next/image';
import { useScrollAnimation } from '@/hooks/use-scroll-animation';

export default function ImageUISection() {
  const { elementRef: headerRef, isVisible: headerVisible } = useScrollAnimation();
  const { elementRef: videoRef, isVisible: videoVisible } = useScrollAnimation();
  const { elementRef: teamHeaderRef, isVisible: teamHeaderVisible } = useScrollAnimation();
  const { elementRef: teamVideoRef, isVisible: teamVideoVisible } = useScrollAnimation();

  return (
    <>
    <section id="features" className="p-16 bg-black">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div 
          ref={headerRef}
          className={`text-left ml-24 mb-8 transition-all duration-1000 ease-out ${
            headerVisible 
              ? 'opacity-100 translate-y-0' 
              : 'opacity-0 translate-y-8'
          }`}
        >
          <h2 className="text-3xl md:text-4xl lg:text-4xl text-white mb-6">
            Create at the <span className="italic">speed of thought</span>
          </h2>
          <p className="text-2xl text-white mb-4">
            Ideate, iterate, and explore faster than ever <br/> before.
          </p>
          <p className="text-xl text-gray-400">
            All of the top text, image, and video AI models<br/>in one infinite canvas.
          </p>
        </div>

        <div 
          ref={headerRef}
          className={`text-left ml-24 mt-8 transition-all duration-1000 ease-out delay-200 ${
            headerVisible 
              ? 'opacity-100 translate-y-0' 
              : 'opacity-0 translate-y-8'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-start space-y-4 sm:space-y-0 sm:space-x-6">
            <button className="bg-white text-black px-4 py-2 rounded-xl font-small hover:bg-gray-100 transition-all hover:scale-105">
              Try for free
            </button>
            <button className="text-gray-400 hover:text-white transition-colors flex items-center space-x-2">
              <span>Book a demo</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </button>
          </div>
        </div>

                                   {/* Video Display */}
          <div 
            ref={videoRef}
            className={`relative max-w-2xl mx-auto transition-all duration-1000 ease-out delay-300 ${
              videoVisible 
                ? 'opacity-100 translate-y-0 scale-100' 
                : 'opacity-0 translate-y-8 scale-95'
            }`}
          >
            <div className="rounded-2xl mt-4 shadow-5xl">
               <video 
                 autoPlay 
                 loop 
                 playsInline 
                 muted 
                 className="w-xl h-auto rounded-lg shadow-2xl drop-shadow-2xl shadow-gray-900"
               >
                <source src="https://ik.imagekit.io/ff5bkg98p/landing-page-assets/speedofthought.webm/ik-video.mp4?updatedAt=1740676411152" type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>
          </div>
        
      </div>
    </section>

    {/* Team Collaboration Section */}
    <section className="py-20 bg-black">
    <div className="container mx-auto px-4">
             {/* Section Header */}
       <div 
         ref={teamHeaderRef}
         className={`text-left ml-24 mb-16 transition-all duration-1000 ease-out ${
           teamHeaderVisible 
             ? 'opacity-100 translate-y-0' 
             : 'opacity-0 translate-y-8'
         }`}
       >
         <h2 className="text-3xl md:text-4xl lg:text-4xl text-white mb-6">
           Bring the whole team
         </h2>
         <p className="text-2xl text-gray-400 mb-4">
           Collaborate in real-time using all of your<br/> favorite AI tools.
         </p>
       </div>

      {/* Bottom CTA */}
      <div className="text-left ml-[100px] -mt-8">
        <div className="flex flex-col sm:flex-row items-center space-y-1 sm:space-y-0 sm:space-x-6">
          {/* <button className="bg-white text-black px-2 py-2 rounded-xl font-medium hover:bg-gray-100 transition-all hover:scale-105">
            Try for free
          </button> */}
          <button className="text-gray-400 hover:text-white transition-colors flex items-center space-x-2">
            <span>Book a demo</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </button>
        </div>
      </div>

             {/* Video Display */}
       <div 
         ref={teamVideoRef}
         className={`relative max-w-2xl mx-auto transition-all duration-1000 ease-out delay-300 ${
           teamVideoVisible 
             ? 'opacity-100 translate-y-0 scale-100' 
             : 'opacity-0 translate-y-8 scale-95'
         }`}
       >
         <div className="rounded-2xl shadow-5xl">
           <video 
             autoPlay 
             loop 
             playsInline 
             muted 
             className="w-xl h-auto rounded-lg shadow-2xl drop-shadow-2xl shadow-gray-900"
           >
             
             <source src="https://ik.imagekit.io/ff5bkg98p/landing-page-assets/collab.webm/ik-video.mp4?updatedAt=1740676410819" type="video/mp4" />
             Your browser does not support the video tag.
           </video>
         </div>
       </div>

      
    </div>
  </section>
  </>
  );
}
