# HiveMind Frontend

A modern, responsive chat application frontend built with Next.js, React, and Tailwind CSS.

## Quick Start

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local

# Start the development server
npm run dev
```

Visit `http://localhost:3000` in your browser.

## Project Structure

```
src/
├── app/                    # Next.js App Router pages and layouts
│   ├── auth/              # Authentication routes
│   │   ├── signin/        # Sign in page
│   │   └── signup/        # Sign up page
│   ├── dashboard/         # Protected dashboard routes
│   │   ├── layout.tsx     # Dashboard layout with header
│   │   └── page.tsx       # Dashboard home page
│   ├── layout.tsx         # Root layout with theme provider
│   ├── page.tsx           # Landing page
│   └── globals.css        # Global styles
│
├── components/            # Reusable React components
│   ├── auth/             # Authentication components
│   │   ├── AuthCard.tsx  # Auth page wrapper card
│   │   ├── SigninForm.tsx # Sign in form component
│   │   └── SignupForm.tsx # Sign up form component
│   ├── ui/               # Generic UI components
│   │   └── button.tsx    # Button component
│   └── theme-provider.tsx # Theme provider wrapper
│
├── hooks/                # Custom React hooks
│   └── useAuth.ts        # Authentication hook for login/register
│
├── lib/                  # Utility functions and clients
│   ├── api.ts           # API client and endpoints
│   ├── auth.ts          # Authentication utilities and storage
│   └── utils.ts         # General utility functions
│
└── public/              # Static assets
```

## Authentication Flow

### Sign Up
1. User enters username, email, and password
2. Form validates input (minimum requirements check)
3. Request sent to `/api/auth/register`
4. JWT token received and stored in localStorage
5. User redirected to dashboard

### Sign In
1. User enters email and password
2. Request sent to `/api/auth/login`
3. JWT token received and stored in localStorage
4. User info stored in localStorage
5. User redirected to dashboard

### Protected Routes
- Dashboard routes require authentication
- Unauthenticated users redirected to signin
- Token automatically included in API request headers

## Component Documentation

### AuthCard
Wrapper component for authentication pages with branding.

```tsx
<AuthCard title="Sign in" subtitle="Welcome back">
  <SigninForm />
</AuthCard>
```

### SigninForm
Sign in form component with email/password fields and validation.

Props: None (uses useAuth hook internally)

### SignupForm
Sign up form with username, email, password, and confirmation fields.

Props: None (uses useAuth hook internally)

## Hooks

### useAuth()
Main authentication hook for managing user state and auth operations.

```tsx
const { user, loading, error, login, register, logout } = useAuth();

// Login
const success = await login(email, password);

// Register
const success = await register(username, email, password);

// Logout
logout();
```

**Returns:**
- `user` - Current authenticated user or null
- `loading` - Loading state during auth operations
- `error` - Last error message
- `login()` - Async function to login user
- `register()` - Async function to register new user
- `logout()` - Function to logout current user

## API Integration

The application uses a custom API client for all backend communication.

```typescript
// In lib/api.ts
export const authAPI = {
  register: (username, email, password) => {...},
  login: (email, password) => {...}
};
```

**Features:**
- Automatic token injection from localStorage
- Centralized error handling
- Simple request/response interface
- TypeScript support

## Environment Variables

```
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

Change this to match your backend URL. Must start with `NEXT_PUBLIC_` to be accessible in the browser.

## Styling

- **Framework:** Tailwind CSS
- **Theme:** next-themes (light/dark mode)
- **Color Scheme:** Gradient blues and grays with dark mode support

## Available Scripts

```bash
# Development
npm run dev          # Start dev server on port 3000

# Production
npm run build        # Build for production
npm run start        # Start production server

# Code Quality
npm run lint         # Run ESLint
npm run format       # Format with Prettier
npm run typecheck    # Check TypeScript types
```

## Features

- ✅ **Responsive Design** - Works on all screen sizes
- ✅ **Dark Mode** - Light and dark theme support
- ✅ **Form Validation** - Client-side validation with error messages
- ✅ **Error Handling** - User-friendly error messages
- ✅ **Loading States** - Shows loading indicators during operations
- ✅ **Secure Auth** - JWT token-based authentication
- ✅ **Type Safety** - Full TypeScript support

## Page Routes

- `/` - Landing page (public)
- `/auth/signin` - Sign in page (public)
- `/auth/signup` - Sign up page (public)
- `/dashboard` - Dashboard (protected, requires authentication)

## Common Tasks

### Add a New Page
1. Create file in `app/your-route/page.tsx`
2. Export default React component
3. Pages under `app/auth/` are public
4. Pages under `app/dashboard/` require authentication via layout

### Add a New Component
1. Create file in `components/` with appropriate subdirectory
2. Make it a client component if it uses hooks (`'use client'`)
3. Export and import where needed

### Add API Endpoints
1. Add to `lib/api.ts` in the `authAPI` object
2. Use the `apiCall` function for consistency
3. Token is automatically included

### Customize Styles
1. Edit Tailwind classes in components
2. Modify CSS in `app/globals.css`
3. Tailwind config is in `tailwind.config.ts`

## Dependencies

- **next** - React framework with built-in optimizations
- **react** - UI library
- **react-dom** - React DOM renderer
- **tailwindcss** - Utility-first CSS framework
- **next-themes** - Theme management
- **class-variance-authority** - Component style variants
- **@base-ui/react** - Base UI components

## Browser Compatibility

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Performance

- ✅ Code splitting with Next.js
- ✅ Image optimization
- ✅ CSS optimization with Tailwind
- ✅ Font optimization with next/font
- ✅ Lazy loading components

## Troubleshooting

**"Cannot connect to backend"**
- Verify backend is running on port 3001
- Check NEXT_PUBLIC_API_URL in .env.local
- Check browser console for CORS errors

**"Form validation not working"**
- Check useAuth hook is properly imported
- Ensure form fields have correct name attributes
- Check console for JavaScript errors

**"Login fails but no error shown"**
- Check Network tab in DevTools
- Verify backend is returning proper JSON
- Check JWT_SECRET matches between frontend and backend

**"Dark mode not working"**
- Verify ThemeProvider in layout.tsx
- Check next-themes is installed

## Best Practices

1. Keep components small and focused
2. Use hooks for state management
3. Extract magic strings to constants
4. Handle loading and error states
5. Validate user input
6. Use TypeScript for type safety
7. Keep API calls in lib/api.ts
8. Use server components when possible

## Next Steps

1. Add more routes and pages
2. Implement real-time messaging with Socket.io
3. Add friend list and conversations
4. Implement file uploads
5. Add notifications
6. Implement search functionality
7. Add user profile management
8. Add media gallery

## Support

For issues or questions, see the main project README.
