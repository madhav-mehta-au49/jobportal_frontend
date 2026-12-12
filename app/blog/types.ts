// Blog-related TypeScript interfaces for maximum component reuse
// Following senior dev best practices to avoid functional duplicates

export interface Blog {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  featured_image?: string;
  image?: string;
  meta_title?: string;
  meta_description?: string;
  og_image?: string;
  published_at: string;
  created_at: string;
  updated_at?: string;
  reading_time?: number;
  word_count?: number;
  author: {
    id: number;
    name: string;
    slug: string;
  };
  blog_category?: {
    id: number;
    name: string;
    slug: string;
  };
  category?: {
    id: number;
    name: string;
    slug: string;
  };
  tags?: Array<{
    id: number;
    name: string;
    slug: string;
  }>;
}

export interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  blog_count?: number;
}

export interface BlogTag {
  id: number;
  name: string;
  slug: string;
  blog_count?: number;
}

export interface BlogListResponse {
  success: boolean;
  data: {
    data: Blog[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
  };
}

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  featured_image?: string;
  image?: string;
  meta_title?: string;
  meta_description?: string;
  og_image?: string;
  published_at: string;
  created_at: string;
  updated_at?: string;
  reading_time?: number;
  word_count?: number;
  author: {
    id: number;
    name: string;
    slug: string;
  };
  blog_category?: {
    id: number;
    name: string;
    slug: string;
  };
  category?: {
    id: number;
    name: string;
    slug: string;
  };
  tags?: Array<{
    id: number;
    name: string;
    slug: string;
  }>;
}

export interface BlogMeta {
  seo: {
    title: string;
    description: string;
    keywords?: string;
    canonical_url?: string;
    og_image?: string;
  };
  analytics?: {
    view_count?: number;
    read_duration?: number;
  };
}

export interface BlogPostResponse {
  data: BlogPost;
  meta: BlogMeta;
}