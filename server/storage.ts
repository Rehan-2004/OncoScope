import {
  users,
  patients,
  mriScans,
  healthReminders,
  chatMessages,
  educationalResources,
  motivationalMessages,
  type User,
  type UpsertUser,
  type Patient,
  type InsertPatient,
  type MriScan,
  type InsertMriScan,
  type HealthReminder,
  type InsertHealthReminder,
  type ChatMessage,
  type InsertChatMessage,
  type EducationalResource,
  type MotivationalMessage,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  
  // Patient operations
  getPatientByUserId(userId: string): Promise<Patient | undefined>;
  createPatient(patient: InsertPatient): Promise<Patient>;
  updatePatient(id: string, patient: Partial<InsertPatient>): Promise<Patient>;
  
  // MRI scan operations
  getMriScansByPatientId(patientId: string): Promise<MriScan[]>;
  createMriScan(scan: InsertMriScan): Promise<MriScan>;
  updateMriScan(id: string, scan: Partial<InsertMriScan>): Promise<MriScan>;
  getMriScan(id: string): Promise<MriScan | undefined>;
  
  // Health reminder operations
  getHealthRemindersByPatientId(patientId: string): Promise<HealthReminder[]>;
  createHealthReminder(reminder: InsertHealthReminder): Promise<HealthReminder>;
  updateHealthReminder(id: string, reminder: Partial<InsertHealthReminder>): Promise<HealthReminder>;
  deleteHealthReminder(id: string): Promise<void>;
  
  // Chat message operations
  getChatMessagesByPatientId(patientId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  
  // Educational resources
  getEducationalResources(): Promise<EducationalResource[]>;
  
  // Motivational messages
  getRandomMotivationalMessage(): Promise<MotivationalMessage | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private patients: Map<string, Patient> = new Map();
  private mriScans: Map<string, MriScan> = new Map();
  private healthReminders: Map<string, HealthReminder> = new Map();
  private chatMessages: Map<string, ChatMessage> = new Map();
  private educationalResources: Map<string, EducationalResource> = new Map();
  private motivationalMessages: Map<string, MotivationalMessage> = new Map();

  constructor() {
    this.seedEducationalResources();
    this.seedMotivationalMessages();
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.username === username);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.email === email);
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const newUser: User = {
      id: userData.id || randomUUID(),
      username: userData.username,
      email: userData.email,
      password: userData.password,
      firstName: userData.firstName || null,
      lastName: userData.lastName || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(newUser.id, newUser);
    return newUser;
  }

  // Patient operations
  async getPatientByUserId(userId: string): Promise<Patient | undefined> {
    return Array.from(this.patients.values()).find(p => p.userId === userId);
  }

  async createPatient(patientData: InsertPatient): Promise<Patient> {
    const patient: Patient = {
      id: randomUUID(),
      userId: patientData.userId,
      age: patientData.age || null,
      gender: patientData.gender || null,
      height: patientData.height || null,
      weight: patientData.weight || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.patients.set(patient.id, patient);
    return patient;
  }

  async updatePatient(id: string, patientData: Partial<InsertPatient>): Promise<Patient> {
    const existing = this.patients.get(id);
    if (!existing) throw new Error("Patient not found");
    
    const updated: Patient = {
      ...existing,
      ...patientData,
      updatedAt: new Date(),
    };
    this.patients.set(id, updated);
    return updated;
  }

  // MRI scan operations
  async getMriScansByPatientId(patientId: string): Promise<MriScan[]> {
    return Array.from(this.mriScans.values())
      .filter(scan => scan.patientId === patientId)
      .sort((a, b) => {
        const dateA = a.scanDate ? new Date(a.scanDate).getTime() : 0;
        const dateB = b.scanDate ? new Date(b.scanDate).getTime() : 0;
        return dateB - dateA;
      });
  }

  async createMriScan(scanData: InsertMriScan): Promise<MriScan> {
    const scan: MriScan = {
      id: randomUUID(),
      patientId: scanData.patientId,
      fileName: scanData.fileName,
      filePath: scanData.filePath,
      scanDate: scanData.scanDate || null,
      tumorType: scanData.tumorType || null,
      tumorGrade: scanData.tumorGrade || null,
      tumorSize: scanData.tumorSize || null,
      confidence: scanData.confidence || null,
      analysisComplete: scanData.analysisComplete || null,
      createdAt: new Date(),
    };
    this.mriScans.set(scan.id, scan);
    return scan;
  }

  async updateMriScan(id: string, scanData: Partial<InsertMriScan>): Promise<MriScan> {
    const existing = this.mriScans.get(id);
    if (!existing) throw new Error("MRI scan not found");
    
    const updated: MriScan = {
      ...existing,
      ...scanData,
    };
    this.mriScans.set(id, updated);
    return updated;
  }

  async getMriScan(id: string): Promise<MriScan | undefined> {
    return this.mriScans.get(id);
  }

  // Health reminder operations
  async getHealthRemindersByPatientId(patientId: string): Promise<HealthReminder[]> {
    return Array.from(this.healthReminders.values())
      .filter(reminder => reminder.patientId === patientId)
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateA - dateB;
      });
  }

  async createHealthReminder(reminderData: InsertHealthReminder): Promise<HealthReminder> {
    const reminder: HealthReminder = {
      id: randomUUID(),
      patientId: reminderData.patientId,
      title: reminderData.title,
      type: reminderData.type,
      time: reminderData.time || null,
      frequency: reminderData.frequency || null,
      completed: reminderData.completed || null,
      completedAt: reminderData.completedAt || null,
      createdAt: new Date(),
    };
    this.healthReminders.set(reminder.id, reminder);
    return reminder;
  }

  async updateHealthReminder(id: string, reminderData: Partial<InsertHealthReminder>): Promise<HealthReminder> {
    const existing = this.healthReminders.get(id);
    if (!existing) throw new Error("Health reminder not found");
    
    const updated: HealthReminder = {
      ...existing,
      ...reminderData,
    };
    this.healthReminders.set(id, updated);
    return updated;
  }

  async deleteHealthReminder(id: string): Promise<void> {
    this.healthReminders.delete(id);
  }

  // Chat message operations
  async getChatMessagesByPatientId(patientId: string): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(message => message.patientId === patientId)
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateA - dateB;
      });
  }

  async createChatMessage(messageData: InsertChatMessage): Promise<ChatMessage> {
    const message: ChatMessage = {
      id: randomUUID(),
      patientId: messageData.patientId,
      message: messageData.message,
      isFromPatient: messageData.isFromPatient,
      contextData: messageData.contextData || null,
      createdAt: new Date(),
    };
    this.chatMessages.set(message.id, message);
    return message;
  }

  // Educational resources
  async getEducationalResources(): Promise<EducationalResource[]> {
    return Array.from(this.educationalResources.values());
  }

  // Motivational messages
  async getRandomMotivationalMessage(): Promise<MotivationalMessage | undefined> {
    const messages = Array.from(this.motivationalMessages.values());
    if (messages.length === 0) return undefined;
    return messages[Math.floor(Math.random() * messages.length)];
  }

  private seedEducationalResources() {
    const resources: EducationalResource[] = [
      {
        id: randomUUID(),
        title: "Understanding Gliomas",
        description: "Learn about your diagnosis in simple terms",
        content: "Gliomas are a type of brain tumor that develops from glial cells...",
        category: "understanding",
        readingTime: 5,
        iconClass: "fas fa-book-medical",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Nutrition During Treatment",
        description: "Foods that support your recovery",
        content: "Proper nutrition plays a crucial role in your treatment and recovery...",
        category: "nutrition",
        readingTime: 8,
        iconClass: "fas fa-utensils",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Myths vs Facts",
        description: "Separating truth from misconceptions",
        content: "Let's address common misconceptions about brain tumors...",
        category: "myths",
        readingTime: 6,
        iconClass: "fas fa-times-circle",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Safe Exercise Guide",
        description: "Staying active during treatment",
        content: "Exercise can be beneficial during treatment when done safely...",
        category: "exercise",
        readingTime: 10,
        iconClass: "fas fa-dumbbell",
        createdAt: new Date(),
      },
    ];

    resources.forEach(resource => {
      this.educationalResources.set(resource.id, resource);
    });
  }

  private seedMotivationalMessages() {
    const messages: MotivationalMessage[] = [
      {
        id: randomUUID(),
        message: "Your strength and courage inspire everyone around you. Each day brings you closer to healing.",
        category: "encouragement",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        message: "Every small step forward is a victory worth celebrating. You're making incredible progress.",
        category: "progress",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        message: "You are stronger than you know, braver than you feel, and more loved than you can imagine.",
        category: "strength",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        message: "Healing is not just about the body - it's about the spirit. Your positivity is a powerful medicine.",
        category: "encouragement",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        message: "Each treatment session is an investment in your future. You're building a healthier tomorrow.",
        category: "progress",
        createdAt: new Date(),
      },
    ];

    messages.forEach(message => {
      this.motivationalMessages.set(message.id, message);
    });
  }
}

export const storage = new MemStorage();
