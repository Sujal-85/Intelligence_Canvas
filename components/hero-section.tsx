"use client";
import React, { useState, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';

interface FloraLandingPageProps {
  onGoToApp?: () => void;
}

const FloraLandingPage = ({ onGoToApp }: FloraLandingPageProps) => {
  const [isLoading, setIsLoading] = useState(true);

  // Simulate loading or wait for critical assets
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000); // Simulate 2s loading

    const video = document.querySelector('video');
    if (video) {
      video.addEventListener('loadeddata', () => {
        setIsLoading(false);
      });
    }

    return () => clearTimeout(timer);
  }, []);

  // Split heading text into individual letters for staggered animation
  const headingText = "Your intelligent canvas.".split('');
  const subheadingText = "Every creative AI tool, thoughtfully connected.".split(' ');

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden pt-16 sm:pt-20">
      <style jsx>{`
        @keyframes marquee {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-100%);
          }
        }

        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        @keyframes fadeSlideUp {
          0% {
            opacity: 0;
            transform: translateY(20px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes letterFade {
          0% {
            opacity: 0;
            transform: translateY(10px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes buttonPop {
          0% {
            opacity: 0;
            transform: scale(0.9);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }

        .marquee {
          display: flex;
          animation: marquee 15s linear infinite;
        }

        .marquee:hover {
          animation-play-state: paused;
        }

        .marquee-container {
          overflow: hidden;
          white-space: nowrap;
          position: relative;
        }

        .marquee-container:before,
        .marquee-container:after {
          position: absolute;
          top: 0;
          width: 50px;
          height: 100%;
          content: "";
          z-index: 2;
          pointer-events: none;
        }

        .marquee-container:before {
          left: 0;
          background: linear-gradient(to right, black, transparent);
        }

        .marquee-container:after {
          right: 0;
          background: linear-gradient(to left, black, transparent);
        }

        .loader {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: black;
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 50;
          opacity: 1;
          transition: opacity 0.5s ease-out;
        }

        .loader.hidden {
          opacity: 0;
          pointer-events: none;
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid #ffffff;
          border-top: 4px solid #10b981;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        .letter {
          display: inline-block;
          animation: letterFade 0.6s ease-out forwards;
        }

        .word {
          display: inline-block;
          margin-right: 0.5rem;
          animation: fadeSlideUp 0.8s ease-out forwards;
        }

        .cta-button {
          animation: buttonPop 0.5s ease-out forwards;
        }

        /* Staggered animation delays for letters */
        ${headingText.map((_, index) => `
          .letter:nth-child(${index + 1}) {
            animation-delay: ${index * 0.05}s;
          }
        `).join('')}

        /* Staggered animation delays for words in subheading */
        ${subheadingText.map((_, index) => `
          .word:nth-child(${index + 1}) {
            animation-delay: ${0.5 + index * 0.1}s;
          }
        `).join('')}
      `}</style>

      {/* Loading Animation */}
      <div className={`loader ${!isLoading ? 'hidden' : ''}`}>
        <div className="spinner"></div>
      </div>

      {/* Main Content */}
      {!isLoading && (
        <>
          {/* Announcement Banner */}
          <div className="relative z-10 flex justify-center mt-8 sm:mt-12 lg:mt-20 mb-8 sm:mb-12 px-4">
            <div className="bg-green-900/30 border border-green-800/50 rounded-full px-4 sm:px-6 py-2 sm:py-3 flex items-center space-x-2 sm:space-x-3 backdrop-blur-sm max-w-full">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse flex-shrink-0"></div>
              <span className="text-xs sm:text-sm text-green-100 text-center">FLORA raises $6.5m and launches Team workspaces</span>
              <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 text-green-400 flex-shrink-0" />
            </div>
          </div>

          {/* Main Content */}
          <div className="relative z-10 flex flex-col items-center text-center px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
            <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-4 sm:mb-6">
              {headingText.map((char, index) => (
                <span key={index} className="letter">
                  {char === ' ' ? '\u00A0' : char}
                </span>
              ))}
            </h1>

            <p className="text-base fill:text-lg md:text-xl text-gray-400 mb-8 sm:mb-12 lg:mb-16 max-w-sm sm:max-w-md lg:max-w-xl font-light">
              {subheadingText.map((word, index) => (
                <span key={index} className="word">
                  {word}
                </span>
              ))}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-row sm:flex-row items-center space-y-1 sm:space-y-0 -space-x-4 sm:space-x-4 lg:space-x-6 mb-12 sm:mb-16 w-full sm:w-auto">
              <button 
                className="cta-button bg-white text-black px-2 sm:px-4 py-2 sm:py-2 rounded-xl text-sm sm:text-lg font-medium hover:bg-gray-100 transition-all hover:scale-105 w-40 sm:w-auto" 
                style={{ animationDelay: '0.8s' }}
                onClick={onGoToApp}
              >
                Go to app
              </button>
              <button className="cta-button text-white border-none sm:px-8 py-3 sm:py-3.5 rounded-none text-sm sm:text-lg font-medium hover:border-gray-400 transition-all hover:underline flex items-center justify-center space-x-2 w-full sm:w-auto" style={{ animationDelay: '1s' }}>
                <span>Book a demo</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            {/* Trust Section with Marquee */}
            <div className="w-full -mx-2 sm:-mx-4 lg:-mx-2">
              <div className="max-w-full basis-full px-1 sm:px-2 lg:px-4">
                <div className="flex flex-col items-center justify-center gap-6 sm:gap-4 lg:gap-4">
                  <p className="text-sm sm:text-base text-center font-medium text-gray-400">
                    Trusted by top creatives at
                  </p>

                  {/* <div className="marquee-container w-full opacity-100">
                    <div className="marquee">
                      <div className="flex select-none items-center min-w-max">
                        <Image className="mr-5 h-[32px] lg:mr-10 lg:h-[22px]" alt="Pentagram" src="https://www.florafauna.ai/landing-page-riv/svg/levi.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Alibaba" src="https://www.florafauna.ai/landing-page-riv/svg/pentagram.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="NYU" src="https://www.florafauna.ai/landing-page-riv/svg/nyu.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Harvey" src="https://www.florafauna.ai/landing-page-riv/svg/levi.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Levi's" src="https://www.florafauna.ai/landing-page-riv/svg/harvey.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="NBC" src="https://www.florafauna.ai/landing-page-riv/svg/nbc.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Stanford Design School" src="https://www.florafauna.ai/landing-page-riv/svg/MSCHF.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="USC" src="https://www.florafauna.ai/landing-page-riv/svg/milk.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="MSCHF" src="https://www.florafauna.ai/landing-page-riv/svg/instrument.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Milk Design" src="https://www.florafauna.ai/landing-page-riv/svg/seedhealth.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Instrument" src="https://www.florafauna.ai/landing-page-riv/svg/stanford-d-school.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Sing Sing" src="https://www.florafauna.ai/landing-page-riv/svg/levi.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Seed Health" src="https://www.florafauna.ai/landing-page-riv/svg/nyu.svg" width={80} height={18} />

                      
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Pentagram" src="https://www.florafauna.ai/landing-page-riv/svg/levi.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Alibaba" src="https://www.florafauna.ai/landing-page-riv/svg/pentagram.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="NYU" src="https://www.florafauna.ai/landing-page-riv/svg/nyu.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Harvey" src="https://www.florafauna.ai/landing-page-riv/svg/levi.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Levi's" src="https://www.florafauna.ai/landing-page-riv/svg/harvey.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="NBC" src="https://www.florafauna.ai/landing-page-riv/svg/nbc.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Stanford Design School" src="https://www.florafauna.ai/landing-page-riv/svg/MSCHF.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="USC" src="https://www.florafauna.ai/landing-page-riv/svg/milk.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="MSCHF" src="https://www.florafauna.ai/landing-page-riv/svg/instrument.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Milk Design" src="https://www.florafauna.ai/landing-page-riv/svg/seedhealth.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Instrument" src="https://www.florafauna.ai/landing-page-riv/svg/stanford-d-school.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Sing Sing" src="https://www.florafauna.ai/landing-page-riv/svg/levi.svg" width={80} height={18} />
                        <Image className="mr-5 h-[18px] lg:mr-10 lg:h-[22px]" alt="Seed Health" src="https://www.florafauna.ai/landing-page-riv/svg/nyu.svg" width={80} height={18} />
                      </div>
                    </div>
                  </div>*/}
                </div>
              </div>
            </div>
          </div> 

          {/* Hero Video Section */}
          <div className="flex justify-center items-center px-4 mt-12 sm:mt-16 lg:mt-20 mb-12 sm:mb-16 lg:mb-20">
            <div className="w-full max-w-4xl mx-auto">
              <video autoPlay loop playsInline muted className="h-auto w-full rounded-lg shadow-2xl">
                <source src="https://ik.imagekit.io/ff5bkg98p/landing-page-assets/hero.webm/ik-video.mp4?updatedAt=1740676416770" type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>
          </div>

          
        </>
      )}
    </div>
  );
};

export default FloraLandingPage;