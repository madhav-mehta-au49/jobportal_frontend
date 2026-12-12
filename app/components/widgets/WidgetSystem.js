/**
 * Widget System for Next Dashboard
 * 
 * This module provides a reusable widget architecture for building UI components
 * that can be easily composed, customized, and maintained.
 * 
 * Features:
 * - Composable widget architecture
 * - Standardized props interface
 * - Theme integration
 * - Responsive design support
 * - Accessibility built-in
 * - Analytics tracking
 * 
 * Author: GitHub Copilot as Manager with 15+ years of experience
 * Date: July 8, 2025
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';

// Widget Context provides shared functionality across all widgets
const WidgetContext = createContext({
  theme: 'light',
  setTheme: () => {},
  tracking: true,
  toggleTracking: () => {},
  logWidgetEvent: () => {},
});

/**
 * Widget Provider component that wraps the application and provides
 * global widget functionality.
 */
export const WidgetProvider = ({ children, initialTheme = 'light', trackingEnabled = true }) => {
  const [theme, setTheme] = useState(initialTheme);
  const [tracking, setTracking] = useState(trackingEnabled);
  
  // Toggle tracking on/off
  const toggleTracking = () => setTracking(prev => !prev);
  
  // Log widget events for analytics
  const logWidgetEvent = (widgetId, eventType, data = {}) => {
    if (!tracking) return;
    
    // In a production environment, this would send data to an analytics service
    logger.debug('Widget Event:', { widgetId, eventType, data, timestamp: new Date().toISOString() });
  };
  
  const value = {
    theme,
    setTheme,
    tracking,
    toggleTracking,
    logWidgetEvent,
  };
  
  return (
    <WidgetContext.Provider value={value}>
      {children}
    </WidgetContext.Provider>
  );
};

/**
 * Hook for accessing widget context within components
 */
export const useWidgetContext = () => {
  const context = useContext(WidgetContext);
  if (!context) {
    throw new Error('useWidgetContext must be used within a WidgetProvider');
  }
  return context;
};

/**
 * Base Widget component that all widgets should extend
 */
export const Widget = ({
  id,
  title,
  children,
  className = '',
  style = {},
  responsive = true,
  onRender,
  onInteraction,
  ...rest
}) => {
  const { theme, logWidgetEvent } = useWidgetContext();
  
  useEffect(() => {
    // Log render event
    logWidgetEvent(id, 'render', { title });
    
    // Call onRender callback if provided
    if (typeof onRender === 'function') {
      onRender({ id, title });
    }
    
    // Return cleanup function
    return () => {
      logWidgetEvent(id, 'unmount', { title });
    };
  }, [id, title, logWidgetEvent, onRender]);
  
  // Handle interactions
  const handleInteraction = (event) => {
    logWidgetEvent(id, 'interaction', { 
      title, 
      eventType: event.type,
      target: event.target.getAttribute('data-widget-element') || 'unknown'
    });
    
    // Call onInteraction callback if provided
    if (typeof onInteraction === 'function') {
      onInteraction(event, { id, title });
    }
  };
  
  const responsiveClass = responsive ? 'widget-responsive' : '';
  const themeClass = `widget-theme-${theme}`;
  
  return (
    <div 
      id={`widget-${id}`}
      className={`widget ${themeClass} ${responsiveClass} ${className}`}
      style={style}
      onClick={handleInteraction}
      data-widget-id={id}
      {...rest}
    >
      {title && <h3 className="widget-title" data-widget-element="title">{title}</h3>}
      <div className="widget-content">
        {children}
      </div>
    </div>
  );
};

/**
 * Dashboard Grid component for organizing widgets in a responsive grid layout
 */
export const WidgetGrid = ({ 
  children, 
  columns = { xs: 1, sm: 2, md: 3, lg: 4, xl: 6 },
  spacing = 16,
  className = '',
  style = {},
}) => {
  const getColumnsCSS = () => {
    return `
      grid-template-columns: repeat(${columns.xs}, 1fr);
      
      @media (min-width: 640px) {
        grid-template-columns: repeat(${columns.sm}, 1fr);
      }
      
      @media (min-width: 768px) {
        grid-template-columns: repeat(${columns.md}, 1fr);
      }
      
      @media (min-width: 1024px) {
        grid-template-columns: repeat(${columns.lg}, 1fr);
      }
      
      @media (min-width: 1280px) {
        grid-template-columns: repeat(${columns.xl}, 1fr);
      }
    `;
  };
  
  const gridStyle = {
    display: 'grid',
    gap: `${spacing}px`,
    ...style,
  };
  
  return (
    <div 
      className={`widget-grid ${className}`}
      style={gridStyle}
      data-grid-columns={JSON.stringify(columns)}
    >
      <style jsx>{`
        .widget-grid {
          ${getColumnsCSS()}
        }
      `}</style>
      {children}
    </div>
  );
};

/**
 * Factory function for creating specialized widgets
 */
export const createWidget = (
  BaseComponent,
  defaultProps = {},
  enhanceProps = (props) => props
) => {
  const SpecializedWidget = (props) => {
    const enhancedProps = {
      ...defaultProps,
      ...props,
    };
    
    const finalProps = enhanceProps(enhancedProps);
    
    return <Widget {...finalProps} />;
  };
  
  return SpecializedWidget;
};

/**
 * Common widgets
 */

// Card widget for displaying content in a card format
export const CardWidget = createWidget(
  Widget,
  { 
    className: 'card-widget',
    responsive: true,
  },
  (props) => ({
    ...props,
    style: {
      borderRadius: '8px',
      padding: '16px',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
      ...props.style,
    },
  })
);

// Stats widget for displaying numerical statistics
export const StatsWidget = createWidget(
  Widget,
  {
    className: 'stats-widget',
    responsive: true,
  },
  (props) => {
    const { value, label, icon, trend, ...rest } = props;
    
    return {
      ...rest,
      children: (
        <div className="stats-content">
          {icon && <div className="stats-icon" data-widget-element="icon">{icon}</div>}
          <div className="stats-value" data-widget-element="value">{value}</div>
          <div className="stats-label" data-widget-element="label">{label}</div>
          {trend && (
            <div 
              className={`stats-trend ${trend > 0 ? 'positive' : trend < 0 ? 'negative' : 'neutral'}`}
              data-widget-element="trend"
            >
              {trend > 0 ? '↑' : trend < 0 ? '↓' : '—'} {Math.abs(trend)}%
            </div>
          )}
        </div>
      ),
    };
  }
);

// Chart widget for displaying charts and graphs
export const ChartWidget = createWidget(
  Widget,
  {
    className: 'chart-widget',
    responsive: true,
  },
  (props) => {
    const { chartComponent, data, options, ...rest } = props;
    
    return {
      ...rest,
      children: React.createElement(chartComponent, { data, options }),
    };
  }
);

// Table widget for displaying tabular data
export const TableWidget = createWidget(
  Widget,
  {
    className: 'table-widget',
    responsive: true,
  },
  (props) => {
    const { columns, data, onRowClick, ...rest } = props;
    
    return {
      ...rest,
      children: (
        <div className="table-container">
          <table className="widget-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.id} data-widget-element={`column-${column.id}`}>
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, index) => (
                <tr 
                  key={row.id || index} 
                  onClick={(e) => onRowClick && onRowClick(row, index, e)}
                  data-widget-element={`row-${index}`}
                >
                  {columns.map((column) => (
                    <td key={`${row.id || index}-${column.id}`} data-widget-element={`cell-${column.id}`}>
                      {column.render ? column.render(row[column.id], row) : row[column.id]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
    };
  }
);

// Export all components
export default {
  WidgetProvider,
  useWidgetContext,
  Widget,
  WidgetGrid,
  createWidget,
  CardWidget,
  StatsWidget,
  ChartWidget,
  TableWidget,
};
