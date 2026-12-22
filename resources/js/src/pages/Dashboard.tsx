import { Link } from "react-router-dom";

export default function Dashboard() {
    return (
        <main className="p-10">
            <h1 className="text-3xl font-bold">Dashboard</h1>

            <Link to="/" className="text-blue-600 mt-4 block">
                Back Home
            </Link>
        </main>
    );
}
