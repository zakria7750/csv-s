# CSV Processing Web Application

## Overview

This is a full-stack web application built for CSV file processing and data validation. The application allows users to upload CSV files, validate the data against predefined schemas, edit invalid records, and export processed data. It features a React frontend with a clean, modern UI using shadcn/ui components, and an Express.js backend with PostgreSQL database storage using Drizzle ORM.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: shadcn/ui components built on top of Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: React Query (@tanstack/react-query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation resolvers
- **File Uploads**: React Dropzone for drag-and-drop file uploads

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM for type-safe database operations
- **File Processing**: Papa Parse for CSV parsing, XLSX for Excel export functionality
- **File Upload Handling**: Multer middleware for multipart form data
- **Development Setup**: Custom Vite integration for hot module replacement in development

### Data Storage
- **Database**: PostgreSQL with Neon serverless connection pooling
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Connection**: Connection pooling using @neondatabase/serverless with WebSocket support
- **Tables**: 
  - `users` table for user management (authentication ready but not fully implemented)
  - `csv_records` table for storing processed CSV data with validation

### Data Validation
- **Schema Validation**: Zod schemas for both frontend and backend validation
- **CSV Record Validation**: Strict validation for name, email, timeSpent, and phoneNumber fields
- **Error Handling**: Comprehensive error tracking with row-level validation feedback
- **Data Transformation**: Automatic header normalization and type coercion

### API Design
- **RESTful Endpoints**: Clean API structure for CSV operations
- **File Upload**: POST `/api/csv/upload` for processing CSV files
- **Export Functionality**: Data export capabilities with error handling
- **CRUD Operations**: Full create, read, update, delete operations for CSV records

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **WebSocket Support**: Real-time database connections via ws library

### UI Components
- **Radix UI**: Comprehensive set of low-level UI primitives for accessibility
- **Lucide Icons**: Modern icon library for consistent iconography
- **Class Variance Authority**: Type-safe variant API for component styling

### File Processing Libraries
- **Papa Parse**: Robust CSV parsing with header transformation
- **XLSX**: Excel file generation for data export functionality
- **Date-fns**: Date manipulation and formatting utilities

### Development Tools
- **ESBuild**: Fast JavaScript bundling for production builds
- **TSX**: TypeScript execution for development server
- **Replit Integration**: Custom plugins for Replit environment compatibility

### Validation and Forms
- **Zod**: Runtime type validation and schema definition
- **React Hook Form**: Performant forms with minimal re-renders
- **Drizzle-Zod**: Integration between Drizzle ORM and Zod schemas