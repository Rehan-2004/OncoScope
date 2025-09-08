import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { MotivationalMessage } from "@shared/schema";

export default function MotivationalMessage() {
  const queryClient = useQueryClient();

  const { data: message, isLoading } = useQuery<MotivationalMessage>({
    queryKey: ["/api/motivational-message"],
    retry: false,
  });

  const getNewMessageMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/motivational-message", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch new message");
      return response.json();
    },
    onSuccess: (newMessage) => {
      queryClient.setQueryData(["/api/motivational-message"], newMessage);
    },
  });

  const handleGetNewMessage = () => {
    getNewMessageMutation.mutate();
  };

  return (
    <Card className="bg-gradient-to-r from-accent/10 to-primary/10 border-border">
      <CardContent className="p-6">
        <div className="text-center">
          <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="fas fa-heart text-accent-foreground"></i>
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Today's Motivation</h3>
          
          {isLoading ? (
            <div className="text-muted-foreground">Loading message...</div>
          ) : message ? (
            <>
              <p className="text-foreground mb-4" data-testid="motivational-message">
                "{message.message}"
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleGetNewMessage}
                disabled={getNewMessageMutation.isPending}
                data-testid="button-new-message"
              >
                {getNewMessageMutation.isPending ? (
                  <i className="fas fa-spinner fa-spin mr-1"></i>
                ) : (
                  <i className="fas fa-refresh mr-1"></i>
                )}
                New Message
              </Button>
            </>
          ) : (
            <div>
              <p className="text-foreground mb-4">
                "Your strength and courage inspire everyone around you. Each day brings you closer to healing."
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleGetNewMessage}
                disabled={getNewMessageMutation.isPending}
                data-testid="button-get-message"
              >
                <i className="fas fa-heart mr-1"></i>
                Get Inspiration
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
