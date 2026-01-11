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
import { db, testConnection } from "./db";
import { eq, desc, asc, sql } from "drizzle-orm";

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
  getEducationalResourcesByCategory(category: string): Promise<EducationalResource[]>;
  getEducationalResourcesForDiagnosis(tumorType: string): Promise<EducationalResource[]>;
  
  // Motivational messages
  getRandomMotivationalMessage(): Promise<MotivationalMessage | undefined>;
  
  // Initialize database
  initialize(): Promise<void>;
}

// PostgreSQL Database Storage Implementation
export class DatabaseStorage implements IStorage {
  
  async initialize(): Promise<void> {
    const connected = await testConnection();
    if (connected) {
      await this.seedEducationalResources();
      await this.seedMotivationalMessages();
    }
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db.insert(users).values({
      id: userData.id || randomUUID(),
      username: userData.username,
      email: userData.email,
      password: userData.password,
      firstName: userData.firstName || null,
      lastName: userData.lastName || null,
    }).returning();
    return user;
  }

  // Patient operations
  async getPatientByUserId(userId: string): Promise<Patient | undefined> {
    const [patient] = await db.select().from(patients).where(eq(patients.userId, userId));
    return patient;
  }

  async createPatient(patientData: InsertPatient): Promise<Patient> {
    const [patient] = await db.insert(patients).values({
      id: randomUUID(),
      userId: patientData.userId,
      age: patientData.age || null,
      gender: patientData.gender || null,
      height: patientData.height || null,
      weight: patientData.weight || null,
    }).returning();
    return patient;
  }

  async updatePatient(id: string, patientData: Partial<InsertPatient>): Promise<Patient> {
    const [patient] = await db.update(patients)
      .set({ ...patientData, updatedAt: new Date() })
      .where(eq(patients.id, id))
      .returning();
    if (!patient) throw new Error("Patient not found");
    return patient;
  }

  // MRI scan operations
  async getMriScansByPatientId(patientId: string): Promise<MriScan[]> {
    return db.select().from(mriScans)
      .where(eq(mriScans.patientId, patientId))
      .orderBy(desc(mriScans.scanDate));
  }

  async createMriScan(scanData: InsertMriScan): Promise<MriScan> {
    const [scan] = await db.insert(mriScans).values({
      id: randomUUID(),
      patientId: scanData.patientId,
      fileName: scanData.fileName,
      filePath: scanData.filePath,
      scanDate: scanData.scanDate || new Date(),
      tumorType: scanData.tumorType || null,
      tumorGrade: scanData.tumorGrade || null,
      tumorSize: scanData.tumorSize || null,
      confidence: scanData.confidence || null,
      analysisComplete: scanData.analysisComplete || false,
    }).returning();
    return scan;
  }

  async updateMriScan(id: string, scanData: Partial<InsertMriScan>): Promise<MriScan> {
    const [scan] = await db.update(mriScans)
      .set(scanData)
      .where(eq(mriScans.id, id))
      .returning();
    if (!scan) throw new Error("MRI scan not found");
    return scan;
  }

  async getMriScan(id: string): Promise<MriScan | undefined> {
    const [scan] = await db.select().from(mriScans).where(eq(mriScans.id, id));
    return scan;
  }

  // Health reminder operations
  async getHealthRemindersByPatientId(patientId: string): Promise<HealthReminder[]> {
    return db.select().from(healthReminders)
      .where(eq(healthReminders.patientId, patientId))
      .orderBy(asc(healthReminders.createdAt));
  }

  async createHealthReminder(reminderData: InsertHealthReminder): Promise<HealthReminder> {
    const [reminder] = await db.insert(healthReminders).values({
      id: randomUUID(),
      patientId: reminderData.patientId,
      title: reminderData.title,
      type: reminderData.type,
      time: reminderData.time || null,
      frequency: reminderData.frequency || null,
      completed: reminderData.completed || false,
      completedAt: reminderData.completedAt || null,
    }).returning();
    return reminder;
  }

  async updateHealthReminder(id: string, reminderData: Partial<InsertHealthReminder>): Promise<HealthReminder> {
    const [reminder] = await db.update(healthReminders)
      .set(reminderData)
      .where(eq(healthReminders.id, id))
      .returning();
    if (!reminder) throw new Error("Health reminder not found");
    return reminder;
  }

  async deleteHealthReminder(id: string): Promise<void> {
    await db.delete(healthReminders).where(eq(healthReminders.id, id));
  }

  // Chat message operations
  async getChatMessagesByPatientId(patientId: string): Promise<ChatMessage[]> {
    return db.select().from(chatMessages)
      .where(eq(chatMessages.patientId, patientId))
      .orderBy(asc(chatMessages.createdAt));
  }

  async createChatMessage(messageData: InsertChatMessage): Promise<ChatMessage> {
    const [message] = await db.insert(chatMessages).values({
      id: randomUUID(),
      patientId: messageData.patientId,
      message: messageData.message,
      isFromPatient: messageData.isFromPatient,
      contextData: messageData.contextData || null,
    }).returning();
    return message;
  }

  // Educational resources
  async getEducationalResources(): Promise<EducationalResource[]> {
    return db.select().from(educationalResources);
  }

  async getEducationalResourcesByCategory(category: string): Promise<EducationalResource[]> {
    return db.select().from(educationalResources)
      .where(eq(educationalResources.category, category));
  }

  async getEducationalResourcesForDiagnosis(tumorType: string): Promise<EducationalResource[]> {
    // Get resources relevant to the specific tumor type
    const allResources = await db.select().from(educationalResources);
    const lowerTumorType = tumorType.toLowerCase();
    
    // Prioritize resources that match the tumor type, then return all
    return allResources.sort((a, b) => {
      const aMatches = a.title.toLowerCase().includes(lowerTumorType) || 
                       a.content.toLowerCase().includes(lowerTumorType);
      const bMatches = b.title.toLowerCase().includes(lowerTumorType) || 
                       b.content.toLowerCase().includes(lowerTumorType);
      if (aMatches && !bMatches) return -1;
      if (!aMatches && bMatches) return 1;
      return 0;
    });
  }

  // Motivational messages
  async getRandomMotivationalMessage(): Promise<MotivationalMessage | undefined> {
    const messages = await db.select().from(motivationalMessages);
    if (messages.length === 0) return undefined;
    return messages[Math.floor(Math.random() * messages.length)];
  }

  // Seed educational resources
  private async seedEducationalResources(): Promise<void> {
    const existing = await db.select().from(educationalResources);
    if (existing.length > 0) return; // Already seeded

    const resources = [
      {
        id: randomUUID(),
        title: "Understanding Gliomas",
        description: "Learn about gliomas - the most common type of brain tumor",
        content: `Gliomas are tumors that arise from glial cells in the brain. They account for about 30% of all brain tumors.

**Types of Gliomas:**
- Astrocytomas: Develop from star-shaped cells
- Oligodendrogliomas: Develop from cells that make myelin
- Ependymomas: Develop from cells lining the ventricles

**Treatment Options:**
- Surgery to remove the tumor
- Radiation therapy
- Chemotherapy
- Targeted drug therapy

**What to Expect:**
Your medical team will create a personalized treatment plan based on the tumor's location, size, and grade.`,
        category: "glioma",
        readingTime: 5,
        iconClass: "fas fa-brain",
      },
      {
        id: randomUUID(),
        title: "Understanding Meningiomas",
        description: "Learn about meningiomas and their treatment",
        content: `Meningiomas are tumors that develop from the meninges, the protective membranes surrounding the brain and spinal cord.

**Key Facts:**
- Most meningiomas (about 80%) are benign
- They grow slowly and may not require immediate treatment
- More common in women and older adults

**Symptoms:**
- Headaches
- Vision problems
- Hearing loss or ringing in ears
- Memory problems

**Treatment Options:**
- Observation (watchful waiting)
- Surgery
- Radiation therapy

**Outlook:**
Many meningiomas can be successfully treated, and some may only need monitoring.`,
        category: "meningioma",
        readingTime: 5,
        iconClass: "fas fa-brain",
      },
      {
        id: randomUUID(),
        title: "Understanding Pituitary Tumors",
        description: "Learn about pituitary adenomas and treatment options",
        content: `Pituitary tumors, also called pituitary adenomas, develop in the pituitary gland at the base of the brain.

**Key Facts:**
- Most pituitary tumors are benign
- They can affect hormone production
- Often discovered during imaging for other conditions

**Types:**
- Functioning tumors: Produce excess hormones
- Non-functioning tumors: Don't produce hormones

**Symptoms may include:**
- Headaches
- Vision problems
- Fatigue
- Hormonal imbalances

**Treatment Options:**
- Medication to control hormone levels
- Surgery (often minimally invasive)
- Radiation therapy

**Outlook:**
Most pituitary tumors can be effectively managed with treatment.`,
        category: "pituitary",
        readingTime: 5,
        iconClass: "fas fa-brain",
      },
      {
        id: randomUUID(),
        title: "Nutrition During Treatment",
        description: "Foods that support your recovery and healing",
        content: `Proper nutrition plays a crucial role in your treatment and recovery.

**Key Nutrition Tips:**

**Foods to Include:**
- Lean proteins (chicken, fish, beans, eggs)
- Colorful fruits and vegetables
- Whole grains
- Healthy fats (olive oil, avocados, nuts)
- Plenty of water

**Foods to Limit:**
- Processed foods
- Sugary drinks
- Excessive red meat
- Alcohol

**Managing Treatment Side Effects:**
- For nausea: Try ginger tea, crackers, small meals
- For fatigue: Iron-rich foods, B-vitamins
- For appetite loss: Eat smaller, frequent meals

**Hydration:**
- Aim for 8-10 glasses of water daily
- Include soups and smoothies

Always consult with your healthcare team before making significant dietary changes.`,
        category: "nutrition",
        readingTime: 8,
        iconClass: "fas fa-utensils",
      },
      {
        id: randomUUID(),
        title: "Safe Exercise During Treatment",
        description: "Staying active safely during your treatment journey",
        content: `Exercise can be beneficial during treatment when done safely and with medical approval.

**Benefits of Exercise:**
- Reduces fatigue
- Improves mood and reduces anxiety
- Maintains muscle strength
- Improves sleep quality

**Safe Activities:**
- Walking (start with 10-15 minutes)
- Gentle stretching
- Light yoga
- Swimming (if approved)

**Guidelines:**
- Always get approval from your doctor first
- Start slowly and listen to your body
- Stay hydrated
- Rest when you need to
- Avoid activities with fall risk

**Warning Signs to Stop:**
- Dizziness or lightheadedness
- Severe fatigue
- Shortness of breath
- Pain or discomfort

Remember: Any movement is better than none. Even gentle activities count!`,
        category: "exercise",
        readingTime: 6,
        iconClass: "fas fa-walking",
      },
      {
        id: randomUUID(),
        title: "Myths vs Facts About Brain Tumors",
        description: "Separating truth from common misconceptions",
        content: `Let's address common misconceptions about brain tumors.

**MYTH: Brain tumors are always cancerous**
FACT: Many brain tumors are benign (non-cancerous)

**MYTH: Cell phones cause brain tumors**
FACT: Current research has not established a definitive link

**MYTH: All brain tumors require surgery**
FACT: Some tumors can be managed with observation or medication

**MYTH: Brain tumor treatment always causes memory loss**
FACT: Effects vary greatly; many patients maintain cognitive function

**MYTH: You can't live a normal life after diagnosis**
FACT: Many people continue working, traveling, and enjoying life

**MYTH: Alternative treatments can replace medical care**
FACT: Complementary therapies may help but shouldn't replace proven treatments

**Remember:**
- Each case is unique
- Treatment has advanced significantly
- Support and resources are available`,
        category: "myths",
        readingTime: 6,
        iconClass: "fas fa-check-circle",
      },
      {
        id: randomUUID(),
        title: "Managing Stress and Anxiety",
        description: "Coping strategies for emotional wellbeing",
        content: `Managing stress is an important part of your healing journey.

**Common Feelings:**
It's normal to experience:
- Anxiety about the future
- Fear and uncertainty
- Sadness or depression
- Anger or frustration

**Coping Strategies:**

**Relaxation Techniques:**
- Deep breathing exercises
- Progressive muscle relaxation
- Meditation and mindfulness
- Guided imagery

**Support Systems:**
- Talk to family and friends
- Join a support group
- Consider professional counseling
- Connect with other patients

**Lifestyle Tips:**
- Maintain a routine
- Get adequate sleep
- Stay physically active
- Limit caffeine and alcohol
- Practice gratitude

**When to Seek Help:**
If feelings of anxiety or depression persist, talk to your healthcare team. Professional support is available and helpful.

**Remember:** Taking care of your mental health is just as important as physical health.`,
        category: "wellness",
        readingTime: 7,
        iconClass: "fas fa-heart",
      },
      {
        id: randomUUID(),
        title: "Preparing for Medical Appointments",
        description: "Make the most of your doctor visits",
        content: `Being prepared for appointments helps you get the most from your healthcare team.

**Before Your Appointment:**
- Write down questions in advance
- Keep a symptom diary
- List all medications (including supplements)
- Bring a family member or friend for support

**Questions to Ask:**
- What type of tumor do I have?
- What treatment options are available?
- What are the potential side effects?
- How will this affect my daily life?
- What symptoms should I watch for?

**During the Appointment:**
- Take notes or record (with permission)
- Ask for clarification if needed
- Be honest about symptoms and concerns
- Discuss your goals and preferences

**After the Appointment:**
- Review your notes
- Follow up on any tests or referrals
- Keep copies of important documents
- Schedule follow-up appointments

**Remember:** Your healthcare team wants to help. Don't hesitate to ask questions!`,
        category: "general",
        readingTime: 5,
        iconClass: "fas fa-clipboard-list",
      },
    ];

    for (const resource of resources) {
      await db.insert(educationalResources).values(resource);
    }
    console.log('[Database] Educational resources seeded');
  }

  // Seed motivational messages
  private async seedMotivationalMessages(): Promise<void> {
    const existing = await db.select().from(motivationalMessages);
    if (existing.length > 0) return; // Already seeded

    const messages = [
      {
        id: randomUUID(),
        message: "Your strength and courage inspire everyone around you. Each day brings you closer to healing.",
        category: "encouragement",
      },
      {
        id: randomUUID(),
        message: "Every small step forward is a victory worth celebrating. You're making incredible progress.",
        category: "progress",
      },
      {
        id: randomUUID(),
        message: "You are stronger than you know, braver than you feel, and more loved than you can imagine.",
        category: "strength",
      },
      {
        id: randomUUID(),
        message: "Healing is not just about the body - it's about the spirit. Your positivity is a powerful medicine.",
        category: "encouragement",
      },
      {
        id: randomUUID(),
        message: "Each treatment session is an investment in your future. You're building a healthier tomorrow.",
        category: "progress",
      },
      {
        id: randomUUID(),
        message: "You're not alone on this journey. Your medical team and loved ones are with you every step of the way.",
        category: "support",
      },
      {
        id: randomUUID(),
        message: "Today is a new day filled with possibilities. Focus on what you can do, not what you can't.",
        category: "encouragement",
      },
      {
        id: randomUUID(),
        message: "Your courage in facing each day is truly remarkable. Keep going - you've got this!",
        category: "strength",
      },
    ];

    for (const msg of messages) {
      await db.insert(motivationalMessages).values(msg);
    }
    console.log('[Database] Motivational messages seeded');
  }
}

// Memory Storage Implementation (fallback when database is not available)
export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private patients: Map<string, Patient> = new Map();
  private mriScans: Map<string, MriScan> = new Map();
  private healthReminders: Map<string, HealthReminder> = new Map();
  private chatMessages: Map<string, ChatMessage> = new Map();
  private educationalResourcesMap: Map<string, EducationalResource> = new Map();
  private motivationalMessagesMap: Map<string, MotivationalMessage> = new Map();

  constructor() {
    this.seedEducationalResources();
    this.seedMotivationalMessages();
  }

  async initialize(): Promise<void> {
    // Already initialized in constructor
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
    return Array.from(this.educationalResourcesMap.values());
  }

  async getEducationalResourcesByCategory(category: string): Promise<EducationalResource[]> {
    return Array.from(this.educationalResourcesMap.values())
      .filter(r => r.category === category);
  }

  async getEducationalResourcesForDiagnosis(tumorType: string): Promise<EducationalResource[]> {
    const allResources = Array.from(this.educationalResourcesMap.values());
    const lowerTumorType = tumorType.toLowerCase();
    
    return allResources.sort((a, b) => {
      const aMatches = a.title.toLowerCase().includes(lowerTumorType) || 
                       a.content.toLowerCase().includes(lowerTumorType);
      const bMatches = b.title.toLowerCase().includes(lowerTumorType) || 
                       b.content.toLowerCase().includes(lowerTumorType);
      if (aMatches && !bMatches) return -1;
      if (!aMatches && bMatches) return 1;
      return 0;
    });
  }

  // Motivational messages
  async getRandomMotivationalMessage(): Promise<MotivationalMessage | undefined> {
    const messages = Array.from(this.motivationalMessagesMap.values());
    if (messages.length === 0) return undefined;
    return messages[Math.floor(Math.random() * messages.length)];
  }

  private seedEducationalResources() {
    const resources: EducationalResource[] = [
      // ========== GLIOMA RESOURCES ==========
      {
        id: randomUUID(),
        title: "Glioma: A Comprehensive Overview",
        description: "Expert medical information from Mayo Clinic",
        content: `Gliomas are tumors that form in the brain or spinal cord from glial cells. This resource from Mayo Clinic provides comprehensive, medically-reviewed information about diagnosis, treatment options, and what to expect during your care journey.

Topics covered:
• Types of gliomas (astrocytoma, oligodendroglioma, ependymoma)
• WHO grading system (Grades 1-4)
• Surgical approaches and outcomes
• Radiation and chemotherapy protocols
• Latest targeted therapies and immunotherapies
• Clinical trials and emerging treatments`,
        category: "glioma",
        resourceType: "external_link",
        externalUrl: "https://www.mayoclinic.org/diseases-conditions/glioma/symptoms-causes/syc-20350251",
        source: "Mayo Clinic",
        readingTime: 15,
        iconClass: "fas fa-hospital",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Living with Glioblastoma: Patient Stories",
        description: "Real patients share their journey and advice",
        content: `Hear directly from patients and families navigating glioma treatment. These authentic stories provide hope, practical advice, and connection with others who understand your experience.

In this video series:
• Patients share their diagnosis experience
• Families discuss caregiving challenges and rewards
• Survivors offer advice for newly diagnosed patients
• Discussion of maintaining quality of life during treatment`,
        category: "glioma",
        resourceType: "video",
        videoUrl: "https://www.youtube.com/embed/ZfKMq-rYtnc",
        thumbnailUrl: "https://img.youtube.com/vi/ZfKMq-rYtnc/maxresdefault.jpg",
        source: "National Brain Tumor Society",
        readingTime: 12,
        iconClass: "fas fa-play-circle",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Understanding Your Glioma Diagnosis",
        description: "Neuro-oncologist explains glioma grades and treatment",
        content: `A board-certified neuro-oncologist explains glioma diagnosis in patient-friendly terms. Learn about tumor grading, molecular markers, and how your treatment plan is developed.

Key topics:
• What the pathology report means
• IDH mutation and MGMT methylation status
• How grade affects treatment decisions
• Questions to ask your medical team`,
        category: "glioma",
        resourceType: "video",
        videoUrl: "https://www.youtube.com/embed/9L_K0ynQDys",
        thumbnailUrl: "https://img.youtube.com/vi/9L_K0ynQDys/maxresdefault.jpg",
        source: "MD Anderson Cancer Center",
        readingTime: 18,
        iconClass: "fas fa-user-md",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Glioma Treatment Options",
        description: "NIH National Cancer Institute treatment guide",
        content: `The National Cancer Institute provides evidence-based treatment information reviewed by leading oncologists. This comprehensive resource covers all standard and emerging treatment approaches for adult gliomas.

Includes information on:
• Surgery (craniotomy, awake surgery, laser ablation)
• Radiation therapy types (IMRT, proton therapy, stereotactic radiosurgery)
• Chemotherapy protocols (temozolomide, PCV regimen)
• Tumor treating fields (TTFields/Optune)
• Targeted therapy and immunotherapy options
• Clinical trial information`,
        category: "glioma",
        resourceType: "external_link",
        externalUrl: "https://www.cancer.gov/types/brain/patient/adult-brain-treatment-pdq",
        source: "National Cancer Institute",
        readingTime: 20,
        iconClass: "fas fa-book-medical",
        createdAt: new Date(),
      },

      // ========== MENINGIOMA RESOURCES ==========
      {
        id: randomUUID(),
        title: "Meningioma: Expert Overview",
        description: "Johns Hopkins neurosurgery guide to meningiomas",
        content: `Johns Hopkins Medicine provides world-class expertise on meningioma diagnosis and treatment. As one of the leading brain tumor centers, they offer comprehensive information on all aspects of meningioma care.

Learn about:
• Meningioma types and locations
• When surgery is needed vs. observation
• Surgical techniques and outcomes
• Radiation options for inoperable tumors
• Long-term monitoring and follow-up`,
        category: "meningioma",
        resourceType: "external_link",
        externalUrl: "https://www.hopkinsmedicine.org/health/conditions-and-diseases/meningioma",
        source: "Johns Hopkins Medicine",
        readingTime: 12,
        iconClass: "fas fa-hospital",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Meningioma Surgery: What to Expect",
        description: "Neurosurgeon explains the surgical process",
        content: `A fellowship-trained neurosurgeon walks you through meningioma surgery step by step. Understanding the process can help reduce anxiety and prepare you for your procedure.

Topics covered:
• Pre-operative evaluation and imaging
• Types of surgical approaches
• What happens during surgery
• Recovery timeline and expectations
• Potential risks and how they're minimized
• When repeat surgery may be needed`,
        category: "meningioma",
        resourceType: "video",
        videoUrl: "https://www.youtube.com/embed/UvXPK4W_Qic",
        thumbnailUrl: "https://img.youtube.com/vi/UvXPK4W_Qic/maxresdefault.jpg",
        source: "UCLA Health",
        readingTime: 15,
        iconClass: "fas fa-user-md",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Life After Meningioma: Survivor Stories",
        description: "Patients share recovery and return to normal life",
        content: `Connect with others who have been through meningioma treatment. These patient stories offer perspective, hope, and practical advice for recovery.

Hear about:
• Returning to work and daily activities
• Managing follow-up appointments
• Dealing with anxiety about recurrence
• Finding a "new normal" after diagnosis
• Building a support network`,
        category: "meningioma",
        resourceType: "video",
        videoUrl: "https://www.youtube.com/embed/8iI0gHQGlWE",
        thumbnailUrl: "https://img.youtube.com/vi/8iI0gHQGlWE/maxresdefault.jpg",
        source: "American Brain Tumor Association",
        readingTime: 10,
        iconClass: "fas fa-heart",
        createdAt: new Date(),
      },

      // ========== PITUITARY TUMOR RESOURCES ==========
      {
        id: randomUUID(),
        title: "Pituitary Tumors: Complete Guide",
        description: "UCLA Pituitary Program - leading specialists",
        content: `UCLA's Pituitary Disorders Program is one of the world's leading centers for pituitary tumor treatment. Their comprehensive patient guide covers all aspects of pituitary adenomas.

Information includes:
• Types of pituitary tumors (functioning vs. non-functioning)
• Hormone-related symptoms and testing
• Medication options (especially for prolactinomas)
• Transsphenoidal surgery explained
• Hormone replacement therapy
• Long-term endocrine care`,
        category: "pituitary",
        resourceType: "external_link",
        externalUrl: "https://www.uclahealth.org/medical-services/pituitary-program/patient-resources",
        source: "UCLA Health",
        readingTime: 15,
        iconClass: "fas fa-hospital",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Pituitary Surgery: The Transsphenoidal Approach",
        description: "Endoscopic surgery through the nose explained",
        content: `Learn about minimally invasive pituitary surgery from experienced neurosurgeons. The transsphenoidal approach allows tumor removal through the nasal passages, avoiding brain surgery.

This video explains:
• How the surgery is performed
• Why this approach is preferred
• Recovery and hospital stay
• Success rates and outcomes
• When open surgery may be needed instead`,
        category: "pituitary",
        resourceType: "video",
        videoUrl: "https://www.youtube.com/embed/XKxaOFhT8Go",
        thumbnailUrl: "https://img.youtube.com/vi/XKxaOFhT8Go/maxresdefault.jpg",
        source: "Barrow Neurological Institute",
        readingTime: 12,
        iconClass: "fas fa-procedures",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Living with a Pituitary Tumor",
        description: "Patient experiences and endocrine management",
        content: `Patients and endocrinologists discuss life with pituitary conditions. Learn about hormone management, medication, and maintaining quality of life.

Topics include:
• Understanding your hormone levels
• Medication schedules and side effects
• Dealing with symptoms like fatigue
• Fertility considerations
• Connecting with other patients`,
        category: "pituitary",
        resourceType: "video",
        videoUrl: "https://www.youtube.com/embed/u84fNt1s4EI",
        thumbnailUrl: "https://img.youtube.com/vi/u84fNt1s4EI/maxresdefault.jpg",
        source: "Pituitary Network Association",
        readingTime: 14,
        iconClass: "fas fa-play-circle",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Pituitary Network Association",
        description: "Patient support organization and resources",
        content: `The Pituitary Network Association (PNA) is the world's largest organization providing support for patients with pituitary disorders. Access patient resources, support groups, and educational materials.

Resources available:
• Patient handbook (free download)
• Online support communities
• Annual patient conference
• Physician directory
• Treatment center locator`,
        category: "pituitary",
        resourceType: "external_link",
        externalUrl: "https://pituitary.org/",
        source: "Pituitary Network Association",
        readingTime: 5,
        iconClass: "fas fa-hands-helping",
        createdAt: new Date(),
      },

      // ========== SUPPORT & GENERAL RESOURCES ==========
      {
        id: randomUUID(),
        title: "American Brain Tumor Association",
        description: "Free support services for patients and families",
        content: `ABTA provides free services to brain tumor patients and caregivers including educational publications, support programs, and a patient navigation service.

Services include:
• Free publications on all tumor types
• CareLine support: 1-800-886-ABTA
• Connections support groups
• Online community forums
• Caregiver resources
• Financial assistance information`,
        category: "support",
        resourceType: "external_link",
        externalUrl: "https://www.abta.org/",
        source: "American Brain Tumor Association",
        readingTime: 5,
        iconClass: "fas fa-hands-helping",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "National Brain Tumor Society",
        description: "Research, advocacy, and patient support",
        content: `NBTS invests in research and advocates for the brain tumor community. Access patient support resources, clinical trial information, and ways to get involved.

Patient resources:
• Brain tumor information by type
• Clinical trial finder
• Support programs
• Advocacy initiatives
• Research updates`,
        category: "support",
        resourceType: "external_link",
        externalUrl: "https://braintumor.org/",
        source: "National Brain Tumor Society",
        readingTime: 5,
        iconClass: "fas fa-ribbon",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Finding Clinical Trials",
        description: "NIH database of brain tumor research studies",
        content: `ClinicalTrials.gov is the official database of clinical studies. Search for brain tumor trials at institutions near you and learn about eligibility requirements.

How to use:
• Search by condition (e.g., "glioblastoma")
• Filter by location and status
• Review eligibility criteria
• Contact study coordinators
• Discuss options with your oncologist`,
        category: "support",
        resourceType: "external_link",
        externalUrl: "https://clinicaltrials.gov/search?cond=Brain%20Tumor",
        source: "National Institutes of Health",
        readingTime: 10,
        iconClass: "fas fa-flask",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Caregiving for Brain Tumor Patients",
        description: "Resources and support for family caregivers",
        content: `Caring for a loved one with a brain tumor is challenging. These resources provide guidance on caregiving, self-care, and finding support.

Topics covered:
• Practical caregiving tips
• Managing medications and appointments
• Communicating with medical teams
• Caregiver burnout prevention
• Respite care options
• Hospice and palliative care information`,
        category: "support",
        resourceType: "video",
        videoUrl: "https://www.youtube.com/embed/fM-jBY5mYqQ",
        thumbnailUrl: "https://img.youtube.com/vi/fM-jBY5mYqQ/maxresdefault.jpg",
        source: "Cancer Support Community",
        readingTime: 16,
        iconClass: "fas fa-hand-holding-heart",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Managing Treatment Side Effects",
        description: "Memorial Sloan Kettering patient guide",
        content: `MSK's comprehensive guide to managing cancer treatment side effects, written by oncology nurses and reviewed by physicians.

Side effects covered:
• Fatigue and sleep problems
• Nausea and appetite changes
• Cognitive changes ("chemo brain")
• Hair loss
• Skin changes from radiation
• Seizure management
• Steroid side effects
• When to call your doctor`,
        category: "treatment",
        resourceType: "external_link",
        externalUrl: "https://www.mskcc.org/cancer-care/patient-education/managing-symptoms-and-side-effects",
        source: "Memorial Sloan Kettering",
        readingTime: 20,
        iconClass: "fas fa-notes-medical",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        title: "Brain Tumor Nutrition Guide",
        description: "Oncology dietitian recommendations",
        content: `Proper nutrition during brain tumor treatment can improve outcomes and quality of life. This guide from oncology nutrition specialists covers dietary recommendations during treatment.

Topics include:
• Maintaining weight and muscle mass
• Foods to combat treatment side effects
• Hydration requirements
• Supplement considerations
• Managing appetite changes
• Special diets (ketogenic diet research)`,
        category: "treatment",
        resourceType: "external_link",
        externalUrl: "https://www.cancer.net/coping-with-cancer/eating-right/food-and-cancer-risk",
        source: "Cancer.Net (ASCO)",
        readingTime: 15,
        iconClass: "fas fa-utensils",
        createdAt: new Date(),
      },
    ];

    resources.forEach(resource => {
      this.educationalResourcesMap.set(resource.id, resource);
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
    ];

    messages.forEach(message => {
      this.motivationalMessagesMap.set(message.id, message);
    });
  }
}

// Choose storage implementation based on DATABASE_URL availability
let storage: IStorage;

if (process.env.DATABASE_URL) {
  console.log('[Storage] Using PostgreSQL database storage');
  storage = new DatabaseStorage();
} else {
  console.log('[Storage] DATABASE_URL not found, using in-memory storage');
  storage = new MemStorage();
}

// Initialize storage
storage.initialize().catch(console.error);

export { storage };
