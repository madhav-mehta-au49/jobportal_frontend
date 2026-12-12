"use client";
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { FaUpload, FaFileAlt, FaPlay, FaDownload, FaTrash, FaEye, FaSpinner, FaCheckCircle, FaExclamationTriangle, FaCloudUploadAlt } from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  status: 'pending' | 'uploaded' | 'processing' | 'processed' | 'error';
  uploadProgress: number;
  error?: string;
}

interface ProcessingStats {
  totalFiles: number;
  processedFiles: number;
  successfulFiles: number;
  failedFiles: number;
  progressPercent: number;
  isProcessing: boolean;
  estimatedTimeRemaining?: string;
  processingRate?: number;
}

interface WatcherDetails {
  is_active: boolean;
  process_count: number;
  main_pid?: number;
  uptime_seconds: number;
  platform: string;
  script_name: string;
  error?: string;
}

interface FileStatusResponse {
  success: boolean;
  status: 'running' | 'stopped' | 'error';
  watcher_details: WatcherDetails;
  file_counts: {
    pending: number;
    processed_total: number;
    watching_directory: string;
    processed_directory: string;
  };
  processing: ProcessingStats;
  last_checked: string;
}

interface UploadResponse {
  success: boolean;
  message: string;
  data?: {
    batch_id: string;
    uploaded_count: number;
    total_size: number;
    file_paths: string[];
  };
}

interface ProcessingStatusResponse {
  success: boolean;
  stats: ProcessingStats;
  message?: string;
}

interface ErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}

export default function BulkUploaderPage() {
  const { admin, token, isAuthenticated } = useAdminAuth();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [processingStats, setProcessingStats] = useState<ProcessingStats>({
    totalFiles: 0,
    processedFiles: 0,
    successfulFiles: 0,
    failedFiles: 0,
    progressPercent: 0,
    isProcessing: false
  });
  const [watcherStatus, setWatcherStatus] = useState<'running' | 'stopped' | 'error'>('stopped');
  const [watcherDetails, setWatcherDetails] = useState<WatcherDetails | null>(null);
  const [fileCounts, setFileCounts] = useState<{ pending: number; processed_total: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const statusCheckInterval = useRef<NodeJS.Timeout | null>(null);

  // API base URL - adjust based on your Laravel backend
  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

  // Auth headers for admin API calls
  const getAuthHeaders = (): HeadersInit => {
    const headers: Record<string, string> = {
      'Accept': 'application/json'
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  };

  // Check authentication on mount
  useEffect(() => {
    if (!isAuthenticated) {
      toast.error('Admin authentication required');
      // Could redirect to admin login here if needed
      return;
    }
  }, [isAuthenticated]);

  // Check watcher status on component mount
  useEffect(() => {
    checkWatcherStatus();
    return () => {
      if (statusCheckInterval.current) {
        clearInterval(statusCheckInterval.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkWatcherStatus = async () => {
    if (!isAuthenticated || !token) {
      toast.error('Admin authentication required');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/admin/bulk-processing/watcher/status`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json() as FileStatusResponse;

      if (data.success) {
        setWatcherStatus(data.status || 'stopped');
        setWatcherDetails(data.watcher_details);
        setFileCounts(data.file_counts);

        // If processing is active, start monitoring
        if (data.processing?.isProcessing) {
          startProcessingMonitor();
          setProcessingStats(data.processing);
        }
      } else {
        setWatcherStatus('error');
        setWatcherDetails(null);
        setFileCounts(null);
      }
    } catch (error) {
      logger.error('Failed to check watcher status:', error);
      setWatcherStatus('error');
      setWatcherDetails(null);
      setFileCounts(null);
    }
  };

  const startProcessingMonitor = () => {
    if (statusCheckInterval.current) {
      clearInterval(statusCheckInterval.current);
    }

    statusCheckInterval.current = setInterval(async () => {
      try {
        const response = await fetch(`${API_BASE}/admin/bulk-processing/processing/status`, {
          headers: getAuthHeaders()
        });
        const data = await response.json() as ProcessingStatusResponse;

        if (data.success) {
          setProcessingStats(data.stats);

          // Stop monitoring if processing is complete
          if (!data.stats.isProcessing) {
            if (statusCheckInterval.current) {
              clearInterval(statusCheckInterval.current);
              statusCheckInterval.current = null;
            }

            // Show completion notification
            if (data.stats.processedFiles > 0) {
              toast.success(`Processing completed! ${data.stats.successfulFiles} successful, ${data.stats.failedFiles} failed`);
            }
          }
        }
      } catch (error) {
        logger.error('Failed to check processing status:', error);
      }
    }, 5000);
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    handleFileSelection(droppedFiles);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      handleFileSelection(selectedFiles);
    }
  };

  const handleFileSelection = (selectedFiles: File[]) => {
    const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    const maxSize = 5 * 1024 * 1024; // 5MB

    const validFiles = selectedFiles.filter(file => {
      if (!validTypes.includes(file.type)) {
        toast.error(`Invalid file type: ${file.name}. Only PDF, DOC, and DOCX files are allowed.`);
        return false;
      }
      if (file.size > maxSize) {
        toast.error(`File too large: ${file.name}. Maximum size is 5MB.`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    const newFiles: UploadedFile[] = validFiles.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      size: file.size,
      type: file.type,
      status: 'pending',
      uploadProgress: 0
    }));

    setFiles(prev => [...prev, ...newFiles]);

    // Start upload immediately
    uploadFiles(validFiles, newFiles);
  };

  const uploadFiles = async (selectedFiles: File[], fileObjects: UploadedFile[]) => {
    if (!isAuthenticated || !token) {
      toast.error('Admin authentication required');
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      selectedFiles.forEach((file, index) => {
        formData.append(`files[${index}]`, file);
      });

      // Update file status to uploading
      setFiles(prev => prev.map(file =>
        fileObjects.find(f => f.id === file.id)
          ? { ...file, status: 'uploaded' as const, uploadProgress: 100 }
          : file
      ));

      const response = await fetch(`${API_BASE}/admin/bulk-processing/upload`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json() as ErrorResponse;
        throw new Error(error.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json() as UploadResponse;

      if (result.success) {
        toast.success(`${selectedFiles.length} files uploaded successfully! Watcher will process them automatically.`);

        // Files are now in the watched directory, the watcher will handle processing
        // Start monitoring for processing status
        setTimeout(() => {
          checkWatcherStatus();
          startProcessingMonitor();
        }, 2000);

      } else {
        toast.error('Upload failed: ' + result.message);

        // Update failed files
        setFiles(prev => prev.map(file =>
          fileObjects.find(f => f.id === file.id)
            ? { ...file, status: 'error' as const, error: result.message }
            : file
        ));
      }
    } catch (error) {
      toast.error('Upload error: ' + (error as Error).message);

      // Update all files to error status
      setFiles(prev => prev.map(file =>
        fileObjects.find(f => f.id === file.id)
          ? { ...file, status: 'error' as const, error: (error as Error).message }
          : file
      ));
    } finally {
      setIsUploading(false);
    }
  };

  const clearFiles = () => {
    setFiles([]);
    setProcessingStats({
      totalFiles: 0,
      processedFiles: 0,
      successfulFiles: 0,
      failedFiles: 0,
      progressPercent: 0,
      isProcessing: false
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const downloadResults = async () => {
    if (!isAuthenticated || !token) {
      toast.error('Admin authentication required');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/admin/bulk-processing/results/download`, {
        headers: getAuthHeaders()
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bulk_processing_results_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        toast.success('Results downloaded successfully');
      } else {
        const error = await response.json() as ErrorResponse;
        toast.error('Download failed: ' + error.message);
      }
    } catch (error) {
      toast.error('Download error: ' + (error as Error).message);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getStatusIcon = (status: UploadedFile['status']) => {
    switch (status) {
      case 'pending':
        return <FaSpinner className="animate-spin text-yellow-500" />;
      case 'uploaded':
        return <FaCheckCircle className="text-green-500" />;
      case 'processing':
        return <FaSpinner className="animate-spin text-blue-500" />;
      case 'processed':
        return <FaCheckCircle className="text-green-600" />;
      case 'error':
        return <FaExclamationTriangle className="text-red-500" />;
      default:
        return <FaFileAlt className="text-gray-500" />;
    }
  };

  const getWatcherStatusBadge = () => {
    const formatUptime = (seconds: number) => {
      if (seconds < 60) return `${seconds}s`;
      if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
      return `${Math.floor(seconds / 3600)}h`;
    };

    switch (watcherStatus) {
      case 'running':
        return (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-green-100 text-green-800">
              <span className="w-2 h-2 mr-2 bg-green-400 rounded-full animate-pulse"></span>
              Watcher Active
            </span>
            {watcherDetails && (
              <span className="text-xs text-gray-500">
                PID: {watcherDetails.main_pid} •
                Uptime: {formatUptime(watcherDetails.uptime_seconds)} •
                {fileCounts && ` Pending: ${fileCounts.pending}`}
              </span>
            )}
          </div>
        );
      case 'stopped':
        return (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
              <span className="w-2 h-2 mr-2 bg-yellow-400 rounded-full"></span>
              Watcher Stopped
            </span>
            {fileCounts && (
              <span className="text-xs text-gray-500">
                Pending: {fileCounts.pending} • Processed: {fileCounts.processed_total}
              </span>
            )}
          </div>
        );
      case 'error':
        return (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-red-100 text-red-800">
              <span className="w-2 h-2 mr-2 bg-red-400 rounded-full"></span>
              Watcher Error
            </span>
            {watcherDetails?.error && (
              <span className="text-xs text-red-500 max-w-xs truncate" title={watcherDetails.error}>
                {watcherDetails.error}
              </span>
            )}
          </div>
        );
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Bulk Resume Uploader</h1>
          <p className="mt-2 text-gray-600">Upload multiple resumes for automatic processing</p>
        </div>
        <div className="mt-4 sm:mt-0 flex flex-col sm:flex-row gap-2">
          {getWatcherStatusBadge()}
          <button
            onClick={checkWatcherStatus}
            className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
          >
            Refresh Status
          </button>
        </div>
      </div>

      {/* Upload Area */}
      <div className="bg-white rounded-xl border-2 border-gray-200 overflow-hidden">
        <div
          className={`p-8 border-4 border-dashed rounded-xl transition-all ${isDragOver
              ? 'border-blue-400 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
            }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx"
            onChange={handleFileInputChange}
            className="hidden"
          />

          <div className="text-center">
            <FaCloudUploadAlt className="mx-auto h-16 w-16 text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {isDragOver ? 'Drop files here' : 'Upload Resume Files'}
            </h3>
            <p className="text-gray-500 mb-4">
              Drag and drop your resume files here, or click to browse
            </p>
            <p className="text-sm text-gray-400">
              Supported formats: PDF, DOC, DOCX • Max size: 5MB per file
            </p>

            {!isDragOver && (
              <button className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center">
                <FaUpload className="mr-2" />
                Choose Files
              </button>
            )}
          </div>
        </div>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900">
              Uploaded Files ({files.length})
            </h3>
            <button
              onClick={clearFiles}
              className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors inline-flex items-center"
            >
              <FaTrash className="mr-1" />
              Clear All
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {files.map((file) => (
              <div key={file.id} className="px-6 py-4 border-b border-gray-100 last:border-b-0 flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1">
                  <div className="flex-shrink-0">
                    {getStatusIcon(file.status)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                    <p className="text-sm text-gray-500">{formatFileSize(file.size)}</p>
                    {file.error && (
                      <p className="text-xs text-red-500 mt-1">{file.error}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-xs text-gray-500 capitalize">{file.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Processing Stats */}
      {(processingStats.isProcessing || processingStats.processedFiles > 0) && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              {processingStats.isProcessing && <FaSpinner className="animate-spin mr-2 text-blue-500" />}
              Processing Status
            </h3>
          </div>

          <div className="p-6">
            {/* Progress Bar */}
            <div className="mb-4">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Progress</span>
                <span>{Math.round(processingStats.progressPercent)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${processingStats.progressPercent}%` }}
                ></div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-gray-900">{processingStats.totalFiles}</div>
                <div className="text-sm text-gray-500">Total Files</div>
              </div>
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="text-lg font-semibold text-blue-600">{processingStats.processedFiles}</div>
                <div className="text-sm text-gray-500">Processed</div>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <div className="text-lg font-semibold text-green-600">{processingStats.successfulFiles}</div>
                <div className="text-sm text-gray-500">Successful</div>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-lg">
                <div className="text-lg font-semibold text-red-600">{processingStats.failedFiles}</div>
                <div className="text-sm text-gray-500">Failed</div>
              </div>
            </div>

            {/* Processing Info */}
            {processingStats.isProcessing && (
              <div className="text-sm text-gray-600 space-y-1">
                {processingStats.processingRate && (
                  <p>Processing Rate: {processingStats.processingRate.toFixed(1)} files/minute</p>
                )}
                {processingStats.estimatedTimeRemaining && (
                  <p>Estimated Time Remaining: {processingStats.estimatedTimeRemaining}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-4">
        {!processingStats.isProcessing && processingStats.processedFiles > 0 && (
          <button
            onClick={downloadResults}
            className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors inline-flex items-center"
          >
            <FaDownload className="mr-2" />
            Download Results
          </button>
        )}

        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center"
        >
          {isUploading ? (
            <>
              <FaSpinner className="animate-spin mr-2" />
              Uploading...
            </>
          ) : (
            <>
              <FaUpload className="mr-2" />
              Upload More Files
            </>
          )}
        </button>
      </div>

      {/* Info Panel */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h4 className="text-lg font-semibold text-blue-900 mb-3">How it works:</h4>
        <ol className="list-decimal list-inside space-y-2 text-blue-800">
          <li>Upload resume files using the drag-and-drop area or file picker</li>
          <li>Files are automatically stored in the monitored directory</li>
          <li>The file watcher service detects new files and starts processing</li>
          <li>Processing includes text extraction, AI scoring, and candidate creation</li>
          <li>Monitor progress in real-time and download results when complete</li>
        </ol>

        <div className="mt-4 p-3 bg-white rounded-lg border border-blue-200">
          <p className="text-sm text-blue-700">
            <strong>Target Performance:</strong> 150-200 resumes processed in 15 minutes
          </p>
        </div>
      </div>
    </div>
  );
}
