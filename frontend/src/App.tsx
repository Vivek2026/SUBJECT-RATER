import { Routes, Route } from "react-router-dom";
import AppShell from "@/components/AppShell";
import Home from "@/pages/Home";
import Subjects from "@/pages/Subjects";
import Resources from "@/pages/Resources";
import ResourceDetail from "@/pages/ResourceDetail";
import Leaderboard from "@/pages/Leaderboard";
import Discover from "@/pages/Discover";
import Compare from "@/pages/Compare";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Home />} />
        <Route path="/subjects" element={<Subjects />} />
        <Route path="/resources" element={<Resources />} />
        <Route path="/resources/:id" element={<ResourceDetail />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/compare" element={<Compare />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  );
}
