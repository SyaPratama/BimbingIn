# BimbingIn

BimbingIn is a web application built on Laravel's React starter stack. It
provides account management and team collaboration, including team membership,
role-based permissions, invitations, and team switching.

## Features

- Account registration, login, email verification, and profile settings
- Password management, two-factor authentication, and passkey support
- Personal and shared teams with owner, admin, and member roles
- Team invitations, membership management, and team switching
- Appearance settings

## Tech stack

- Laravel 13 and PHP 8.3+
- React 19, TypeScript, and Inertia.js
- Tailwind CSS 4 and Vite Plus
- SQLite by default

## Getting started

Requirements: PHP 8.3 or later, Composer, Node.js, and npm.

From the project directory, run:

```bash
composer run setup
```

This installs PHP and JavaScript dependencies, creates the local `.env` file
and application key, runs database migrations, and builds the frontend assets.
The default configuration uses SQLite.

Start the development servers with:

```bash
composer run dev
```

## Checks and tests

Run the full test script, which includes formatting checks and PHP static
analysis:

```bash
composer test
```

Run the frontend checks and TypeScript validation with:

```bash
npm run check
npm run types:check
```
