import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ConnectButton from '../../../components/ConnectButton';
import { MapPin, Mail, Calendar, Building, User } from 'lucide-react';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';

// Example user profile component
const ExampleProfile: React.FC = () => {
  // Example user data - in real app this would come from props or API
  const profileUser = {
    id: 2, // Different from current user
    name: 'Sarah Johnson',
    email: 'sarah.johnson@example.com',
    role: 'candidate' as const,
    location: 'New York, NY',
    joinedDate: '2024-01-15',
    avatar: '/api/placeholder/80/80',
    title: 'Senior Software Engineer',
    company: 'Tech Solutions Inc.',
    bio: 'Passionate software engineer with 5+ years of experience in full-stack development. Expertise in React, Node.js, and cloud technologies.',
    skills: ['React', 'Node.js', 'TypeScript', 'AWS', 'Docker', 'MongoDB'],
    experience: [
      {
        title: 'Senior Software Engineer',
        company: 'Tech Solutions Inc.',
        duration: '2022 - Present',
        description: 'Leading development of scalable web applications using modern technologies.'
      },
      {
        title: 'Software Engineer',
        company: 'StartupCorp',
        duration: '2020 - 2022',
        description: 'Developed and maintained multiple client-facing applications.'
      }
    ]
  };

  const currentUser = {
    id: 1, // Current user ID
    role: 'employer' as const
  };

  const getUserInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          
          {/* Profile Header */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row md:items-start gap-6">
                <Avatar className="w-20 h-20">
                  <AvatarImage src={profileUser.avatar} />
                  <AvatarFallback className="text-xl">
                    {getUserInitials(profileUser.name)}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-bold">{profileUser.name}</h1>
                      <p className="text-lg text-gray-600">{profileUser.title}</p>
                      
                      <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Building className="w-4 h-4" />
                          {profileUser.company}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {profileUser.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <Mail className="w-4 h-4" />
                          {profileUser.email}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Joined {new Date(profileUser.joinedDate).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    
                    {/* Connect Button - Only show if viewing someone else's profile */}
                    {currentUser.id !== profileUser.id && (
                      <div className="flex flex-col gap-2">
                        <Badge variant="outline" className="self-start">
                          <User className="w-3 h-3 mr-1" />
                          {profileUser.role}
                        </Badge>
                        <ConnectButton
                          targetUserId={profileUser.id}
                          targetUserRole={profileUser.role}
                          targetUserName={profileUser.name}
                          className="min-w-[120px]"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* About */}
          <Card>
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700">{profileUser.bio}</p>
            </CardContent>
          </Card>

          {/* Skills */}
          <Card>
            <CardHeader>
              <CardTitle>Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {profileUser.skills.map((skill, index) => (
                  <Badge key={index} variant="secondary">
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Experience */}
          <Card>
            <CardHeader>
              <CardTitle>Experience</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {profileUser.experience.map((exp, index) => (
                  <div key={index} className="border-l-2 border-blue-200 pl-4">
                    <h3 className="font-semibold">{exp.title}</h3>
                    <p className="text-gray-600">{exp.company}</p>
                    <p className="text-sm text-gray-500">{exp.duration}</p>
                    <p className="text-gray-700 mt-2">{exp.description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
      </div>
      
      <Footer />
    </>
  );
};

export default ExampleProfile;
