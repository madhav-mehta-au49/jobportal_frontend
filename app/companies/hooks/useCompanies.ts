import { useState, useEffect } from 'react';
import { Company, CompanyFilter } from '../types';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export function useCompanies(initialFilters?: CompanyFilter) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [filters, setFilters] = useState<CompanyFilter>(initialFilters || ({} as CompanyFilter));
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);

    axios
      .get(`${API_URL}/companies`, {
        params: {
          ...filters,
          search: filters.searchTerm || '', // Adjust if your filter uses a different key
        },
      })
      .then(response => {
        // Adjust this if your backend response structure is different
        setCompanies(response.data.data?.data || []);
        setIsLoading(false);
      })
      .catch(() => {
        setError('Failed to load companies. Please try again later.');
        setIsLoading(false);
      });
  }, [filters]);

  const updateFilters = (newFilters: Partial<CompanyFilter>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  return { companies, isLoading, error, filters, updateFilters };
}
