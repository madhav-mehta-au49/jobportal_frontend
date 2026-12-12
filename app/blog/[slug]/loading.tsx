export default function Loading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-blue-100 to-gray-100">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Navigation Skeleton */}
        <div className="mb-6">
          <div className="h-6 bg-gray-300 rounded w-32 animate-pulse"></div>
        </div>

        {/* Featured Image Skeleton */}
        <div className="mb-8 rounded-2xl overflow-hidden shadow-xl">
          <div className="w-full h-64 md:h-96 bg-gray-300 animate-pulse"></div>
        </div>

        {/* Article Content Skeleton */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 mb-8">
          {/* Category Skeleton */}
          <div className="mb-4">
            <div className="h-6 bg-blue-200 rounded-full w-24 animate-pulse"></div>
          </div>

          {/* Title Skeleton */}
          <div className="space-y-3 mb-6">
            <div className="h-8 bg-gray-300 rounded w-full animate-pulse"></div>
            <div className="h-8 bg-gray-300 rounded w-3/4 animate-pulse"></div>
          </div>

          {/* Excerpt Skeleton */}
          <div className="space-y-2 mb-6">
            <div className="h-5 bg-gray-200 rounded w-full animate-pulse"></div>
            <div className="h-5 bg-gray-200 rounded w-5/6 animate-pulse"></div>
          </div>

          {/* Meta Information Skeleton */}
          <div className="flex flex-wrap gap-4 mb-8 pb-6 border-b border-gray-200">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
            ))}
          </div>

          {/* Content Skeleton */}
          <div className="space-y-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-4 bg-gray-200 rounded animate-pulse" style={{
                width: `${Math.random() * 40 + 60}%`
              }}></div>
            ))}
          </div>

          {/* Tags Skeleton */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="flex items-center gap-2 flex-wrap">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-6 bg-gray-200 rounded-full w-16 animate-pulse"></div>
              ))}
            </div>
          </div>

          {/* Share Buttons Skeleton */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="h-4 bg-gray-200 rounded w-32 animate-pulse"></div>
              <div className="flex gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-8 bg-gray-200 rounded w-20 animate-pulse"></div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Author Bio Skeleton */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 mb-8">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 bg-gray-300 rounded-full animate-pulse"></div>
            <div className="flex-1 space-y-2">
              <div className="h-6 bg-gray-300 rounded w-48 animate-pulse"></div>
              <div className="space-y-1">
                <div className="h-4 bg-gray-200 rounded w-full animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"></div>
              </div>
              <div className="h-4 bg-blue-200 rounded w-32 animate-pulse"></div>
            </div>
          </div>
        </div>

        {/* Comments Skeleton */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8">
          <div className="h-8 bg-gray-300 rounded w-40 animate-pulse mb-6"></div>
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="border-b border-gray-200 pb-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-4 bg-gray-300 rounded w-24 animate-pulse"></div>
                  <div className="h-3 bg-gray-200 rounded w-20 animate-pulse"></div>
                </div>
                <div className="space-y-1">
                  <div className="h-4 bg-gray-200 rounded w-full animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3 animate-pulse"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}