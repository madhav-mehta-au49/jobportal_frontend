'use client';

import React, { useState } from 'react';
import { Play, Users, TrendingUp, Star } from 'lucide-react';

export default function VideoSection() {
    const [activeVideo, setActiveVideo] = useState('tour');
    const [isPlaying, setIsPlaying] = useState(false);

    const videos = [
        {
            id: 'tour',
            title: 'Platform Tour',
            description: '3 min overview of all features',
            videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&modestbranding=1',
            thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
            duration: '3:24'
        },
        {
            id: 'success',
            title: 'Success Story',
            description: 'How TechCorp hired 15 developers in 6 weeks',
            videoUrl: 'https://www.youtube.com/embed/ScMzIvxBSi4?autoplay=1&rel=0&modestbranding=1',
            thumbnail: 'https://img.youtube.com/vi/ScMzIvxBSi4/maxresdefault.jpg',
            duration: '2:45'
        },
        {
            id: 'howto',
            title: 'How It Works',
            description: 'Step-by-step candidate matching process',
            videoUrl: 'https://www.youtube.com/embed/jNQXAC9IVRw?autoplay=1&rel=0&modestbranding=1',
            thumbnail: 'https://img.youtube.com/vi/jNQXAC9IVRw/maxresdefault.jpg',
            duration: '4:12'
        }
    ];

    return (
        <section className="py-16 lg:py-24 bg-white relative overflow-hidden">
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-5">
                <div className="absolute inset-0" style={{
                    backgroundImage: `radial-gradient(circle at 1px 1px, #14B8A6 1px, transparent 0)`,
                    backgroundSize: '50px 50px'
                }}></div>
            </div>

            <div className="relative z-10 max-w-6xl mx-auto px-5">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                    {/* Left Content */}
                    <div className="text-joblumin-text-primary space-y-8">
                        <div>
                            <h2 className="text-3xl lg:text-4xl font-bold mb-6 text-joblumin-text-primary">
                                Watch How Our Platform
                                <span className="block bg-gradient-to-r from-joblumin-primary-teal to-joblumin-bright-coral bg-clip-text text-transparent">
                                    Transforms Hiring
                                </span>
                            </h2>

                            <p className="text-lg text-joblumin-text-secondary leading-relaxed mb-8">
                                See real employers share their success stories and get an inside look at how our advanced platform makes hiring effortless and effective.
                            </p>
                        </div>

                        {/* Video Tabs */}
                        <div className="space-y-4">
                            {videos.map((video) => (
                                <button
                                    key={video.id}
                                    onClick={() => {
                                        setActiveVideo(video.id);
                                        setIsPlaying(false); // Reset to thumbnail when changing videos
                                    }}
                                    className={`w-full text-left p-4 rounded-xl transition-all duration-300 border ${activeVideo === video.id
                                            ? 'bg-joblumin-primary-teal/10 border-joblumin-primary-teal backdrop-blur-md'
                                            : 'bg-gray-50 border-gray-200 hover:bg-joblumin-primary-teal/5 hover:border-joblumin-primary-teal/40'
                                        }`}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`w-3 h-3 rounded-full ${activeVideo === video.id ? 'bg-joblumin-primary-teal' : 'bg-gray-400'
                                            }`} />
                                        <div className="flex-1">
                                            <h3 className="font-semibold text-joblumin-text-primary mb-1">{video.title}</h3>
                                            <p className="text-sm text-joblumin-text-muted">{video.description}</p>
                                        </div>
                                        <span className="text-xs text-joblumin-text-muted font-mono">{video.duration}</span>
                                    </div>
                                </button>
                            ))}
                        </div>


                    </div>

                    {/* Right Video Player */}
                    <div className="relative">
                        <div className="relative bg-gray-50 rounded-2xl p-6 border border-gray-200 shadow-lg">
                            {/* Video Player */}
                            <div className="relative aspect-video bg-gradient-to-br from-joblumin-dark-navy to-joblumin-deep-blue rounded-xl overflow-hidden">
                                {!isPlaying ? (
                                    // Thumbnail View
                                    <div
                                        className="absolute inset-0 cursor-pointer group"
                                        onClick={() => setIsPlaying(true)}
                                        style={{
                                            backgroundImage: `url(${videos.find(v => v.id === activeVideo)?.thumbnail})`,
                                            backgroundSize: 'cover',
                                            backgroundPosition: 'center'
                                        }}
                                    >
                                        {/* Overlay */}
                                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                                            <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300 border-2 border-white/30">
                                                <Play className="w-8 h-8 text-white ml-1" fill="currentColor" />
                                            </div>
                                        </div>

                                        {/* Video Info Overlay */}
                                        <div className="absolute bottom-4 left-4 right-4">
                                            <div className="bg-black/70 backdrop-blur-sm rounded-lg p-3">
                                                <h3 className="font-semibold text-white text-sm mb-1">
                                                    {videos.find(v => v.id === activeVideo)?.title}
                                                </h3>
                                                <p className="text-white/80 text-xs">
                                                    {videos.find(v => v.id === activeVideo)?.description}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Duration Badge */}
                                        <div className="absolute top-4 right-4">
                                            <span className="bg-black/70 text-white px-2 py-1 rounded text-xs font-mono">
                                                {videos.find(v => v.id === activeVideo)?.duration}
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                    // Iframe Video Player
                                    <iframe
                                        src={videos.find(v => v.id === activeVideo)?.videoUrl}
                                        title={videos.find(v => v.id === activeVideo)?.title}
                                        className="w-full h-full rounded-xl"
                                        frameBorder="0"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                    />
                                )}
                            </div>

                            {/* Video Controls */}
                            <div className="flex items-center justify-between mt-4 px-2">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                                    <span className="text-white/80 text-sm">Watch Now</span>
                                </div>
                                <div className="flex items-center gap-4 text-white/60 text-sm">
                                    <span>👁️ 12.5K views</span>
                                    <span>👍 98% liked</span>
                                </div>
                            </div>
                        </div>

                        {/* Floating Elements */}
                        <div className="absolute -top-4 -right-4 w-16 h-16 bg-joblumin-accent-yellow rounded-full flex items-center justify-center shadow-2xl">
                            <Play className="w-6 h-6 text-joblumin-dark-navy" fill="currentColor" />
                        </div>
                        <div className="absolute -bottom-6 -left-6 w-12 h-12 bg-joblumin-seafoam-green rounded-full flex items-center justify-center shadow-xl">
                            <Star className="w-5 h-5 text-white" fill="currentColor" />
                        </div>
                    </div>
                </div>


            </div>
        </section>
    );
}