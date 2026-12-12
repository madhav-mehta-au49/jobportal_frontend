<?php

namespace App\Http\Controllers;

use App\Models\JobCategory;
use Illuminate\Http\Request;

class JobCategoryController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = JobCategory::where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name');

        // Include job counts if requested
        if ($request->boolean('include_counts')) {
            $categories = $query->withCount(['jobs' => function ($query) {
                $query->whereIn('status', ['active', 'published']);
            }])->get();
            
            // Map to include only needed fields plus jobs_count
            $categories = $categories->map(function ($category) {
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                    'description' => $category->description,
                    'icon' => $category->icon,
                    'color' => $category->color,
                    'jobs_count' => $category->jobs_count
                ];
            });
        } else {
            $categories = $query->get(['id', 'name', 'slug', 'description', 'icon', 'color']);
        }

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        //
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }
}
