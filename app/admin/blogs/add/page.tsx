"use client";
import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Upload, Plus, X } from 'lucide-react';
import RichTextEditor from '../../../../components/RichTextEditor';
import { extractExcerpt, countWords, estimateReadingTime } from '../../../../utils/htmlUtils';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

// Interfaces
interface Author {
  id: number;
  name: string;
  email: string;
}

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface Tag {
  id: number;
  name: string;
  slug: string;
}

interface BlogFormData {
  // Basic fields
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  featured_image: string;
  status: 'draft' | 'published';
  author_id: number;
  category_id: number;
  tag_ids: number[];
  published_at: string;
  
  // SEO Meta Fields
  seo_title: string;
  seo_description: string;
  meta_keywords: string;
  meta_robots: string;
  canonical_url: string;
  focus_keyword: string;
  
  // Open Graph Fields
  og_title: string;
  og_description: string;
  og_image: string;
  og_type: 'article' | 'website' | 'blog';
  
  // Twitter Card Fields
  twitter_title: string;
  twitter_description: string;
  twitter_image: string;
  twitter_card: 'summary' | 'summary_large_image' | 'app' | 'player';
  
  // Social Media Fields
  facebook_app_id: string;
  twitter_site: string;
  twitter_creator: string;
  
  // Advanced Fields
  schema_data: any;
  additional_meta_tags: any;
}

export default function AddBlogPage() {
  const router = useRouter();
  const { token } = useAdminAuth();
  const [loading, setLoading] = useState(false);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [newTagName, setNewTagName] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const [categoryCreating, setCategoryCreating] = useState(false);
  
  const [formData, setFormData] = useState<BlogFormData>({
    // Basic fields
    title: '',
    slug: '',
    content: '',
    excerpt: '',
    featured_image: '',
    status: 'draft',
    author_id: 0,
    category_id: 0,
    tag_ids: [],
    published_at: '',
    
    // SEO Meta Fields
    seo_title: '',
    seo_description: '',
    meta_keywords: '',
    meta_robots: 'index,follow',
    canonical_url: '',
    focus_keyword: '',
    
    // Open Graph Fields
    og_title: '',
    og_description: '',
    og_image: '',
    og_type: 'article',
    
    // Twitter Card Fields
    twitter_title: '',
    twitter_description: '',
    twitter_image: '',
    twitter_card: 'summary_large_image',
    
    // Social Media Fields
    facebook_app_id: '',
    twitter_site: '',
    twitter_creator: '',
    
    // Advanced Fields
    schema_data: {},
    additional_meta_tags: {},
  });

  // Generate slug from title
  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  // Handle title change and auto-generate slug
  const handleTitleChange = (title: string) => {
    setFormData(prev => ({
      ...prev,
      title,
      slug: generateSlug(title),
      seo_title: title, // Auto-fill SEO title
    }));
  };

  // Fetch authors
  const fetchAuthors = async () => {
    try {
      // First try to get from backend API
      const response = await fetch('/api/admin/authors', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include', // Include httpOnly cookies
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setAuthors(data.data);
          return;
        }
      }

      // If authors endpoint fails, try to get admin users
      const usersResponse = await fetch('/api/admin/users?role=admin', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include', // Include httpOnly cookies
      });

      if (usersResponse.ok) {
        const userData = await usersResponse.json();
        if (userData.success && userData.data) {
          const authorData = userData.data.users || userData.data;
          setAuthors(authorData.map((user: any) => ({
            id: user.id,
            name: user.name || user.first_name + ' ' + user.last_name,
            email: user.email,
          })));
        }
      }
    } catch (error) {
      logger.error('Error fetching authors:', error);
      setAuthors([]);
    }
  };

  // Fetch categories
  const fetchCategories = async () => {
    logger.debug('🔄 Fetching categories...');
    try {
      // Use the options endpoint for dropdown data
      const response = await fetch('/api/admin/categories?options=true', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include', // Include httpOnly cookies
      });

      logger.debug('📡 Categories response status:', response.status);
      
      if (response.ok) {
        const apiResponse = await response.json();
        logger.debug('📦 Categories API response:', apiResponse);
        
        if (apiResponse.success && apiResponse.data) {
          // Handle paginated response (Laravel returns paginated data)
          const categoriesData = Array.isArray(apiResponse.data) 
            ? apiResponse.data 
            : apiResponse.data.data; // For paginated responses
          
          if (Array.isArray(categoriesData)) {
            logger.debug('✅ Setting categories:', categoriesData);
            setCategories(categoriesData);
          } else {
            logger.debug('⚠️ Categories data is not an array');
            setCategories([]);
          }
        } else {
          logger.debug('⚠️ Invalid API response structure');
          setCategories([]);
        }
      } else {
        logger.debug('❌ Failed to fetch categories');
        setCategories([]);
      }
    } catch (error) {
      logger.error('Error fetching categories:', error);
      setCategories([]);
    }
  };

  // Fetch tags
  const fetchTags = async () => {
    logger.debug('🔄 Fetching tags...');
    try {
      const response = await fetch('/api/admin/tags?options=true', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include', // Include httpOnly cookies
      });

      logger.debug('📡 Tags response status:', response.status);

      if (response.ok) {
        const apiResponse = await response.json();
        logger.debug('📦 Tags API response:', apiResponse);
        
        if (apiResponse.success && apiResponse.data) {
          // Handle both paginated and simple array responses
          const tagsData = Array.isArray(apiResponse.data) 
            ? apiResponse.data 
            : apiResponse.data.data;
          
          if (Array.isArray(tagsData)) {
            logger.debug('✅ Setting tags:', tagsData);
            setTags(tagsData);
          } else {
            logger.debug('⚠️ Tags data is not an array');
            setTags([]);
          }
        } else {
          logger.debug('⚠️ Invalid tags API response structure');
          setTags([]);
        }
      } else {
        logger.debug('❌ Failed to fetch tags');
        setTags([]);
      }
    } catch (error) {
      logger.error('Error fetching tags:', error);
      setTags([]);
    }
  };

  // Handle image upload
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageUploading(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include', // Include httpOnly cookies
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data?.url) {
          setFormData(prev => ({
            ...prev,
            featured_image: data.data.url,
          }));
        }
      } else {
        alert('Failed to upload image');
      }
    } catch (error) {
      logger.error('Error uploading image:', error);
      alert('Failed to upload image');
    } finally {
      setImageUploading(false);
    }
  };

  // Handle tag selection
  const handleTagToggle = (tagId: number) => {
    setSelectedTags(prev => {
      if (prev.includes(tagId)) {
        return prev.filter(id => id !== tagId);
      } else {
        return [...prev, tagId];
      }
    });
  };

  // Add new tag
  const handleAddNewTag = async () => {
    if (!newTagName.trim()) return;

    try {
      const response = await fetch('/api/admin/tags', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include', // Include httpOnly cookies
        body: JSON.stringify({
          name: newTagName.trim(),
          slug: generateSlug(newTagName.trim()),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          const newTag = data.data;
          setTags(prev => [...prev, newTag]);
          setSelectedTags(prev => [...prev, newTag.id]);
          setNewTagName('');
        }
      } else {
        alert('Failed to create tag');
      }
    } catch (error) {
      logger.error('Error adding tag:', error);
    }
  };

  // Handle adding new category
  const handleAddNewCategory = async () => {
    if (!newCategoryName.trim()) return;

    setCategoryCreating(true);
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include', // Include httpOnly cookies
        body: JSON.stringify({
          name: newCategoryName.trim(),
          description: newCategoryDescription.trim(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          const newCategory = data.data;
          setCategories(prev => [...prev, newCategory]);
          setFormData(prev => ({ ...prev, category_id: newCategory.id }));
          setNewCategoryName('');
          setNewCategoryDescription('');
        }
      } else {
        alert('Failed to create category');
      }
    } catch (error) {
      logger.error('Error creating category:', error);
      alert('Error creating category');
    } finally {
      setCategoryCreating(false);
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const submitData = {
      ...formData,
      tag_ids: selectedTags,
    };

    logger.debug('🚀 Form submission data:', JSON.stringify(submitData, null, 2));

    try {
      // Use httpOnly cookies for authentication
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      };

      const response = await fetch('/api/admin/blogs', {
        method: 'POST',
        headers,
        credentials: 'include', // Include httpOnly cookies
        body: JSON.stringify(submitData),
      });

      logger.debug('📡 Response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        logger.debug('✅ Success response:', data);
        if (data.success) {
          alert('Blog created successfully!');
          router.push('/admin/blogs');
        } else {
          logger.error('❌ API returned success:false', data);
          alert(data.message || 'Failed to create blog');
        }
      } else {
        const errorText = await response.text();
        logger.error('❌ HTTP Error:', response.status, errorText);
        alert(`Failed to create blog: ${response.status} - ${errorText}`);
      }
    } catch (error) {
      logger.error('❌ Network/Parse Error:', error);
      alert('Failed to create blog - Network error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuthors();
    fetchCategories();
    fetchTags();
  }, []);

  return (
    <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100 rounded-md"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Create New Blog</h1>
            <p className="text-gray-600 mt-1">Write and publish a new blog post</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold mb-4">Basic Information</h2>
                
                <div className="space-y-4">
                  {/* Title */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Blog Title *
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter blog title..."
                      required
                    />
                  </div>

                  {/* Slug */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      URL Slug *
                    </label>
                    <input
                      type="text"
                      value={formData.slug}
                      onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="blog-url-slug"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      This will be the URL: /blog/{formData.slug}
                    </p>
                  </div>

                  {/* Excerpt */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Excerpt
                    </label>
                    <textarea
                      value={formData.excerpt}
                      onChange={(e) => setFormData(prev => ({ ...prev, excerpt: e.target.value }))}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Brief description of the blog post..."
                    />
                  </div>

                  {/* Content */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Content *
                    </label>
                    <RichTextEditor
                      value={formData.content}
                      onChange={(value) => {
                        setFormData(prev => ({
                          ...prev,
                          content: value,
                          // Auto-generate excerpt if it's empty
                          excerpt: prev.excerpt || extractExcerpt(value, 150)
                        }));
                      }}
                      placeholder="Write your blog content here..."
                      height="400px"
                      className="w-full"
                    />
                    
                    {/* Content Stats */}
                    {formData.content && (
                      <div className="mt-2 text-xs text-gray-500 flex gap-4">
                        <span>{countWords(formData.content)} words</span>
                        <span>{estimateReadingTime(formData.content)} min read</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Professional SEO Settings */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                  🚀 Professional SEO Settings
                </h2>
                
                <div className="space-y-8">
                  {/* Basic SEO Section */}
                  <div className="border-l-4 border-blue-500 pl-4">
                    <h3 className="text-md font-semibold mb-4 text-blue-700">🎯 Basic SEO</h3>
                    <div className="space-y-4">
                      {/* SEO Title */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          SEO Title *
                        </label>
                        <input
                          type="text"
                          value={formData.seo_title}
                          onChange={(e) => setFormData(prev => ({ ...prev, seo_title: e.target.value }))}
                          maxLength={60}
                          className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                            formData.seo_title.length > 60 ? 'border-red-400' : 
                            formData.seo_title.length > 55 ? 'border-yellow-400' : 'border-gray-300'
                          }`}
                          placeholder="SEO optimized title (appears in search results)"
                        />
                        <div className="flex justify-between text-xs mt-1">
                          <span className="text-gray-500">
                            💡 Auto-populates from title if empty
                          </span>
                          <span className={`${
                            formData.seo_title.length > 60 ? 'text-red-600' : 
                            formData.seo_title.length > 55 ? 'text-yellow-600' : 'text-gray-500'
                          }`}>
                            {formData.seo_title.length}/60
                          </span>
                        </div>
                      </div>

                      {/* Meta Description */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Meta Description *
                        </label>
                        <textarea
                          value={formData.seo_description}
                          onChange={(e) => setFormData(prev => ({ ...prev, seo_description: e.target.value }))}
                          rows={3}
                          maxLength={160}
                          className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                            formData.seo_description.length > 160 ? 'border-red-400' : 
                            formData.seo_description.length > 155 ? 'border-yellow-400' : 'border-gray-300'
                          }`}
                          placeholder="Compelling description that appears in search results"
                        />
                        <div className="flex justify-between text-xs mt-1">
                          <span className="text-gray-500">
                            💡 Auto-populates from excerpt if empty
                          </span>
                          <span className={`${
                            formData.seo_description.length > 160 ? 'text-red-600' : 
                            formData.seo_description.length > 155 ? 'text-yellow-600' : 'text-gray-500'
                          }`}>
                            {formData.seo_description.length}/160
                          </span>
                        </div>
                      </div>

                      {/* Focus Keyword */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Focus Keyword
                        </label>
                        <input
                          type="text"
                          value={formData.focus_keyword}
                          onChange={(e) => setFormData(prev => ({ ...prev, focus_keyword: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Primary keyword for SEO optimization"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          🎯 Main keyword you want this blog to rank for
                        </p>
                      </div>

                      {/* Meta Keywords */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Meta Keywords
                        </label>
                        <textarea
                          value={formData.meta_keywords}
                          onChange={(e) => setFormData(prev => ({ ...prev, meta_keywords: e.target.value }))}
                          rows={2}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="keyword1, keyword2, keyword3"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          🏷️ Comma-separated keywords (5-10 recommended)
                        </p>
                      </div>

                      {/* Meta Robots */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Meta Robots
                        </label>
                        <select
                          value={formData.meta_robots}
                          onChange={(e) => setFormData(prev => ({ ...prev, meta_robots: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="index,follow">Index, Follow (Default)</option>
                          <option value="noindex,follow">No Index, Follow</option>
                          <option value="index,nofollow">Index, No Follow</option>
                          <option value="noindex,nofollow">No Index, No Follow</option>
                        </select>
                        <p className="text-xs text-gray-500 mt-1">
                          🤖 Controls how search engines crawl this page
                        </p>
                      </div>

                      {/* Canonical URL */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Canonical URL
                        </label>
                        <input
                          type="url"
                          value={formData.canonical_url}
                          onChange={(e) => setFormData(prev => ({ ...prev, canonical_url: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="https://joblumin.com/blog/your-blog-post"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          🔗 Preferred URL for this content (prevents duplicate content issues)
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Open Graph Section */}
                  <div className="border-l-4 border-blue-600 pl-4">
                    <h3 className="text-md font-semibold mb-4 text-blue-800">📘 Open Graph (Facebook)</h3>
                    <div className="space-y-4">
                      {/* OG Title */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          OG Title
                        </label>
                        <input
                          type="text"
                          value={formData.og_title}
                          onChange={(e) => setFormData(prev => ({ ...prev, og_title: e.target.value }))}
                          maxLength={60}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Title for Facebook shares"
                        />
                        <div className="flex justify-between text-xs mt-1">
                          <span className="text-gray-500">💡 Uses SEO title if empty</span>
                          <span className="text-gray-500">{formData.og_title.length}/60</span>
                        </div>
                      </div>

                      {/* OG Description */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          OG Description
                        </label>
                        <textarea
                          value={formData.og_description}
                          onChange={(e) => setFormData(prev => ({ ...prev, og_description: e.target.value }))}
                          rows={2}
                          maxLength={200}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Description for Facebook shares"
                        />
                        <div className="flex justify-between text-xs mt-1">
                          <span className="text-gray-500">💡 Uses meta description if empty</span>
                          <span className="text-gray-500">{formData.og_description.length}/200</span>
                        </div>
                      </div>

                      {/* OG Image */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          OG Image URL
                        </label>
                        <input
                          type="url"
                          value={formData.og_image}
                          onChange={(e) => setFormData(prev => ({ ...prev, og_image: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="https://example.com/image.jpg"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          🖼️ Uses featured image if empty (recommended: 1200x630px)
                        </p>
                      </div>

                      {/* OG Type */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          OG Type
                        </label>
                        <select
                          value={formData.og_type}
                          onChange={(e) => setFormData(prev => ({ ...prev, og_type: e.target.value as any }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="article">Article (Blog Post)</option>
                          <option value="website">Website</option>
                          <option value="blog">Blog</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Twitter Cards Section */}
                  <div className="border-l-4 border-sky-500 pl-4">
                    <h3 className="text-md font-semibold mb-4 text-sky-700">🐦 Twitter Cards</h3>
                    <div className="space-y-4">
                      {/* Twitter Card Type */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Twitter Card Type
                        </label>
                        <select
                          value={formData.twitter_card}
                          onChange={(e) => setFormData(prev => ({ ...prev, twitter_card: e.target.value as any }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="summary_large_image">Summary Large Image</option>
                          <option value="summary">Summary</option>
                          <option value="app">App</option>
                          <option value="player">Player</option>
                        </select>
                      </div>

                      {/* Twitter Title */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Twitter Title
                        </label>
                        <input
                          type="text"
                          value={formData.twitter_title}
                          onChange={(e) => setFormData(prev => ({ ...prev, twitter_title: e.target.value }))}
                          maxLength={70}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Title for Twitter shares"
                        />
                        <div className="flex justify-between text-xs mt-1">
                          <span className="text-gray-500">💡 Uses SEO title if empty</span>
                          <span className="text-gray-500">{formData.twitter_title.length}/70</span>
                        </div>
                      </div>

                      {/* Twitter Description */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Twitter Description
                        </label>
                        <textarea
                          value={formData.twitter_description}
                          onChange={(e) => setFormData(prev => ({ ...prev, twitter_description: e.target.value }))}
                          rows={2}
                          maxLength={200}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Description for Twitter shares"
                        />
                        <div className="flex justify-between text-xs mt-1">
                          <span className="text-gray-500">💡 Uses meta description if empty</span>
                          <span className="text-gray-500">{formData.twitter_description.length}/200</span>
                        </div>
                      </div>

                      {/* Twitter Image */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Twitter Image URL
                        </label>
                        <input
                          type="url"
                          value={formData.twitter_image}
                          onChange={(e) => setFormData(prev => ({ ...prev, twitter_image: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="https://example.com/twitter-image.jpg"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          🖼️ Uses featured image if empty (recommended: 1200x675px)
                        </p>
                      </div>

                      {/* Twitter Site */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Twitter Site Handle
                        </label>
                        <input
                          type="text"
                          value={formData.twitter_site}
                          onChange={(e) => setFormData(prev => ({ ...prev, twitter_site: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="@yourbrand"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          🏢 Your website's Twitter handle (e.g., @joblumin)
                        </p>
                      </div>

                      {/* Twitter Creator */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Twitter Creator Handle
                        </label>
                        <input
                          type="text"
                          value={formData.twitter_creator}
                          onChange={(e) => setFormData(prev => ({ ...prev, twitter_creator: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="@author"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          ✍️ Author's Twitter handle
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Advanced Social Section */}
                  <div className="border-l-4 border-purple-500 pl-4">
                    <h3 className="text-md font-semibold mb-4 text-purple-700">⚡ Advanced Social</h3>
                    <div className="space-y-4">
                      {/* Facebook App ID */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Facebook App ID
                        </label>
                        <input
                          type="text"
                          value={formData.facebook_app_id}
                          onChange={(e) => setFormData(prev => ({ ...prev, facebook_app_id: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="123456789012345"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          📱 Optional: For Facebook app analytics and insights
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Publishing Options */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold mb-4">Publishing</h2>
                
                <div className="space-y-4">
                  {/* Status */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                  </div>

                  {/* Publish Date */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Publish Date
                    </label>
                    <input
                      type="datetime-local"
                      value={formData.published_at}
                      onChange={(e) => setFormData(prev => ({ ...prev, published_at: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  {/* Author */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Author *
                    </label>
                    <select
                      value={formData.author_id}
                      onChange={(e) => setFormData(prev => ({ ...prev, author_id: parseInt(e.target.value) }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value={0}>Select Author</option>
                      {authors.map((author) => (
                        <option key={author.id} value={author.id}>
                          {author.name} ({author.email})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Featured Image */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold mb-4">Featured Image</h2>
                
                <div className="space-y-4">
                  {formData.featured_image ? (
                    <div className="relative">
                      <img
                        src={formData.featured_image}
                        alt="Featured"
                        className="w-full h-32 object-cover rounded-md"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, featured_image: '' }))}
                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-gray-300 rounded-md p-4 text-center">
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-600 mb-2">Upload featured image</p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={imageUploading}
                        className="hidden"
                        id="image-upload"
                      />
                      <label
                        htmlFor="image-upload"
                        className="cursor-pointer inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        {imageUploading ? 'Uploading...' : 'Choose Image'}
                      </label>
                    </div>
                  )}
                </div>
              </div>

              {/* Category */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold mb-4">Category</h2>
                
                <select
                  value={formData.category_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, category_id: parseInt(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value={0}>Select Category</option>
                  {Array.isArray(categories) && categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                {/* Add New Category Section */}
                <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
                  <h3 className="text-sm font-medium text-gray-700 mb-3">Add New Category</h3>
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Category name"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    />
                    <textarea
                      placeholder="Category description (optional)"
                      value={newCategoryDescription}
                      onChange={(e) => setNewCategoryDescription(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleAddNewCategory}
                      disabled={!newCategoryName.trim() || categoryCreating}
                      className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-sm font-medium"
                    >
                      {categoryCreating ? 'Creating...' : 'Create Category'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Tags */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold mb-4">Tags</h2>
                
                <div className="space-y-4">
                  {/* Selected Tags */}
                  {selectedTags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selectedTags.map((tagId) => {
                        const tag = tags.find(t => t.id === tagId);
                        if (!tag) return null;
                        return (
                          <span
                            key={tagId}
                            className="inline-flex items-center px-2 py-1 rounded text-sm bg-blue-100 text-blue-800"
                          >
                            {tag.name}
                            <button
                              type="button"
                              onClick={() => handleTagToggle(tagId)}
                              className="ml-1 text-blue-600 hover:text-blue-800"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Available Tags */}
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {tags.map((tag) => (
                      <label key={tag.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedTags.includes(tag.id)}
                          onChange={() => handleTagToggle(tag.id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm">{tag.name}</span>
                      </label>
                    ))}
                  </div>

                  {/* Add New Tag */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      placeholder="New tag name..."
                      className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded-md"
                    />
                    <button
                      type="button"
                      onClick={handleAddNewTag}
                      className="px-2 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex flex-col gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Creating...' : 'Create Blog'}
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/admin/blogs')}
                  className="w-full bg-gray-200 text-gray-800 py-2 px-4 rounded-md hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </form>
    </div>
  );
}
