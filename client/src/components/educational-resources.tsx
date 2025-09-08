import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import type { EducationalResource } from "@shared/schema";

export default function EducationalResources() {
  const { data: resources, isLoading } = useQuery<EducationalResource[]>({
    queryKey: ["/api/educational-resources"],
    retry: false,
  });

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "understanding":
        return "bg-blue-100 text-blue-600";
      case "nutrition":
        return "bg-green-100 text-green-600";
      case "myths":
        return "bg-purple-100 text-purple-600";
      case "exercise":
        return "bg-orange-100 text-orange-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const openResource = (resource: EducationalResource) => {
    // In a real implementation, this would open a modal or navigate to a detailed view
    console.log("Opening resource:", resource.title);
  };

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-6">Educational Resources</h3>

        {isLoading ? (
          <div className="text-center text-muted-foreground">Loading resources...</div>
        ) : resources && resources.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resources.map((resource) => (
              <div
                key={resource.id}
                className="p-4 border border-border rounded-lg hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => openResource(resource)}
                data-testid={`resource-${resource.id}`}
              >
                <div className="flex items-start space-x-3">
                  <div className={`p-2 rounded-lg ${getCategoryColor(resource.category)}`}>
                    <i className={resource.iconClass || 'fas fa-info'}></i>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-foreground" data-testid={`resource-title-${resource.id}`}>
                      {resource.title}
                    </h4>
                    <p className="text-sm text-muted-foreground mt-1" data-testid={`resource-description-${resource.id}`}>
                      {resource.description}
                    </p>
                    <span className="text-xs text-primary font-medium mt-2 inline-block" data-testid={`resource-time-${resource.id}`}>
                      {resource.readingTime} min read
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <i className="fas fa-book text-4xl text-muted-foreground mb-4"></i>
            <p className="text-foreground font-medium mb-2">No Resources Available</p>
            <p className="text-sm text-muted-foreground">
              Educational resources will be available soon
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
