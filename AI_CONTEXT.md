# QFC (Quick Food Commerce) - AI Context & Architecture

This document provides a high-level overview of the QFC platform's architecture, technology stack, and business logic. It is intended to help AI assistants quickly understand the project without needing to scan the entire codebase.

## 1. Technology Stack
*   **Backend**: PHP 8+, Slim 4 Framework, standard PDO for database access.
*   **Frontend**: React 18, Vite, Ant Design (antd) for UI components, React Router v6.
*   **Database**: MySQL / MariaDB (Schema available in `backend/database/schema.sql`).

## 2. Directory Structure & Domain Modules

The project is split into separate `backend` and `frontend` directories.

### Backend (`/backend`)
*   `public/index.php`: The main entry point. All API routes (GET, POST, PUT, DELETE) are defined here using Slim's routing system.
*   `src/Controllers/`: Contains the business logic controllers (e.g., `OrderController.php`, `StaffController.php`). They receive the HTTP request, validate input, interact with repositories, and return JSON responses.
*   `src/Repositories/`: Contains database interaction logic (e.g., `OrderRepository.php`). Keeps complex SQL queries out of controllers.
*   `src/Middleware/`: Contains middleware. Crucially, `AuthMiddleware.php` validates JWTs and injects the authenticated `$user` object into the request attributes.

### Frontend (`/frontend`)
*   `src/pages/`: Contains all React page components, strictly organized by domain:
    *   `admin/`: Pages for super-administrators (e.g., `AdminMerchants.jsx`, `AdminStores.jsx`).
    *   `merchant/`: Pages for store owners and staff (e.g., `Orders.jsx` [Live Order Queue], `Products.jsx`, `Settings.jsx`, `Staff.jsx`).
    *   `customer/`: Pages for end-customers (e.g., `CustomerLogin.jsx`, `Checkout.jsx`).
*   `src/layouts/`: Contains layout wrappers like `DashboardLayout.jsx` (Sidebar navigation for merchants) and `AdminLayout.jsx`.
*   `src/api/api.js`: The central Axios instance. Automatically attaches the JWT `Authorization: Bearer` header to all outgoing requests.
*   `src/context/AuthContext.jsx`: Provides global authentication state (`user`, `token`, `login`, `logout`) across the React app.

## 3. Database Architecture & Multi-Tenancy

The platform uses a relational multi-tenant architecture based heavily on `store_id` scoping:

*   **`qfc_users`**: The base table for EVERY person (Admins, Merchants, Staff, Customers). Users authenticate primarily via `phone`.
*   **`qfc_merchants`**: Associated with a `user_id`. Represents a business entity.
*   **`qfc_stores`**: Owned by a `merchant_id`. Stores represent physical or virtual storefronts and have a unique `subdomain` (used for customer routing).
*   **`qfc_store_staff`**: A mapping table that links `qfc_users` to `qfc_stores` with a specific `store_role` (e.g., `manager`, `staff`).
*   **`qfc_products` & `qfc_categories`**: Inventory items, scoped by `store_id`.
*   **`qfc_orders` & `qfc_order_items`**: Placed by a `customer_id` for a specific `store_id`.

**Security Note:** In backend controllers, queries MUST ALWAYS be scoped by the `$user->store_id` (extracted from the JWT) to prevent merchants from accessing other merchants' data.

## 4. Key Business Logic

### Order Management Workflow
Orders follow a strict state machine:
`PLACED` -> `ACCEPTED` -> `PREPARING` -> `READY_FOR_PICKUP` -> `COMPLETED`
*   Orders can be cancelled (`CANCELLED`).
*   Orders can be `ASAP` or `SCHEDULED`. Scheduled orders are prioritized based on `pickup_time`.
*   The Merchant UI (`Orders.jsx`) features a Live Orders Queue with background polling and instant-feedback UI.

### Authentication
*   **Login**: Supports OTP (via `qfc_otp_requests`) or static `password_hash` verification.
*   **Tokens**: JWT is issued upon login and stored in browser `localStorage`.
*   **Staff Provisioning**: Merchants can add staff by phone number. If the user doesn't exist, an account is created. A default password (`123456` or custom) can be assigned so staff can log in immediately.

## 5. Frontend Development Patterns
*   **Ant Design**: Heavily utilized for Tables, Forms, Layouts, and Modals. Avoid raw CSS/Tailwind unless absolutely necessary.
*   **State Updates**: For complex UI interactions (like filtering orders), state updates and API calls are deliberately decoupled. Synchronous React state updates are often followed by a `setTimeout(..., 0)` to allow the browser to paint loading indicators *before* asynchronous API calls lock the thread.
