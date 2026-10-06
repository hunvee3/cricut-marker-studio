# Cricut Markers Documentation

Welcome to the comprehensive documentation for **Cricut Markers** - a React TypeScript application built with Vite.

## 📚 Documentation Navigation

### [🏠 Project Overview](#project-overview)
- **[README.md](./01_README.md)** - High-level project information and purpose

---

### [🔧 Architecture & Technical Details](#architecture--technical-details)
- **[02_Technical_Stack](./02_TECHNICAL_STACK.md)** - Technologies and dependencies used
- **[03_Application_Architecture](./03_APPLICATION_ARCHITECTURE.md)** - System architecture and design patterns
- **[04_Component_Structure](./04_COMPONENT_STRUCTURE.md)** - Component hierarchy and organization
- **[05_Store_Atom_Overview](./05_STORE_ATOM_OVERVIEW.md)** - State management with Jotai atoms

---

### [📊 Features & Functionality](#features--functionality)
- **[06_Core_Features](./06_CORE_FEATURES.md)** - Main features of the application
- **[07_PDF_Processing_Flow](./07_PDF_PROCESSING_FLOW.md)** - How PDF processing works internally
- **[08_Visible_Content_Detection](./08_VISIBLE_CONTENT_DETECTION.md)** - Bounding box detection algorithm

---

### [🎨 UI/UX Components](#ui-ux-components)
- **[09_MUI_Usage](./09_MUI_USAGE.md)** - Material-UI component library usage
- **[10_Component_Reference](./10_COMPONENT_REFERENCE.md)** - Component API and props

---

### [🔌 Dependencies & Integrations](#dependencies--integrations)
- **[11_Dependency_Dashboard](./11_DEPENDENCY_DASHBOARD.md)** - Complete dependency reference
- **[12_External_Libraries](./12_EXTERNAL_LIBRARIES.md)** - Detailed external library documentation

---

### [📁 Project Structure](#project-structure)
- **[13_File_Structure](./13_FILE_STRUCTURE.md)** - Project file organization
- **[14_Configuration_Files](./14_CONFIGURATION_FILES.md)** - Config and build settings

---

### [🔄 Data Flow](#data-flow)
- **[15_Data_Flow_Diagram](./15_DATA_FLOW_DIAGRAM.md)** - Application data flow visualization
- **[16_State_Management_Flow](./16_STATE_MANAGEMENT_FLOW.md)** - Jotai state management flow

---

### [🚀 Deployment & Build](#deployment--build)
- **[17_Build_Process](./17_BUILD_PROCESS.md)** - Build and deployment guide

---

## 📖 Quick Start

### Getting Started
1. Read the [README](./01_README.md) for project overview
2. Check the [Technical Stack](./02_TECHNICAL_STACK.md) to understand technologies used
3. Review the [Application Architecture](./03_APPLICATION_ARCHITECTURE.md) for design patterns

### Understanding the Application
- Explore [Core Features](./06_CORE_FEATURES.md) to see what the app can do
- Check the [Component Reference](./10_COMPONENT_REFERENCE.md) for available components
- Understand the [PDF Processing Flow](./07_PDF_PROCESSING_FLOW.md) for how it works

### Development Setup
- Review [Configuration Files](./14_CONFIGURATION_FILES.md) for build setup
- Check [Project Structure](./13_FILE_STRUCTURE.md) to navigate codebase

---

## 🔍 Key Concepts

### Application Type
Cricut Markers is a **React + TypeScript** single-page application built with **Vite** that allows users to:
- Upload main PDF documents
- Upload marker/stamp PDF overlays
- Combine them into a single output PDF

### Core Technologies
- **Frontend Framework**: React 19.1.1
- **Build Tool**: Vite 7.1.7
- **Language**: TypeScript 5.9.3
- **UI Library**: Material-UI (MUI) 7.3.4
- **State Management**: Jotai 2.15.0
- **PDF Processing**: PDF-Lib & PDF.js

### Architecture Highlights
- Atomic state management using Jotai atoms
- Component-based architecture with MUI
- Modular helper functions for PDF operations
- Clean separation between UI and business logic

---

## 🛠️ Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with HMR |
| `npm run build` | Build production-ready bundle |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint checks |

---

## 📝 Contributing

This documentation serves as a complete reference for understanding the Cricut Markers application. Each section provides detailed information about different aspects of the project.

**Note**: This documentation is auto-generated and maintained alongside the codebase.
