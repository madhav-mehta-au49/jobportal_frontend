'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useRouter } from 'next/navigation';

interface HomepageStatsSettings {
    mode: string;
    mock_jobs_count: number;
    mock_companies_count: number;
    mock_candidates_count: number;
}

export default function SiteStatisticsPage() {
    const { token, admin } = useAdminAuth();
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const [settings, setSettings] = useState<HomepageStatsSettings>({
        mode: 'real',
        mock_jobs_count: 1000,
        mock_companies_count: 500,
        mock_candidates_count: 5000,
    });

    useEffect(() => {
        if (!token || !admin) {
            router.push('/admin-auth/login');
            return;
        }

        fetchSettings();
    }, [token, admin, router]);

    const fetchSettings = async () => {
        try {
            setLoading(true);
            setError(null);

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/admin/site-settings/homepage-stats`,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Accept': 'application/json',
                    },
                }
            );

            if (!response.ok) {
                throw new Error('Failed to fetch settings');
            }

            const data = await response.json();

            if (data.status === 'success' && data.data) {
                const settingsData = data.data;
                setSettings({
                    mode: settingsData.homepage_stats_mode?.value || 'real',
                    mock_jobs_count: parseInt(settingsData.homepage_mock_jobs_count?.value || '1000'),
                    mock_companies_count: parseInt(settingsData.homepage_mock_companies_count?.value || '500'),
                    mock_candidates_count: parseInt(settingsData.homepage_mock_candidates_count?.value || '5000'),
                });
            }
        } catch (err) {
            logger.error('Error fetching settings:', err);
            setError('Failed to load settings. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError(null);
            setSuccess(null);

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/admin/site-settings/homepage-stats`,
                {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                    },
                    body: JSON.stringify({
                        homepage_stats_mode: settings.mode,
                        homepage_mock_jobs_count: settings.mock_jobs_count,
                        homepage_mock_companies_count: settings.mock_companies_count,
                        homepage_mock_candidates_count: settings.mock_candidates_count,
                    }),
                }
            );

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to update settings');
            }

            const data = await response.json();

            if (data.status === 'success') {
                setSuccess('Settings updated successfully!');
                setTimeout(() => setSuccess(null), 5000);
            } else {
                throw new Error(data.message || 'Failed to update settings');
            }
        } catch (err) {
            logger.error('Error saving settings:', err);
            setError(err instanceof Error ? err.message : 'Failed to save settings. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleInputChange = (field: keyof HomepageStatsSettings, value: string | number) => {
        setSettings(prev => ({
            ...prev,
            [field]: value,
        }));
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading settings...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Site Statistics Settings</h1>
                    <p className="mt-2 text-gray-600">
                        Control whether the homepage displays real database statistics or custom mock data for marketing purposes.
                    </p>
                </div>

                {/* Alerts */}
                {error && (
                    <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                        <div className="flex">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm text-red-800">{error}</p>
                            </div>
                        </div>
                    </div>
                )}

                {success && (
                    <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="flex">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm text-green-800">{success}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Settings Form */}
                <div className="bg-white shadow rounded-lg">
                    <form onSubmit={handleSubmit}>
                        <div className="p-6 space-y-6">
                            {/* Data Mode Selection */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-3">
                                    Statistics Display Mode
                                </label>
                                <div className="space-y-3">
                                    <div className="flex items-start">
                                        <div className="flex items-center h-5">
                                            <input
                                                id="mode-real"
                                                name="mode"
                                                type="radio"
                                                value="real"
                                                checked={settings.mode === 'real'}
                                                onChange={(e) => handleInputChange('mode', e.target.value)}
                                                className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300"
                                            />
                                        </div>
                                        <div className="ml-3 text-sm">
                                            <label htmlFor="mode-real" className="font-medium text-gray-700 cursor-pointer">
                                                Real Data
                                            </label>
                                            <p className="text-gray-500">Display actual counts from the database (jobs, companies, candidates)</p>
                                        </div>
                                    </div>

                                    <div className="flex items-start">
                                        <div className="flex items-center h-5">
                                            <input
                                                id="mode-mock"
                                                name="mode"
                                                type="radio"
                                                value="mock"
                                                checked={settings.mode === 'mock'}
                                                onChange={(e) => handleInputChange('mode', e.target.value)}
                                                className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300"
                                            />
                                        </div>
                                        <div className="ml-3 text-sm">
                                            <label htmlFor="mode-mock" className="font-medium text-gray-700 cursor-pointer">
                                                Mock Data
                                            </label>
                                            <p className="text-gray-500">Display custom numbers configured below (useful for marketing)</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Mock Data Configuration */}
                            {settings.mode === 'mock' && (
                                <div className="border-t pt-6 space-y-4">
                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                        <div className="flex">
                                            <div className="flex-shrink-0">
                                                <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                                </svg>
                                            </div>
                                            <div className="ml-3">
                                                <p className="text-sm text-blue-800">
                                                    Configure the statistics that will be displayed on the homepage. These numbers help create a strong first impression for visitors.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="mock-jobs" className="block text-sm font-medium text-gray-700 mb-2">
                                            Total Jobs
                                        </label>
                                        <input
                                            type="number"
                                            id="mock-jobs"
                                            value={settings.mock_jobs_count}
                                            onChange={(e) => handleInputChange('mock_jobs_count', parseInt(e.target.value) || 0)}
                                            min="0"
                                            className="block w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                                            placeholder="e.g., 1000"
                                        />
                                        <p className="mt-1 text-sm text-gray-500">Number of job listings to display</p>
                                    </div>

                                    <div>
                                        <label htmlFor="mock-companies" className="block text-sm font-medium text-gray-700 mb-2">
                                            Total Companies
                                        </label>
                                        <input
                                            type="number"
                                            id="mock-companies"
                                            value={settings.mock_companies_count}
                                            onChange={(e) => handleInputChange('mock_companies_count', parseInt(e.target.value) || 0)}
                                            min="0"
                                            className="block w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                                            placeholder="e.g., 500"
                                        />
                                        <p className="mt-1 text-sm text-gray-500">Number of companies to display</p>
                                    </div>

                                    <div>
                                        <label htmlFor="mock-candidates" className="block text-sm font-medium text-gray-700 mb-2">
                                            Total Candidates
                                        </label>
                                        <input
                                            type="number"
                                            id="mock-candidates"
                                            value={settings.mock_candidates_count}
                                            onChange={(e) => handleInputChange('mock_candidates_count', parseInt(e.target.value) || 0)}
                                            min="0"
                                            className="block w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                                            placeholder="e.g., 5000"
                                        />
                                        <p className="mt-1 text-sm text-gray-500">Number of registered candidates to display</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Form Actions */}
                        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex items-center justify-between rounded-b-lg">
                            <button
                                type="button"
                                onClick={fetchSettings}
                                disabled={saving}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Reset
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className="px-6 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                            >
                                {saving ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Saving...
                                    </>
                                ) : (
                                    'Save Changes'
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Preview Section */}
                <div className="mt-8 bg-white shadow rounded-lg p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Current Homepage Display</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                            <div className="text-sm font-medium text-blue-600 mb-1">Total Jobs</div>
                            <div className="text-2xl font-bold text-blue-900">
                                {settings.mode === 'mock' ? settings.mock_jobs_count.toLocaleString() : 'Real Data'}
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
                            <div className="text-sm font-medium text-green-600 mb-1">Total Companies</div>
                            <div className="text-2xl font-bold text-green-900">
                                {settings.mode === 'mock' ? settings.mock_companies_count.toLocaleString() : 'Real Data'}
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                            <div className="text-sm font-medium text-purple-600 mb-1">Total Candidates</div>
                            <div className="text-2xl font-bold text-purple-900">
                                {settings.mode === 'mock' ? settings.mock_candidates_count.toLocaleString() : 'Real Data'}
                            </div>
                        </div>
                    </div>
                    {settings.mode === 'real' && (
                        <p className="mt-4 text-sm text-gray-500 text-center">
                            Real-time data from database will be displayed on the homepage
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
