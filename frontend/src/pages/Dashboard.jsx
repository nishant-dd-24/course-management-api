import DashboardContent from "../components/dashboard/DashboardContent";

export default function Dashboard({ user, onNavigate }) {
    return <DashboardContent role={user?.role} onNavigate={onNavigate} />;
}
