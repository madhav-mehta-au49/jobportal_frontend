interface HeroSectionProps {
  children: React.ReactNode;
}

export default function HeroSectionServer({ children }: HeroSectionProps) {
  return (
    <div className="bg-gradient-to-r from-teal-700 to-blue-600 text-white overflow-hidden">
      <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16 relative max-w-full">
        {/* Decorative Elements - Hidden on mobile for cleaner look */}
        <div className="absolute top-0 right-0 w-32 h-32 sm:w-48 sm:h-48 lg:w-64 lg:h-64 bg-white opacity-5 rounded-full -translate-y-1/3 translate-x-1/3 hidden sm:block"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 sm:w-32 sm:h-32 lg:w-48 lg:h-48 bg-white opacity-5 rounded-full translate-y-1/3 -translate-x-1/3 hidden sm:block"></div>

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-4 sm:mb-6 leading-tight">
            Find Your Dream Job Today
          </h1>
          <p className="text-base sm:text-lg md:text-xl mb-8 sm:mb-10 text-blue-100 max-w-2xl mx-auto px-4 sm:px-0">
            Discover thousands of job opportunities with all the information you need to advance your career.
          </p>

          {/* Search component will be inserted here as children */}
          {children}
        </div>
      </div>
    </div>
  );
}