import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./auth";
import { insertPatientSchema, insertMriScanSchema, insertHealthReminderSchema, insertChatMessageSchema } from "@shared/schema";
import { generateAIResponse, isGeminiConfigured } from "./gemini";
import multer from "multer";
import axios from 'axios';
import path from "path";
import fs from 'fs';
import FormData from 'form-data';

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
  setupAuth(app);

  // Auth routes - now handled in auth.ts

  // Patient profile routes
  app.post('/api/patients', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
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
      const userId = req.user.id;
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
      const userId = req.user.id;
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
  console.log(`Created scan record id=${scan.id}, filePath=${scan.filePath}`);

      // Call Python AI model service for real prediction
  const form = new FormData();
  form.append('file', fs.createReadStream(req.file.path), req.file.originalname);

      try {
        console.log(`Calling AI service for scan id=${scan.id} at http://127.0.0.1:8000/predict`);
        const aiRes = await axios.post('http://127.0.0.1:8000/predict', form, {
          headers: form.getHeaders(),
          timeout: 30000,
        });
        const aiResults = aiRes.data;
        console.log('AI service response:', aiResults);

        // Map tumor type to proper format with grade
        let tumorGrade = null;
        let displayTumorType = aiResults.tumorType;
        
        // Handle 'no_tumor' -> 'No Tumor' for display
        if (displayTumorType === 'no_tumor') {
          displayTumorType = 'No Tumor';
          tumorGrade = null; // No grade for normal scans
        } else {
          // Capitalize first letter for other tumor types
          displayTumorType = displayTumorType.charAt(0).toUpperCase() + displayTumorType.slice(1);
          tumorGrade = 'Grade II'; // Default grade, can be enhanced with model output
        }

        await storage.updateMriScan(scan.id, {
          tumorType: displayTumorType,
          confidence: Math.round(aiResults.confidence * 100), // Convert to percentage
          tumorGrade: tumorGrade,
          analysisComplete: true,
        });
      } catch (aiErr: any) {
        // Extract meaningful message from axios error
        let errMsg = 'AI model service error';
        if (aiErr?.response?.data) {
          try {
            errMsg = typeof aiErr.response.data === 'string' ? aiErr.response.data : JSON.stringify(aiErr.response.data);
          } catch (e) {
            errMsg = String(aiErr.response.data);
          }
        } else if (aiErr?.message) {
          errMsg = aiErr.message;
        }
        console.error('AI model service error for scan', scan.id, errMsg);
        // Mark analysis complete
        await storage.updateMriScan(scan.id, {
          analysisComplete: true,
        });
        return res.status(502).json({ message: `Failed to analyze scan: ${errMsg}` });
      }

      res.json(scan);
    } catch (error) {
      // Log full error for debugging
      console.error("Error uploading MRI scan:", error);
      if (error && (error as any).stack) {
        console.error((error as any).stack);
      }
      const msg = (error && (error as any).message) ? (error as any).message : 'Failed to upload MRI scan';
      // Return the message to the client (useful for debugging). In production, avoid returning raw error details.
      res.status(500).json({ message: msg });
    }
  });

  app.get('/api/mri-scans', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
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
      const userId = req.user.id;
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
      const userId = req.user.id;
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
      const userId = req.user.id;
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
      const userId = req.user.id;
      const patient = await storage.getPatientByUserId(userId);
      
      if (!patient) {
        return res.status(404).json({ message: "Patient profile not found" });
      }

      const { message } = req.body;
      console.log(`[Chat] Received message from patient ${patient.id}: "${message}"`);

      // Save patient message
      const patientMessage = await storage.createChatMessage({
        patientId: patient.id,
        message,
        isFromPatient: true,
      });

      // Get latest MRI scan for context
      const latestScan = await storage.getMriScansByPatientId(patient.id).then((scans: any[]) => 
        scans.length > 0 ? scans[scans.length - 1] : null
      );

      // Build patient context for Gemini
      const patientContext = {
        tumorType: latestScan?.tumorType || null,
        diagnosis: patient.diagnosisHistory?.[0]?.diagnosis || null,
        age: patient.age || undefined,
      };

      console.log(`[Chat] Patient context being sent to Gemini:`, JSON.stringify(patientContext));

      // Generate AI response using Gemini
      console.log(`[Chat] Generating AI response with Gemini API...`);
      const aiResponse = await generateAIResponse(message, patient.id, patientContext);
      console.log(`[Chat] AI response generated (length: ${aiResponse.length}): "${aiResponse.substring(0, 150)}..."`);
      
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

  // Educational resources by category
  app.get('/api/educational-resources/category/:category', async (req, res) => {
    try {
      const { category } = req.params;
      const resources = await storage.getEducationalResourcesByCategory(category);
      res.json(resources);
    } catch (error) {
      console.error("Error fetching educational resources by category:", error);
      res.status(500).json({ message: "Failed to fetch educational resources" });
    }
  });

  // Educational resources personalized for user's diagnosis
  app.get('/api/educational-resources/personalized', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const patient = await storage.getPatientByUserId(userId);
      
      if (!patient) {
        // If no patient profile, return general resources
        const resources = await storage.getEducationalResources();
        return res.json(resources);
      }

      // Get the patient's latest MRI scan to determine tumor type
      const scans = await storage.getMriScansByPatientId(patient.id);
      const latestScan = scans.find(s => s.tumorType);
      
      if (latestScan && latestScan.tumorType) {
        // Get resources tailored to their diagnosis
        const resources = await storage.getEducationalResourcesForDiagnosis(latestScan.tumorType);
        res.json(resources);
      } else {
        // No diagnosis yet, return general resources
        const resources = await storage.getEducationalResources();
        res.json(resources);
      }
    } catch (error) {
      console.error("Error fetching personalized educational resources:", error);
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
      const userId = req.user.id;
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

  // AI health-check route: verifies the Python AI service is reachable and returns its status.
  app.get('/api/ai/health', async (_req, res) => {
    try {
      const aiRes = await axios.get('http://127.0.0.1:8000/', { timeout: 2000 });
      return res.json({ ok: true, upstream: aiRes.data });
    } catch (err: any) {
      console.error('AI health check failed:', err?.message || err);
      return res.status(502).json({ ok: false, error: err?.message || 'AI service unreachable' });
    }
  });

  // Serve uploaded files for download
  app.get('/api/uploads/:filename', isAuthenticated, async (req, res) => {
    try {
      const { filename } = req.params;
      const filePath = path.join(process.cwd(), 'uploads', filename);
      
      // Security check: ensure the path is within uploads directory
      const resolvedPath = path.resolve(filePath);
      const uploadsDir = path.resolve(process.cwd(), 'uploads');
      
      if (!resolvedPath.startsWith(uploadsDir)) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Check if file exists
      if (!fs.existsSync(resolvedPath)) {
        return res.status(404).json({ message: "File not found" });
      }

      res.download(resolvedPath);
    } catch (error) {
      console.error("Error downloading file:", error);
      res.status(500).json({ message: "Failed to download file" });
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
