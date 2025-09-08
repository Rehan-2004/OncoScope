import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertPatientSchema, insertMriScanSchema, insertHealthReminderSchema, insertChatMessageSchema } from "@shared/schema";
import multer from "multer";
import path from "path";

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /\.(dcm|jpg|jpeg|png)$/i;
    if (allowedTypes.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only DICOM, JPEG, and PNG files are allowed.'));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const patient = await storage.getPatientByUserId(userId);
      
      res.json({
        id: user?.id || userId,
        email: user?.email || req.user.claims.email,
        firstName: user?.firstName || req.user.claims.first_name,
        lastName: user?.lastName || req.user.claims.last_name,
        profileImageUrl: user?.profileImageUrl || req.user.claims.profile_image_url,
        createdAt: user?.createdAt || new Date(),
        updatedAt: user?.updatedAt || new Date(),
        hasPatientProfile: !!patient,
        patient: patient || null,
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Patient profile routes
  app.post('/api/patients', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patientData = insertPatientSchema.parse({
        ...req.body,
        userId,
      });

      const patient = await storage.createPatient(patientData);
      res.json(patient);
    } catch (error) {
      console.error("Error creating patient:", error);
      res.status(400).json({ message: "Invalid patient data" });
    }
  });

  app.get('/api/patients/me', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patient = await storage.getPatientByUserId(userId);
      
      if (!patient) {
        return res.status(404).json({ message: "Patient profile not found" });
      }
      
      res.json(patient);
    } catch (error) {
      console.error("Error fetching patient:", error);
      res.status(500).json({ message: "Failed to fetch patient" });
    }
  });

  // MRI scan routes
  app.post('/api/mri-scans/upload', isAuthenticated, upload.single('mriFile'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patient = await storage.getPatientByUserId(userId);
      
      if (!patient) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Create MRI scan record
      const scanData = insertMriScanSchema.parse({
        patientId: patient.id,
        fileName: req.file.originalname,
        filePath: req.file.path,
        scanDate: new Date(),
        analysisComplete: false,
      });

      const scan = await storage.createMriScan(scanData);

      // Simulate AI analysis after a delay
      setTimeout(async () => {
        try {
          // Mock AI analysis results
          const mockResults = generateMockAIAnalysis();
          await storage.updateMriScan(scan.id, {
            ...mockResults,
            analysisComplete: true,
          });
        } catch (error) {
          console.error("Error updating scan analysis:", error);
        }
      }, 3000); // 3 second delay to simulate processing

      res.json(scan);
    } catch (error) {
      console.error("Error uploading MRI scan:", error);
      res.status(500).json({ message: "Failed to upload MRI scan" });
    }
  });

  app.get('/api/mri-scans', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patient = await storage.getPatientByUserId(userId);
      
      if (!patient) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const scans = await storage.getMriScansByPatientId(patient.id);
      res.json(scans);
    } catch (error) {
      console.error("Error fetching MRI scans:", error);
      res.status(500).json({ message: "Failed to fetch MRI scans" });
    }
  });

  // Health reminders routes
  app.get('/api/health-reminders', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patient = await storage.getPatientByUserId(userId);
      
      if (!patient) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const reminders = await storage.getHealthRemindersByPatientId(patient.id);
      res.json(reminders);
    } catch (error) {
      console.error("Error fetching health reminders:", error);
      res.status(500).json({ message: "Failed to fetch health reminders" });
    }
  });

  app.post('/api/health-reminders', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patient = await storage.getPatientByUserId(userId);
      
      if (!patient) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const reminderData = insertHealthReminderSchema.parse({
        ...req.body,
        patientId: patient.id,
      });

      const reminder = await storage.createHealthReminder(reminderData);
      res.json(reminder);
    } catch (error) {
      console.error("Error creating health reminder:", error);
      res.status(400).json({ message: "Invalid reminder data" });
    }
  });

  app.put('/api/health-reminders/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const reminder = await storage.updateHealthReminder(id, updateData);
      res.json(reminder);
    } catch (error) {
      console.error("Error updating health reminder:", error);
      res.status(500).json({ message: "Failed to update reminder" });
    }
  });

  // Chat routes
  app.get('/api/chat/messages', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patient = await storage.getPatientByUserId(userId);
      
      if (!patient) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const messages = await storage.getChatMessagesByPatientId(patient.id);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching chat messages:", error);
      res.status(500).json({ message: "Failed to fetch chat messages" });
    }
  });

  app.post('/api/chat/messages', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patient = await storage.getPatientByUserId(userId);
      
      if (!patient) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const { message } = req.body;

      // Save patient message
      const patientMessage = await storage.createChatMessage({
        patientId: patient.id,
        message,
        isFromPatient: true,
      });

      // Generate AI response
      const aiResponse = await generateAIResponse(message, patient.id);
      const aiMessage = await storage.createChatMessage({
        patientId: patient.id,
        message: aiResponse,
        isFromPatient: false,
      });

      res.json({ patientMessage, aiMessage });
    } catch (error) {
      console.error("Error creating chat message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Educational resources route
  app.get('/api/educational-resources', async (req, res) => {
    try {
      const resources = await storage.getEducationalResources();
      res.json(resources);
    } catch (error) {
      console.error("Error fetching educational resources:", error);
      res.status(500).json({ message: "Failed to fetch educational resources" });
    }
  });

  // Motivational messages route
  app.get('/api/motivational-message', isAuthenticated, async (req, res) => {
    try {
      const message = await storage.getRandomMotivationalMessage();
      res.json(message);
    } catch (error) {
      console.error("Error fetching motivational message:", error);
      res.status(500).json({ message: "Failed to fetch motivational message" });
    }
  });

  // Dashboard stats route
  app.get('/api/dashboard/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patient = await storage.getPatientByUserId(userId);
      
      if (!patient) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const scans = await storage.getMriScansByPatientId(patient.id);
      const reminders = await storage.getHealthRemindersByPatientId(patient.id);
      const todayReminders = reminders.filter(r => !r.completed);

      // Calculate progress score based on scan improvements
      let progressScore = 75; // base score
      if (scans.length >= 2) {
        const latestScan = scans[0];
        const previousScan = scans[1];
        if (latestScan.tumorSize && previousScan.tumorSize) {
          const improvement = (parseFloat(previousScan.tumorSize) - parseFloat(latestScan.tumorSize)) / parseFloat(previousScan.tumorSize);
          progressScore = Math.min(95, Math.max(50, 75 + (improvement * 100)));
        }
      }

      const stats = {
        totalScans: scans.length,
        progressScore: Math.round(progressScore),
        reminders: todayReminders.length,
        supportScore: 92, // Fixed support score based on engagement
      } as const;

      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Helper functions
function generateMockAIAnalysis() {
  const tumorTypes = ["Glioma", "Meningioma", "Pituitary"];
  const grades = ["Grade I", "Grade II", "Grade III", "Grade IV"];
  
  const tumorType = tumorTypes[Math.floor(Math.random() * tumorTypes.length)];
  const tumorGrade = grades[Math.floor(Math.random() * grades.length)];
  const tumorSize = (Math.random() * 4 + 0.5).toFixed(1); // 0.5 to 4.5 cm
  const confidence = (Math.random() * 15 + 85).toFixed(1); // 85-100%

  return {
    tumorType,
    tumorGrade,
    tumorSize,
    confidence,
  };
}

async function generateAIResponse(message: string, patientId: string): Promise<string> {
  const lowerMessage = message.toLowerCase();
  
  // Get patient's scan history for contextual responses
  const scans = await storage.getMriScansByPatientId(patientId);
  const latestScan = scans[0];

  // Contextual responses based on message content and patient data
  if (lowerMessage.includes('diagnosis') || lowerMessage.includes('explain')) {
    if (latestScan?.tumorType && latestScan?.tumorGrade) {
      return `Based on your latest scan, you have been diagnosed with a ${latestScan.tumorGrade} ${latestScan.tumorType}. This means the tumor is ${getGradeExplanation(latestScan.tumorGrade)}. Your medical team has chosen the best treatment approach for your specific case. Would you like me to explain more about your treatment options?`;
    }
    return "I'd be happy to explain your diagnosis. Your medical team will provide detailed information about your specific condition. Each patient's case is unique, and your treatment plan is tailored specifically for you. What specific aspect would you like to understand better?";
  }

  if (lowerMessage.includes('anxious') || lowerMessage.includes('worried') || lowerMessage.includes('scared')) {
    return "It's completely natural to feel anxious about your health journey. Many patients experience these feelings, and you're not alone. Your medical team is here to support you every step of the way. Have you tried any relaxation techniques? I can suggest some breathing exercises that many patients find helpful.";
  }

  if (lowerMessage.includes('scan') || lowerMessage.includes('mri')) {
    if (scans.length > 1) {
      return `Looking at your scan history, you've made progress in your treatment journey. Your medical team monitors these scans carefully to track your response to treatment. The scan process itself is completely painless - you'll lie still while the machine takes detailed pictures. Is there anything specific about the scan process you'd like to know?`;
    }
    return "MRI scans are an important tool that help your medical team see detailed images of your brain. The process is completely painless and safe. You'll lie on a table that slides into the scanner, and it will take pictures from different angles. The machine can be a bit loud, but you'll be given ear protection. What would you like to know about your upcoming scan?";
  }

  if (lowerMessage.includes('side effect') || lowerMessage.includes('symptom')) {
    return "Side effects can vary from person to person and depend on your specific treatment. Common ones might include fatigue, nausea, or headaches. It's important to communicate any symptoms you're experiencing with your medical team - they can often help manage these effectively. Are you experiencing any specific symptoms you'd like to discuss?";
  }

  if (lowerMessage.includes('diet') || lowerMessage.includes('food') || lowerMessage.includes('nutrition')) {
    return "Good nutrition is an important part of your treatment and recovery. Focus on eating a balanced diet with plenty of fruits, vegetables, lean proteins, and whole grains. Stay hydrated and try to eat smaller, more frequent meals if you're experiencing nausea. Your medical team may also recommend specific dietary guidelines. Would you like some specific meal suggestions?";
  }

  if (lowerMessage.includes('exercise') || lowerMessage.includes('activity')) {
    return "Staying active during treatment can help with energy levels and overall well-being, but it's important to follow your medical team's guidance. Light activities like walking, gentle stretching, or yoga are often beneficial. Always check with your doctor before starting any new exercise routine. How are you feeling energy-wise today?";
  }

  if (lowerMessage.includes('progress') || lowerMessage.includes('better') || lowerMessage.includes('improving')) {
    if (scans.length >= 2) {
      return "Your scan history shows that your medical team is carefully monitoring your progress. Each scan provides valuable information about how you're responding to treatment. Progress in medical treatment often happens gradually, and your team will discuss any changes they observe. Stay positive and continue following your treatment plan!";
    }
    return "Progress in treatment can take time, and everyone's journey is different. Your medical team will monitor your response carefully and adjust your treatment as needed. The most important thing is to follow your treatment plan and communicate openly with your healthcare providers. How are you feeling overall?";
  }

  // Default supportive response
  return "I'm here to support you through your health journey. Every question and concern you have is important. Your medical team is dedicated to providing you with the best care possible. Remember that you're stronger than you know, and many people are here to support you. Is there anything specific I can help you with today?";
}

function getGradeExplanation(grade: string): string {
  switch (grade) {
    case "Grade I":
      return "slow-growing and generally considered less aggressive";
    case "Grade II":
      return "slow-growing but may spread to nearby tissue";
    case "Grade III":
      return "faster-growing and more likely to spread";
    case "Grade IV":
      return "the fastest-growing type that requires immediate attention";
    default:
      return "being carefully monitored by your medical team";
  }
}
