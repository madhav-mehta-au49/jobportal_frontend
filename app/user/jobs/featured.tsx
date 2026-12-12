// Featured Jobs Page
// This page lists all featured jobs using the project theme and existing components.
// TODO: Implement fetching featured jobs from the backend API and display them with pagination and filters.

import React from 'react';

const FeaturedJobsPage = () => {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Featured Jobs</h1>
      {/* Featured jobs list will go here */}
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-500">No featured jobs to display yet.</p>
      </div>
    </div>
  );
};

export default FeaturedJobsPage;
