import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { HealthReminder } from "@shared/schema";

// Form schema without patientId (server adds it)
const reminderFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  type: z.string().min(1, "Type is required"),
  time: z.string().optional(),
  frequency: z.string().optional(),
});

type ReminderFormData = z.infer<typeof reminderFormSchema>;

export default function HealthReminders() {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: reminders, isLoading } = useQuery<HealthReminder[]>({
    queryKey: ["/api/health-reminders"],
    retry: false,
  });

  const form = useForm<ReminderFormData>({
    resolver: zodResolver(reminderFormSchema),
    defaultValues: {
      title: "",
      type: "medication",
      time: "",
      frequency: "daily",
    },
  });

  const createReminderMutation = useMutation({
    mutationFn: async (data: ReminderFormData) => {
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

  const onSubmit = (data: ReminderFormData) => {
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
        return "bg-purple-500/10 text-purple-600";
      case "exercise":
        return "bg-orange-500/10 text-orange-600";
      default:
        return "bg-gray-500/10 text-gray-600";
    }
  };

  const getTypeGradient = (type: string) => {
    switch (type) {
      case "medication":
        return "from-blue-500 to-blue-600";
      case "hydration":
        return "from-cyan-400 to-cyan-600";
      case "diet":
        return "from-green-400 to-green-600";
      case "rest":
        return "from-purple-400 to-purple-600";
      case "exercise":
        return "from-orange-400 to-orange-600";
      default:
        return "from-gray-400 to-gray-600";
    }
  };

  const todayReminders = reminders?.filter(r => r.frequency === "daily") || [];

  return (
    <Card className="border-0 shadow-lg overflow-hidden">
      <div className="h-1 gradient-primary"></div>
      <CardContent className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-500/10 rounded-xl">
              <i className="fas fa-bell text-purple-600 text-lg"></i>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">Today's Reminders</h3>
              <p className="text-xs text-muted-foreground">{todayReminders.length} active</p>
            </div>
          </div>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="border-2 hover:border-primary hover:bg-primary/5"
                data-testid="button-add-reminder"
              >
                <i className="fas fa-plus mr-1.5"></i>Add
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <i className="fas fa-bell text-primary"></i>
                  Add Health Reminder
                </DialogTitle>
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
                          <Input placeholder="Take medication" className="border-2" {...field} value={field.value || ""} data-testid="input-reminder-title" />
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
                            <SelectTrigger className="border-2" data-testid="select-reminder-type">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="medication"><i className="fas fa-pills mr-2 text-primary"></i>Medication</SelectItem>
                            <SelectItem value="hydration"><i className="fas fa-tint mr-2 text-cyan-500"></i>Hydration</SelectItem>
                            <SelectItem value="diet"><i className="fas fa-apple-alt mr-2 text-green-500"></i>Diet</SelectItem>
                            <SelectItem value="rest"><i className="fas fa-bed mr-2 text-purple-500"></i>Rest</SelectItem>
                            <SelectItem value="exercise"><i className="fas fa-dumbbell mr-2 text-orange-500"></i>Exercise</SelectItem>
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
                          <Input placeholder="9:00 AM" className="border-2" {...field} value={field.value || ""} data-testid="input-reminder-time" />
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
                            <SelectTrigger className="border-2" data-testid="select-reminder-frequency">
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
                    className="w-full gradient-primary shadow-md hover:shadow-lg transition-all"
                    disabled={createReminderMutation.isPending}
                    data-testid="button-save-reminder"
                  >
                    {createReminderMutation.isPending ? (
                      <>
                        <i className="fas fa-spinner fa-spin mr-2"></i>
                        Adding...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-plus mr-2"></i>
                        Add Reminder
                      </>
                    )}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-3">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          ) : todayReminders.length > 0 ? (
            todayReminders.map((reminder, index) => (
              <div
                key={reminder.id}
                className={`group flex items-center gap-3 p-4 rounded-xl border border-border hover:border-primary/30 hover:shadow-md transition-all duration-300 ${
                  reminder.completed ? 'bg-muted/30' : 'bg-card'
                }`}
                style={{ animationDelay: `${index * 100}ms` }}
                data-testid={`reminder-${reminder.id}`}
              >
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getTypeGradient(reminder.type)} flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform`}>
                  <i className={`${getTypeIcon(reminder.type)} text-white text-sm`}></i>
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${reminder.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`} data-testid={`reminder-title-${reminder.id}`}>
                    {reminder.title}
                  </p>
                  <p className="text-xs text-muted-foreground" data-testid={`reminder-time-${reminder.id}`}>
                    <i className="fas fa-clock mr-1"></i>
                    {reminder.time || 'No time set'}
                  </p>
                </div>
                <button
                  onClick={() => toggleCompletion(reminder)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                    reminder.completed
                      ? "bg-green-500 text-white shadow-md"
                      : "border-2 border-muted-foreground/30 text-muted-foreground hover:border-green-500 hover:text-green-500"
                  }`}
                  disabled={updateReminderMutation.isPending}
                  data-testid={`button-toggle-${reminder.id}`}
                >
                  <i className={`fas ${reminder.completed ? 'fa-check' : 'fa-circle'} text-xs`}></i>
                </button>
              </div>
            ))
          ) : (
            <div className="text-center py-10 bg-muted/30 rounded-xl border-2 border-dashed border-muted-foreground/20">
              <div className="w-14 h-14 bg-purple-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-bell text-purple-500 text-xl"></i>
              </div>
              <p className="text-foreground font-semibold mb-1">No Reminders Set</p>
              <p className="text-sm text-muted-foreground mb-4 max-w-[200px] mx-auto">
                Add health reminders to stay on track with your care plan
              </p>
              <Button
                onClick={() => setShowAddDialog(true)}
                size="sm"
                className="gradient-primary shadow-md"
                data-testid="button-add-first-reminder"
              >
                <i className="fas fa-plus mr-1.5"></i>
                Add Your First Reminder
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
