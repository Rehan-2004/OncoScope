import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { insertUserSchema, loginSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { InsertUser, LoginData } from "@shared/schema";

export default function Auth() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const loginForm = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const registerForm = useForm<InsertUser>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      firstName: "",
      lastName: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginData) => {
      const response = await apiRequest("POST", "/api/login", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Welcome back!",
        description: "You have been successfully logged in.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
    onError: (error: any) => {
      toast({
        title: "Login failed",
        description: error.message || "Invalid username or password.",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: InsertUser) => {
      const response = await apiRequest("POST", "/api/register", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Account created!",
        description: "Your account has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
    onError: (error: any) => {
      toast({
        title: "Registration failed",
        description: error.message || "Failed to create account. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onLogin = async (data: LoginData) => {
    setIsSubmitting(true);
    try {
      await loginMutation.mutateAsync(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  const onRegister = async (data: InsertUser) => {
    setIsSubmitting(true);
    try {
      await registerMutation.mutateAsync(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50/50 to-teal-50/30"></div>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-accent/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="relative max-w-md w-full space-y-8 p-4 fade-in-up">
        {/* Logo & Branding */}
        <div className="text-center">
          <div className="mx-auto h-20 w-20 gradient-primary rounded-2xl flex items-center justify-center shadow-2xl pulse-glow">
            <i className="fas fa-brain text-white text-3xl"></i>
          </div>
          <h1 className="mt-6 text-4xl font-bold gradient-text tracking-tight">OncoScope</h1>
          <p className="mt-2 text-muted-foreground">
            AI-Powered Brain Tumor Detection & Patient Support
          </p>
        </div>

        {/* Auth Card */}
        <Card className="glass-card shadow-2xl border-0 overflow-hidden">
          <div className="h-1.5 gradient-primary"></div>
          <CardContent className="p-8">
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6 p-1 bg-muted/50 rounded-xl">
                <TabsTrigger 
                  value="login" 
                  data-testid="tab-login"
                  className="rounded-lg data-[state=active]:gradient-primary data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
                >
                  <i className="fas fa-sign-in-alt mr-2"></i>
                  Sign In
                </TabsTrigger>
                <TabsTrigger 
                  value="register" 
                  data-testid="tab-register"
                  className="rounded-lg data-[state=active]:gradient-primary data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
                >
                  <i className="fas fa-user-plus mr-2"></i>
                  Create Account
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="login" className="space-y-6 fade-in">
                <div className="text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <i className="fas fa-unlock-alt text-primary text-lg"></i>
                  </div>
                  <h2 className="text-xl font-bold text-foreground">
                    Welcome Back
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Sign in to access your health dashboard
                  </p>
                </div>

                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-5">
                    <FormField
                      control={loginForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground font-medium">Username</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                <i className="fas fa-user"></i>
                              </span>
                              <Input
                                placeholder="Enter your username"
                                className="pl-10 h-12 bg-muted/30 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all"
                                {...field}
                                data-testid="input-login-username"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={loginForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground font-medium">Password</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                <i className="fas fa-lock"></i>
                              </span>
                              <Input
                                type="password"
                                placeholder="Enter your password"
                                className="pl-10 h-12 bg-muted/30 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all"
                                {...field}
                                data-testid="input-login-password"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      className="w-full h-12 gradient-primary shadow-lg hover:shadow-xl transition-all text-base font-semibold"
                      disabled={isSubmitting}
                      data-testid="button-login"
                    >
                      {isSubmitting ? (
                        <>
                          <i className="fas fa-spinner fa-spin mr-2"></i>
                          Signing in...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-arrow-right mr-2"></i>
                          Sign In
                        </>
                      )}
                    </Button>
                  </form>
                </Form>

                {/* Security Badge */}
                <div className="flex items-center justify-center gap-4 pt-4 border-t border-border">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <i className="fas fa-shield-alt text-green-500"></i>
                    <span>HIPAA Compliant</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <i className="fas fa-lock text-blue-500"></i>
                    <span>256-bit Encryption</span>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="register" className="space-y-6 fade-in">
                <div className="text-center">
                  <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <i className="fas fa-heart text-secondary text-lg"></i>
                  </div>
                  <h2 className="text-xl font-bold text-foreground">
                    Create Account
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Join us today and start your health journey
                  </p>
                </div>

                <Form {...registerForm}>
                  <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField
                        control={registerForm.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-foreground font-medium">First Name</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="John"
                                className="h-11 bg-muted/30 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all"
                                {...field}
                                data-testid="input-register-firstname"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={registerForm.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-foreground font-medium">Last Name</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Doe"
                                className="h-11 bg-muted/30 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all"
                                {...field}
                                data-testid="input-register-lastname"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={registerForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground font-medium">Username</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                <i className="fas fa-at"></i>
                              </span>
                              <Input
                                placeholder="Choose a username"
                                className="pl-10 h-11 bg-muted/30 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all"
                                {...field}
                                data-testid="input-register-username"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={registerForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground font-medium">Email</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                <i className="fas fa-envelope"></i>
                              </span>
                              <Input
                                type="email"
                                placeholder="your@email.com"
                                className="pl-10 h-11 bg-muted/30 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all"
                                {...field}
                                data-testid="input-register-email"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={registerForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground font-medium">Password</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                <i className="fas fa-key"></i>
                              </span>
                              <Input
                                type="password"
                                placeholder="Choose a strong password"
                                className="pl-10 h-11 bg-muted/30 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all"
                                {...field}
                                data-testid="input-register-password"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      className="w-full h-12 gradient-primary shadow-lg hover:shadow-xl transition-all text-base font-semibold"
                      disabled={isSubmitting}
                      data-testid="button-register"
                    >
                      {isSubmitting ? (
                        <>
                          <i className="fas fa-spinner fa-spin mr-2"></i>
                          Creating Account...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-rocket mr-2"></i>
                          Create Account
                        </>
                      )}
                    </Button>
                  </form>
                </Form>

                {/* Benefits */}
                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-border">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>AI Analysis</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>24/7 Support</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>Progress Tracking</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>Smart Reminders</span>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground">
          By continuing, you agree to our{" "}
          <a href="#" className="text-primary hover:underline">Terms of Service</a>
          {" "}and{" "}
          <a href="#" className="text-primary hover:underline">Privacy Policy</a>
        </p>
      </div>
    </div>
  );
}