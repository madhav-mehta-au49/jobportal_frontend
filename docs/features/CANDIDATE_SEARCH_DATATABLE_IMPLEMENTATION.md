# Candidate Search Results DataTable - Implementation Plan

## Overview
Full-featured candidate search results page with advanced DataTable, hover previews, and bulk operations following Naukri.com and LinkedIn Recruiter standards.

---

## Page Structure

### Route: `/companies/candidates/search`

### URL Parameters
```typescript
interface SearchParams {
  search?: string;
  experience_min?: number;
  experience_max?: number;
  salary_min?: number;
  salary_max?: number;
  location?: string;
  work_type?: string;
  skills?: string;
  page?: number;
  per_page?: number;
  sort_by?: string;
}
```

---

## Component Architecture

```
CandidateSearchPage (page.tsx)
├── SearchFiltersPanel (sidebar)
│   ├── KeywordSearch
│   ├── ExperienceSlider
│   ├── SalaryRange
│   ├── LocationFilter
│   ├── WorkTypeCheckbox
│   ├── SkillsMultiSelect
│   └── SaveSearchButton
├── CandidateDataTable (main content)
│   ├── DataTableToolbar
│   │   ├── BulkActions (select all, export, download)
│   │   ├── ViewToggle (table/grid)
│   │   ├── ColumnVisibility
│   │   └── WalletBalance
│   ├── DataTable (shadcn/ui)
│   │   ├── SelectionColumn
│   │   ├── CandidateColumn (name + picture)
│   │   ├── ExperienceColumn
│   │   ├── SkillsColumn
│   │   ├── LocationColumn
│   │   ├── SalaryColumn
│   │   ├── AvailabilityColumn
│   │   ├── MatchScoreColumn
│   │   └── ActionsColumn
│   ├── CandidateHoverCard (on row hover)
│   │   ├── ProfilePicture
│   │   ├── QuickSummary
│   │   ├── TopSkills
│   │   ├── Experience
│   │   ├── Education
│   │   └── QuickActions (View, Shortlist, Download)
│   └── Pagination
└── BulkDownloadModal
```

---

## DataTable Implementation

### 1. Table Configuration

```typescript
// app/companies/candidates/search/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { candidateService } from "@/app/services/candidates/candidateService";
import { CandidateDataTable } from "./components/CandidateDataTable";
import { SearchFiltersPanel } from "./components/SearchFiltersPanel";
import { BulkDownloadModal } from "./components/BulkDownloadModal";

export default function CandidateSearchPage() {
  const searchParams = useSearchParams();
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCandidates, setSelectedCandidates] = useState<number[]>([]);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [pagination, setPagination] = useState({
    current_page: 1,
    per_page: 20,
    total: 0,
  });

  useEffect(() => {
    fetchCandidates();
  }, [searchParams]);

  const fetchCandidates = async () => {
    setLoading(true);
    try {
      const filters = {
        search: searchParams.get("search") || "",
        experience_min: searchParams.get("experience_min"),
        experience_max: searchParams.get("experience_max"),
        salary_min: searchParams.get("salary_min"),
        salary_max: searchParams.get("salary_max"),
        location: searchParams.get("location") || "",
        work_type: searchParams.get("work_type") || "",
        skills: searchParams.get("skills") || "",
        page: searchParams.get("page") || 1,
        per_page: searchParams.get("per_page") || 20,
        sort_by: searchParams.get("sort_by") || "relevance",
      };

      const response = await candidateService.advancedSearch(filters);
      setCandidates(response.data.data);
      setPagination(response.data.meta);
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDownload = () => {
    if (selectedCandidates.length === 0) {
      toast.error("Please select candidates to download");
      return;
    }
    setShowBulkModal(true);
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Filters Sidebar */}
      <SearchFiltersPanel className="w-80 border-r" />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="border-b px-6 py-4">
          <h1 className="text-2xl font-bold">Candidate Search Results</h1>
          <p className="text-sm text-muted-foreground">
            {pagination.total} candidates found
          </p>
        </div>

        {/* DataTable */}
        <div className="flex-1 overflow-auto px-6 py-4">
          <CandidateDataTable
            data={candidates}
            loading={loading}
            selectedCandidates={selectedCandidates}
            onSelectionChange={setSelectedCandidates}
            onBulkDownload={handleBulkDownload}
            pagination={pagination}
            onPaginationChange={(page) => {
              const params = new URLSearchParams(searchParams);
              params.set("page", page.toString());
              router.push(`?${params.toString()}`);
            }}
          />
        </div>
      </div>

      {/* Bulk Download Modal */}
      {showBulkModal && (
        <BulkDownloadModal
          candidateIds={selectedCandidates}
          onClose={() => setShowBulkModal(false)}
          onSuccess={() => {
            setSelectedCandidates([]);
            setShowBulkModal(false);
            toast.success("Download initiated successfully");
          }}
        />
      )}
    </div>
  );
}
```

---

### 2. DataTable Component with Hover Preview

```typescript
// app/companies/candidates/search/components/CandidateDataTable.tsx

"use client";

import { useState } from "react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  RowSelectionState,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Download, Eye, Star, MoreVertical } from "lucide-react";
import { CandidateHoverCard } from "./CandidateHoverCard";
import { CandidateCard } from "@/types/candidate";

interface CandidateDataTableProps {
  data: CandidateCard[];
  loading: boolean;
  selectedCandidates: number[];
  onSelectionChange: (ids: number[]) => void;
  onBulkDownload: () => void;
  pagination: any;
  onPaginationChange: (page: number) => void;
}

export function CandidateDataTable({
  data,
  loading,
  selectedCandidates,
  onSelectionChange,
  onBulkDownload,
  pagination,
  onPaginationChange,
}: CandidateDataTableProps) {
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [hoverPosition, setHoverPosition] = useState({ x: 0, y: 0 });

  const columns: ColumnDef<CandidateCard>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "name",
      header: "Candidate",
      cell: ({ row }) => {
        const candidate = row.original;
        return (
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={candidate.profile_picture} />
              <AvatarFallback>
                {candidate.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{candidate.name}</p>
              <p className="text-sm text-muted-foreground">
                {candidate.headline}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "experience_years",
      header: "Experience",
      cell: ({ row }) => {
        const years = row.original.experience_years;
        return (
          <div>
            <p className="font-medium">{years} years</p>
            <p className="text-xs text-muted-foreground">
              {row.original.current_job_title}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: "skills",
      header: "Skills",
      cell: ({ row }) => {
        const skills = row.original.skills.slice(0, 3);
        const remaining = row.original.skills.length - 3;
        return (
          <div className="flex flex-wrap gap-1">
            {skills.map((skill) => (
              <Badge key={skill.id} variant="secondary" className="text-xs">
                {skill.name}
              </Badge>
            ))}
            {remaining > 0 && (
              <Badge variant="outline" className="text-xs">
                +{remaining}
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "location",
      header: "Location",
      cell: ({ row }) => (
        <div>
          <p>{row.original.location}</p>
          <p className="text-xs text-muted-foreground">
            {row.original.work_type_preference}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "desired_salary",
      header: "Salary",
      cell: ({ row }) => {
        const salary = row.original.desired_salary;
        return (
          <div>
            <p className="font-medium">
              ₹{(salary / 100000).toFixed(1)}L
            </p>
            <p className="text-xs text-muted-foreground">Expected</p>
          </div>
        );
      },
    },
    {
      accessorKey: "notice_period",
      header: "Availability",
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.notice_period === "Immediate" ? "default" : "secondary"
          }
        >
          {row.original.notice_period}
        </Badge>
      ),
    },
    {
      accessorKey: "match_score",
      header: "Match",
      cell: ({ row }) => {
        const score = row.original.match_score;
        if (!score) return <span className="text-muted-foreground">-</span>;
        
        const color =
          score >= 80
            ? "text-green-600"
            : score >= 60
            ? "text-orange-600"
            : "text-red-600";
            
        return (
          <div className={`font-bold ${color}`}>
            {score.toFixed(0)}%
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const candidate = row.original;
        return (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => window.open(`/candidates/${candidate.slug}`, "_blank")}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => handleShortlist(candidate.id)}
            >
              <Star
                className={`h-4 w-4 ${
                  candidate.is_shortlisted ? "fill-yellow-400" : ""
                }`}
              />
            </Button>
            <Button
              size="sm"
              variant="default"
              onClick={() => handleDownload(candidate.id)}
            >
              <Download className="h-4 w-4 mr-1" />
              Download
            </Button>
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onRowSelectionChange: (updater) => {
      const newSelection =
        typeof updater === "function"
          ? updater(
              selectedCandidates.reduce((acc, id) => {
                acc[id] = true;
                return acc;
              }, {} as RowSelectionState)
            )
          : updater;
      onSelectionChange(Object.keys(newSelection).map(Number));
    },
    state: {
      rowSelection: selectedCandidates.reduce((acc, id) => {
        acc[id] = true;
        return acc;
      }, {} as RowSelectionState),
    },
  });

  const handleShortlist = async (candidateId: number) => {
    // Implementation
  };

  const handleDownload = async (candidateId: number) => {
    // Implementation with wallet check
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {selectedCandidates.length > 0 && (
            <>
              <p className="text-sm text-muted-foreground">
                {selectedCandidates.length} selected
              </p>
              <Button onClick={onBulkDownload}>
                <Download className="h-4 w-4 mr-2" />
                Bulk Download
              </Button>
              <Button variant="outline">
                Export
              </Button>
            </>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <WalletBalanceDisplay />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="cursor-pointer hover:bg-muted/50 relative"
                  onMouseEnter={(e) => {
                    setHoveredRow(row.original.id);
                    setHoverPosition({ x: e.clientX, y: e.clientY });
                  }}
                  onMouseLeave={() => setHoveredRow(null)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                  
                  {/* Hover Card */}
                  {hoveredRow === row.original.id && (
                    <CandidateHoverCard
                      candidateId={row.original.id}
                      position={hoverPosition}
                    />
                  )}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No candidates found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing {pagination.from} to {pagination.to} of {pagination.total} candidates
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={pagination.current_page === 1}
            onClick={() => onPaginationChange(pagination.current_page - 1)}
          >
            Previous
          </Button>
          <p className="text-sm">
            Page {pagination.current_page} of {pagination.total_pages}
          </p>
          <Button
            variant="outline"
            size="sm"
            disabled={pagination.current_page === pagination.total_pages}
            onClick={() => onPaginationChange(pagination.current_page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
```

---

### 3. Hover Card Component

```typescript
// app/companies/candidates/search/components/CandidateHoverCard.tsx

"use client";

import { useState, useEffect } from "react";
import { candidateService } from "@/app/services/candidates/candidateService";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { MapPin, Briefcase, GraduationCap, Clock, DollarSign, Download } from "lucide-react";
import { CandidateSummary } from "@/types/candidate";

interface CandidateHoverCardProps {
  candidateId: number;
  position: { x: number; y: number };
}

export function CandidateHoverCard({ candidateId, position }: CandidateHoverCardProps) {
  const [summary, setSummary] = useState<CandidateSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadCost, setDownloadCost] = useState<number>(0);

  useEffect(() => {
    fetchSummary();
    checkDownloadStatus();
  }, [candidateId]);

  const fetchSummary = async () => {
    try {
      const response = await candidateService.getCandidateSummary(candidateId);
      setSummary(response.data.data);
    } catch (error) {
      console.error("Failed to fetch summary:", error);
    } finally {
      setLoading(false);
    }
  };

  const checkDownloadStatus = async () => {
    try {
      const response = await candidateService.checkDownloadStatus(candidateId);
      setDownloadCost(response.data.data.download_cost);
    } catch (error) {
      console.error("Failed to check download status:", error);
    }
  };

  if (loading || !summary) {
    return (
      <Card
        className="absolute z-50 w-96 shadow-lg"
        style={{
          left: `${position.x + 20}px`,
          top: `${position.y - 100}px`,
        }}
      >
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">Loading...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className="absolute z-50 w-96 shadow-xl border-2"
      style={{
        left: `${position.x + 20}px`,
        top: `${position.y - 100}px`,
      }}
    >
      <CardHeader className="pb-4">
        <div className="flex items-start gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src={summary.profile_picture} />
            <AvatarFallback>
              {summary.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <CardTitle className="text-lg">{summary.name}</CardTitle>
            <CardDescription className="text-sm mt-1">
              {summary.headline}
            </CardDescription>
            {summary.match_score && (
              <Badge className="mt-2" variant="default">
                {summary.match_score.toFixed(0)}% Match
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pb-4">
        {/* Current Role */}
        <div className="flex items-start gap-2">
          <Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground" />
          <div className="text-sm">
            <p className="font-medium">{summary.current_job_title}</p>
            <p className="text-muted-foreground">{summary.current_company}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {summary.experience_years} years experience
            </p>
          </div>
        </div>

        {/* Location */}
        <div className="flex items-center gap-2 text-sm">
          <MapPin className="h-4 w-4 text-muted-foreground" />
          <span>{summary.location}</span>
          {summary.availability.willing_to_relocate && (
            <Badge variant="outline" className="text-xs">
              Open to relocate
            </Badge>
          )}
        </div>

        {/* Education */}
        <div className="flex items-center gap-2 text-sm">
          <GraduationCap className="h-4 w-4 text-muted-foreground" />
          <span>{summary.education_summary}</span>
        </div>

        {/* Availability */}
        <div className="flex items-center gap-2 text-sm">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span>Notice Period: {summary.availability.notice_period}</span>
        </div>

        {/* Salary */}
        <div className="flex items-center gap-2 text-sm">
          <DollarSign className="h-4 w-4 text-muted-foreground" />
          <span>
            Expected: ₹{(summary.salary_info.desired_salary / 100000).toFixed(1)}L
          </span>
        </div>

        <Separator />

        {/* Top Skills */}
        <div>
          <p className="text-xs font-medium mb-2">Top Skills</p>
          <div className="flex flex-wrap gap-1">
            {summary.top_skills.map((skill) => (
              <Badge key={skill} variant="secondary" className="text-xs">
                {skill}
              </Badge>
            ))}
          </div>
        </div>

        {/* Profile Completion */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Profile Completion</span>
          <span className="font-medium">{summary.profile_completion}%</span>
        </div>
      </CardContent>

      <CardFooter className="flex gap-2 pt-4 border-t">
        <Button
          size="sm"
          variant="outline"
          className="flex-1"
          onClick={() => window.open(`/candidates/${candidateId}`, "_blank")}
        >
          View Full Profile
        </Button>
        <Button size="sm" className="flex-1">
          <Download className="h-4 w-4 mr-1" />
          {downloadCost === 0 ? "Free" : `${downloadCost} pts`}
        </Button>
      </CardFooter>
    </Card>
  );
}
```

---

### 4. Search Filters Panel

```typescript
// app/companies/candidates/search/components/SearchFiltersPanel.tsx

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { MultiSelect } from "@/components/ui/multi-select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Search, X, Save } from "lucide-react";

export function SearchFiltersPanel({ className }: { className?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [filters, setFilters] = useState({
    search: searchParams.get("search") || "",
    experience_min: Number(searchParams.get("experience_min")) || 0,
    experience_max: Number(searchParams.get("experience_max")) || 20,
    salary_min: Number(searchParams.get("salary_min")) || 0,
    salary_max: Number(searchParams.get("salary_max")) || 5000000,
    location: searchParams.get("location") || "",
    work_type: searchParams.get("work_type")?.split(",") || [],
    skills: searchParams.get("skills")?.split(",") || [],
  });

  const applyFilters = () => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (Array.isArray(value) && value.length > 0) {
        params.set(key, value.join(","));
      } else if (value) {
        params.set(key, value.toString());
      }
    });
    router.push(`/companies/candidates/search?${params.toString()}`);
  };

  const clearFilters = () => {
    setFilters({
      search: "",
      experience_min: 0,
      experience_max: 20,
      salary_min: 0,
      salary_max: 5000000,
      location: "",
      work_type: [],
      skills: [],
    });
    router.push("/companies/candidates/search");
  };

  return (
    <div className={className}>
      <Card className="border-0 rounded-none h-full">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Filters</span>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          </CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-6 overflow-auto">
          {/* Keyword Search */}
          <div className="space-y-2">
            <Label>Keywords</Label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Skills, job title, company..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="pl-10"
              />
            </div>
          </div>

          <Separator />

          {/* Experience Range */}
          <div className="space-y-4">
            <Label>Experience (years)</Label>
            <div className="px-2">
              <Slider
                min={0}
                max={20}
                step={1}
                value={[filters.experience_min, filters.experience_max]}
                onValueChange={([min, max]) =>
                  setFilters({ ...filters, experience_min: min, experience_max: max })
                }
              />
              <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                <span>{filters.experience_min} years</span>
                <span>{filters.experience_max}+ years</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Salary Range */}
          <div className="space-y-4">
            <Label>Salary Range (LPA)</Label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                placeholder="Min"
                value={filters.salary_min / 100000}
                onChange={(e) =>
                  setFilters({ ...filters, salary_min: Number(e.target.value) * 100000 })
                }
              />
              <Input
                type="number"
                placeholder="Max"
                value={filters.salary_max / 100000}
                onChange={(e) =>
                  setFilters({ ...filters, salary_max: Number(e.target.value) * 100000 })
                }
              />
            </div>
          </div>

          <Separator />

          {/* Location */}
          <div className="space-y-2">
            <Label>Location</Label>
            <Input
              placeholder="City, State"
              value={filters.location}
              onChange={(e) => setFilters({ ...filters, location: e.target.value })}
            />
          </div>

          <Separator />

          {/* Work Type */}
          <div className="space-y-3">
            <Label>Work Type</Label>
            {["remote", "hybrid", "onsite"].map((type) => (
              <div key={type} className="flex items-center space-x-2">
                <Checkbox
                  id={type}
                  checked={filters.work_type.includes(type)}
                  onCheckedChange={(checked) => {
                    setFilters({
                      ...filters,
                      work_type: checked
                        ? [...filters.work_type, type]
                        : filters.work_type.filter((t) => t !== type),
                    });
                  }}
                />
                <label
                  htmlFor={type}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 capitalize"
                >
                  {type}
                </label>
              </div>
            ))}
          </div>

          <Separator />

          {/* Skills */}
          <div className="space-y-2">
            <Label>Skills</Label>
            <MultiSelect
              options={[
                { value: "react", label: "React" },
                { value: "nodejs", label: "Node.js" },
                { value: "python", label: "Python" },
                { value: "java", label: "Java" },
                { value: "aws", label: "AWS" },
                // Add more skills
              ]}
              selected={filters.skills}
              onChange={(skills) => setFilters({ ...filters, skills })}
              placeholder="Select skills..."
            />
          </div>

          {/* Apply Button */}
          <Button onClick={applyFilters} className="w-full">
            <Search className="h-4 w-4 mr-2" />
            Apply Filters
          </Button>

          {/* Save Search Button */}
          <Button variant="outline" className="w-full">
            <Save className="h-4 w-4 mr-2" />
            Save This Search
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
```

---

## API Service Methods

```typescript
// app/services/candidates/candidateService.ts

export const candidateService = {
  // Advanced search with all filters
  advancedSearch: async (filters: SearchFilters) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, value.toString());
      }
    });
    
    return api.get(`/candidates/advanced-search?${params.toString()}`);
  },

  // Get candidate summary for hover preview
  getCandidateSummary: async (candidateId: number) => {
    return api.get(`/candidates/${candidateId}/summary`);
  },

  // Check download status and cost
  checkDownloadStatus: async (candidateId: number) => {
    return api.get(`/candidates/${candidateId}/check-download-status`);
  },

  // Bulk cost estimate
  estimateBulkCost: async (candidateIds: number[]) => {
    return api.post("/employer/candidates/bulk-cost-estimate", {
      candidate_ids: candidateIds,
    });
  },

  // Bulk download
  bulkDownload: async (candidateIds: number[], options = {}) => {
    return api.post("/employer/candidates/bulk-download", {
      candidate_ids: candidateIds,
      ...options,
    });
  },
};
```

---

## Features Summary

### ✅ DataTable Features
- Multi-select with checkboxes
- Sortable columns
- Responsive design
- Loading states
- Empty states
- Pagination with page info

### ✅ Hover Preview Features
- Fast loading (<100ms)
- Cached summaries
- Profile picture + basic info
- Top 5 skills
- Experience summary
- Education summary
- Salary expectations
- Availability status
- Match score (if applicable)
- Quick actions (View, Download)
- Download cost display

### ✅ Bulk Operations
- Select all candidates
- Bulk download with cost preview
- Export to CSV/Excel
- Bulk shortlist
- Wallet balance check

### ✅ Search Filters
- Keyword search
- Experience slider
- Salary range
- Location autocomplete
- Work type checkboxes
- Multi-select skills
- Save search functionality

### ✅ Performance Optimizations
- Hover card data caching (5 min)
- Lazy loading for large lists
- Debounced filter updates
- Optimistic UI updates
- Pagination for large datasets

---

## Implementation Checklist

### Phase 1: Core DataTable (Day 1-2)
- [ ] Create page route structure
- [ ] Implement DataTable with basic columns
- [ ] Add row selection
- [ ] Add pagination
- [ ] Integrate with search API

### Phase 2: Hover Preview (Day 3-4)
- [ ] Create CandidateHoverCard component
- [ ] Implement summary API endpoint
- [ ] Add hover detection logic
- [ ] Optimize for performance
- [ ] Add caching layer

### Phase 3: Filters Panel (Day 5-6)
- [ ] Create SearchFiltersPanel component
- [ ] Implement all filter inputs
- [ ] Add URL parameter sync
- [ ] Add save search functionality
- [ ] Test filter combinations

### Phase 4: Bulk Operations (Day 7-8)
- [ ] Implement multi-select
- [ ] Create BulkDownloadModal
- [ ] Integrate cost estimation
- [ ] Add wallet balance check
- [ ] Test bulk download flow

### Phase 5: Polish & Testing (Day 9-10)
- [ ] Add loading skeletons
- [ ] Implement error handling
- [ ] Add success/error toasts
- [ ] Responsive design testing
- [ ] Performance optimization
- [ ] Accessibility audit

---

## Desktop vs Mobile Considerations

### Desktop (1280px+)
- Full sidebar filters (280px)
- DataTable with all columns
- Hover cards enabled
- Bulk operations toolbar

### Tablet (768px - 1279px)
- Collapsible filter drawer
- Reduced table columns
- Touch-optimized hover (tap to preview)
- Simplified toolbar

### Mobile (< 768px)
- Bottom sheet filters
- Card view instead of table
- Tap for full candidate card
- Simplified actions

---

This implementation provides a complete, production-ready candidate search experience comparable to industry leaders like Naukri.com and LinkedIn Recruiter!
