"use client";
import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Upload, Plus, X } from 'lucide-react';
import RichTextEditor from '../../../../../components/RichTextEditor';
import { extractExcerpt, countWords, estimateReadingTime } from '../../../../../utils/htmlUtils';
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

export default function EditBlogPage() {
  const router = useRouter();
  const params = useParams();
  const blogId = params.id as string;
  const { token } = useAdminAuth();
  
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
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
    schema_data: null,
    additional_meta_tags: null,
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

  // Fetch blog data
  const fetchBlogData = async () => {
    try {
      setFetching(true);
      const response = await fetch(`/api/admin/blogs/${blogId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data: any = await response.json();
        if (data.success && data.data) {
          const blog = data.data;
          
          // Convert blog data to form format
          setFormData({
            // Basic fields
            title: blog.title || '',
            slug: blog.slug || '',
            content: blog.content || '',
            excerpt: blog.excerpt || '',
            featured_image: blog.featured_image || '',
            status: blog.is_published ? 'published' : 'draft',
            author_id: blog.author_id || 0,
            category_id: blog.category_id || 0,
            tag_ids: blog.tags ? blog.tags.map((tag: any) => tag.id) : [],
            published_at: blog.published_at ? new Date(blog.published_at).toISOString().slice(0, 16) : '',
            
            // SEO Meta Fields
            seo_title: blog.meta_title || blog.title || '',
            seo_description: blog.meta_description || '',
            meta_keywords: blog.meta_keywords || '',
            meta_robots: blog.meta_robots || 'index,follow',
            canonical_url: blog.canonical_url || '',
            focus_keyword: blog.focus_keyword || '',
            
            // Open Graph Fields
            og_title: blog.og_title || '',
            og_description: blog.og_description || '',
            og_image: blog.og_image || '',
            og_type: blog.og_type || 'article',
            
            // Twitter Card Fields
            twitter_title: blog.twitter_title || '',
            twitter_description: blog.twitter_description || '',
            twitter_image: blog.twitter_image || '',
            twitter_card: blog.twitter_card || 'summary_large_image',
            
            // Social Media Fields
            facebook_app_id: blog.facebook_app_id || '',
            twitter_site: blog.twitter_site || '',
            twitter_creator: blog.twitter_creator || '',
            
            // Advanced Fields
            schema_data: blog.schema_data || null,
            additional_meta_tags: blog.additional_meta_tags || null,
          });
          
          // Set selected tags
          if (blog.tags) {
            setSelectedTags(blog.tags.map((tag: any) => tag.id));
          }
        }
      } else {
        alert('Failed to fetch blog data');
        router.push('/admin/blogs');
      }
    } catch (error) {
      logger.error('Error fetching blog:', error);
      alert('Failed to fetch blog data');
      router.push('/admin/blogs');
    } finally {
      setFetching(false);
    }
  };

  // Fetch authors
  const fetchAuthors = async () => {
    try {
      const response = await fetch('/api/admin/authors', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include', // Include httpOnly cookies
      });

      if (response.ok) {
        const data: any = await response.json();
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
          const categoriesData = Array.isArray(apiResponse.data) 
            ? apiResponse.data 
            : apiResponse.data.data;
          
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

    logger.debug('🖼️ Starting image upload:', {
      name: file.name,
      size: file.size,
      type: file.type
    });

    setImageUploading(true);
    const uploadFormData = new FormData();
    uploadFormData.append('image', file);

    try {
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: uploadFormData,
      });

      logger.debug('📡 Upload response status:', response.status);

      if (response.ok) {
        const data: any = await response.json();
        logger.debug('✅ Upload response data:', data);
        
        if (data.success && data.data?.url) {
          setFormData(prev => ({
            ...prev,
            featured_image: data.data.url,
          }));
          alert('Image uploaded successfully!');
        } else {
          logger.error('❌ Upload failed - API returned success:false', data);
          alert(`Upload failed: ${data.message || 'Unknown error'}`);
        }
      } else {
        const errorText = await response.text();
        logger.error('❌ Upload failed - HTTP error:', response.status, errorText);
        
        let errorMessage = 'Failed to upload image';
        try {
          const errorData: any = JSON.parse(errorText);
          errorMessage = errorData.message || errorMessage;
        } catch {
          errorMessage = `HTTP ${response.status}: ${errorText}`;
        }
        
        alert(`Upload failed: ${errorMessage}`);
      }
    } catch (error) {
      logger.error('❌ Upload failed - Network error:', error);
      alert(`Upload failed: ${error instanceof Error ? error.message : 'Network error'}`);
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
        const data: any = await response.json();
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
      alert('Failed to create tag');
    }
  };

  // Add new category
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
        body: JSON.stringify({
          name: newCategoryName.trim(),
          description: newCategoryDescription.trim() || undefined,
        }),
      });

      if (response.ok) {
        const data: any = await response.json();
        if (data.success && data.data) {
          // Add new category to the list
          setCategories(prev => [...prev, data.data]);
          // Select the new category
          setFormData(prev => ({ ...prev, category_id: data.data.id }));
          // Clear form
          setNewCategoryName('');
          setNewCategoryDescription('');
          alert('Category created successfully!');
        } else {
          alert(data.message || 'Failed to create category');
        }
      } else {
        const errorData = await response.json();
        if (errorData.errors) {
          const errorMessages = Object.values(errorData.errors).flat().join(', ');
          alert(`Validation error: ${errorMessages}`);
        } else {
          alert(errorData.message || 'Failed to create category');
        }
      }
    } catch (error) {
      logger.error('Error creating category:', error);
      alert('Network error. Please try again.');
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

    logger.debug('🚀 Form update data:', JSON.stringify(submitData, null, 2));

    try {
      const response = await fetch(`/api/admin/blogs/${blogId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(submitData),
      });

      logger.debug('📡 Response status:', response.status);
      
      if (response.ok) {
        const data: any = await response.json();
        logger.debug('✅ Success response:', data);
        if (data.success) {
          alert('Blog updated successfully!');
          router.push('/admin/blogs');
        } else {
          logger.error('❌ API returned success:false', data);
          alert(data.message || 'Failed to update blog');
        }
      } else {
        const errorText = await response.text();
        logger.error('❌ HTTP Error:', response.status, errorText);
        alert(`Failed to update blog: ${response.status} - ${errorText}`);
      }
    } catch (error) {
      logger.error('❌ Network/Parse Error:', error);
      alert('Failed to update blog - Network error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (blogId) {
      fetchBlogData();
      fetchAuthors();
      fetchCategories();
      fetchTags();
    }
  }, [blogId]);

  if (fetching) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading blog data...</p>
        </div>
      </div>
    );
  }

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
            <h1 className="text-2xl font-bold text-gray-900">Edit Blog Post</h1>
            <p className="text-gray-600 mt-1">Update and modify your blog post</p>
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
                          content: value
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
                <h2 className="text-lg font-semibold mb-4">🔍 Professional SEO Settings</h2>
                
                <div className="space-y-6">
                  {/* Basic SEO Fields */}
                  <div className="space-y-4">
                    <h3 className="text-md font-medium text-gray-800 border-b pb-2">📝 Basic SEO</h3>
                    
                    {/* SEO Title */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        SEO Title
                      </label>
                      <input
                        type="text"
                        value={formData.seo_title}
                        onChange={(e) => setFormData(prev => ({ ...prev, seo_title: e.target.value }))}
                        maxLength={60}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="SEO optimized title..."
                      />
                      <div className="flex justify-between text-xs mt-1">
                        <span className="text-gray-500">Recommended: ≤60 characters</span>
                        <span className={formData.seo_title.length > 60 ? 'text-red-600' : 'text-gray-500'}>
                          {formData.seo_title.length}/60
                        </span>
                      </div>
                    </div>

                    {/* SEO Description */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        SEO Description
                      </label>
                      <textarea
                        value={formData.seo_description}
                        onChange={(e) => setFormData(prev => ({ ...prev, seo_description: e.target.value }))}
                        rows={2}
                        maxLength={300}
                        className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          formData.seo_description.length > 160 ? 'border-yellow-400' : 'border-gray-300'
                        }`}
                        placeholder="SEO meta description..."
                      />
                      <div className="flex justify-between text-xs mt-1">
                        <span className="text-gray-500">Recommended: ≤160 characters</span>
                        <span className={`${
                          formData.seo_description.length > 160 ? 'text-yellow-600' : 
                          formData.seo_description.length > 300 ? 'text-red-600' : 'text-gray-500'
                        }`}>
                          {formData.seo_description.length}/300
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
                        placeholder="Primary keyword for this post..."
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Main keyword you want this post to rank for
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
                        placeholder="keyword1, keyword2, keyword3..."
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Enter keywords separated by commas (5-10 recommended)
                      </p>
                    </div>

                    {/* Advanced SEO */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Canonical URL
                        </label>
                        <input
                          type="url"
                          value={formData.canonical_url}
                          onChange={(e) => setFormData(prev => ({ ...prev, canonical_url: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="https://example.com/canonical-url"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Meta Robots
                        </label>
                        <select
                          value={formData.meta_robots}
                          onChange={(e) => setFormData(prev => ({ ...prev, meta_robots: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="index,follow">Index, Follow</option>
                          <option value="noindex,follow">No Index, Follow</option>
                          <option value="index,nofollow">Index, No Follow</option>
                          <option value="noindex,nofollow">No Index, No Follow</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Open Graph Settings */}
                  <div className="space-y-4">
                    <h3 className="text-md font-medium text-gray-800 border-b pb-2">📱 Open Graph (Facebook)</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          OG Title
                        </label>
                        <input
                          type="text"
                          value={formData.og_title}
                          onChange={(e) => setFormData(prev => ({ ...prev, og_title: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Facebook share title (auto-filled from SEO title)"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          OG Type
                        </label>
                        <select
                          value={formData.og_type}
                          onChange={(e) => setFormData(prev => ({ ...prev, og_type: e.target.value as any }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="article">Article</option>
                          <option value="website">Website</option>
                          <option value="blog">Blog</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        OG Description
                      </label>
                      <textarea
                        value={formData.og_description}
                        onChange={(e) => setFormData(prev => ({ ...prev, og_description: e.target.value }))}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Facebook share description (auto-filled from SEO description)"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        OG Image URL
                      </label>
                      <input
                        type="url"
                        value={formData.og_image}
                        onChange={(e) => setFormData(prev => ({ ...prev, og_image: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Facebook share image (auto-filled from featured image)"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Recommended: 1200x630px for optimal Facebook sharing
                      </p>
                    </div>
                  </div>

                  {/* Twitter Card Settings */}
                  <div className="space-y-4">
                    <h3 className="text-md font-medium text-gray-800 border-b pb-2">🐦 Twitter Cards</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Twitter Title
                        </label>
                        <input
                          type="text"
                          value={formData.twitter_title}
                          onChange={(e) => setFormData(prev => ({ ...prev, twitter_title: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Twitter share title (auto-filled)"
                        />
                      </div>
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
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Twitter Description
                      </label>
                      <textarea
                        value={formData.twitter_description}
                        onChange={(e) => setFormData(prev => ({ ...prev, twitter_description: e.target.value }))}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Twitter share description (auto-filled)"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Twitter Image URL
                      </label>
                      <input
                        type="url"
                        value={formData.twitter_image}
                        onChange={(e) => setFormData(prev => ({ ...prev, twitter_image: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Twitter share image (auto-filled)"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Twitter Site (@username)
                        </label>
                        <input
                          type="text"
                          value={formData.twitter_site}
                          onChange={(e) => setFormData(prev => ({ ...prev, twitter_site: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="@joblumin"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Twitter Creator (@username)
                        </label>
                        <input
                          type="text"
                          value={formData.twitter_creator}
                          onChange={(e) => setFormData(prev => ({ ...prev, twitter_creator: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="@author_username"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Social Media Advanced */}
                  <div className="space-y-4">
                    <h3 className="text-md font-medium text-gray-800 border-b pb-2">🌐 Advanced Social</h3>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Facebook App ID
                      </label>
                      <input
                        type="text"
                        value={formData.facebook_app_id}
                        onChange={(e) => setFormData(prev => ({ ...prev, facebook_app_id: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Facebook App ID for analytics"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Optional: For Facebook Insights and domain verification
                      </p>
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
                
                <div className="space-y-4">
                  {/* Category Dropdown */}
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, category_id: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value={0}>Select Category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>

                  {/* Add New Category Section */}
                  <div className="border-t border-gray-200 pt-4">
                    <h3 className="text-sm font-medium text-gray-700 mb-3">Add New Category</h3>
                    
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="Category name..."
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      
                      <textarea
                        value={newCategoryDescription}
                        onChange={(e) => setNewCategoryDescription(e.target.value)}
                        placeholder="Category description (optional)..."
                        rows={2}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      />
                      
                      <button
                        type="button"
                        onClick={handleAddNewCategory}
                        disabled={!newCategoryName.trim() || categoryCreating}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {categoryCreating ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Creating...
                          </>
                        ) : (
                          <>
                            <Plus className="w-4 h-4" />
                            Create Category
                          </>
                        )}
                      </button>
                    </div>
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
                  {loading ? 'Updating...' : 'Update Blog'}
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
