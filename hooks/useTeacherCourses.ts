'use client';

import { useState, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import type {
  ApiError,
  LmsTeacherCourse,
  LmsTeacherCourseFull,
  LmsTeacherDashboard,
  LmsTeacherWallet,
} from '@/types/lms';
import { teacherApi } from '@/services/lms';

export interface UseTeacherCoursesReturn {
  courses: LmsTeacherCourse[];
  loading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

/** Teacher's own course list (T4). */
export function useTeacherCourses(): UseTeacherCoursesReturn {
  const [courses, setCourses] = useState<LmsTeacherCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    teacherApi
      .getTeacherCourses()
      .then((result) => {
        if (active) setCourses(result);
      })
      .catch((err) => {
        if (!active) return;
        logger.error('LMS teacher courses error:', err);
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

export interface UseTeacherCourseReturn {
  course: LmsTeacherCourseFull | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

/** Single teacher course with curriculum + batches (T5). */
export function useTeacherCourse(id?: number): UseTeacherCourseReturn {
  const [course, setCourse] = useState<LmsTeacherCourseFull | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState<ApiError | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!id) {
      setCourse(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    teacherApi
      .getTeacherCourse(id)
      .then((result) => {
        if (active) setCourse(result);
      })
      .catch((err) => {
        if (!active) return;
        logger.error('LMS teacher course error:', err);
        setError(err as ApiError);
        setCourse(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  return { course, loading, error, refetch };
}

export interface UseTeacherDashboardReturn {
  dashboard: LmsTeacherDashboard | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

/** Teacher dashboard stats (T3). */
export function useTeacherDashboard(): UseTeacherDashboardReturn {
  const [dashboard, setDashboard] = useState<LmsTeacherDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    teacherApi
      .getTeacherDashboard()
      .then((result) => {
        if (active) setDashboard(result);
      })
      .catch((err) => {
        if (!active) return;
        logger.error('LMS teacher dashboard error:', err);
        setError(err as ApiError);
        setDashboard(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  return { dashboard, loading, error, refetch };
}

export interface UseTeacherWalletReturn {
  wallet: LmsTeacherWallet | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

/** Teacher wallet (WAL3). */
export function useTeacherWallet(): UseTeacherWalletReturn {
  const [wallet, setWallet] = useState<LmsTeacherWallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    teacherApi
      .getTeacherWallet()
      .then((result) => {
        if (active) setWallet(result);
      })
      .catch((err) => {
        if (!active) return;
        logger.error('LMS teacher wallet error:', err);
        setError(err as ApiError);
        setWallet(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  return { wallet, loading, error, refetch };
}
