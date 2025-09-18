# ShopFlow Connect

A SaaS platform that provides small supply businesses with a web dashboard to manage inventory and orders, while giving their customers a simple mobile app to place orders and track payments.

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Folder Structure](#folder-structure)
- [Setup & Installation](#setup--installation)
- [Running Locally](#running-locally)
- [Testing](#testing)
- [Deployment Guide](#deployment-guide)
- [Future Features](#future-features)

## Features

### Supplier Web App

-   **Authentication:** Sign up/login with Google or Email/Password.
-   **Dashboard:** A main view showing recent orders, current inventory levels, and outstanding customer liabilities.
-   **Inventory Management:** CRUD (Create, Read, Update, Delete) functionality for inventory items, including fields for name, price, quantity, and image uploads.
-   **Order Management:** View incoming orders, update order status (e.g., 'Pending', 'Delivered').
-   **Customer Liabilities:** View a list of customers and their outstanding balances. Ability to approve pending payments reported by customers.
-   **Chat Interface:** A real-time chat to communicate with individual customers.

### Customer Mobile App (API Endpoints & Simulated Frontend)

-   **Authentication:** Sign up/login connected to the main user system.
-   **Shop Connection:** Ability to add a supplier's shop via a unique Shop ID.
-   **Product Viewing:** View the connected shop's inventory, including item pictures, prices, and availability.
-   **Ordering System:** Simple cart and checkout process.
-   **Order & Payment History:** View past orders and see a history of payments and the current outstanding balance.
-   **Payment Reporting:** A simple form to report a payment has been made.
-   **Chat Interface:** A real-time chat to communicate with the supplier.

## Tech Stack

-   **Backend:** Node.js, Express.js, PostgreSQL (via `pg` library), `socket.io` for real-time chat, `bcryptjs` for password hashing, `jsonwebtoken` for JWTs, `passport` for authentication (Google OAuth), `multer` for file uploads.
-   **Frontend:** React, Material-UI (MUI), `axios` for API calls, `react-router-dom` for routing, `jwt-decode`.
-   **Database:** PostgreSQL (Supabase-style / Google Cloud SQL compatible).
-   **Deployment:** Google Cloud Run (Backend), Firebase Hosting (Frontend).
-   **Testing:** Mocha, Chai, Supertest (Backend), Jest, React Testing Library (Frontend), Cypress (E2E).

## Folder Structure

-   `server/`: Contains the Node.js Express backend API.
    -   `database.sql`: PostgreSQL schema definition.
    -   `db.js`: Database connection and query utility.
    -   `index.js`: Main Express application, Socket.io setup.
    -   `middleware/`: Authentication middleware.
    -   `routes/`: API route definitions (auth, inventory, orders, customers, chat, shops).
    -   `uploads/`: Directory for uploaded images (created by Multer).
    -   `.env`: Environment variables for backend configuration.
-   `webapp/`: Contains the React frontend application.
    -   `public/`: Static assets.
    -   `src/`: React source code.
        -   `components/`: Reusable UI components.
        -   `context/`: React Context for global state (e.g., AuthContext).
        -   `pages/`: Main application pages (Dashboard, Inventory, Orders, Customers, Chat, Login, Register, AuthCallback, ShopConnectPage, CustomerShopInventory, CustomerCartPage, CustomerOrdersPage, CustomerPaymentsPage, CreateShopPage).
    -   `cypress/`: Cypress E2E test files.

## Setup & Installation

### Prerequisites

-   Node.js (v18 or higher) and npm
-   PostgreSQL database (local or cloud-hosted like Supabase/Google Cloud SQL)
-   Docker (for backend deployment to Cloud Run)
-   Google Cloud SDK (gcloud CLI) - [Installation Guide](https://cloud.google.com/sdk/docs/install)
-   Firebase CLI - [Installation Guide](https://firebase.google.com/docs/cli#install_the_firebase_cli)

### Backend Setup (`server/`)

1.  **Navigate to the server directory:**
    ```bash
    cd D:\gemeni\server
    ```
2.  **Install dependencies:**
    ```bash
    npm install
    ```
    *(Ensure `mocha`, `chai`, `supertest`, `multer` are installed as dev dependencies. If not, install them manually: `npm install mocha chai supertest multer --save-dev`)*
3.  **Database Setup:**
    -   Create a PostgreSQL database.
    -   Execute the SQL commands from `database.sql` to set up the tables:
        ```sql
        -- Connect to your database first
        -- psql -U your_user -d your_database
        \i database.sql
        ```
4.  **Environment Variables:**
    -   Create a `.env` file in the `server/` directory.
    -   Add the following variables, replacing placeholders with your actual values:
        ```env
        PORT=5000
        JWT_SECRET=your_very_strong_jwt_secret_here
        DATABASE_URL="postgresql://user:password@host:port/database?sslmode=require" # Your PostgreSQL connection string
        GOOGLE_CLIENT_ID=your_google_oauth_client_id
        GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
        ```
    -   **Important:** Keep your `.env` file out of version control for security.
5.  **Create Uploads Directory:**
    -   Create an `uploads` directory inside the `server` directory:
        ```bash
        mkdir uploads
        ```

### Frontend Setup (`webapp/`)

1.  **Navigate to the webapp directory:**
    ```bash
    cd D:\gemeni\webapp
    ```
2.  **Install dependencies:**
    ```bash
    npm install
    ```
    *(Ensure `cypress` is installed as a dev dependency. If not, install it manually: `npm install cypress --save-dev`)*

## Running Locally

1.  **Start the Backend Server:**
    -   Open a terminal, navigate to `D:\gemeni\server`.
    -   Run: `npm start`
    -   The server should start on `http://localhost:5000`.

2.  **Start the Frontend Development Server:**
    -   Open another terminal, navigate to `D:\gemeni\webapp`.
    -   Run: `npm start`
    -   The frontend should open in your browser at `http://localhost:3000`.

## Testing

### Running Backend Tests

1.  **Navigate to the `server` directory:**
    ```bash
    cd D:\gemeni\server
    ```
2.  **Run the tests:**
    ```bash
    npm test
    ```
    *(This executes Mocha tests. Ensure your database is running and accessible.)*

### Running Frontend Tests

1.  **Navigate to the `webapp` directory:**
    ```bash
    cd D:\gemeni\webapp
    ```
2.  **Run the tests:**
    ```bash
    npm test
    ```
    *(This executes Jest tests in interactive watch mode.)*

### Running End-to-End (E2E) Tests

1.  **Ensure both backend and frontend development servers are running locally.**
2.  **Navigate to the `webapp` directory:**
    ```bash
    cd D:\gemeni\webapp
    ```
3.  **Open Cypress Test Runner (interactive mode):**
    ```bash
    npx cypress open
    ```
    *(Select `full_user_journey.cy.js` to run the E2E test.)*
4.  **Run Cypress tests headlessly (command line mode):**
    ```bash
    npx cypress run
    ```

## Deployment Guide

This guide covers deploying the backend to Google Cloud Run and the frontend to Firebase Hosting.

### Prerequisites for Deployment

-   Active Google Cloud Project.
-   Google Cloud SDK (`gcloud` CLI) installed and authenticated.
-   Firebase CLI installed and authenticated.
-   Docker installed.

### Part 1: Deploying the Backend (Node.js Express API to Google Cloud Run)

1.  **Containerize Your Backend Application (Docker)**
    -   Create a `Dockerfile` in your `server` directory:
        ```dockerfile
        # Use an official Node.js runtime as a parent image
        FROM node:20-slim

        # Set the working directory in the container
        WORKDIR /app

        # Copy package.json and package-lock.json to the working directory
        COPY package*.json ./

        # Install dependencies
        RUN npm install

        # Copy the rest of the application code to the working directory
        COPY . .

        # Expose the port the app runs on
        EXPOSE 5000

        # Run the application
        CMD [ "npm", "start" ]
        ```
    -   Create a `.dockerignore` file in your `server` directory:
        ```
        node_modules
        npm-debug.log
        .env
        ```
        *(`.env` should NOT be copied into the Docker image. Environment variables will be passed securely during Cloud Run deployment.)*

2.  **Build and Push Docker Image to Google Container Registry (GCR)**
    -   Open your terminal and navigate to the `server` directory:
        ```bash
        cd D:\gemeni\server
        ```
    -   Set your Google Cloud Project ID:
        ```bash
        gcloud config set project YOUR_GOOGLE_CLOUD_PROJECT_ID
        ```
        *(Replace `YOUR_GOOGLE_CLOUD_PROJECT_ID` with your actual project ID)*
    -   Build the Docker image:
        ```bash
        docker build -t gcr.io/YOUR_GOOGLE_CLOUD_PROJECT_ID/shopflow-backend:latest .
        ```
    -   Push the Docker image to GCR:
        ```bash
        docker push gcr.io/YOUR_GOOGLE_CLOUD_PROJECT_ID/shopflow-backend:latest
        ```

3.  **Deploy to Google Cloud Run**
    -   Deploy the container image to Cloud Run:
        ```bash
        gcloud run deploy shopflow-backend \
          --image gcr.io/YOUR_GOOGLE_CLOUD_PROJECT_ID/shopflow-backend:latest \
          --platform managed \
          --region us-central1 \
          --allow-unauthenticated \
          --set-env-vars JWT_SECRET="YOUR_JWT_SECRET",DATABASE_URL="YOUR_DATABASE_URL",GOOGLE_CLIENT_ID="YOUR_GOOGLE_CLIENT_ID",GOOGLE_CLIENT_SECRET="YOUR_GOOGLE_CLIENT_SECRET"
        ```
        -   Replace `us-central1` with your desired Google Cloud region.
        -   Replace `YOUR_JWT_SECRET`, `YOUR_DATABASE_URL`, `YOUR_GOOGLE_CLIENT_ID`, and `YOUR_GOOGLE_CLIENT_SECRET` with the actual values from your `server/.env` file. **Ensure these are kept secret and not committed to source control.**
        -   `--allow-unauthenticated` makes the service publicly accessible. If you want to restrict access, remove this flag and configure authentication later.
    -   **Note the Service URL:** After successful deployment, Cloud Run will provide a Service URL (e.g., `https://shopflow-backend-xxxxxx-uc.a.run.app`). This will be your new backend API base URL.

### Part 2: Deploying the Frontend (React Web App to Firebase Hosting)

1.  **Initialize Firebase in Your Frontend Project**
    -   Open your terminal and navigate to the `webapp` directory:
        ```bash
        cd D:\gemeni\webapp
        ```
    -   Initialize Firebase:
        ```bash
        firebase init hosting
        ```
        -   Follow the prompts:
            -   "Are you ready to proceed?" -> `Y`
            -   "Please select a Firebase project" -> Select your Google Cloud Project ID.
            -   "What do you want to use as your public directory?" -> Type `build`.
            -   "Configure as a single-page app (rewrite all URLs to /index.html)?" -> `Y`
            -   "Set up automatic builds and deploys with GitHub?" -> `N` (for manual deployment).
            -   "File build/index.html already exists. Overwrite?" -> `N`

2.  **Update Frontend API Base URL**
    -   **Crucial Step:** Before building, you must update all API calls in your frontend to point to your deployed Cloud Run backend URL.
    -   Modify `webapp/src/context/AuthContext.tsx` and other files that use `http://localhost:5000`.
    -   Change `const API_URL = 'http://localhost:5000/auth';` to `const API_URL = 'YOUR_CLOUD_RUN_BACKEND_URL/auth';`
    -   Similarly, update all `axios.get`, `axios.post`, `axios.put`, `axios.delete` calls to use your Cloud Run Service URL as the base. For example, `http://localhost:5000/api/inventory` becomes `YOUR_CLOUD_RUN_BACKEND_URL/api/inventory`.
    -   **Important:** Ensure the `image_url` display in `webapp/src/pages/Inventory.tsx` also points to the Cloud Run URL (e.g., `http://localhost:5000${item.image_url}` becomes `YOUR_CLOUD_RUN_BACKEND_URL${item.image_url}`).

3.  **Build and Deploy Your React Application**
    -   **Build your React app for production:**
        ```bash
        npm run build
        ```
        *(This creates a `build` folder with optimized static assets.)*
    -   **Deploy to Firebase Hosting:**
        ```bash
        firebase deploy --only hosting
        ```
        *(Firebase will provide you with a Hosting URL, e.g., `https://your-project-id.web.app`.)*

### Part 3: Database (PostgreSQL)

-   **If using Supabase:** Your `DATABASE_URL` environment variable in Cloud Run should already point to your Supabase instance. Ensure your Supabase project is correctly set up and accessible.
-   **If using Google Cloud SQL:**
    -   Ensure your Cloud SQL instance is created and configured.
    -   The `DATABASE_URL` environment variable in Cloud Run should be set to the connection string for your Cloud SQL instance. You might need to configure VPC access or IP whitelisting for Cloud Run to connect to Cloud SQL.

## Future Features

-   AI-powered sales analytics and inventory predictions.
-   Scheduled tasks for automated payment reminders (email or SMS).
-   Broader AI integration to improve ease of use across the platform.
-   Support for multiple suppliers for a single customer.
-   Digital payment gateway integration.
# ws
