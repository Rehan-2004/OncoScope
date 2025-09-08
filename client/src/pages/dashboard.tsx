import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import MriUpload from "@/components/mri-upload";
import AiChatbot from "@/components/ai-chatbot";
import HealthReminders from "@/components/health-reminders";
import ProgressVisualization from "@/components/progress-visualization";
import EducationalResources from "@/components/educational-resources";
import MotivationalMessage from "@/components/motivational-message";
import type { MriScan } from "@shared/schema";

interface DashboardStats {
  totalScans: number;
  progressScore: number;
  reminders: number;
  supportScore: number;
}

interface UserWithProfile {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  hasPatientProfile?: boolean;
}

export default function Dashboard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
    retry: false,
  });

  const { data: scans, isLoading: scansLoading } = useQuery<MriScan[]>({
    queryKey: ["/api/mri-scans"],
    retry: false,
  });

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="fas fa-brain text-white text-2xl"></i>
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Oncoscope</h1>
          <p className="text-muted-foreground">Loading your health dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card shadow-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="h-8 w-8 bg-primary rounded-full flex items-center justify-center">
                <i className="fas fa-brain text-white text-sm"></i>
              </div>
              <h1 className="text-xl font-semibold text-foreground">Oncoscope</h1>
            </div>

            <div className="flex items-center space-x-4">
              <button className="p-2 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted">
                <i className="fas fa-bell"></i>
              </button>
              <div className="flex items-center space-x-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-foreground" data-testid="text-user-name">
                    {(user as UserWithProfile)?.firstName} {(user as UserWithProfile)?.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">Patient ID: #ONS2024</p>
                </div>
                <div className="h-8 w-8 bg-primary rounded-full flex items-center justify-center">
                  <span className="text-primary-foreground text-sm font-medium">
                    {(user as UserWithProfile)?.firstName?.[0]}{(user as UserWithProfile)?.lastName?.[0]}
                  </span>
                </div>
              </div>
              <button
                onClick={() => (window.location.href = "/api/logout")}
                className="text-muted-foreground hover:text-foreground"
                data-testid="button-logout"
              >
                <i className="fas fa-sign-out-alt"></i>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">
            Welcome back, <span data-testid="text-welcome-name">{(user as UserWithProfile)?.firstName}</span>
          </h2>
          <p className="text-muted-foreground">
            Here's your health dashboard with the latest updates on your care journey.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <i className="fas fa-file-medical text-primary"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Total Scans</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-total-scans">
                    {statsLoading ? "..." : stats?.totalScans || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="p-2 bg-secondary/10 rounded-lg">
                  <i className="fas fa-chart-line text-secondary"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Progress Score</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-progress-score">
                    {statsLoading ? "..." : `${stats?.progressScore || 0}%`}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <i className="fas fa-pills text-green-600"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Reminders</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-reminders">
                    {statsLoading ? "..." : stats?.reminders || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="p-2 bg-accent/10 rounded-lg">
                  <i className="fas fa-heart text-accent"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Support Score</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-support-score">
                    {statsLoading ? "..." : `${stats?.supportScore || 0}%`}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* MRI Upload Section */}
            <MriUpload scans={scans} isLoading={scansLoading} />

            {/* Progress Visualization */}
            <ProgressVisualization scans={scans} />

            {/* Educational Resources */}
            <EducationalResources />
          </div>

          {/* Right Column */}
          <div className="space-y-8">
            {/* Health Reminders */}
            <HealthReminders />

            {/* Motivational Messages */}
            <MotivationalMessage />

            {/* AI Health Chatbot */}
            <AiChatbot />
          </div>
        </div>
      </div>
    </div>
  );
}
