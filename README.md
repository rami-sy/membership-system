# Membership System API

A comprehensive membership system built with Nestjs that supports three tiers (Bronze, Silver, Gold) with dynamic rebate calculations for purchases.
## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [System Requirements](#system-requirements)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [API Endpoints](#api-endpoints)
- [Membership Tiers](#membership-tiers)
- [Usage Examples](#usage-examples)
- [Testing](#testing)
- [Security Features](#security-features)
- [Project Structure](#project-structure)
- [Development](#development)
- [Troubleshooting](#troubleshooting)

## ✨ Features

- **User Authentication**: JWT-based authentication with bcrypt password hashing
- **Membership Tiers**: Bronze (0%), Silver (1.5%), Gold (2.0%) rebate percentages
- **Dynamic Rebate Calculation**: Automatic rebate application on purchases (not membership fees)
- **Transaction Management**: Complete transaction history with rebate tracking
- **Security**: NIST-recommended security practices with input validation
- **API Documentation**: Comprehensive Swagger/OpenAPI documentation
- **Database**: MongoDB with Mongoose ODM
- **Real-time Statistics**: Membership and transaction analytics

## 🛠 Tech Stack

- **Framework**: NestJS 11+ (Node.js)
- **Language**: TypeScript 5.7+
- **Database**: MongoDB with Mongoose 8.17+
- **Authentication**: JWT + Passport + bcrypt
- **Validation**: class-validator + class-transformer
- **Documentation**: Swagger/OpenAPI 11.2+
- **Testing**: Jest + Supertest
- **Environment**: dotenv configuration

## 💻 System Requirements

### Prerequisites

- **Node.js**: v18.0.0 or higher
- **MongoDB**: v4.4 or higher (local or cloud instance)
- **npm**: v8.0.0 or higher (or yarn equivalent)


## 🚀 Getting Started

### 1. Installation

```bash
# Clone the project
git clone https://github.com/rami-sy/membership-system.git
cd membership-system

# Install dependencies
npm install
```

### 2. Environment Configuration

Create a `.env` file in the root directory:

```env
# Database Configuration
MONGODB_URI=mongodb://localhost:27017/membership-system
# Or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/membership-system

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
JWT_EXPIRATION=24h

# Server Configuration
PORT=3000
NODE_ENV=development

# Security Configuration
BCRYPT_ROUNDS=12

# CORS Configuration (optional)
CORS_ORIGIN=http://localhost:3000
```

### 3. Verify Installation

```bash
# Check Node.js version
node --version  # Should be v18.0.0+

# Check npm version
npm --version   # Should be v8.0.0+

# Verify dependencies
npm list --depth=0
```

## 🔧 Environment Configuration

### Required Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/membership-system` | Yes |
| `JWT_SECRET` | Secret key for JWT tokens (min 32 chars) | - | Yes |
| `JWT_EXPIRATION` | JWT token expiration time | `24h` | No |
| `PORT` | Server port | `3000` | No |
| `NODE_ENV` | Environment mode | `development` | No |
| `BCRYPT_ROUNDS` | Password hashing rounds | `12` | No |

### Security Notes

- **JWT_SECRET**: Must be at least 32 characters long for security
- **BCRYPT_ROUNDS**: Higher values increase security but require more CPU time
- **MONGODB_URI**: Ensure MongoDB credentials are secure and not committed to git
- **NODE_ENV**: Set to `production` for production deployments

## 🎯 Running the Application

### Development Mode

```bash
# Start with auto-reload (recommended for development)
npm run start:dev

# Start with debug mode
npm run start:debug
```

### Production Mode

```bash
# Build the application
npm run build

# Start in production mode
npm run start:prod
```

### Quick Start

```bash
# One-command setup (development)
npm install && npm run start:dev
```

## 📚 API Documentation

### Swagger UI

Once the application is running, access the interactive API documentation:

- **URL**: http://localhost:3000/api
- **Features**: Interactive testing, request/response examples, authentication

### Using Swagger UI

1. **Open Browser**: Navigate to `http://localhost:3000/api`
2. **Authentication**:
   - Register/Login via `POST /auth/register` or `POST /auth/login`
   - Copy the returned JWT token
   - Click **🔒 Authorize** button
   - Enter token (Swagger automatically adds "Bearer" prefix)
   - Click **Authorize**
3. **Test Endpoints**: All protected endpoints are now accessible

**Important Note**: When making direct API calls (curl, Postman, etc.), you MUST include "Bearer" prefix - this is crucial for authentication:
```
Authorization: Bearer YOUR_JWT_TOKEN
```

### Test User Available

For quick testing, a test user is pre-configured (you can use this to test the system):
- **Email**: `test5@example.com`
- **Password**: `TestPass123`
- **Membership**: Silver (1.5% rebate)

## 🔗 API Endpoints

### Authentication

| Method | Endpoint | Description | Protected |
|--------|----------|-------------|-----------|
| POST | `/auth/register` | Register a new user | No |
| POST | `/auth/login` | User login | No |
| GET | `/auth/profile` | Get user profile | Yes |

### Membership Management

| Method | Endpoint | Description | Protected |
|--------|----------|-------------|-----------|
| GET | `/membership/tiers` | Get all membership tiers | No |
| GET | `/membership/stats` | Get user membership statistics | Yes |
| POST | `/membership/upgrade` | Upgrade membership tier | Yes |
| GET | `/membership/tier/:tier` | Get specific tier details | No |
| POST | `/membership/calculate-rebate` | Calculate rebate for amount | Yes |

### Transaction Processing

| Method | Endpoint | Description | Protected |
|--------|----------|-------------|-----------|
| POST | `/transactions` | Create new transaction with rebate | Yes |
| GET | `/transactions` | Get user transactions (paginated) | Yes |
| GET | `/transactions/stats` | Get transaction statistics | Yes |
| POST | `/transactions/simulate` | Simulate purchase to see savings | Yes |
| GET | `/transactions/:id` | Get specific transaction | Yes |

## 🏆 Membership Tiers

| Tier | Rebate Percentage | Description | Benefits |
|------|------------------|-------------|----------|
| **Bronze** | 0% | Default tier for new users | • Free membership<br>• Access to basic features |
| **Silver** | 1.5% | Mid-tier with modest savings | • 1.5% rebate on purchases<br>• Enhanced support |
| **Gold** | 2.0% | Premium tier with maximum savings | • 2% rebate on purchases<br>• Priority support<br>• Premium features |

### Rebate Rules

- ✅ **Applied to**: Purchase transactions only
- ❌ **Not applied to**: Membership fees, upgrades
- 🔄 **Calculation**: Automatic based on user's current tier
- 💰 **Minimum**: No minimum purchase amount
- 📊 **Tracking**: Full rebate history maintained

## 📖 Usage Examples

### 1. Register a New User

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123",
    "firstName": "John",
    "lastName": "Doe",
    "membershipTier": "silver"
  }'
```

**Response:**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "64f7b1c2e4b0f4a2c8d3e5f6",
    "email": "john@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "membershipTier": "silver"
  }
}
```

### 2. User Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123"
  }'
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "64f7b1c2e4b0f4a2c8d3e5f6",
    "email": "john@example.com",
    "membershipTier": "silver"
  }
}
```

### 3. Create a Transaction

```bash
curl -X POST http://localhost:3000/transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "amount": 100.00,
    "type": "purchase",
    "productName": "Premium Coffee Machine",
    "category": "Electronics"
  }'
```

**Response:**
```json
{
  "transaction": {
    "id": "64f7b1c2e4b0f4a2c8d3e5f7",
    "amount": 100.00,
    "rebateAmount": 1.50,
    "finalAmount": 98.50,
    "type": "purchase",
    "productName": "Premium Coffee Machine",
    "category": "Electronics",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

### 4. Simulate a Purchase

```bash
curl -X POST http://localhost:3000/transactions/simulate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "amount": 200.00,
    "productName": "Laptop"
  }'
```

**Response:**
```json
{
  "simulation": {
    "originalAmount": 200.00,
    "rebateAmount": 3.00,
    "finalAmount": 197.00,
    "rebatePercentage": 1.5,
    "savings": 3.00,
    "membershipTier": "silver"
  }
}
```

### 5. Upgrade Membership

```bash
curl -X POST http://localhost:3000/membership/upgrade \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "newTier": "gold"
  }'
```

## 🧪 Testing

### Unit Tests

```bash
# Run all unit tests
npm test

# Run with coverage report
npm run test:cov

# Run specific test file
npm test -- auth.service.spec.ts

# Run tests in watch mode
npm run test:watch
```

### End-to-End (E2E) Tests

```bash
# Run E2E tests
npm run test:e2e

# Run E2E tests with specific configuration
npm run test:e2e -- --config=test/jest-e2e.json
```

### Test Coverage

```bash
# Generate coverage report
npm run test:cov

# View coverage report
# Coverage report will be generated in ./coverage/lcov-report/index.html
```

### Test Categories

- **Authentication Tests**: Registration, login, JWT validation
- **Membership Tests**: Tier management, rebate calculations
- **Transaction Tests**: purchase processing, rebate application
- **Security Tests**: Input validation, authorization
- **Integration Tests**: End-to-end user journeys

## 🔒 Security Features

### Password Security

- **Hashing**: bcrypt with configurable ruonds
- **Validation**: Minimum 6 characters, complexity requirements
- **Storage**: Never stored in plain text

### JWT Authentication

- **Secure Tokens**: HS256 algorithm with strong secret
- **Expiration**: Configurable token expiration (default: 24h)
- **Payload**: User ID, email, membership tier
- **Validation**: Automatic validation on protected routes

### Input Validation

- **Request Validation**: class-validator for all inputs
- **Data Transformation**: Automatic type conversion
- **Sanitization**: Removal of dangerous characters
- **Error Handling**: Detailed validation error messages

### Additional Security

- **CORS**: Configurable cross-origin resource sharing
- **Rate Limiting**: Protection against brute force attacks
- **Error Handling**: Secure error messages without sensitive info
- **Environment Variables**: Secure configuration management

## 📁 Project Structure

```
membership-system/
├── src/
│   ├── auth/                 # Authentication module
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── jwt-auth.guard.ts
│   │   └── jwt.strategy.ts
│   ├── membership/           # Membership management
│   │   ├── membership.controller.ts
│   │   └── membership.service.ts
│   ├── transaction/          # Transaction processing
│   │   ├── transaction.controller.ts
│   │   └── transaction.service.ts
│   ├── schemas/              # MongoDB schemas
│   │   ├── user.schema.ts
│   │   ├── membership.schema.ts
│   │   └── transaction.schema.ts
│   ├── dto/                  # Data Transfer Objects
│   │   ├── auth.dto.ts
│   │   ├── membership.dto.ts
│   │   └── transaction.dto.ts
│   ├── common/               # Shared utilities
│   │   ├── decorators/
│   │   └── filters/
│   ├── config/               # Configuration files
│   │   └── configuration.ts
│   ├── seed/                 # Database seeding
│   │   └── seed.service.ts
│   ├── app.module.ts         # Main application module
│   └── main.ts              # Application bootstrap
├── test/                     # E2E tests
│   ├── app.e2e-spec.ts
│   └── jest-e2e.json
├── coverage/                 # Test coverage reports
├── dist/                     # Compiled JavaScript
├── node_modules/             # Dependencies
├── .env                      # Environment variables (create this)
├── package.json              # Project dependencies
├── tsconfig.json             # TypeScript configuration
└── README.md                 # This file
```

## 🔧 Development

### Code Style

```bash
# Format code
npm run format

# Lint code
npm run lint

# Fix linting issues
npm run lint -- --fix
```