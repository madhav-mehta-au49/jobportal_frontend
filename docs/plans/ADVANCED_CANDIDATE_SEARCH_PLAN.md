# Enterprise-Grade Candidate Search System - Implementation Plan

## Executive Summary
Transform the basic candidate search into a comprehensive, Naukri.com-style advanced search system for HR professionals with 20+ filters, AI-powered matching, and data-driven insights.

## Current State Analysis

### Available Candidate Data (from Candidate Model & Controller)
1. **Personal Information**: name, email, phone, location, profile_picture, headline, about
2. **Professional Details**: current_job_title, current_company, current_salary, relevant_experience
3. **Preferences**: desired_job_title, desired_salary, desired_location, work_type_preference (remote/hybrid/onsite)
4. **Relationships**: skills (many-to-many), experiences, educations
5. **Career Info**: notice_period, willing_to_relocate, experience_type, profile_completed_percentage
6. **Contact**: linkedin_profile, portfolio_url, website, resume_url

### Current API Capabilities
- Basic search by name/skills/experience
- Location filtering (current & desired)
- Work type filtering
- Salary range filtering
- Skill-based filtering
- Sort by: recent, experience count, profile completion

## Business Analysis: What Top Recruitment Platforms Offer

### Naukri.com HR Features
1. **Advanced Filters** (20+ parameters)
2. **Boolean Search** (AND, OR, NOT operators)
3. **Saved Searches** & Alerts
4. **Candidate Scoring/Matching**
5. **Bulk Actions** (shortlist, reject, download)
6. **Notes & Tags**
7. **Activity Tracking**
8. **Smart Recommendations**

### LinkedIn Recruiter Features
1. **InMail Credits Management**
2. **Project-based Organization**
3. **Team Collaboration**
4. **Pipeline Management**
5. **Advanced Search Filters**

## Recommended Implementation Plan

### PHASE 1: Enhanced Search UI (Current Sprint)
**Priority: HIGH | Duration: 2-3 days**

#### 1.1 Full-Width Advanced Search Component
**File**: `/app/companies/components/dashboard/AdvancedCandidateSearch.tsx`

**Features**:
- **Quick Search Bar** (current location - top of dashboard)
  - Auto-suggest as user types
  - Recent searches dropdown
  - Search history (last 5 searches)

- **Advanced Filters Panel** (expandable/collapsible)
  ```
  ┌─────────────────────────────────────────────────────────────┐
  │  🔍 Find the perfect candidate                              │
  │  [Quick Search: Name, Skills, Keywords...        ] [Search] │
  │  ⚙️ Advanced Filters ▼                                      │
  ├─────────────────────────────────────────────────────────────┤
  │  Experience        Location          Availability            │
  │  □ Fresher         [City/State]      □ Immediate            │
  │  □ 0-2 years       □ Remote          □ <15 days             │
  │  □ 2-5 years       □ Hybrid          □ 15-30 days           │
  │  □ 5-10 years      □ On-site         □ 30-60 days           │
  │  □ 10+ years       □ Willing to      □ 60-90 days           │
  │                      Relocate        □ >90 days              │
  │                                                               │
  │  Salary Range      Skills            Education               │
  │  Min: [____]       [Multi-select]    □ Any                  │
  │  Max: [____]       + Add Skill       □ Graduate             │
  │  Currency: INR                        □ Post Graduate        │
  │                                       □ Doctorate            │
  │                                                               │
  │  Job Title         Company           Profile Status          │
  │  [________]        [________]        □ All                  │
  │                                       □ Active (>80%)        │
  │                                       □ Complete (100%)      │
  │                                                               │
  │  [Clear All] [Save Search] [Search: 2,547 candidates]       │
  └─────────────────────────────────────────────────────────────┘
  ```

#### 1.2 Search Results Display
**Features**:
- Card-based layout with candidate preview
- List view / Grid view toggle
- Bulk selection checkboxes
- Quick actions: View, Shortlist, Message, Download Resume
- Sorting: Relevance, Recent, Experience, Salary
- Pagination with "Load More"

**Card Design**:
```
┌──────────────────────────────────────────────────────────────┐
│ [📸]  Rajesh Kumar                        ⭐ 92% Match      │
│       Senior Full Stack Developer         [💬] [📥] [❤️]    │
│       @ TCS | Bangalore                                       │
│                                                               │
│ 💼 5 years exp | 💰 ₹12-15 LPA | 📍 Bangalore/Remote        │
│ 🎓 B.Tech CS | 📞 Available in 30 days                      │
│                                                               │
│ Skills: React • Node.js • AWS • MongoDB • Docker             │
│                                                               │
│ Last Active: 2 days ago | Profile: 95% complete              │
└──────────────────────────────────────────────────────────────┘
```

### PHASE 2: Backend API Enhancements (Week 2)
**Priority: HIGH | Duration: 3-4 days**

#### 2.1 Enhanced Candidate Controller
**File**: `jobportalbackend/app/Http/Controllers/CandidateController.php`

**New API Endpoints**:
```php
// Advanced search with all filters
GET /api/candidates/advanced-search
Parameters:
- search (keyword)
- experience_min, experience_max (years)
- salary_min, salary_max
- location[] (multiple cities)
- work_type[] (remote/hybrid/onsite)
- skills[] (multiple skills - AND/OR logic)
- notice_period[] (immediate, 15, 30, 60, 90+)
- education_level
- current_company
- current_job_title
- willing_to_relocate (boolean)
- profile_completion_min (%)
- last_active_days
- sort_by (relevance, recent, experience, salary, profile_completion)
- page, per_page

// Saved searches for employer
POST /api/employer/saved-searches
GET /api/employer/saved-searches
DELETE /api/employer/saved-searches/{id}

// Candidate shortlisting
POST /api/employer/shortlist/{candidateId}
DELETE /api/employer/shortlist/{candidateId}
GET /api/employer/shortlisted-candidates

// Bulk actions
POST /api/employer/candidates/bulk-action
{
  "action": "shortlist|reject|download|export",
  "candidate_ids": [1, 2, 3]
}

// Candidate matching score
GET /api/employer/candidates/{id}/match-score?job_id={jobId}
Returns: {
  match_score: 85,
  skill_match: 90,
  experience_match: 80,
  location_match: 85,
  salary_match: 80,
  recommendations: ["Good technical fit", "Salary expectations align"]
}
```

#### 2.2 Database Schema Updates
**New Tables**:
```sql
-- Saved searches
CREATE TABLE employer_saved_searches (
  id BIGINT PRIMARY KEY,
  employer_id BIGINT,
  name VARCHAR(255),
  filters JSON,
  alert_enabled BOOLEAN DEFAULT false,
  alert_frequency ENUM('daily', 'weekly') DEFAULT 'weekly',
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

-- Candidate shortlist
CREATE TABLE employer_candidate_shortlist (
  id BIGINT PRIMARY KEY,
  employer_id BIGINT,
  candidate_id BIGINT,
  job_id BIGINT NULL,
  notes TEXT,
  tags JSON,
  status ENUM('shortlisted', 'contacted', 'interviewed', 'rejected'),
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  UNIQUE(employer_id, candidate_id, job_id)
);

-- Candidate views tracking
CREATE TABLE candidate_profile_views (
  id BIGINT PRIMARY KEY,
  employer_id BIGINT,
  candidate_id BIGINT,
  viewed_at TIMESTAMP,
  INDEX(employer_id, viewed_at)
);
```

### PHASE 3: Advanced Features (Week 3)
**Priority: MEDIUM | Duration: 4-5 days**

#### 3.1 AI-Powered Candidate Matching
**File**: `jobportalbackend/app/Services/CandidateMatchingService.php`

**Features**:
- **Skill Matching Algorithm**: Weighted scoring based on required vs. actual skills
- **Experience Relevance**: Years of experience in specific technologies
- **Location Compatibility**: Distance calculation, relocation willingness
- **Salary Alignment**: Desired vs. budget match percentage
- **Culture Fit Indicators**: Based on company preferences and candidate background

**Scoring Formula**:
```
Total Match Score = (
  Skills Match × 0.40 +
  Experience Match × 0.25 +
  Location Match × 0.15 +
  Salary Match × 0.10 +
  Availability Match × 0.10
)
```

#### 3.2 Bulk Operations & Export
**Features**:
- Download multiple resumes as ZIP
- Export candidate list to CSV/Excel
- Bulk email/message candidates
- Bulk status updates

#### 3.3 Search Analytics Dashboard
**Metrics**:
- Total searches performed
- Average candidates found per search
- Most searched skills
- Most searched locations
- Conversion rate (search → shortlist → hire)

### PHASE 4: Collaboration & Workflow (Week 4)
**Priority: LOW | Duration: 3-4 days**

#### 4.1 Team Collaboration
- Share candidate profiles with team members
- Internal notes and ratings
- Candidate pipeline stages
- Interview scheduling integration

#### 4.2 Saved Searches & Alerts
- Email alerts for new matching candidates
- Weekly digest of top candidates
- Custom alert frequency

## Technical Implementation Details

### Frontend Architecture
```
app/companies/components/dashboard/
├── CandidateSearch.tsx (current - keep for quick search)
├── AdvancedCandidateSearch/
│   ├── index.tsx (main component)
│   ├── SearchFilters.tsx
│   ├── FilterPanel/
│   │   ├── ExperienceFilter.tsx
│   │   ├── LocationFilter.tsx
│   │   ├── SkillsFilter.tsx
│   │   ├── SalaryFilter.tsx
│   │   ├── AvailabilityFilter.tsx
│   │   └── EducationFilter.tsx
│   ├── SearchResults/
│   │   ├── CandidateCard.tsx
│   │   ├── CandidateListView.tsx
│   │   ├── BulkActions.tsx
│   │   └── Pagination.tsx
│   └── SavedSearches/
│       ├── SavedSearchList.tsx
│       └── SaveSearchModal.tsx
├── CandidateDetailModal.tsx
└── ShortlistManager.tsx
```

### API Service Layer
```typescript
// services/candidates/advancedCandidateService.ts
export class AdvancedCandidateService {
  static async advancedSearch(filters: CandidateSearchFilters): Promise<PaginatedCandidates>
  static async saveSearch(name: string, filters: CandidateSearchFilters): Promise<SavedSearch>
  static async getSavedSearches(): Promise<SavedSearch[]>
  static async shortlistCandidate(candidateId: number, jobId?: number): Promise<void>
  static async bulkAction(action: BulkAction, candidateIds: number[]): Promise<void>
  static async getCandidateMatchScore(candidateId: number, jobId: number): Promise<MatchScore>
  static async exportCandidates(candidateIds: number[], format: 'csv'|'excel'): Promise<Blob>
}
```

### State Management
```typescript
// Use Zustand or Context for search state
interface CandidateSearchState {
  filters: CandidateSearchFilters;
  results: Candidate[];
  selectedCandidates: number[];
  savedSearches: SavedSearch[];
  loading: boolean;
  totalCount: number;
  updateFilters: (filters: Partial<CandidateSearchFilters>) => void;
  performSearch: () => Promise<void>;
  toggleCandidateSelection: (id: number) => void;
  clearFilters: () => void;
}
```

## Performance Considerations

1. **Database Indexing**
   ```sql
   CREATE INDEX idx_candidates_search ON candidates(name, current_job_title, location);
   CREATE INDEX idx_skills_name ON skills(name);
   CREATE INDEX idx_experience ON candidates(relevant_experience);
   CREATE FULLTEXT INDEX idx_fulltext_search ON candidates(name, headline, about);
   ```

2. **Caching Strategy**
   - Cache popular search results for 5 minutes
   - Cache skill lists, location lists for 1 hour
   - Use Redis for fast filter combinations

3. **API Optimization**
   - Lazy load candidate details
   - Paginate results (20-50 per page)
   - Use cursor-based pagination for large datasets
   - Implement search query debouncing (500ms)

## UI/UX Best Practices

1. **Progressive Disclosure**: Show basic search first, advanced filters on demand
2. **Filter Persistence**: Save filter state in URL params for sharing
3. **Loading States**: Skeleton loaders for search results
4. **Empty States**: Helpful messages with suggestions
5. **Mobile Responsive**: Collapsible filters, swipeable cards
6. **Accessibility**: Keyboard navigation, ARIA labels, screen reader support

## Success Metrics

1. **Search Effectiveness**
   - Average time to find suitable candidate < 5 minutes
   - Search result relevance > 80%
   - Filter usage rate > 60%

2. **Engagement**
   - Daily active searches per employer > 5
   - Candidate profile views per search > 3
   - Shortlist conversion rate > 15%

3. **System Performance**
   - Search response time < 500ms
   - Page load time < 2 seconds
   - API success rate > 99.5%

## Implementation Timeline

| Phase | Duration | Deliverables |
|-------|----------|-------------|
| Phase 1 | 2-3 days | Full-width search UI, Advanced filters, Results display |
| Phase 2 | 3-4 days | Enhanced API endpoints, Database schema |
| Phase 3 | 4-5 days | AI matching, Bulk operations, Analytics |
| Phase 4 | 3-4 days | Collaboration features, Alerts |

**Total**: 12-16 days (2.5-3 weeks)

## Risk Mitigation

1. **Performance Risk**: Implement pagination, caching, and database optimization early
2. **Data Quality Risk**: Add data validation and cleanup scripts
3. **User Adoption Risk**: Provide onboarding tutorials and tooltips
4. **Technical Debt**: Maintain code quality with regular refactoring

## Next Steps

1. ✅ Review and approve this plan
2. 🔄 Start Phase 1: Build AdvancedCandidateSearch component
3. 🔄 Update dashboard layout to accommodate full-width search
4. 🔄 Implement filter panel with all search criteria
5. 🔄 Create candidate card/list views
6. 🔄 Test with real data and iterate

---

**Prepared by**: AI Business Analyst (20+ years recruitment platform experience)  
**Date**: 8 December 2025  
**Status**: Awaiting Approval  
**Priority**: HIGH - Competitive Advantage Feature
