# Oncoscope - AI-Powered Brain Tumor Detection Platform

## Overview

Oncoscope is a comprehensive web-based platform for brain tumor detection, classification, and patient support. The application combines medical imaging analysis with AI-powered diagnostics to provide patients with tumor detection capabilities alongside mental health support, health reminders, and educational resources. Built as a full-stack TypeScript application, it leverages modern web technologies to create an accessible, patient-centric healthcare solution.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React + TypeScript**: Component-based UI with strict typing for reliability
- **Vite**: Modern build tool providing fast development and optimized production builds
- **Tailwind CSS + shadcn/ui**: Utility-first styling with pre-built accessible components
- **Wouter**: Lightweight client-side routing without the overhead of React Router
- **TanStack Query**: Robust data fetching, caching, and synchronization
- **React Hook Form + Zod**: Type-safe form handling with schema validation

### Backend Architecture
- **Express.js**: Node.js web framework handling API routes and middleware
- **TypeScript**: Full-stack type safety from database to frontend
- **Session-based Authentication**: Integrated with Replit's OAuth for secure user management
- **File Upload Handling**: Multer middleware for MRI scan uploads with file type validation
- **Error Handling**: Centralized error handling with proper HTTP status codes

### Database Layer
- **PostgreSQL**: Primary database for structured data storage
- **Drizzle ORM**: Type-safe database interactions with schema-first approach
- **Neon Database**: Serverless PostgreSQL hosting optimized for modern applications
- **Session Storage**: PostgreSQL-backed session management for authentication persistence

### Key Data Models
- **Users**: Authentication and profile information
- **Patients**: Medical profiles with physical attributes and health data
- **MRI Scans**: Image metadata, analysis results, and tumor classifications
- **Health Reminders**: Medication, diet, and wellness notifications
- **Chat Messages**: AI chatbot conversation history
- **Educational Resources**: Health information and myth-busting content
- **Motivational Messages**: Daily positive reinforcement content

### AI Integration Architecture
- **File Processing Pipeline**: MRI scan upload → preprocessing → AI model inference
- **External AI Models**: Python-based models (TensorFlow/PyTorch) integrated via API endpoints
- **Conversational AI**: Mental health chatbot for patient emotional support
- **Classification System**: Automated tumor detection, grading, and size analysis

### Authentication & Security
- **Replit OAuth Integration**: Seamless authentication using OpenID Connect
- **Session Management**: Secure session storage with PostgreSQL backend
- **File Upload Security**: Type validation and size limits for medical images
- **CORS & Security Headers**: Production-ready security configurations

### Development Environment
- **Monorepo Structure**: Shared types and schemas between client/server
- **Hot Reloading**: Vite dev server with Express backend integration
- **Type Safety**: End-to-end TypeScript with shared schema validation
- **Path Aliases**: Clean import paths using TypeScript path mapping

## External Dependencies

### Database & Storage
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Drizzle Kit**: Database migrations and schema management
- **connect-pg-simple**: PostgreSQL session store for Express sessions

### Authentication
- **Replit OAuth**: OpenID Connect integration for user authentication
- **Passport.js**: Authentication middleware with OpenID Connect strategy

### UI & Styling
- **Radix UI**: Accessible component primitives for complex UI elements
- **Tailwind CSS**: Utility-first CSS framework with custom design system
- **shadcn/ui**: Pre-built component library built on Radix + Tailwind
- **Font Awesome**: Icon library for consistent visual elements

### Development Tools
- **Vite**: Build tool with TypeScript support and development server
- **ESBuild**: Fast JavaScript bundling for production builds
- **PostCSS**: CSS processing with Tailwind and Autoprefixer plugins

### AI & Machine Learning
- **External Python Models**: TensorFlow/PyTorch models for image analysis (integrated via API)
- **Image Processing**: Client-side preprocessing before AI inference
- **File Format Support**: DICOM, JPEG, PNG medical image formats

### Monitoring & Development
- **Replit Integration**: Development environment with live reloading
- **Error Tracking**: Built-in error handling and logging systems
- **Query Devtools**: TanStack Query development tools for API debugging