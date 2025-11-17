# BTB Inspection App

## Overview

The BTB (Between the Buns) Inspection App is a mobile-friendly single-page web application designed for franchise inspections. It consists of a lightweight Express.js server that serves a static HTML inspection form and handles email-based data submission using Replit Mail integration. The application enables franchise inspectors to conduct evaluations with weighted scoring, optional photo uploads with phone camera support, and automated email delivery of inspection reports.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Single-page application**: Built with vanilla HTML, CSS, and JavaScript served as static files
- **Responsive design**: Mobile-first approach with CSS Grid and Flexbox for cross-device compatibility
- **Component-based styling**: CSS custom properties (variables) for consistent theming and brand colors
- **Print-friendly interface**: Dedicated print styles for physical documentation needs

### Backend Architecture
- **Express.js server**: Minimal Node.js server handling static file serving and API proxy functionality
- **Proxy pattern**: Server acts as an intermediary between the frontend and Google Apps Script to bypass CORS restrictions
- **Environment-based configuration**: Uses Replit Secrets for secure webhook URL storage
- **RESTful endpoints**: Clean API structure with health checks and submission handling

### Data Storage Strategy
- **Email-based submission**: All inspection data is sent via email using Replit Mail integration
- **Local backup storage**: JSON file backup maintained for redundancy and debugging purposes
- **Structured email reports**: HTML and text formatted inspection reports with scoring and details

### Request Flow Architecture
1. Frontend form submission triggers client-side JavaScript
2. Data is sent to Express server via `/api/submit` endpoint
3. Server formats inspection data into professional email report
4. Email is sent via Replit Mail service to inspector's email address
5. Local JSON backup is created for redundancy and debugging
6. Success confirmation is sent back to frontend

### Security and CORS Handling
- **Server-side proxy**: Eliminates browser CORS restrictions by making server-to-server requests
- **Environment variable protection**: Sensitive webhook URLs stored in Replit Secrets
- **JSON payload size limiting**: 5MB limit configured for potential future photo upload features
- **Error handling**: Comprehensive try-catch blocks with proper HTTP status codes

## External Dependencies

### Core Runtime Dependencies
- **Express.js (^4.21.2)**: Web framework for Node.js handling HTTP requests and static file serving
- **Node.js (ES Modules)**: Runtime environment with modern module syntax support

### External Services
- **Replit Mail**: Email service for sending formatted inspection reports to inspectors
- **Replit hosting platform**: Development and deployment environment with integrated email and secrets management

### Development Infrastructure
- **Replit Secrets**: Secure environment variable storage for webhook URLs and sensitive configuration
- **Static file serving**: Built-in Express static middleware for HTML/CSS/JS delivery
- **Health monitoring**: Dedicated endpoints for service status checking and uptime monitoring

### Future Integration Capabilities
- **PDF generation**: Architecture prepared for adding report generation features
- **File upload to Google Drive**: Server proxy ready for expanding to handle photo uploads
- **Authentication systems**: Express framework ready for adding user authentication layers