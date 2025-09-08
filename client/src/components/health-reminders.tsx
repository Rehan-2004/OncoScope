import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertHealthReminderSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { HealthReminder, InsertHealthReminder } from "@shared/schema";

export default function HealthReminders() {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: reminders, isLoading } = useQuery<HealthReminder[]>({
    queryKey: ["/api/health-reminders"],
    retry: false,
  });

  const form = useForm<InsertHealthReminder>({
    resolver: zodResolver(insertHealthReminderSchema),
    defaultValues: {
      title: "",
      type: "medication",
      time: "",
      frequency: "daily",
      completed: false,
    },
  });

  const createReminderMutation = useMutation({
    mutationFn: async (data: InsertHealthReminder) => {
      const response = await apiRequest("POST", "/api/health-reminders", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Reminder Added",
        description: "Your health reminder has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/health-reminders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setShowAddDialog(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create reminder. Please try again.",
        variant: "destructive",
      });
      console.error("Reminder creation error:", error);
    },
  });

  const updateReminderMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertHealthReminder> }) => {
      const response = await apiRequest("PUT", `/api/health-reminders/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/health-reminders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update reminder.",
        variant: "destructive",
      });
      console.error("Reminder update error:", error);
    },
  });

  const onSubmit = (data: InsertHealthReminder) => {
    createReminderMutation.mutate(data);
  };

  const toggleCompletion = (reminder: HealthReminder) => {
    updateReminderMutation.mutate({
      id: reminder.id,
      data: {
        completed: !reminder.completed,
        completedAt: !reminder.completed ? new Date() : null,
      },
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "medication":
        return "fas fa-pills";
      case "hydration":
        return "fas fa-tint";
      case "diet":
        return "fas fa-apple-alt";
      case "rest":
        return "fas fa-bed";
      case "exercise":
        return "fas fa-dumbbell";
      default:
        return "fas fa-bell";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "medication":
        return "bg-primary/10 text-primary";
      case "hydration":
        return "bg-blue-100 text-blue-600";
      case "diet":
        return "bg-green-100 text-green-600";
      case "rest":
        return "bg-purple-100 text-purple-600";
      case "exercise":
        return "bg-orange-100 text-orange-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const todayReminders = reminders?.filter(r => r.frequency === "daily") || [];

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold text-foreground">Today's Reminders</h3>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                data-testid="button-add-reminder"
              >
                <i className="fas fa-plus mr-1"></i>Add
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Health Reminder</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input placeholder="Take medication" {...field} value={field.value || ""} data-testid="input-reminder-title" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-reminder-type">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="medication">Medication</SelectItem>
                            <SelectItem value="hydration">Hydration</SelectItem>
                            <SelectItem value="diet">Diet</SelectItem>
                            <SelectItem value="rest">Rest</SelectItem>
                            <SelectItem value="exercise">Exercise</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="time"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Time</FormLabel>
                        <FormControl>
                          <Input placeholder="9:00 AM" {...field} value={field.value || ""} data-testid="input-reminder-time" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="frequency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Frequency</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-reminder-frequency">
                              <SelectValue placeholder="Select frequency" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="daily">Daily</SelectItem>
                            <SelectItem value="weekly">Weekly</SelectItem>
                            <SelectItem value="as_needed">As Needed</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={createReminderMutation.isPending}
                    data-testid="button-save-reminder"
                  >
                    {createReminderMutation.isPending ? "Adding..." : "Add Reminder"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center text-muted-foreground">Loading reminders...</div>
          ) : todayReminders.length > 0 ? (
            todayReminders.map((reminder) => (
              <div
                key={reminder.id}
                className="flex items-center space-x-3 p-3 bg-muted/50 rounded-lg"
                data-testid={`reminder-${reminder.id}`}
              >
                <div className="flex-shrink-0">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${getTypeColor(reminder.type)}`}>
                    <i className={`${getTypeIcon(reminder.type)} text-xs`}></i>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground" data-testid={`reminder-title-${reminder.id}`}>
                    {reminder.title}
                  </p>
                  <p className="text-xs text-muted-foreground" data-testid={`reminder-time-${reminder.id}`}>
                    {reminder.time}
                  </p>
                </div>
                <button
                  onClick={() => toggleCompletion(reminder)}
                  className={`${
                    reminder.completed
                      ? "text-green-600 hover:text-green-700"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  disabled={updateReminderMutation.isPending}
                  data-testid={`button-toggle-${reminder.id}`}
                >
                  <i className={reminder.completed ? "fas fa-check" : "fas fa-circle"}></i>
                </button>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <i className="fas fa-bell text-4xl text-muted-foreground mb-4"></i>
              <p className="text-foreground font-medium mb-2">No Reminders Set</p>
              <p className="text-sm text-muted-foreground mb-4">
                Add your first health reminder to stay on track
              </p>
              <Button
                onClick={() => setShowAddDialog(true)}
                size="sm"
                data-testid="button-add-first-reminder"
              >
                Add Reminder
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
