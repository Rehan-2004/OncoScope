import { Card, CardContent } from "@/components/ui/card";
import type { MriScan } from "@shared/schema";

interface ProgressVisualizationProps {
  scans: MriScan[] | undefined;
}

export default function ProgressVisualization({ scans }: ProgressVisualizationProps) {
  const getProgressData = () => {
    if (!scans || scans.length === 0) return null;

    const latestScan = scans[0];
    const previousScan = scans[1];

    let progressPercentage = 75; // Default progress
    let trend = "stable";
    let trendColor = "text-blue-600";

    if (latestScan.tumorSize && previousScan?.tumorSize) {
      const latestSize = parseFloat(latestScan.tumorSize);
      const previousSize = parseFloat(previousScan.tumorSize);
      const improvement = (previousSize - latestSize) / previousSize;
      
      progressPercentage = Math.min(95, Math.max(10, 75 + (improvement * 100)));
      
      if (improvement > 0.1) {
        trend = "Improving";
        trendColor = "text-green-600";
      } else if (improvement < -0.1) {
        trend = "Needs attention";
        trendColor = "text-orange-600";
      } else {
        trend = "Stable";
        trendColor = "text-blue-600";
      }
    }

    const strokeDasharray = 2 * Math.PI * 20; // Circumference
    const strokeDashoffset = strokeDasharray * (1 - progressPercentage / 100);

    return {
      progressPercentage: Math.round(progressPercentage),
      trend,
      trendColor,
      strokeDasharray,
      strokeDashoffset,
      currentSize: latestScan.tumorSize || "N/A",
      currentGrade: latestScan.tumorGrade || "N/A",
      improvement: previousScan ? 
        (latestScan.tumorSize && previousScan.tumorSize ? 
          `${Math.round((parseFloat(previousScan.tumorSize) - parseFloat(latestScan.tumorSize)) / parseFloat(previousScan.tumorSize) * 100)}% from baseline` 
          : "N/A") 
        : "Baseline scan",
      gradeImprovement: previousScan && latestScan.tumorGrade !== previousScan.tumorGrade ? 
        `Improved from ${previousScan.tumorGrade}` : 
        "No grade change",
    };
  };

  const progressData = getProgressData();

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-6">Treatment Progress</h3>

        {progressData ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                    <svg className="w-12 h-12 transform -rotate-90">
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="transparent"
                        className="text-muted"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="transparent"
                        strokeDasharray={progressData.strokeDasharray}
                        strokeDashoffset={progressData.strokeDashoffset}
                        className="text-primary transition-all duration-500"
                        data-testid="progress-circle"
                      />
                    </svg>
                    <span 
                      className="absolute text-sm font-semibold text-foreground"
                      data-testid="progress-percentage"
                    >
                      {progressData.progressPercentage}%
                    </span>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium text-foreground">Overall Progress</h4>
                  <p className="text-sm text-muted-foreground">Treatment response</p>
                </div>
              </div>
              <div className="text-right">
                <p className={`text-sm font-medium ${progressData.trendColor}`} data-testid="progress-trend">
                  {progressData.trend}
                </p>
                <p className="text-xs text-muted-foreground">vs. baseline</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground" data-testid="current-tumor-size">
                  {progressData.currentSize}
                  {progressData.currentSize !== "N/A" && "cm"}
                </div>
                <div className="text-xs text-muted-foreground">Current Size</div>
                <div className="text-xs text-green-600 font-medium" data-testid="size-improvement">
                  {progressData.improvement}
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground" data-testid="current-grade">
                  {progressData.currentGrade}
                </div>
                <div className="text-xs text-muted-foreground">Current Grade</div>
                <div className="text-xs text-blue-600 font-medium" data-testid="grade-improvement">
                  {progressData.gradeImprovement}
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground" data-testid="next-scan">
                  3 weeks
                </div>
                <div className="text-xs text-muted-foreground">Next Scan</div>
                <div className="text-xs text-primary font-medium">
                  {new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toLocaleDateString()}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <i className="fas fa-chart-line text-4xl text-muted-foreground mb-4"></i>
            <p className="text-foreground font-medium mb-2">No Progress Data Yet</p>
            <p className="text-sm text-muted-foreground">
              Upload at least one MRI scan to track your treatment progress
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
