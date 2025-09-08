import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ChatMessage } from "@shared/schema";

export default function AiChatbot() {
  const [inputMessage, setInputMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: messages, isLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat/messages"],
    retry: false,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest("POST", "/api/chat/messages", { message });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
      setInputMessage("");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
      console.error("Chat error:", error);
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || sendMessageMutation.isPending) return;
    
    sendMessageMutation.mutate(inputMessage.trim());
  };

  const handleQuickQuestion = (question: string) => {
    if (sendMessageMutation.isPending) return;
    sendMessageMutation.mutate(question);
  };

  const formatTime = (date: string | Date | null) => {
    if (!date) return '';
    return new Date(date).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <Card>
      <div className="p-4 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
            <i className="fas fa-robot text-secondary-foreground text-xs"></i>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Health Assistant</h3>
            <p className="text-xs text-green-600">Online</p>
          </div>
        </div>
      </div>

      <div className="h-64 p-4 overflow-y-auto space-y-4" data-testid="chat-messages">
        {isLoading ? (
          <div className="text-center text-muted-foreground">Loading messages...</div>
        ) : messages && messages.length > 0 ? (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex items-start space-x-3 ${
                message.isFromPatient ? "flex-row-reverse space-x-reverse" : ""
              }`}
              data-testid={`message-${message.id}`}
            >
              <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0">
                {message.isFromPatient ? (
                  <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                    <span className="text-primary-foreground text-xs font-medium">U</span>
                  </div>
                ) : (
                  <div className="w-6 h-6 bg-secondary rounded-full flex items-center justify-center">
                    <i className="fas fa-robot text-secondary-foreground text-xs"></i>
                  </div>
                )}
              </div>
              <div className={`flex-1 ${message.isFromPatient ? "text-right" : ""}`}>
                <p
                  className={`text-sm text-foreground ${
                    message.isFromPatient
                      ? "bg-primary/10 rounded-lg p-2 inline-block"
                      : ""
                  }`}
                  data-testid={`message-content-${message.id}`}
                >
                  {message.message}
                </p>
                <p className="text-xs text-muted-foreground mt-1" data-testid={`message-time-${message.id}`}>
                  {formatTime(message.createdAt)}
                </p>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center text-muted-foreground">
            <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-robot text-secondary-foreground"></i>
            </div>
            <p className="font-medium mb-2">Welcome to your Health Assistant!</p>
            <p className="text-sm">Ask me anything about your diagnosis, treatment, or general health questions.</p>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-border">
        <form onSubmit={handleSendMessage} className="flex space-x-2">
          <Input
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Ask me anything about your health..."
            className="flex-1"
            disabled={sendMessageMutation.isPending}
            data-testid="input-chat-message"
          />
          <Button
            type="submit"
            disabled={!inputMessage.trim() || sendMessageMutation.isPending}
            data-testid="button-send-message"
          >
            {sendMessageMutation.isPending ? (
              <i className="fas fa-spinner fa-spin"></i>
            ) : (
              <i className="fas fa-paper-plane"></i>
            )}
          </Button>
        </form>

        <div className="mt-2 flex flex-wrap gap-2">
          <button
            onClick={() => handleQuickQuestion("Explain my diagnosis")}
            className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded hover:bg-muted/80"
            disabled={sendMessageMutation.isPending}
            data-testid="button-quick-diagnosis"
          >
            Explain my diagnosis
          </button>
          <button
            onClick={() => handleQuickQuestion("What are common side effects?")}
            className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded hover:bg-muted/80"
            disabled={sendMessageMutation.isPending}
            data-testid="button-quick-side-effects"
          >
            Side effects help
          </button>
          <button
            onClick={() => handleQuickQuestion("Give me lifestyle tips")}
            className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded hover:bg-muted/80"
            disabled={sendMessageMutation.isPending}
            data-testid="button-quick-lifestyle"
          >
            Lifestyle tips
          </button>
        </div>
      </div>
    </Card>
  );
}
