/**
 * Unit Tests for Widget System
 * 
 * This module contains tests for the reusable widget system components.
 * It tests functionality like rendering, props handling, theming,
 * responsiveness, and event logging.
 * 
 * Author: GitHub Copilot as Manager with 15+ years of experience
 * Date: July 8, 2025
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

import {
  WidgetProvider,
  useWidgetContext,
  Widget,
  WidgetGrid,
  CardWidget,
  StatsWidget,
  TableWidget,
  ChartWidget
} from '../app/components/widgets/WidgetSystem';

// Mock console.log for tracking event logging
const originalConsoleLog = console.log;
let consoleOutput = [];
const mockedConsoleLog = (...args) => {
  consoleOutput.push(args);
};

beforeAll(() => {
  console.log = mockedConsoleLog;
});

afterAll(() => {
  console.log = originalConsoleLog;
});

beforeEach(() => {
  consoleOutput = [];
});

describe('Widget System', () => {
  describe('WidgetProvider', () => {
    it('provides context to child components', () => {
      const TestComponent = () => {
        const { theme } = useWidgetContext();
        return <div data-testid="test">{theme}</div>;
      };
      
      render(
        <WidgetProvider initialTheme="dark">
          <TestComponent />
        </WidgetProvider>
      );
      
      expect(screen.getByTestId('test')).toHaveTextContent('dark');
    });
    
    it('allows theme changing', () => {
      const ThemeChanger = () => {
        const { theme, setTheme } = useWidgetContext();
        return (
          <>
            <div data-testid="theme">{theme}</div>
            <button onClick={() => setTheme('light')}>Light</button>
            <button onClick={() => setTheme('dark')}>Dark</button>
          </>
        );
      };
      
      render(
        <WidgetProvider initialTheme="system">
          <ThemeChanger />
        </WidgetProvider>
      );
      
      expect(screen.getByTestId('theme')).toHaveTextContent('system');
      
      fireEvent.click(screen.getByText('Dark'));
      expect(screen.getByTestId('theme')).toHaveTextContent('dark');
      
      fireEvent.click(screen.getByText('Light'));
      expect(screen.getByTestId('theme')).toHaveTextContent('light');
    });
    
    it('logs widget events when tracking is enabled', () => {
      const TestWidget = () => (
        <Widget id="test-widget" title="Test Widget">
          <p>Widget content</p>
        </Widget>
      );
      
      render(
        <WidgetProvider trackingEnabled={true}>
          <TestWidget />
        </WidgetProvider>
      );
      
      // Render event should be logged
      expect(consoleOutput.length).toBeGreaterThan(0);
      expect(consoleOutput[0][0]).toBe('Widget Event:');
      expect(consoleOutput[0][1].widgetId).toBe('test-widget');
      expect(consoleOutput[0][1].eventType).toBe('render');
    });
    
    it('does not log widget events when tracking is disabled', () => {
      const TestWidget = () => (
        <Widget id="test-widget" title="Test Widget">
          <p>Widget content</p>
        </Widget>
      );
      
      render(
        <WidgetProvider trackingEnabled={false}>
          <TestWidget />
        </WidgetProvider>
      );
      
      // No events should be logged
      expect(consoleOutput.length).toBe(0);
    });
  });
  
  describe('Widget', () => {
    it('renders with title and content', () => {
      render(
        <WidgetProvider>
          <Widget id="test" title="Test Widget">
            <p>Widget content</p>
          </Widget>
        </WidgetProvider>
      );
      
      expect(screen.getByText('Test Widget')).toBeInTheDocument();
      expect(screen.getByText('Widget content')).toBeInTheDocument();
    });
    
    it('applies theme class', () => {
      render(
        <WidgetProvider initialTheme="dark">
          <Widget id="test" title="Test Widget">
            <p>Widget content</p>
          </Widget>
        </WidgetProvider>
      );
      
      const widget = screen.getByText('Test Widget').closest('.widget');
      expect(widget).toHaveClass('widget-theme-dark');
    });
    
    it('applies responsive class when responsive prop is true', () => {
      render(
        <WidgetProvider>
          <Widget id="test" title="Test Widget" responsive={true}>
            <p>Widget content</p>
          </Widget>
        </WidgetProvider>
      );
      
      const widget = screen.getByText('Test Widget').closest('.widget');
      expect(widget).toHaveClass('widget-responsive');
    });
    
    it('does not apply responsive class when responsive prop is false', () => {
      render(
        <WidgetProvider>
          <Widget id="test" title="Test Widget" responsive={false}>
            <p>Widget content</p>
          </Widget>
        </WidgetProvider>
      );
      
      const widget = screen.getByText('Test Widget').closest('.widget');
      expect(widget).not.toHaveClass('widget-responsive');
    });
    
    it('calls onRender callback after rendering', () => {
      const onRenderMock = jest.fn();
      
      render(
        <WidgetProvider>
          <Widget id="test" title="Test Widget" onRender={onRenderMock}>
            <p>Widget content</p>
          </Widget>
        </WidgetProvider>
      );
      
      expect(onRenderMock).toHaveBeenCalledTimes(1);
      expect(onRenderMock).toHaveBeenCalledWith({
        id: 'test',
        title: 'Test Widget'
      });
    });
    
    it('calls onInteraction callback when interacted with', () => {
      const onInteractionMock = jest.fn();
      
      render(
        <WidgetProvider>
          <Widget id="test" title="Test Widget" onInteraction={onInteractionMock}>
            <p>Widget content</p>
          </Widget>
        </WidgetProvider>
      );
      
      fireEvent.click(screen.getByText('Widget content'));
      
      expect(onInteractionMock).toHaveBeenCalledTimes(1);
      expect(onInteractionMock.mock.calls[0][1]).toEqual({
        id: 'test',
        title: 'Test Widget'
      });
    });
  });
  
  describe('WidgetGrid', () => {
    it('renders children', () => {
      render(
        <WidgetProvider>
          <WidgetGrid>
            <Widget id="test1" title="Widget 1">
              <p>Content 1</p>
            </Widget>
            <Widget id="test2" title="Widget 2">
              <p>Content 2</p>
            </Widget>
          </WidgetGrid>
        </WidgetProvider>
      );
      
      expect(screen.getByText('Widget 1')).toBeInTheDocument();
      expect(screen.getByText('Widget 2')).toBeInTheDocument();
      expect(screen.getByText('Content 1')).toBeInTheDocument();
      expect(screen.getByText('Content 2')).toBeInTheDocument();
    });
    
    it('applies grid styles', () => {
      render(
        <WidgetProvider>
          <WidgetGrid columns={{ xs: 1, sm: 2, md: 3 }} spacing={20}>
            <div>Child 1</div>
            <div>Child 2</div>
          </WidgetGrid>
        </WidgetProvider>
      );
      
      const grid = screen.getByText('Child 1').closest('.widget-grid');
      expect(grid).toHaveStyle({
        display: 'grid',
        gap: '20px'
      });
    });
  });
  
  describe('Specialized Widgets', () => {
    it('renders CardWidget with correct styles', () => {
      render(
        <WidgetProvider>
          <CardWidget id="card" title="Card Widget">
            <p>Card content</p>
          </CardWidget>
        </WidgetProvider>
      );
      
      expect(screen.getByText('Card Widget')).toBeInTheDocument();
      expect(screen.getByText('Card content')).toBeInTheDocument();
      
      const card = screen.getByText('Card Widget').closest('.widget');
      expect(card).toHaveClass('card-widget');
      expect(card).toHaveStyle({
        borderRadius: '8px',
        padding: '16px'
      });
    });
    
    it('renders StatsWidget with value and label', () => {
      render(
        <WidgetProvider>
          <StatsWidget 
            id="stats" 
            title="Statistics" 
            value="$1,234" 
            label="Revenue"
            trend={5.2}
          />
        </WidgetProvider>
      );
      
      expect(screen.getByText('Statistics')).toBeInTheDocument();
      expect(screen.getByText('$1,234')).toBeInTheDocument();
      expect(screen.getByText('Revenue')).toBeInTheDocument();
      expect(screen.getByText('↑ 5.2%')).toBeInTheDocument();
    });
    
    it('renders TableWidget with columns and data', () => {
      const columns = [
        { id: 'name', label: 'Name' },
        { id: 'age', label: 'Age' },
        { id: 'email', label: 'Email' }
      ];
      
      const data = [
        { id: 1, name: 'John', age: 30, email: 'john@example.com' },
        { id: 2, name: 'Jane', age: 25, email: 'jane@example.com' }
      ];
      
      render(
        <WidgetProvider>
          <TableWidget
            id="table"
            title="Users Table"
            columns={columns}
            data={data}
          />
        </WidgetProvider>
      );
      
      expect(screen.getByText('Users Table')).toBeInTheDocument();
      expect(screen.getByText('Name')).toBeInTheDocument();
      expect(screen.getByText('Age')).toBeInTheDocument();
      expect(screen.getByText('Email')).toBeInTheDocument();
      expect(screen.getByText('John')).toBeInTheDocument();
      expect(screen.getByText('30')).toBeInTheDocument();
      expect(screen.getByText('jane@example.com')).toBeInTheDocument();
    });
  });
});
