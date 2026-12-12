import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  category: string;
  message: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: ContactFormData = await request.json();
    
    // Validate required fields
    const { name, email, subject, category, message } = body;
    
    if (!name || !email || !subject || !category || !message) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Validate category
    const validCategories = ['general', 'support', 'billing', 'partnership', 'feedback', 'other'];
    if (!validCategories.includes(category)) {
      return NextResponse.json(
        { error: 'Invalid category' },
        { status: 400 }
      );
    }

    // Here you would typically:
    // 1. Save to database
    // 2. Send email notification
    // 3. Log the submission
    
    // For now, we'll simulate these operations
    logger.info('Contact form submission:', {
      name,
      email,
      subject,
      category,
      message,
      timestamp: new Date().toISOString(),
      ip: request.ip || 'unknown'
    });

    // Simulate database save
    const contactSubmission = {
      id: Date.now(), // In real app, use proper UUID
      name,
      email,
      subject,
      category,
      message,
      status: 'new',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Simulate email notification
    // In a real application, you would integrate with:
    // - SendGrid, Mailgun, AWS SES for email sending
    // - A database like PostgreSQL, MongoDB for storage
    
    try {
      // Simulate email sending delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      logger.info(`Email notification sent for contact form submission from ${email}`);
      
      return NextResponse.json({
        success: true,
        message: 'Thank you for your message! We will get back to you soon.',
        submissionId: contactSubmission.id
      }, { status: 200 });
      
    } catch (emailError) {
      logger.error('Email sending failed:', emailError);
      
      // Still return success since the form was submitted
      // but log the email failure for admin attention
      return NextResponse.json({
        success: true,
        message: 'Your message has been received. We will get back to you soon.',
        submissionId: contactSubmission.id,
        warning: 'Email notification may be delayed'
      }, { status: 200 });
    }

  } catch (error) {
    logger.error('Contact form submission error:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error. Please try again later.',
        details: process.env.NODE_ENV === 'development' ? error : undefined
      },
      { status: 500 }
    );
  }
}

// Handle unsupported methods
export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}
