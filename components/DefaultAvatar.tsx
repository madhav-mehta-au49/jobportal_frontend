import React from 'react';

interface DefaultAvatarProps {
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  type?: 'candidate' | 'company';
  className?: string;
}

const DefaultAvatar: React.FC<DefaultAvatarProps> = ({ 
  name = '', 
  size = 'md', 
  type = 'candidate',
  className = '' 
}) => {
  // Get initials from name
  const getInitials = (fullName: string) => {
    if (!fullName || fullName.trim() === '') {
      return type === 'company' ? '🏢' : '👤';
    }
    
    const names = fullName.trim().split(' ').filter(name => name.length > 0);
    if (names.length === 0) {
      return type === 'company' ? '🏢' : '👤';
    }
    
    if (names.length === 1) {
      const firstName = names[0];
      if (!firstName) return type === 'company' ? '🏢' : '👤';
      return firstName.length >= 2 
        ? firstName.substring(0, 2).toUpperCase() 
        : firstName.substring(0, 1).toUpperCase();
    }
    
    const firstInitial = names[0]?.[0] || '';
    const lastInitial = names[names.length - 1]?.[0] || '';
    return (firstInitial + lastInitial).toUpperCase();
  };

  // Size configurations - Match CompanyLogo component sizes
  const sizeClasses = {
    sm: 'w-5 h-5 text-xs',      // 20x20px to match CompanyLogo sm
    md: 'w-10 h-10 text-sm',    // 40x40px to match CompanyLogo md  
    lg: 'w-16 h-16 text-lg',    // 64x64px to match CompanyLogo lg
    xl: 'w-20 h-20 text-xl'     // 80x80px to match CompanyLogo xl
  };

  // Color schemes based on type
  const colorSchemes = {
    candidate: 'bg-gradient-to-br from-blue-500 to-purple-600 text-white border-2 border-blue-300',
    company: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-2 border-emerald-300'
  };

  const initials = getInitials(name);
  const isEmoji = initials.includes('🏢') || initials.includes('👤');

  return (
    <div 
      className={`
        ${sizeClasses[size]} 
        ${colorSchemes[type]} 
        rounded-full 
        flex 
        items-center 
        justify-center 
        font-bold 
        shadow-lg 
        hover:shadow-xl
        transition-all
        duration-200
        ${className}
      `}
      title={name || (type === 'company' ? 'Company' : 'User')}
    >
      <span className={isEmoji ? 'text-lg' : ''}>
        {initials}
      </span>
    </div>
  );
};

export default DefaultAvatar;
