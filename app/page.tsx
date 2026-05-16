"use client";

import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100 px-4 py-12 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <div className="w-full max-w-2xl text-center">
        {/* Logo */}
        <div className="mb-6">
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white">
            HiveMind
          </h1>
          <p className="mt-4 text-xl text-gray-600 dark:text-gray-400">
            Your modern chat application. Connect, collaborate, and communicate seamlessly.
          </p>
        </div>

        {/* Feature highlights */}
        <div className="mb-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-white p-4 shadow-md dark:bg-gray-800">
            <h3 className="mb-2 font-semibold text-gray-900 dark:text-white">
              Real-time Chat
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Send and receive messages instantly
            </p>
          </div>
          <div className="rounded-lg bg-white p-4 shadow-md dark:bg-gray-800">
            <h3 className="mb-2 font-semibold text-gray-900 dark:text-white">
              Secure
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Your data is protected and private
            </p>
          </div>
          <div className="rounded-lg bg-white p-4 shadow-md dark:bg-gray-800">
            <h3 className="mb-2 font-semibold text-gray-900 dark:text-white">
              Easy to Use
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Simple and intuitive interface
            </p>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
          <Link
            href="/auth/signup"
            className="rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-3 font-medium text-white shadow-md transition-all hover:from-blue-700 hover:to-blue-800"
          >
            Get Started
          </Link>
          <Link
            href="/auth/signin"
            className="rounded-lg border-2 border-gray-300 px-8 py-3 font-medium text-gray-900 transition-all hover:border-gray-400 dark:border-gray-600 dark:text-white dark:hover:border-gray-500"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
