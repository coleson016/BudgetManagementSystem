# Budget Management System - AI Development Instructions

## 📋 Project Overview

This document provides comprehensive instructions for AI-assisted development of a modern budget management webapp. The system will be built using React with TypeScript, featuring responsive design, dark theme support, and comprehensive financial tracking capabilities.

## 🔍 Phase 1: Analysis & Research

### 1.1 Technical Analysis Requirements

Before starting development, conduct thorough analysis of:

**Frontend Architecture:**
- React 18 with TypeScript for type safety and modern development
- Vite as build tool for fast development and optimized production builds
- TailwindCSS for utility-first styling with BEM naming convention
- Zustand for lightweight state management
- React Hook Form + Zod for form handling and validation
- Recharts for interactive data visualization
- Headless UI for accessible component primitives

**Backend & Database:**
- Supabase as Backend-as-a-Service (BaaS) solution
- PostgreSQL database with Row Level Security (RLS)
- Built-in authentication and authorization
- Real-time subscriptions for live data updates
- File storage for CSV imports

**UI/UX Considerations:**
- Mobile-first responsive design (320px to 1920px+)
- Dark theme as primary with light theme option
- Accessibility compliance (WCAG 2.1 AA)
- Touch-friendly interactions for mobile devices
- Progressive Web App (PWA) capabilities

### 1.2 Feature Complexity Analysis

**Core Features Priority:**
1. **High Priority:** User authentication, account management, transaction CRUD
2. **Medium Priority:** Data visualization, CSV import, transfers
3. **Low Priority:** Advanced analytics, export features, theme customization

**Technical Challenges:**
- Lazy loading for large transaction datasets
- Real-time balance updates across accounts
- CSV parsing and validation with error handling
- Chart performance with large datasets
- Offline functionality considerations

## 📋 Phase 2: Prerequisites & User Actions

### 2.1 Required User Setup

**IMPORTANT:** Complete ALL prerequisites before typing "continue" to proceed with development.

#### Step 1: Supabase Project Setup
1. **Create Supabase Account:**
   - Visit [supabase.com](https://supabase.com)
   - Sign up for a free account
   - Create a new project
   - Note down your project URL and anon key

2. **Database Configuration:**
   - Navigate to SQL Editor in Supabase dashboard
   - Execute the database schema from `budget_management_system_architecture.md`
   - Verify all tables are created with proper RLS policies

3. **Authentication Setup:**
   - Enable Email authentication in Auth settings
   - Configure email templates (optional)
   - Set up redirect URLs for your domain

#### Step 2: Development Environment
1. **Node.js Setup:**
   - Ensure Node.js 18+ is installed
   - Verify npm or yarn package manager

2. **Environment Variables:**
   - Prepare Supabase credentials:
     ```
     VITE_SUPABASE_URL=your_supabase_project_url
     VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
     ```

#### Step 3: Optional Integrations
1. **CSV Import Enhancement:**
   - Consider file size limits (default: 50MB)
   - Plan for error handling and validation

2. **Analytics Enhancement:**
   - Optional: Set up analytics tracking (Google Analytics, etc.)

### 2.2 Verification Checklist

Before proceeding, ensure:
- [ ] Supabase project is created and accessible
- [ ] Database schema is executed successfully
- [ ] Authentication is enabled
- [ ] Environment variables are prepared
- [ ] Node.js development environment is ready
- [ ] Project requirements document is reviewed

## 🚀 Phase 3: Development Roadmap

### 3.1 Implementation Phases

**Phase 1: Foundation (Week 1)**
- Project setup with Vite + React + TypeScript
- Supabase integration and authentication
- Basic routing and layout structure
- Theme system implementation

**Phase 2: Core Features (Week 2-3)**
- Account management system
- Transaction CRUD operations
- Basic dashboard with statistics
- Responsive design implementation

**Phase 3: Advanced Features (Week 4)**
- Data visualization with charts
- CSV import functionality
- Transfer between accounts
- Advanced filtering and search

**Phase 4: Polish & Optimization (Week 5)**
- Performance optimization
- Error handling and validation
- Testing and bug fixes
- Documentation and deployment

### 3.2 Component Architecture

**Layout Components:**
- `AppLayout` - Main application wrapper
- `Sidebar` - Navigation sidebar
- `Header` - Top navigation bar
- `ThemeProvider` - Theme context provider

**Feature Components:**
- `Dashboard` - Financial overview
- `TransactionTable` - Editable transaction list
- `AccountCard` - Account display component
- `ChartContainer` - Chart wrapper with controls
- `CSVImporter` - File upload and processing

**Shared Components:**
- `Button`, `Input`, `Select` - Form elements
- `Modal`, `Toast` - UI feedback
- `LoadingSpinner`, `ErrorBoundary` - State handling

## 📝 Phase 4: Development Instructions

### 4.1 When User Types "continue"

Once the user has completed all prerequisites and types "continue", the AI should:

1. **Read Documentation:** Review both PRD and architecture documents
2. **Verify Setup:** Confirm Supabase connection and environment
3. **Initialize Project:** Create React + TypeScript + Vite project structure
4. **Install Dependencies:** Set up all required packages
5. **Configure Supabase:** Implement authentication and database connection
6. **Start Development:** Begin with Phase 1 implementation

### 4.2 Development Guidelines

**Code Standards:**
- Use TypeScript strict mode
- Follow BEM naming convention for CSS classes
- Implement proper error boundaries
- Add loading states for all async operations
- Use semantic HTML for accessibility

**Testing Strategy:**
- Unit tests for utility functions
- Integration tests for API calls
- E2E tests for critical user flows
- Manual testing on multiple devices

**Performance Considerations:**
- Implement lazy loading for routes
- Use React.memo for expensive components
- Optimize bundle size with code splitting
- Cache API responses where appropriate

## 🎯 Success Criteria

The project will be considered complete when:
- [ ] All core features are implemented and functional
- [ ] Responsive design works on mobile and desktop
- [ ] Dark/light theme switching works properly
- [ ] CSV import processes files correctly
- [ ] Charts display data accurately
- [ ] Authentication and authorization work securely
- [ ] Performance meets acceptable standards
- [ ] Code follows established conventions

---

## 🚦 Ready to Start?

**After completing ALL prerequisites above, simply type "continue" and the AI will begin the development process based on this documentation.**

The AI will automatically:
1. Reference the PRD and architecture documents
2. Set up the project structure
3. Implement features according to the roadmap
4. Handle troubleshooting and debugging
5. Provide guidance throughout development

**Note:** Keep this documentation accessible throughout development as the AI will reference it for implementation details and architectural decisions.