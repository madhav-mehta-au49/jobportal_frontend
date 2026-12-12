#!/usr/bin/env python3
"""
route_analyzer.py - A utility script to analyze the route structure of a Next.js and Laravel application
This script helps in identifying missing routes and potential 404 issues in the navigation system.
"""

import os
import re
import json
from concurrent.futures import ThreadPoolExecutor
import argparse

class RouteAnalyzer:
    def __init__(self, base_path):
        self.base_path = base_path
        self.frontend_routes = []
        self.backend_routes = []
        self.hardcoded_links = []
        self.missing_routes = []
        self.jobs_related_routes = []

    def scan_frontend_routes(self):
        """Scan the Next.js application for defined routes in the app directory"""
        app_dir = os.path.join(self.base_path, 'app')
        
        if not os.path.exists(app_dir):
            print(f"Warning: App directory not found at {app_dir}")
            return
        
        # Use threading for faster scanning
        route_paths = []
        for root, dirs, files in os.walk(app_dir):
            if 'page.tsx' in files or 'page.jsx' in files or 'route.ts' in files:
                rel_path = os.path.relpath(root, app_dir)
                if rel_path == '.':
                    route_paths.append('/')
                else:
                    route_paths.append('/' + rel_path.replace(os.sep, '/'))
        
        self.frontend_routes = sorted(route_paths)
        print(f"Found {len(self.frontend_routes)} frontend routes")
        return self.frontend_routes

    def scan_backend_routes(self):
        """Scan Laravel routes files for defined API and web routes"""
        routes_dir = os.path.join(self.base_path, 'backend', 'routes')
        
        if not os.path.exists(routes_dir):
            print(f"Warning: Backend routes directory not found at {routes_dir}")
            return
        
        api_routes_file = os.path.join(routes_dir, 'api.php')
        web_routes_file = os.path.join(routes_dir, 'web.php')
        
        if os.path.exists(api_routes_file):
            with open(api_routes_file, 'r') as f:
                content = f.read()
                # Extract routes using regex
                routes = re.findall(r"Route::[a-z]+\(['\"]([^'\"]+)['\"]", content)
                self.backend_routes.extend([f"/api/{route.strip('/')}" for route in routes if route])
        
        if os.path.exists(web_routes_file):
            with open(web_routes_file, 'r') as f:
                content = f.read()
                # Extract routes using regex
                routes = re.findall(r"Route::[a-z]+\(['\"]([^'\"]+)['\"]", content)
                self.backend_routes.extend([f"/{route.strip('/')}" for route in routes if route])
        
        self.backend_routes = sorted(self.backend_routes)
        print(f"Found {len(self.backend_routes)} backend routes")
        return self.backend_routes

    def find_hardcoded_links(self):
        """Find potential hardcoded links in React components"""
        components_dir = os.path.join(self.base_path, 'app')
        
        def scan_file(file_path):
            hardcoded = []
            if file_path.endswith(('.tsx', '.jsx', '.ts', '.js')) and not file_path.endswith('.d.ts'):
                with open(file_path, 'r') as f:
                    try:
                        content = f.read()
                        # Look for Link components with hardcoded hrefs
                        links = re.findall(r"<Link[^>]*href=['\"]([^'\"]+)['\"]", content)
                        router_pushes = re.findall(r"router\.push\(['\"]([^'\"]+)['\"]", content)
                        
                        # Filter out dynamic routes and data-driven links
                        for link in links + router_pushes:
                            if not any(var in link for var in ['{', '}', '$', 'variable', 'id', '${', 'href', '+', '`']):
                                if link.startswith('/'):
                                    hardcoded.append((file_path, link))
                    except UnicodeDecodeError:
                        # Skip binary files
                        pass
            return hardcoded
        
        all_hardcoded = []
        files_to_scan = []
        
        for root, dirs, files in os.walk(components_dir):
            for file in files:
                file_path = os.path.join(root, file)
                files_to_scan.append(file_path)
        
        # Use threading for faster scanning
        with ThreadPoolExecutor(max_workers=8) as executor:
            results = list(executor.map(scan_file, files_to_scan))
            for result in results:
                all_hardcoded.extend(result)
        
        self.hardcoded_links = all_hardcoded
        print(f"Found {len(self.hardcoded_links)} potentially hardcoded links")
        return self.hardcoded_links

    def find_jobs_related_routes(self):
        """Find all routes related to jobs functionality"""
        job_routes = []
        
        # Scan frontend routes
        for route in self.frontend_routes:
            if 'job' in route.lower() or 'career' in route.lower():
                job_routes.append(('frontend', route))
        
        # Scan backend routes
        for route in self.backend_routes:
            if 'job' in route.lower() or 'career' in route.lower():
                job_routes.append(('backend', route))
        
        self.jobs_related_routes = job_routes
        print(f"Found {len(self.jobs_related_routes)} job-related routes")
        return self.jobs_related_routes

    def analyze_sidecards_component(self):
        """Specifically analyze the SideCards.tsx component for routing issues"""
        sidecards_path = os.path.join(self.base_path, 'app', 'user', 'components', 'jobs', 'SideCards.tsx')
        
        if not os.path.exists(sidecards_path):
            print(f"Warning: SideCards.tsx not found at {sidecards_path}")
            return None
        
        with open(sidecards_path, 'r') as f:
            content = f.read()
            
            # Analyze featured jobs links
            featured_jobs_links = re.findall(r"href={\s*[`'\"]\/jobs\/([^'\"]+)[`'\"]", content)
            
            # Analyze upcoming events links
            events_links = re.findall(r"event\.link[^,}]+", content)
            
            # Analyze career resources links
            resources_links = re.findall(r"resource\.link[^,}]+", content)
            
            return {
                "featuredJobsLinks": featured_jobs_links,
                "eventsLinks": events_links,
                "resourcesLinks": resources_links,
                "containsDynamicLinks": '{' in content and '}' in content
            }

    def analyze_admin_panel(self):
        """Analyze the existing admin panel structure"""
        admin_dir = os.path.join(self.base_path, 'app', 'admin')
        
        if not os.path.exists(admin_dir):
            print(f"Warning: Admin directory not found at {admin_dir}")
            return None
        
        admin_components = []
        for root, dirs, files in os.walk(admin_dir):
            for file in files:
                if file.endswith(('.tsx', '.jsx')):
                    rel_path = os.path.relpath(os.path.join(root, file), admin_dir)
                    admin_components.append(rel_path)
        
        return {
            "componentCount": len(admin_components),
            "components": admin_components
        }

    def generate_report(self, output_file=None):
        """Generate a comprehensive report of the routing analysis"""
        report = {
            "frontendRoutes": self.frontend_routes,
            "backendRoutes": self.backend_routes,
            "hardcodedLinks": self.hardcoded_links,
            "jobsRelatedRoutes": self.jobs_related_routes,
            "sideCardsAnalysis": self.analyze_sidecards_component(),
            "adminPanelAnalysis": self.analyze_admin_panel()
        }
        
        if output_file:
            with open(output_file, 'w') as f:
                json.dump(report, f, indent=2)
            print(f"Report saved to {output_file}")
        
        return report

    def run_full_analysis(self, output_file=None):
        """Run a complete analysis and generate a report"""
        self.scan_frontend_routes()
        self.scan_backend_routes()
        self.find_hardcoded_links()
        self.find_jobs_related_routes()
        return self.generate_report(output_file)

def main():
    parser = argparse.ArgumentParser(description="Analyze the route structure of a Next.js and Laravel application")
    parser.add_argument('--base-path', type=str, default='/home/asktech/Desktop/nextdashboard',
                        help='Base path of the application')
    parser.add_argument('--output', type=str, default='route_analysis_report.json',
                        help='Output file for the report')
    
    args = parser.parse_args()
    analyzer = RouteAnalyzer(args.base_path)
    analyzer.run_full_analysis(args.output)

if __name__ == "__main__":
    main()
