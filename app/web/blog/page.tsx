
"use client";

import React, { useEffect, useState } from 'react';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';

type Blog = {
  id: number;
  title: string;
  content: string;
};

export default function BlogListPage() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  usePageTracking();

  useEffect(() => {
    fetch('/api/blogs')
      .then((res) => res.json())
      .then((data) => {
        setBlogs(data);
        setLoading(false);
      });
  }, []);

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="max-w-2xl mx-auto py-8">
        <h1 className="text-3xl font-bold mb-6 text-center">Blogs</h1>
        {loading ? (
          <div className="text-center">Loading...</div>
        ) : blogs.length === 0 ? (
          <div className="text-center text-gray-500">No blogs found.</div>
        ) : (
          <div className="space-y-6">
            {blogs.map((blog) => (
              <div key={blog.id} className="bg-white rounded shadow p-6">
                <h2 className="text-xl font-semibold mb-2">{blog.title}</h2>
                <p className="text-gray-700">{blog.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      
      <Footer />
    </>
  );
}
