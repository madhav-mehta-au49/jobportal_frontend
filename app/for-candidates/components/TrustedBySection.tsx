'use client';

import React from 'react';
import Image from 'next/image';

export default function TrustedBySection() {
  const companies = [
    { name: 'Google', logo: '/company-logos/google.svg' },
    { name: 'Microsoft', logo: '/company-logos/microsoft.svg' },
    { name: 'Amazon', logo: '/company-logos/amazon.svg' },
    { name: 'Apple', logo: '/company-logos/apple.svg' },
    { name: 'Facebook', logo: '/company-logos/facebook.svg' },
    { name: 'Netflix', logo: '/company-logos/netflix.svg' },
  ];

  return (
    <section className="py-12 bg-joblumin-neutral-light">
      <div className="max-w-[1200px] mx-auto px-5">
        <div className="text-center mb-8">
          <p className="text-sm text-joblumin-text-muted font-medium uppercase tracking-wider mb-4">
            Trusted by professionals at
          </p>
        </div>

        <div className="flex flex-wrap justify-center items-center gap-8 lg:gap-12 opacity-70">
          {companies.map((company, index) => (
            <div
              key={company.name}
              className="bg-white/20 backdrop-blur-md rounded-lg p-4 hover:bg-white/30 transition-all duration-300"
            >
              {/* Placeholder for company logos */}
              <div className="w-24 h-12 bg-gray-300 rounded flex items-center justify-center">
                <span className="text-xs text-gray-600 font-medium">{company.name}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-8">
          <p className="text-sm text-joblumin-text-muted">
            Join 50,000+ professionals who found their dream jobs through our platform
          </p>
        </div>
      </div>
    </section>
  );
}