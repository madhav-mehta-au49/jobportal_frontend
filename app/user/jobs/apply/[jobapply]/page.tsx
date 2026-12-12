"use client";

import { useState, useEffect } from "react";
import { logger } from '@/app/lib/logger';
import { useForm, FormProvider } from "react-hook-form";
import { FiUpload, FiCheckCircle, FiArrowLeft } from "react-icons/fi";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { EmployeeHeader } from "../../../../../components/EmployeeHeader";
import SubHeader from "../../../../../components/subheader";
import Footer from "../../../../../components/footer";
import { useToast } from "../../../../components/Toast";
import { useJobApplication } from "../../../../../hooks/useJobApplications";
import { useAnalytics, usePageTracking, trackMetaSubmitApplication } from '@/app/lib/analytics';

interface JobApplication {
  job_listing_id: string | number;
  name: string;
  email: string;
  phone: string;
  cover_letter: string;
  resume_path: string | null;
  current_job_title: string | null;
  current_company: string | null;
  willing_to_relocate: string;
  expected_salary: string | null;
  notice_period: string | null;
}

export default function ApplyPage({ params }: { params: { jobapply: string } }) {
  const methods = useForm();
  const router = useRouter();
  const { addToast } = useToast();
  const { submitApplication, uploadResume, loading, error } = useJobApplication();
  const [jobInfo, setJobInfo] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fileName, setFileName] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const { trackEvent } = useAnalytics();
  
  // Use page tracking hook
  usePageTracking();
  
  const [formData, setFormData] = useState<JobApplication>({
    job_listing_id: params.jobapply,
    name: '',
    email: '',
    phone: '',
    cover_letter: '',
    resume_path: null,
    current_job_title: '',
    current_company: '',
    willing_to_relocate: 'yes',
    expected_salary: '',
    notice_period: '',
  });

  useEffect(() => {
    // Fetch job details
    const fetchJobDetails = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/job-listings/${params.jobapply}`);
        if (!response.ok) {
          throw new Error('Job not found');
        }
        const result = await response.json();
        // Handle both direct job data and wrapped response
        const jobData = result.data || result;
        setJobInfo(jobData);
      } catch (error) {
        logger.error('Error fetching job details:', error);
        addToast({
          type: 'error',
          title: 'Error',
          message: 'Could not load job details. Please try again later.',
          duration: 5000
        });
        router.push('/jobs');
      } finally {
        setIsLoading(false);
      }
    };

    fetchJobDetails();
  }, [params.jobapply, addToast, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsUploading(true);
      setResumeFile(e.target.files[0]);
      setTimeout(() => {
        setFileName(e.target.files[0].name);
        setIsUploading(false);
      }, 1000);
      
      // Clear error for resume if it exists
      if (errors.resume_path) {
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors.resume_path;
          return newErrors;
        });
      }
    }
  };

  const validateForm = (data: any) => {
    const newErrors: Record<string, string> = {};
    
    if (!data.name?.trim()) newErrors.name = 'Name is required';
    if (!data.email?.trim()) newErrors.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(data.email)) newErrors.email = 'Invalid email format';
    
    if (!data.phone?.trim()) newErrors.phone = 'Phone number is required';
    if (!data.cover_letter?.trim()) newErrors.cover_letter = 'Cover letter is required';
    if (!resumeFile && !formData.resume_path) newErrors.resume_path = 'Resume is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const onSubmit = async (data: any) => {
    if (!validateForm(data)) return;
    
    setSubmitting(true);
    
    // Track application form started
    trackEvent('application_form_started', {
      job_id: params.jobapply,
      job_title: jobInfo?.title || 'Unknown',
      company_name: jobInfo?.company?.name || 'Unknown',
      page: 'job_application'
    });
    
    try {
      // First upload resume if there's a file
      let resumePath = formData.resume_path;
      if (resumeFile) {
        // Track resume uploaded
        trackEvent('resume_uploaded', {
          job_id: params.jobapply,
          file_name: resumeFile.name,
          file_size: resumeFile.size.toString(),
          page: 'job_application'
        });
        
        resumePath = await uploadResume(resumeFile);
      }
      
      // Then submit the application with the resume path
      const applicationData = {
        job_listing_id: params.jobapply,
        name: data.name,
        email: data.email,
        phone: data.phone,
        cover_letter: data.cover_letter,
        resume_path: resumePath,
        current_job_title: data.current_job_title || null,
        current_company: data.current_company || null,
        willing_to_relocate: data.willing_to_relocate || 'yes',
        expected_salary: data.expected_salary || null,
        notice_period: data.notice_period || null,
      };
      
      await submitApplication(applicationData);
      
      // Track successful application submission
      trackEvent('application_submitted', {
        job_id: params.jobapply,
        job_title: jobInfo?.title || 'Unknown',
        company_name: jobInfo?.company?.name || 'Unknown',
        has_resume: !!resumePath,
        has_cover_letter: !!data.cover_letter,
        page: 'job_application'
      });

      trackMetaSubmitApplication({
        content_name: 'Job Application - ' + (jobInfo?.title || 'Unknown'),
        content_category: 'job_application',
        job_id: String(params.jobapply),
        company_name: jobInfo?.company?.name || 'Unknown'
      });
      
      addToast({
        type: 'success',
        title: 'Application Submitted',
        message: 'Your job application has been successfully submitted!',
        duration: 5000
      });
      
      // Redirect to user jobs page
      router.push('/jobs');
      
    } catch (error: any) {
      logger.error('Application submission error:', error);
      
      // Track application submission failure
      trackEvent('application_abandoned', {
        job_id: params.jobapply,
        job_title: jobInfo?.title || 'Unknown',
        company_name: jobInfo?.company?.name || 'Unknown',
        error_type: error.response?.data?.errors ? 'validation_error' : 'submission_error',
        error_message: error.message || 'Unknown error',
        page: 'job_application'
      });
      
      if (error.response?.data?.errors) {
        // Handle validation errors from the server
        setErrors(error.response.data.errors);
      } else {
        addToast({
          type: 'error',
          title: 'Submission Failed',
          message: 'There was an error submitting your application. Please try again later.',
          duration: 5000
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-gray-100">
        <EmployeeHeader />
        <SubHeader />
        <div className="flex justify-center items-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <EmployeeHeader />
      <SubHeader />

      <div className="flex flex-col lg:flex-row justify-center items-start gap-8 px-6 py-10">
        <div className="w-full lg:w-2/3 bg-white/90 backdrop-blur-lg shadow-xl rounded-2xl p-8">
          <h1 className="text-3xl font-bold text-teal-600 text-center mb-6">
            Apply for {jobTitle}
          </h1>

          <FormProvider {...methods}>
            <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-6">
              {/* Full Name */}
              <div>
                <label className="block text-gray-700 font-medium mb-1">Full Name</label>
                <input type="text" placeholder="John Doe" className="w-full p-3 border rounded-lg focus:ring-teal-500 focus:border-teal-500"
                  {...methods.register("name", { required: true })} />
              </div>

              {/* Email */}
              <div>
                <label className="block text-gray-700 font-medium mb-1">Email</label>
                <input type="email" placeholder="you@example.com" className="w-full p-3 border rounded-lg focus:ring-teal-500 focus:border-teal-500"
                  {...methods.register("email", { required: true })} />
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-gray-700 font-medium mb-1">Phone Number</label>
                <input type="tel" placeholder="+1 234 567 890" className="w-full p-3 border rounded-lg focus:ring-teal-500 focus:border-teal-500"
                  {...methods.register("phone", { required: true })} />
              </div>

              {/* Current City */}
              <div>
                <label className="block text-gray-700 font-medium mb-1">Current City</label>
                <input type="text" placeholder="New York" className="w-full p-3 border rounded-lg focus:ring-teal-500 focus:border-teal-500"
                  {...methods.register("city")} />
              </div>

              {/* Preferred Job Location */}
              <div>
                <label className="block text-gray-700 font-medium mb-1">Preferred Job Location</label>
                <input type="text" placeholder="San Francisco, Remote, etc." className="w-full p-3 border rounded-lg focus:ring-teal-500 focus:border-teal-500"
                  {...methods.register("preferredLocation")} />
              </div>

              {/* Highest Qualification */}
              <div>
                <label className="block text-gray-700 font-medium mb-1">Highest Qualification</label>
                <select className="w-full p-3 border rounded-lg focus:ring-teal-500 focus:border-teal-500"
                  {...methods.register("qualification")}>
                  <option value="B.Tech">B.Tech</option>
                  <option value="M.Tech">M.Tech</option>
                  <option value="MBA">MBA</option>
                  <option value="PhD">PhD</option>
                </select>
              </div>

              {/* Experience */}
              <div>
                <label className="block text-gray-700 font-medium mb-1">Years of Experience</label>
                <input type="number" placeholder="3" className="w-full p-3 border rounded-lg focus:ring-teal-500 focus:border-teal-500"
                  {...methods.register("experience")} />
              </div>

              {/* Expected Salary */}
              <div>
                <label className="block text-gray-700 font-medium mb-1">Expected Salary</label>
                <input type="text" placeholder="$80,000" className="w-full p-3 border rounded-lg focus:ring-teal-500 focus:border-teal-500"
                  {...methods.register("expectedSalary")} />
              </div>

              {/* Resume Upload */}
              <div className="relative">
                <label className="block text-gray-700 font-medium mb-1">Upload Resume</label>
                <div className="flex items-center justify-center w-full border rounded-lg p-4 bg-gray-50 cursor-pointer hover:bg-gray-100">
                  <input type="file" className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                    onChange={handleFileChange} {...methods.register("resume", { required: true })} />
                  {isUploading ? (
                    <span className="text-gray-500">Uploading...</span>
                  ) : fileName ? (
                    <span className="text-green-600 flex items-center">
                      <FiCheckCircle className="mr-2" /> {fileName}
                    </span>
                  ) : (
                    <span className="text-gray-500 flex items-center">
                      <FiUpload className="mr-2" /> Click to upload
                    </span>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <button type="submit" className="w-full bg-teal-500 text-white p-3 rounded-lg font-bold hover:bg-teal-600 transition">
                Submit Application
              </button>
            </form>
          </FormProvider>
        </div>

        {/* Application Summary */}
        <div className="w-full lg:w-1/3 bg-white/90 backdrop-blur-lg shadow-xl rounded-2xl p-6">
          <h2 className="text-2xl font-semibold text-gray-700 text-center mb-4">
            Application Summary
          </h2>
          <p className="text-center text-gray-600 mb-6">
            You have applied for <span className="font-bold">{appliedJobs.length}</span> jobs.
          </p>

          <div className="space-y-4">
            {appliedJobs.map((job) => (
              <div key={job.id} className="p-4 border rounded-lg shadow-sm bg-gray-50">
                <h3 className="font-semibold text-gray-800">{job.title}</h3>
                <p className="text-sm text-gray-500">Status: {job.status}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
