'use client';

import { useState, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import type {
  ApiError,
  LmsCategory,
  LmsCourseCard,
  LmsCourseDetail,
  LmsEnrollment,
  LmsCourseFilters,
  PaginationMeta,
} from '@/types/lms';
import { catalogApi, studentApi } from '@/services/lms';

export interface UseCoursesReturn {
  data: LmsCourseCard[];
  meta: PaginationMeta | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

/** Catalog course list, refetches when filters change. */
export function useCourses(filters?: LmsCourseFilters): UseCoursesReturn {
  const [data, setData] = useState<LmsCourseCard[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [tick, setTick] = useState(0);

  const filtersKey = JSON.stringify(filters ?? {});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    catalogApi
      .getCourses(filters)
      .then((result) => {
        if (!active) return;
        setData(result.data);
        setMeta(result.meta);
      })
      .catch((err) => {
        if (!active) return;
        logger.error('LMS course list error:', err);
        setError(err as ApiError);
        setData([]);
        setMeta(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey, tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  return { data, meta, loading, error, refetch };
}

export interface UseCourseDetailReturn {
  course: LmsCourseDetail | null;
  loading: boolean;
  error: ApiError | null;
}

/** Course detail by slug. */
export function useCourseDetail(slug?: string): UseCourseDetailReturn {
  const [course, setCourse] = useState<LmsCourseDetail | null>(null);
  const [loading, setLoading] = useState(Boolean(slug));
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    if (!slug) {
      setCourse(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    catalogApi
      .getCourseDetail(slug)
      .then((result) => {
        if (active) setCourse(result);
      })
      .catch((err) => {
        if (!active) return;
        logger.error('LMS course detail error:', err);
        setError(err as ApiError);
        setCourse(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  return { course, loading, error };
}

export interface UseCategoriesReturn {
  categories: LmsCategory[];
  loading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

/** Public category tree. */
export function useCategories(): UseCategoriesReturn {
  const [categories, setCategories] = useState<LmsCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    catalogApi
      .getCategories()
      .then((result) => {
        if (active) setCategories(result);
      })
      .catch((err) => {
        if (!active) return;
        logger.error('LMS categories error:', err);
        setError(err as ApiError);
        setCategories([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  return { categories, loading, error, refetch };
}

export interface UseMyCoursesReturn {
  courses: LmsEnrollment[];
  loading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

/** Student library (S1). */
export function useMyCourses(): UseMyCoursesReturn {
  const [courses, setCourses] = useState<LmsEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    studentApi
      .getMyCourses()
      .then((result) => {
        if (active) setCourses(result);
      })
      .catch((err) => {
        if (!active) return;
        logger.error('LMS my courses error:', err);
        setError(err as ApiError);
        setCourses([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  return { courses, loading, error, refetch };
}
