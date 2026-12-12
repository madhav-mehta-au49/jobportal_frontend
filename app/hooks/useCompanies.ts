import { useState } from "react";
import { companyService } from "../services/companies/companyService";
import { Company } from "../user/types/jobs";

export function useCompanySearch() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<any>(null);

  const searchCompanies = async (filters: any) => {
    setLoading(true);
    setError(null);
    try {
      const response = await companyService.getCompanies(filters);
      if (response && response.status === "success") {
        const companiesData = response.data.data || [];
        setCompanies(companiesData);
        setMeta(response.data);
      } else {
        setError((response as any)?.message || "An error occurred");
        setCompanies([]);
        setMeta(null);
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
      setCompanies([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  return { companies, loading, error, meta, searchCompanies };
}
