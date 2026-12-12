'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { 
  FaUpload, 
  FaDownload, 
  FaFile, 
  FaCheckCircle, 
  FaTimesCircle, 
  FaClock,
  FaSpinner,
  FaExclamationTriangle,
  FaFileExcel,
  FaList
} from 'react-icons/fa';

import { toast } from 'react-hot-toast';

interface BulkUpload {
  id: number;
  file_name: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  total_rows: number;
  processed_rows: number;
  successful_rows: number;
  failed_rows: number;
  progress_percentage: number;
  has_errors: boolean;
  error_count: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export default function BulkUploadTab() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [currentUpload, setCurrentUpload] = useState<BulkUpload | null>(null);
  const [uploadHistory, setUploadHistory] = useState<BulkUpload[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

  // Fetch upload history
  const fetchHistory = useCallback(async () => {
    try {
      setHistoryLoading(true);
      const response = await fetch(`${API_URL}/employer/bulk-job-uploads`, {
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Include httpOnly cookies
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setUploadHistory(data.data || []);
        }
      }
    } catch (error) {
      logger.error('Error fetching history:', error);
    } finally {
      setHistoryLoading(false);
    }
  }, [API_URL]);

  // Poll for status updates
  useEffect(() => {
    if (!currentUpload || currentUpload.status === 'completed' || currentUpload.status === 'failed') {
      return;
    }

    const pollInterval = setInterval(async () => {
      const token = getToken();
      if (!token) return;

      try {
        const response = await fetch(`${API_URL}/employer/bulk-job-uploads/${currentUpload.id}/status`, {
          credentials: 'include', // Send httpOnly cookies for auth
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setCurrentUpload(data.data);
            
            if (data.data.status === 'completed') {
              toast.success(`Upload completed! ${data.data.successful_rows} jobs created successfully.`);
              fetchHistory();
            } else if (data.data.status === 'failed') {
              toast.error('Upload failed. Please check the error report.');
              fetchHistory();
            }
          }
        }
      } catch (error) {
        logger.error('Error polling status:', error);
      }
    }, 2000); // Poll every 2 seconds

    return () => clearInterval(pollInterval);
  }, [currentUpload, API_URL, fetchHistory]);

  // Load history on mount
  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Handle file selection
  const handleFileSelect = (file: File) => {
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv'
    ];

    if (!validTypes.includes(file.type)) {
      toast.error('Please upload an Excel (.xlsx, .xls) or CSV file');
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB
      toast.error('File size must be less than 10MB');
      return;
    }

    setSelectedFile(file);
  };

  // Handle drag and drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  // Handle file input change
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  // Upload file
  const handleUpload = async () => {
    if (!selectedFile) return;
    
    const token = getToken();
    if (!token) {
      toast.error('Please log in to upload files');
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch(`${API_URL}/employer/bulk-job-uploads/upload`, {
        method: 'POST',
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Accept': 'application/json',
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Since processing is synchronous, show appropriate message based on status
        if (data.data.status === 'completed') {
          toast.success(`Upload completed! ${data.data.successful_rows} jobs created successfully.`);
          if (data.data.failed_rows > 0) {
            toast.error(`${data.data.failed_rows} rows failed. Download error report for details.`);
          }
        } else {
          toast.success('File uploaded and processing completed.');
        }
        
        // Set current upload with complete data
        setCurrentUpload({
          id: data.data.upload_id,
          file_name: data.data.file_name,
          status: data.data.status,
          total_rows: data.data.total_rows || 0,
          processed_rows: data.data.total_rows || 0,
          successful_rows: data.data.successful_rows || 0,
          failed_rows: data.data.failed_rows || 0,
          progress_percentage: data.data.progress_percentage || 100,
          has_errors: data.data.failed_rows > 0,
          error_count: data.data.failed_rows || 0,
          started_at: null,
          completed_at: null,
          created_at: new Date().toISOString(),
        });
        
        setSelectedFile(null);
        
        // Refresh upload history immediately
        fetchHistory();
      } else {
        toast.error(data.message || 'Upload failed');
      }
    } catch (error) {
      logger.error('Upload error:', error);
      toast.error('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  // Download template
  const handleDownloadTemplate = async () => {
    const token = getToken();
    if (!token) {
      toast.error('Please log in to download the template');
      return;
    }

    try {
      toast.loading('Generating template...');
      
      const response = await fetch(`${API_URL}/employer/bulk-job-uploads/template`, {
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `employer_bulk_job_upload_template_${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        toast.dismiss();
        toast.success('Template downloaded successfully');
      } else {
        toast.dismiss();
        toast.error('Failed to download template');
      }
    } catch (error) {
      logger.error('Download error:', error);
      toast.dismiss();
      toast.error('Failed to download template');
    }
  };

  // Download categories list
  const handleDownloadCategories = async () => {
    const token = getToken();
    if (!token) {
      toast.error('Please log in to download the categories list');
      return;
    }

    try {
      toast.loading('Generating categories list...');
      
      const response = await fetch(`${API_URL}/employer/bulk-job-uploads/categories`, {
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `job_categories_list_${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        toast.dismiss();
        toast.success('Categories list downloaded successfully');
      } else {
        toast.dismiss();
        toast.error('Failed to download categories list');
      }
    } catch (error) {
      logger.error('Download error:', error);
      toast.dismiss();
      toast.error('Failed to download categories list');
    }
  };

  // Download error report
  const handleDownloadErrors = async (uploadId: number) => {
    const token = getToken();
    if (!token) return;

    try {
      toast.loading('Generating error report...');
      
      const response = await fetch(`${API_URL}/employer/bulk-job-uploads/${uploadId}/errors`, {
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bulk_upload_errors_${uploadId}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        toast.dismiss();
        toast.success('Error report downloaded successfully');
      } else {
        toast.dismiss();
        toast.error('Failed to download error report');
      }
    } catch (error) {
      logger.error('Download error:', error);
      toast.dismiss();
      toast.error('Failed to download error report');
    }
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Get status icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <FaCheckCircle className="text-green-600" />;
      case 'processing':
        return <FaSpinner className="text-blue-600 animate-spin" />;
      case 'pending':
        return <FaClock className="text-yellow-600" />;
      case 'failed':
        return <FaTimesCircle className="text-red-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Bulk Job Upload</h2>
          <p className="mt-1 text-sm text-gray-600">Upload multiple job listings at once using Excel files</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            onClick={handleDownloadCategories}
            className="flex items-center justify-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
          >
            <FaList className="mr-2" />
            Categories List
          </button>
          <button
            onClick={handleDownloadTemplate}
            className="flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
          >
            <FaDownload className="mr-2" />
            Download Template
          </button>
        </div>
      </div>

      {/* Instructions Card */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 sm:p-6">
        <h3 className="text-base sm:text-lg font-semibold text-blue-900 mb-3 flex items-center">
          <FaExclamationTriangle className="mr-2" />
          How to Use
        </h3>
        <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800">
          <li>Download the <strong>Categories List</strong> to see all available job categories</li>
          <li>Download the <strong>Excel template</strong> using the button above</li>
          <li>Fill in your job listings following the format in the template</li>
          <li>Use category names (e.g., "Software Development") in the category_name column</li>
          <li>Save the file and upload it here</li>
          <li>Monitor the processing status in real-time</li>
          <li>Download error reports if any issues occur</li>
        </ol>
        <div className="mt-4 text-xs sm:text-sm text-blue-700">
          <strong>Note:</strong> Maximum 1000 jobs per upload. File size limit: 10MB. Company ID is automatically set from your account.
        </div>
      </div>

      {/* Upload Section */}
      <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6">
        <h3 className="text-lg font-semibold mb-4">Upload File</h3>
        
        {/* Drag and Drop Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-8 sm:p-12 text-center transition-colors ${
            isDragging
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <FaFileExcel className="mx-auto text-4xl sm:text-6xl text-gray-400 mb-4" />
          
          {selectedFile ? (
            <div>
              <p className="text-base sm:text-lg font-medium text-gray-900 mb-2">
                {selectedFile.name}
              </p>
              <p className="text-xs sm:text-sm text-gray-500 mb-4">
                {(selectedFile.size / 1024).toFixed(2)} KB
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-4">
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="px-4 sm:px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center text-sm"
                >
                  {uploading ? (
                    <>
                      <FaSpinner className="animate-spin mr-2" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <FaUpload className="mr-2" />
                      Upload & Process
                    </>
                  )}
                </button>
                <button
                  onClick={() => setSelectedFile(null)}
                  disabled={uploading}
                  className="px-4 sm:px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 transition-colors text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-sm sm:text-lg text-gray-600 mb-2">
                Drag and drop your file here, or
              </p>
              <label className="inline-block">
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
                <span className="px-4 sm:px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer inline-flex items-center text-sm">
                  <FaFile className="mr-2" />
                  Browse Files
                </span>
              </label>
              <p className="text-xs sm:text-sm text-gray-500 mt-2">
                Supported formats: .xlsx, .xls, .csv (Max 10MB)
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Current Upload Progress */}
      {currentUpload && (currentUpload.status === 'pending' || currentUpload.status === 'processing') && (
        <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6">
          <h3 className="text-lg font-semibold mb-4">Processing Status</h3>
          
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center space-x-3">
                {getStatusIcon(currentUpload.status)}
                <div>
                  <p className="font-medium text-gray-900 text-sm sm:text-base">{currentUpload.file_name}</p>
                  <p className="text-xs sm:text-sm text-gray-500">
                    {currentUpload.processed_rows} of {currentUpload.total_rows} rows processed
                  </p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(currentUpload.status)} whitespace-nowrap`}>
                {currentUpload.status.charAt(0).toUpperCase() + currentUpload.status.slice(1)}
              </span>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${currentUpload.progress_percentage}%` }}
              />
            </div>
            
            <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
              <div className="bg-green-50 rounded-lg p-2 sm:p-3">
                <p className="text-xl sm:text-2xl font-bold text-green-600">{currentUpload.successful_rows}</p>
                <p className="text-xs sm:text-sm text-gray-600">Successful</p>
              </div>
              <div className="bg-red-50 rounded-lg p-2 sm:p-3">
                <p className="text-xl sm:text-2xl font-bold text-red-600">{currentUpload.failed_rows}</p>
                <p className="text-xs sm:text-sm text-gray-600">Failed</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-2 sm:p-3">
                <p className="text-xl sm:text-2xl font-bold text-blue-600">{currentUpload.progress_percentage.toFixed(1)}%</p>
                <p className="text-xs sm:text-sm text-gray-600">Progress</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload History */}
      <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6">
        <h3 className="text-lg font-semibold mb-4">Upload History</h3>
        
        {historyLoading ? (
          <div className="flex justify-center py-8">
            <FaSpinner className="animate-spin text-4xl text-gray-400" />
          </div>
        ) : uploadHistory.length === 0 ? (
          <p className="text-center text-gray-500 py-8 text-sm">No upload history yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    File Name
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">
                    Total
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Success
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Failed
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">
                    Date
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {uploadHistory.map((upload) => (
                  <tr key={upload.id} className="hover:bg-gray-50">
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <FaFileExcel className="text-green-600 mr-2 hidden sm:block" />
                        <span className="text-xs sm:text-sm font-medium text-gray-900 truncate max-w-[150px] sm:max-w-none">
                          {upload.file_name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(upload.status)}`}>
                        {upload.status.charAt(0).toUpperCase() + upload.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-gray-500 hidden sm:table-cell">
                      {upload.total_rows}
                    </td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-green-600 font-medium">
                      {upload.successful_rows}
                    </td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-red-600 font-medium">
                      {upload.failed_rows}
                    </td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-gray-500 hidden md:table-cell">
                      {new Date(upload.created_at).toLocaleString()}
                    </td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm font-medium">
                      {upload.has_errors && (upload.status === 'completed' || upload.status === 'failed') ? (
                        <button
                          onClick={() => handleDownloadErrors(upload.id)}
                          className="text-red-600 hover:text-red-900 flex items-center transition-colors"
                          title="Download error report"
                        >
                          <FaDownload className="mr-1" />
                          <span className="hidden sm:inline">Errors</span>
                        </button>
                      ) : upload.status === 'completed' ? (
                        <span className="text-gray-400 text-xs">No errors</span>
                      ) : upload.status === 'processing' ? (
                        <span className="text-blue-600 text-xs flex items-center">
                          <FaSpinner className="animate-spin mr-1" />
                          <span className="hidden sm:inline">Processing...</span>
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
