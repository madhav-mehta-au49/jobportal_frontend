import { 
  // Heroicons outline icons commonly used for categories
  RiCodeBoxLine,
  RiBarChart2Line,
  RiBrushLine,
  RiBox3Line,
  RiMegaphoneLine,
  RiSettings3Line,
  RiServerLine,
  RiShieldCheckLine,
  RiCustomerService2Line,
  RiCalculatorLine,
  RiTeamLine,
  RiScales3Line,
  // Additional icons for better coverage
  RiBriefcase4Line,
  RiComputerLine,
  RiPieChart2Line,
  RiPaletteLine,
  RiProductHuntLine,
  RiSpeakLine,
  RiToolsLine,
  RiCloudLine,
  RiTestTubeLine,
  RiHeartLine,
  RiMoneyDollarCircleLine,
  RiGroupLine,
  RiDatabase2Line,
  RiShoppingBag3Line,
  RiHospitalLine,
  RiGraduationCapLine,
  RiCarLine,
  RiArticleLine,
  RiHome4Line,
  RiFlightTakeoffLine,
  RiTruckLine,
  RiPlantLine,
  RiGovernmentLine,
  RiFootballLine,
  RiGamepadLine,
  RiSignalTowerLine,
  RiBookLine,
  RiShieldLine,
  RiRestaurantLine,
  RiBankLine,
  RiHandHeartLine
} from 'react-icons/ri';

import { IconType } from 'react-icons';

export interface CategoryIconMapping {
  [key: string]: IconType;
}

// Map database icon names to React Icons
export const iconMap: CategoryIconMapping = {
  // Main category icons from database
  'code-bracket': RiCodeBoxLine,
  'chart-bar': RiBarChart2Line,
  'paint-brush': RiBrushLine,
  'cube': RiBox3Line,
  'megaphone': RiMegaphoneLine,
  'cog-6-tooth': RiSettings3Line,
  'server': RiServerLine,
  'shield-check': RiShieldCheckLine,
  'face-smile': RiCustomerService2Line,
  'calculator': RiCalculatorLine,
  'users': RiTeamLine,
  'scale': RiScales3Line,
  
  // Alternative icon names that might be used
  'code': RiCodeBoxLine,
  'coding': RiComputerLine,
  'chart': RiBarChart2Line,
  'analytics': RiPieChart2Line,
  'design': RiPaletteLine,
  'creative': RiBrushLine,
  'product': RiProductHuntLine,
  'management': RiBriefcase4Line,
  'marketing': RiSpeakLine,
  'sales': RiMoneyDollarCircleLine,
  'operations': RiToolsLine,
  'devops': RiServerLine,
  'infrastructure': RiCloudLine,
  'cloud': RiCloudLine,
  'qa': RiShieldCheckLine,
  'testing': RiTestTubeLine,
  'quality': RiShieldCheckLine,
  'customer': RiCustomerService2Line,
  'support': RiHeartLine,
  'finance': RiCalculatorLine,
  'accounting': RiMoneyDollarCircleLine,
  'hr': RiGroupLine,
  'human': RiTeamLine,
  'legal': RiScales3Line,
  'compliance': RiScales3Line,
  'database': RiDatabase2Line,
  'data': RiDatabase2Line,
  'retail': RiShoppingBag3Line,
  'ecommerce': RiShoppingBag3Line,
  'healthcare': RiHospitalLine,
  'medical': RiHospitalLine,
  'education': RiGraduationCapLine,
  'teaching': RiGraduationCapLine,
  'automotive': RiCarLine,
  'engineering': RiToolsLine,
  'media': RiArticleLine,
  'communications': RiMegaphoneLine,
  'real-estate': RiHome4Line,
  'construction': RiToolsLine,
  'travel': RiFlightTakeoffLine,
  'hospitality': RiHome4Line,
  'transportation': RiTruckLine,
  'logistics': RiTruckLine,
  'energy': RiPlantLine,
  'environment': RiPlantLine,
  'government': RiGovernmentLine,
  'nonprofit': RiHandHeartLine,
  'sports': RiFootballLine,
  'recreation': RiFootballLine,
  'gaming': RiGamepadLine,
  'telecommunications': RiSignalTowerLine,
  'publishing': RiBookLine,
  'security': RiShieldLine,
  'restaurant': RiRestaurantLine,
  'food': RiRestaurantLine,
  'banking': RiBankLine,
  'insurance': RiShieldLine
};

// Function to get icon component from icon name or category name
export const getIconComponent = (iconName?: string, categoryName?: string): IconType => {
  // First try to match the exact icon name from database
  if (iconName && iconMap[iconName]) {
    return iconMap[iconName];
  }
  
  // If no icon name or not found, try to match category name
  if (categoryName) {
    const nameToLower = categoryName.toLowerCase();
    
    // Try exact match first
    if (iconMap[nameToLower]) {
      return iconMap[nameToLower];
    }
    
    // Try partial match
    const partialMatch = Object.keys(iconMap).find(key => 
      nameToLower.includes(key) || key.includes(nameToLower)
    );
    
    if (partialMatch && iconMap[partialMatch]) {
      return iconMap[partialMatch];
    }
    
    // Try keyword-based matching
    if (nameToLower.includes('tech') || nameToLower.includes('it') || nameToLower.includes('software')) {
      return RiComputerLine;
    }
    if (nameToLower.includes('design') || nameToLower.includes('creative')) {
      return RiPaletteLine;
    }
    if (nameToLower.includes('market') || nameToLower.includes('sales')) {
      return RiSpeakLine;
    }
    if (nameToLower.includes('manage') || nameToLower.includes('admin')) {
      return RiBriefcase4Line;
    }
    if (nameToLower.includes('finance') || nameToLower.includes('money')) {
      return RiMoneyDollarCircleLine;
    }
    if (nameToLower.includes('health') || nameToLower.includes('medical')) {
      return RiHospitalLine;
    }
    if (nameToLower.includes('education') || nameToLower.includes('teach')) {
      return RiGraduationCapLine;
    }
    if (nameToLower.includes('engineer')) {
      return RiToolsLine;
    }
    if (nameToLower.includes('customer') || nameToLower.includes('support')) {
      return RiCustomerService2Line;
    }
    if (nameToLower.includes('hr') || nameToLower.includes('human')) {
      return RiTeamLine;
    }
    if (nameToLower.includes('legal') || nameToLower.includes('law')) {
      return RiScales3Line;
    }
    if (nameToLower.includes('data') || nameToLower.includes('analytics')) {
      return RiBarChart2Line;
    }
    if (nameToLower.includes('security')) {
      return RiShieldLine;
    }
    if (nameToLower.includes('research')) {
      return RiTestTubeLine;
    }
  }
  
  // Default fallback
  return RiBriefcase4Line;
};

// Function to get color for category
export const getCategoryColor = (color?: string, categoryName?: string): string => {
  // Use database color if available
  if (color) {
    return color;
  }
  
  // Fallback color mapping based on category name
  if (categoryName) {
    const nameToLower = categoryName.toLowerCase();
    
    if (nameToLower.includes('tech') || nameToLower.includes('software') || nameToLower.includes('development')) {
      return '#3B82F6'; // Blue
    }
    if (nameToLower.includes('design') || nameToLower.includes('creative')) {
      return '#EC4899'; // Pink
    }
    if (nameToLower.includes('data') || nameToLower.includes('analytics')) {
      return '#8B5CF6'; // Purple
    }
    if (nameToLower.includes('market') || nameToLower.includes('sales')) {
      return '#10B981'; // Green
    }
    if (nameToLower.includes('finance') || nameToLower.includes('money')) {
      return '#14B8A6'; // Teal
    }
    if (nameToLower.includes('manage') || nameToLower.includes('operations')) {
      return '#F59E0B'; // Amber
    }
    if (nameToLower.includes('health') || nameToLower.includes('medical')) {
      return '#EF4444'; // Red
    }
    if (nameToLower.includes('education') || nameToLower.includes('teach')) {
      return '#8B5CF6'; // Purple
    }
    if (nameToLower.includes('engineer')) {
      return '#6B7280'; // Gray
    }
    if (nameToLower.includes('customer') || nameToLower.includes('support')) {
      return '#84CC16'; // Lime
    }
    if (nameToLower.includes('hr') || nameToLower.includes('human')) {
      return '#F97316'; // Orange
    }
    if (nameToLower.includes('legal') || nameToLower.includes('law')) {
      return '#8B5CF6'; // Purple
    }
  }
  
  // Default color
  return '#6B7280'; // Gray
};
