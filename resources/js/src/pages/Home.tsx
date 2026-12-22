import { Link } from "react-router-dom";

export default function Home() {
    return (
        <main className="min-h-screen flex flex-col items-center justify-center">
            <h1 className="text-4xl font-bold text-blue-600">
                Laravel + React + TypeScript
            </h1>

            <p className="mt-4 text-gray-600">
                React is running successfully with TypeScript!
            </p>

            <Link
                to="/dashboard"
                className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg"
            >
                Go to Dashboard
            </Link>
        </main>
    );
}
