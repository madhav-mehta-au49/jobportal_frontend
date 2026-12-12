# UI Components Requiring Subcategory Support

## Overview
Based on the analysis of the codebase, here are all UI components that currently handle job categories and will need updates to support the hierarchical subcategory structure.

---

## 1. 🎯 **For Candidates Page** (Priority: HIGH)

### Files:
- `app/for-candidates/components/FunnelJobsByCategory.tsx`
- `app/for-candidates/components/CategoryJobsSection.tsx`

### Current State:
- Displays 8 root-level categories
- Shows job count for each category
- Filters jobs by category_id

### Required Changes:
1. **FunnelJobsByCategory.tsx**:
   - Add expandable/collapsible subcategory display
   - Fetch parent categories with their children
   - Show subcategories on parent click/hover
   - Update job count to include all child jobs
   - Add breadcrumb navigation (Parent > Child)

2. **CategoryJobsSection.tsx**:
   - Support both parent and child category filtering
   - When filtering by parent, include all child category jobs
   - When filtering by child, show only that subcategory's jobs
   - Update UI to show category hierarchy in job cards

### UI Design Needed:
```
Technology & Software (150 jobs) [+]
├── Java Developer (25 jobs)
├── Python Developer (30 jobs)
├── Full Stack Developer (45 jobs)
└── ... more subcategories
```

---

## 2. 📄 **Homepage** (Priority: HIGH)

### Files:
- `app/page.tsx` (Lines 555, 1200-1300)

### Current State:
- Displays categories with job counts
- Categories section shows top categories
- Links to job search with category filter

### Required Changes:
1. **Categories Display Section**:
   - Show parent categories with expandable children
   - Display job counts including all subcategories
   - Add hover/click to expand subcategories
   - Update category click tracking to include parent/child info

2. **Analytics Tracking**:
   - Update `trackJobCategoryClicked` to track parent vs child clicks
   - Add subcategory_name and parent_category_name fields

### Example:
```javascript
trackEvent('job_category_clicked', {
  category_id: categoryId,
  category_name: categoryName,
  parent_category_id: parentId,
  parent_category_name: parentName,
  is_subcategory: true/false
});
```

---

## 3. 🔍 **Job Search/Listing Page** (Priority: HIGH)

### Files:
- `app/user/jobs/page.tsx` (Lines 1-100, 186)

### Current State:
- Accepts category slug from URL
- Uses `JobCategoryService.getCategoryBySlug()`
- Filters jobs by category_id

### Required Changes:
1. **Filter Menu Enhancement**:
   - Add hierarchical category filter dropdown
   - Show parent categories with expandable children
   - Allow filtering by parent (all children) or specific child
   - Update URL params to reflect hierarchy

2. **JobFilterMenu Component**:
   - Update to display nested categories
   - Add checkboxes for parent and children
   - Visual indentation for subcategories

3. **URL Structure**:
   ```
   Current:  /user/jobs?category=software-development
   Enhanced: /user/jobs?category=technology-software&subcategory=java-developer
   ```

---

## 4. 🦶 **Footer** (Priority: MEDIUM)

### Files:
- `components/footer.tsx` (Lines 88-158)

### Current State:
- Shows top 5 categories by job count
- Links directly to job search with category filter
- Displays static list

### Required Changes:
1. **Dynamic Category Display**:
   - Show parent categories with top subcategories
   - Limit subcategories to top 3-5 per parent
   - Add "View All" link for each parent category

2. **Layout Update**:
   ```
   Technology & Software
   ├── Java Developer (25 jobs)
   ├── Python Developer (30 jobs)
   └── View All →
   
   Healthcare & Medical
   ├── Healthcare IT (15 jobs)
   ├── Medical Coder (12 jobs)
   └── View All →
   ```

---

## 5. 🔧 **Admin - Job Categories Management** (Priority: HIGH)

### Files:
- `app/admin/job-categories/page.tsx`
- `app/admin/job-categories/create/page.tsx`
- `app/admin/job-categories/[id]/edit/page.tsx`
- `app/admin/job-categories/[id]/page.tsx`

### Current State:
- Lists all categories in flat structure
- Create/Edit forms don't have parent_id field
- No hierarchy visualization

### Required Changes:

#### 5.1 **List Page** (`page.tsx`):
- Display categories in tree structure with indentation
- Show parent-child relationships visually
- Add collapse/expand functionality
- Sort by parent first, then children by sort_order
- Add "# Subcategories" column

#### 5.2 **Create Page** (`create/page.tsx`):
- Add **Parent Category** dropdown field
- Allow selecting existing parent or creating as root
- Show category path preview (e.g., "Technology > Software > Web Development")
- Validate circular references

**Form Addition:**
```tsx
<div>
  <label className="block text-sm font-medium text-gray-700 mb-2">
    Parent Category (Optional)
  </label>
  <select
    value={formData.parent_id || ''}
    onChange={(e) => setFormData(prev => ({ 
      ...prev, 
      parent_id: e.target.value ? parseInt(e.target.value) : undefined 
    }))}
    className="w-full px-3 py-2 border border-gray-300 rounded-md"
  >
    <option value="">-- Root Category --</option>
    {parentCategories.map(cat => (
      <option key={cat.id} value={cat.id}>{cat.name}</option>
    ))}
  </select>
  <p className="text-xs text-gray-500 mt-1">
    Leave empty to create a root category. Select a parent to create a subcategory.
  </p>
</div>
```

#### 5.3 **Edit Page** (`[id]/edit/page.tsx`):
- Same parent_id field as create
- Show current parent category
- Allow changing parent (with validation)
- Prevent selecting self or descendants as parent

#### 5.4 **View Page** (`[id]/page.tsx`):
- Display hierarchy path at top (breadcrumbs)
- Show parent category info
- List all subcategories if this is a parent
- Show "# Jobs in this category" vs "# Jobs including subcategories"

---

## 6. 📝 **Admin - Job Creation/Edit** (Priority: HIGH)

### Files:
- `app/admin/jobs/create/page.tsx` (Lines 200-250)
- `app/admin/jobs/[id]/edit/page.tsx` (similar structure)

### Current State:
- Category dropdown shows flat list
- Single level selection

### Required Changes:
1. **Category Dropdown Enhancement**:
   - Show hierarchical category structure
   - Use optgroup or indented options for subcategories
   - Format: "Parent Category → Subcategory"

**Example Implementation:**
```tsx
<select
  {...register('category_id', { required: 'Category is required' })}
  className="w-full px-3 py-2 border border-gray-300 rounded-md"
>
  <option value="">Select Category</option>
  {categories
    .filter(cat => !cat.parent_id) // Root categories
    .map(parent => (
      <optgroup key={parent.id} label={parent.name}>
        {categories
          .filter(cat => cat.parent_id === parent.id)
          .map(child => (
            <option key={child.id} value={child.id}>
              └─ {child.name}
            </option>
          ))}
      </optgroup>
    ))}
</select>
```

2. **Visual Enhancement**:
   - Add category preview showing full path
   - Example: "Selected: Technology & Software > Java Developer"

---

## 7. 🏢 **Company Dashboard - Job Posting** (Priority: MEDIUM)

### Files:
- `app/companies/components/dashboard/JobCreationForm.tsx`

### Current State:
- Uses `JobCategoryService` for categories
- Simple dropdown for category selection

### Required Changes:
- Same hierarchical dropdown as admin job creation
- Show full category path on selection
- Filter by industry-relevant categories (optional)

---

## 8. 🔌 **Services/API Layer** (Priority: HIGH)

### Files:
- `app/services/jobs/jobCategoryService.ts` (Lines 48-170)
- `app/services/jobs/jobService.ts` (Line 356)

### Current State:
- `getCategories()` - flat list
- `getCategoryBySlug()` - single category
- `getSubcategories(parentId)` - exists but unused
- `getCategoryHierarchy()` - exists but not implemented

### Required Changes:

#### 8.1 **New/Enhanced Methods**:

```typescript
// Get categories in tree structure
static async getCategoryTree(): Promise<JobCategory[]> {
  const response = await api.get('/job-categories/tree');
  return response.data;
}

// Get all subcategories for a parent (recursive)
static async getSubcategoriesRecursive(parentId: number): Promise<JobCategory[]> {
  const response = await api.get(`/job-categories/${parentId}/descendants`);
  return response.data;
}

// Get parent category with immediate children
static async getCategoryWithChildren(id: number): Promise<JobCategory> {
  const response = await api.get(`/job-categories/${id}?include=children`);
  return response.data;
}

// Get all parent categories only
static async getRootCategories(): Promise<JobCategory[]> {
  const response = await api.get('/job-categories?roots_only=true');
  return response.data;
}
```

#### 8.2 **Update Existing Methods**:
- `getCategoriesWithCounts()` - include subcategory counts
- `getCategoryBySlug()` - include parent and children

---

## 9. 🎨 **Type Definitions** (Priority: HIGH)

### Files:
- `app/user/types/jobs.ts` (Lines 67-78)

### Current State:
```typescript
export interface JobCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  parent_id?: number;
  icon?: string;
  color?: string;
  jobs_count?: number;
  parent?: JobCategory;
  children?: JobCategory[];
}
```

### Required Enhancements:
```typescript
export interface JobCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  parent_id?: number | null;
  icon?: string;
  color?: string;
  sort_order?: number;
  is_active?: boolean;
  jobs_count?: number;
  jobs_count_recursive?: number; // Total including all descendants
  parent?: JobCategory | null;
  children?: JobCategory[];
  level?: number; // Depth in hierarchy (0 = root)
  path?: string; // Full path like "Technology > Software > Web"
  has_children?: boolean;
}

// Helper type for tree display
export interface JobCategoryTree extends JobCategory {
  children: JobCategoryTree[];
  expanded?: boolean; // For UI state management
}
```

---

## 10. 🔗 **URL Routing & Deep Links** (Priority: MEDIUM)

### Current URLs:
```
/user/jobs?category=software-development
/for-candidates?category=1
```

### Enhanced URL Structure Needed:
```
/user/jobs?category=technology-software&subcategory=java-developer
/user/jobs/category/technology-software/java-developer
/for-candidates?category=1&subcategory=25
```

### Files Affected:
- `app/user/jobs/page.tsx`
- `app/for-candidates/page.tsx`
- `components/footer.tsx`

---

## 11. 📊 **Analytics & Tracking** (Priority: LOW)

### Files:
- `app/page.tsx` - trackJobCategoryClicked function
- Any component with category interaction

### Required Changes:
Update analytics events to include:
```javascript
{
  category_id: number,
  category_name: string,
  category_slug: string,
  parent_category_id?: number,
  parent_category_name?: string,
  is_subcategory: boolean,
  category_level: number,
  category_path: string // "Technology > Software > Java"
}
```

---

## Implementation Priority Order

### Phase 1 - Backend & Type Updates (Week 1):
1. ✅ Backend API enhancements (already done - tree endpoint, filters)
2. ✅ Update TypeDefinitions (`jobs.ts`)
3. ✅ Update `JobCategoryService` methods

### Phase 2 - Admin Interface (Week 1-2):
4. Update Admin Category List Page (tree view)
5. Update Admin Create Category (parent_id field)
6. Update Admin Edit Category (parent_id field)
7. Update Admin Job Create/Edit (hierarchical dropdown)

### Phase 3 - Public-Facing UI (Week 2-3):
8. Update For-Candidates page (expandable categories)
9. Update Homepage (hierarchical category display)
10. Update Job Search/Listing page (nested filters)
11. Update Footer (parent + top subcategories)

### Phase 4 - Polish & Analytics (Week 3):
12. Update Company Dashboard
13. Enhance URL routing structure
14. Update analytics tracking
15. Add breadcrumb navigation throughout

---

## Testing Checklist

### Functional Testing:
- [ ] Create root category
- [ ] Create subcategory under parent
- [ ] Edit category and change parent
- [ ] Delete parent (ensure cascade works)
- [ ] Filter jobs by parent (shows all child jobs)
- [ ] Filter jobs by subcategory (shows only that subcategory)
- [ ] Search within subcategory
- [ ] Job count accuracy (parent vs recursive)
- [ ] Category tree expansion/collapse
- [ ] URL params with subcategories

### UI/UX Testing:
- [ ] Categories display correctly on mobile
- [ ] Hover states for expandable categories
- [ ] Visual hierarchy clear with indentation
- [ ] Breadcrumbs show full path
- [ ] Loading states for nested categories
- [ ] Empty states (no subcategories)

### Performance Testing:
- [ ] Load time with 1,000+ categories
- [ ] Tree rendering performance
- [ ] API response times for nested queries
- [ ] Pagination with hierarchical structure

---

## Notes

1. **Backward Compatibility**: Ensure existing URLs and API calls continue to work during transition
2. **Migration Strategy**: Create migration script to assign existing jobs to proper subcategories
3. **SEO Considerations**: Update meta tags and structured data to include category hierarchy
4. **Accessibility**: Ensure tree navigation is keyboard accessible and screen-reader friendly
5. **Mobile Experience**: Design mobile-friendly collapsed/expanded category view

---

## 12. 📝 **Candidate Profile/Onboarding** (Priority: MEDIUM)

### Files:
- `app/user/candidate/create/components/EditBasicInfoForm.tsx` (Line 759)
- `app/signup/page.tsx`

### Current State:
- Basic profile creation with personal info, professional details
- No category preferences or interests selection
- Career preferences section exists but no category-specific preferences

### Required Changes:
1. **Add Career Preferences - Interested Categories**:
   - Multi-select for preferred job categories (with subcategories)
   - "Which job categories are you interested in?"
   - Show parent categories with expandable subcategories
   - Allow selecting specific subcategories or entire parent category

2. **UI Design**:
   ```tsx
   <div>
     <label>Interested Job Categories</label>
     <div className="space-y-2">
       {rootCategories.map(parent => (
         <div key={parent.id}>
           <Checkbox 
             label={parent.name}
             checked={selectedCategories.includes(parent.id)}
             onChange={() => toggleParentCategory(parent.id)}
           />
           {parent.children && parent.children.length > 0 && (
             <div className="ml-6 mt-2">
               {parent.children.map(child => (
                 <Checkbox
                   label={child.name}
                   checked={selectedCategories.includes(child.id)}
                   onChange={() => toggleChildCategory(child.id)}
                 />
               ))}
             </div>
           )}
         </div>
       ))}
     </div>
   </div>
   ```

3. **Job Alerts Integration**:
   - Use selected categories for job alert preferences
   - Send alerts for jobs in preferred categories
   - Show subcategory-specific alerts

---

## 13. 🔔 **Job Alerts & Notifications** (Priority: MEDIUM)

### Files:
- `app/services/jobs/jobService.ts` (Line 525-532)
- `app/user/components/jobs/jobCard.tsx` (Line 481-483)
- `components/widgets/JobAlertWidget.tsx`

### Current State:
- Job alert creation exists
- Can create alerts for specific job or general filters
- No category-specific alerts

### Required Changes:
1. **Category-Based Alerts**:
   - Allow creating alerts for specific categories/subcategories
   - "Get alerts for Software Development jobs"
   - "Get alerts for Java Developer positions"
   - Support both parent and child category alerts

2. **Alert Filters Enhancement**:
   ```typescript
   interface JobAlertFilters {
     categories?: number[];      // Category IDs
     subcategories?: number[];   // Subcategory IDs
     include_child_categories?: boolean; // If category selected, include all children
     location?: string;
     job_type?: string[];
     salary_range?: { min: number; max: number };
   }
   ```

3. **JobAlertWidget Enhancement**:
   - Add category selector (hierarchical)
   - Show "You'll receive alerts for [Category] > [Subcategory] jobs"
   - Option to include all subcategories or specific ones

---

## 14. 🔍 **Job Filter Menu** (Priority: HIGH)

### Files:
- `app/user/components/jobs/JobFilterMenu.tsx` (Lines 1-283)

### Current State:
- Filters for location_type, job_type, salary, experience
- No category filter in the side filter menu
- Category filtering done via URL params only

### Required Changes:
1. **Add Category Filter Section**:
   ```tsx
   <div className="filter-section">
     <h3>Job Categories</h3>
     <div className="category-tree">
       {rootCategories.map(parent => (
         <div key={parent.id}>
           <div className="flex items-center justify-between">
             <Checkbox
               label={parent.name}
               count={parent.jobs_count_recursive}
               checked={filters.category_id === parent.id}
               onChange={() => toggleCategoryFilter(parent.id)}
             />
             {parent.has_children && (
               <button onClick={() => toggleExpand(parent.id)}>
                 {expanded.includes(parent.id) ? '−' : '+'}
               </button>
             )}
           </div>
           {expanded.includes(parent.id) && (
             <div className="ml-4">
               {parent.children?.map(child => (
                 <Checkbox
                   label={child.name}
                   count={child.jobs_count}
                   checked={filters.category_id === child.id}
                   onChange={() => toggleCategoryFilter(child.id)}
                 />
               ))}
             </div>
           )}
         </div>
       ))}
     </div>
   </div>
   ```

2. **Filter Behavior**:
   - Single select (radio behavior) - only one category active at a time
   - Selecting parent shows jobs from all subcategories
   - Selecting subcategory shows only that subcategory's jobs
   - Show job count next to each category

---

## 15. 👤 **Signup/Registration Pages** (Priority: LOW)

### Files:
- `app/signup/page.tsx`

### Current State:
- Basic signup with role selection (candidate/employer)
- No category preferences during signup
- No interest collection

### Required Changes:
1. **Optional Category Interests Step**:
   - Add optional step: "What type of jobs are you interested in?"
   - Multi-select categories (parent only for simplicity)
   - Skip option available
   - Save preferences to profile after signup

2. **Example UI**:
   ```tsx
   {step === 3 && role === 'candidate' && (
     <div>
       <h3>What kind of jobs interest you? (Optional)</h3>
       <p>This helps us show you relevant opportunities</p>
       <div className="grid grid-cols-2 gap-3">
         {categories.map(cat => (
           <button
             className={`category-card ${selected.includes(cat.id) ? 'selected' : ''}`}
             onClick={() => toggleCategory(cat.id)}
           >
             <Icon icon={cat.icon} />
             <span>{cat.name}</span>
           </button>
         ))}
       </div>
       <button onClick={skipStep}>Skip for now</button>
     </div>
   )}
   ```

---

## Component Summary Table

| Component | File | Priority | Complexity | Estimated Hours |
|-----------|------|----------|------------|-----------------|
| Admin Category List | `app/admin/job-categories/page.tsx` | HIGH | Medium | 4-6h |
| Admin Create Category | `app/admin/job-categories/create/page.tsx` | HIGH | Low | 2-3h |
| Admin Edit Category | `app/admin/job-categories/[id]/edit/page.tsx` | HIGH | Low | 2-3h |
| Admin Job Create | `app/admin/jobs/create/page.tsx` | HIGH | Medium | 3-4h |
| For-Candidates Page | `app/for-candidates/components/` | HIGH | High | 6-8h |
| Homepage | `app/page.tsx` | HIGH | Medium | 4-5h |
| Job Search Page | `app/user/jobs/page.tsx` | HIGH | High | 5-6h |
| **Job Filter Menu** | `app/user/components/jobs/JobFilterMenu.tsx` | **HIGH** | **High** | **4-6h** |
| Footer | `components/footer.tsx` | MEDIUM | Medium | 3-4h |
| Category Service | `app/services/jobs/jobCategoryService.ts` | HIGH | Medium | 4-5h |
| Type Definitions | `app/user/types/jobs.ts` | HIGH | Low | 1-2h |
| **Candidate Profile** | `app/user/candidate/create/components/` | **MEDIUM** | **Medium** | **3-4h** |
| **Job Alerts** | `app/services/jobs/jobService.ts`, widgets | **MEDIUM** | **Medium** | **3-4h** |
| Company Dashboard | `app/companies/components/` | MEDIUM | Low | 2-3h |
| **Signup Page** | `app/signup/page.tsx` | **LOW** | **Low** | **2-3h** |
| Analytics | Various | LOW | Low | 2-3h |

**Total Estimated Effort**: 50-68 hours (approximately 1.5-2 weeks for a full-time developer)

---

## Recommended Reusable Components to Create

To avoid code duplication, create these shared components:

### 1. **CategoryTreeSelect**
```tsx
<CategoryTreeSelect
  value={selectedCategoryId}
  onChange={handleCategoryChange}
  placeholder="Select Category"
  showJobCounts={true}
  allowParentSelection={false}
  rootOnly={false}
/>
```

### 2. **CategoryBreadcrumb**
```tsx
<CategoryBreadcrumb
  categoryId={category.id}
  onNavigate={(categoryId) => router.push(`/jobs?category=${categoryId}`)}
/>
```

### 3. **CategoryTreeView**
```tsx
<CategoryTreeView
  categories={categories}
  expandedIds={expandedIds}
  onToggle={handleToggle}
  onSelect={handleSelect}
  showJobCounts={true}
/>
```

### 4. **CategoryChip**
```tsx
<CategoryChip
  category={category}
  showParent={true}
  removable={true}
  onRemove={handleRemove}
/>
```

These components would be created in: `app/components/categories/`

---

## Final Recommendation

Start with **Admin Interface (Phase 2)** first, as it's critical for:
1. Creating the 1,020 categories hierarchy
2. Testing the backend parent-child relationships
3. Ensuring data integrity before public-facing UI

Then move to **Public UI (Phase 3)** which is user-facing and has more complexity in UX/interaction design.
