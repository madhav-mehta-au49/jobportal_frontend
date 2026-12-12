'use client';

import React from 'react';
import { Upload, Zap, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function AIResumeSignupCTA() {
  return (
    <section className="py-12 bg-gradient-to-r from-purple-600 via-pink-500 to-orange-500 relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
          backgroundSize: '40px 40px'
        }}></div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-5">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
          {/* Left Content */}
          <div className="text-white lg:w-2/3">
            <div className="inline-flex items-center px-4 py-2 bg-white/20 backdrop-blur-md rounded-full text-sm font-medium mb-4">
              <Zap className="w-4 h-4 mr-2" />
              NEW: AI-Powered Signup
            </div>
            
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">
              Skip the Forms! Upload Your Resume, We'll Do the Rest
            </h2>
            
            <p className="text-xl text-white/90 mb-6 leading-relaxed">
              Our advanced AI analyzes your resume and creates your complete profile in seconds. No typing required!
            </p>

            <div className="flex flex-wrap gap-4 items-center">
              <Link
                href="/candidate-resume-signup"
                className="group inline-flex items-center gap-3 bg-white text-purple-600 px-8 py-4 rounded-xl font-bold text-lg hover:transform hover:-translate-y-1 hover:shadow-2xl transition-all duration-300"
              >
                <Upload className="w-5 h-5" />
                Try AI Signup
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
              </Link>

              <div className="flex items-center gap-2 text-white/90">
                <div className="flex -space-x-2">
                  {[...Array(3)].map((_, i) => (
                    <div
                      key={i}
                      className="w-8 h-8 bg-gradient-to-br from-white to-gray-200 rounded-full border-2 border-purple-600"
                    ></div>
                  ))}
                </div>
                <span className="text-sm">
                  <strong>500+</strong> candidates signed up today
                </span>
              </div>
            </div>
          </div>

          {/* Right Graphic */}
          <div className="lg:w-1/3">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-400 rounded-full flex items-center justify-center">
                    <Upload className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-white">
                    <p className="font-semibold">1. Upload Resume</p>
                    <p className="text-sm text-white/70">PDF or Word</p>
                  </div>
                </div>

                <div className="h-px bg-white/20"></div>

                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-400 rounded-full flex items-center justify-center">
                    <Zap className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-white">
                    <p className="font-semibold">2. AI Analyzes</p>
                    <p className="text-sm text-white/70">Instant parsing</p>
                  </div>
                </div>

                <div className="h-px bg-white/20"></div>

                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-yellow-400 rounded-full flex items-center justify-center">
                    <ArrowRight className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-white">
                    <p className="font-semibold">3. Start Applying</p>
                    <p className="text-sm text-white/70">Profile ready!</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
