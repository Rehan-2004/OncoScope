import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Landing() {
  const [isSignUp, setIsSignUp] = useState(false);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/10 p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-primary rounded-full flex items-center justify-center">
            <i className="fas fa-brain text-white text-2xl"></i>
          </div>
          <h1 className="mt-6 text-3xl font-bold text-foreground">Oncoscope</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            AI-Powered Brain Tumor Detection & Patient Support
          </p>
        </div>

        <Card className="shadow-lg">
          <CardContent className="p-6 space-y-6">
            {!isSignUp ? (
              <>
                <div>
                  <h2 className="text-xl font-semibold text-center text-foreground">
                    Welcome Back
                  </h2>
                  <p className="text-sm text-muted-foreground text-center mt-1">
                    Sign in to access your health dashboard
                  </p>
                </div>

                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground text-center">
                    Click below to sign in with your Replit account
                  </p>
                  
                  <Button 
                    className="w-full" 
                    onClick={() => window.location.href = "/api/login"}
                    data-testid="button-signin"
                  >
                    Sign In with Replit
                  </Button>
                </div>

                <div className="text-center">
                  <button
                    onClick={() => setIsSignUp(true)}
                    className="text-primary hover:text-primary/80 text-sm font-medium"
                    data-testid="link-signup"
                  >
                    New patient? Learn more
                  </button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h2 className="text-xl font-semibold text-center text-foreground">
                    Welcome to Oncoscope
                  </h2>
                  <p className="text-sm text-muted-foreground text-center mt-1">
                    Your AI-powered health companion
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="text-sm text-muted-foreground space-y-2">
                    <p>Oncoscope provides:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>AI-powered MRI scan analysis</li>
                      <li>Personalized treatment progress tracking</li>
                      <li>24/7 health assistant chatbot</li>
                      <li>Medication and wellness reminders</li>
                      <li>Educational resources and support</li>
                    </ul>
                  </div>
                  
                  <Button 
                    className="w-full" 
                    onClick={() => window.location.href = "/api/login"}
                    data-testid="button-get-started"
                  >
                    Get Started
                  </Button>
                </div>

                <div className="text-center">
                  <button
                    onClick={() => setIsSignUp(false)}
                    className="text-primary hover:text-primary/80 text-sm font-medium"
                    data-testid="link-signin"
                  >
                    Already have an account? Sign in
                  </button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
