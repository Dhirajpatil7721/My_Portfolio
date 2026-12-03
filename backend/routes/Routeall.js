const express = require("express");
const { Contact, Experience, Project, Resume } = require("../models/Model"); // Assuming all models are exported from Model.js
const {
  calculateExperienceDuration,
  calculateTotalExperience,
} = require("../utils/experienceUtils");
const router = express.Router();

/* ------------------------- CONTACT ROUTES ------------------------- */

// POST: Submit Contact Form
router.post("/contact", async (req, res) => {
  try {
    const { name, email, company, subject, message } = req.body;
    const newContact = new Contact({
      name,
      email,
      company: typeof company === "string" ? company.trim() : "",
      subject,
      message,
    });
    await newContact.save();
    res.status(201).json({ success: true, message: "Message Sent Successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error });
  }
});

// GET: Fetch All Contact Messages
router.get("/contact", async (req, res) => {
  try {
    const contacts = await Contact.find();
    res.status(200).json({ success: true, data: contacts });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error });
  }
});

// DELETE: Delete Contact Message by Email
router.delete("/contact/email/:email", async (req, res) => {
  try {
    const deleted = await Contact.findOneAndDelete({ email: req.params.email });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Message not found" });
    }
    res.status(200).json({ success: true, message: "Message deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error });
  }
});


/* ------------------------- EXPERIENCE ROUTES ------------------------- */

const buildExperiencePayload = (body) => {
  const {
    company,
    companyWebsite,
    position,
    startDate,
    endDate,
    exp,
    description,
  } = body;

  const duration = calculateExperienceDuration(startDate, endDate);
  if (duration && !duration.isValidOrder) {
    return { error: "End date cannot be earlier than start date" };
  }

  return {
    payload: {
      company,
      companyWebsite: typeof companyWebsite === "string" ? companyWebsite.trim() : "",
      position,
      startDate,
      endDate,
      exp: duration ? duration.formatted : exp,
      totalMonths: duration ? duration.totalMonths : 0,
      description,
    },
  };
};

// CREATE Experience
router.post("/experience", async (req, res) => {
  try {
    const { payload, error } = buildExperiencePayload(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }
    const exp = new Experience(payload);
    await exp.save();
    res.status(201).json({ success: true, data: exp });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// READ All Experiences
router.get("/experience", async (req, res) => {
  try {
    const experiences = await Experience.find();
    const enrichedExperiences = experiences.map((doc) => {
      const obj = doc.toObject();
      const duration = calculateExperienceDuration(obj.startDate, obj.endDate);
      if (duration && duration.isValidOrder) {
        obj.exp = duration.formatted;
        obj.totalMonths = duration.totalMonths;
      }
      return obj;
    });
    const totalExperience = calculateTotalExperience(enrichedExperiences);
    res.json({ success: true, data: enrichedExperiences, totalExperience });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// UPDATE Experience by Company Name
router.put("/experience/company/:company", async (req, res) => {
  try {
    const { payload, error } = buildExperiencePayload(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const updated = await Experience.findOneAndUpdate(
      { company: req.params.company },
      payload,
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Experience not found" });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// UPDATE Experience by ID
router.put("/experience/:id", async (req, res) => {
  try {
    const { payload, error } = buildExperiencePayload(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const updated = await Experience.findByIdAndUpdate(
      req.params.id,
      payload,
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Experience not found" });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE Experience by Company Name
router.delete("/experience/company/:company", async (req, res) => {
  try {
    const deleted = await Experience.findOneAndDelete({ company: req.params.company });

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Experience not found" });
    }

    res.json({ success: true, message: "Deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE Experience by ID
router.delete("/experience/:id", async (req, res) => {
  try {
    const deleted = await Experience.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Experience not found" });
    }
    res.json({ success: true, message: "Deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


/* ------------------------- PROJECT ROUTES ------------------------- */

// CREATE Project
router.post("/project", async (req, res) => {
  try {
    const { ico, title, description, git, host, android, ios } = req.body;
    const project = new Project({ ico, title, description, git, host, android, ios });
    await project.save();
    res.status(201).json({ success: true, data: project });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// READ All Projects
router.get("/project", async (req, res) => {
  try {
    const projects = await Project.find();
    res.json({ success: true, data: projects });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// READ Single Project by ID
router.get("/project/:id", async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }
    res.json({ success: true, data: project });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// UPDATE Project by Title
router.put("/project/title/:title", async (req, res) => {
  try {
    const updated = await Project.findOneAndUpdate(
      { title: req.params.title }, // Find by title
      req.body, // Data to update
      { new: true } // Return the updated document
    );
    
    if (!updated) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// UPDATE Project by ID
router.put("/project/:id", async (req, res) => {
  try {
    const updated = await Project.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete Project by Title
router.delete("/project/title/:title", async (req, res) => {
  try {
    const deleted = await Project.findOneAndDelete({ title: req.params.title });  // Find and delete by title

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    res.json({ success: true, message: "Project deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete Project by ID
router.delete("/project/:id", async (req, res) => {
  try {
    const deleted = await Project.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    res.json({ success: true, message: "Project deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


const MAX_RESUME_BYTES = 10 * 1024 * 1024; // 10 MB

const extractRawBuffer = (data) => {
  if (!data) return null;
  if (Buffer.isBuffer(data)) return data;
  if (data.buffer) return Buffer.from(data.buffer);
  return Buffer.from(data);
};

const buildResumePayload = (item = {}) => {
  const rawBase64 = typeof item.dataBase64 === "string" ? item.dataBase64 : "";
  const cleanBase64 = rawBase64.replace(/^data:application\/pdf;base64,/i, "").trim();
  if (!cleanBase64) {
    return { error: "PDF file data is required" };
  }

  const buffer = Buffer.from(cleanBase64, "base64");
  if (!buffer.length) {
    return { error: "Uploaded PDF file is empty" };
  }
  if (buffer.length > MAX_RESUME_BYTES) {
    return { error: "PDF file exceeds 10 MB limit" };
  }
  if (buffer.subarray(0, 4).toString("ascii") !== "%PDF") {
    return { error: "Invalid PDF file" };
  }

  const rawName = typeof item.filename === "string" ? item.filename.trim() : "";
  const filename = rawName ? rawName : "Dhiraj_Patil_Resume.pdf";

  return {
    payload: {
      filename,
      mimeType: "application/pdf",
      size: buffer.length,
      data: buffer,
    },
  };
};

/* ------------------------- RESUME PDF ROUTES ------------------------- */

// GET: Resume metadata (without binary data)
router.get("/resume/meta", async (req, res) => {
  try {
    const resume = await Resume.findOne().select("-data").lean();
    if (!resume) {
      return res.status(200).json({ success: true, exists: false, resume: null });
    }
    res.status(200).json({
      success: true,
      exists: true,
      resume: {
        filename: resume.filename,
        mimeType: resume.mimeType,
        size: resume.size,
        updatedAt: resume.updatedAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch resume metadata", error: err.message });
  }
});

// GET: Download stored resume PDF from DB
router.get("/resume", async (req, res) => {
  try {
    const resume = await Resume.findOne().lean();
    const buffer = extractRawBuffer(resume?.data);
    if (!resume || !buffer) {
      return res.status(404).json({ success: false, message: "No resume stored in database" });
    }

    const rawFilename = (resume.filename || "Dhiraj_Patil_Resume.pdf").replace(/[\r\n"]/g, "");
    const asciiFilename = rawFilename.replace(/[^\x20-\x7E]/g, "_") || "Dhiraj_Patil_Resume.pdf";
    const encodedFilename = encodeURIComponent(rawFilename);
    const disposition = req.query.view === "1" ? "inline" : "attachment";
    res.setHeader("Content-Type", resume.mimeType || "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename="${asciiFilename}"; filename*=UTF-8''${encodedFilename}`
    );
    res.setHeader("X-Resume-Filename", encodedFilename);
    res.setHeader("Access-Control-Expose-Headers", "Content-Disposition, X-Resume-Filename");
    res.status(200).send(buffer);
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch resume", error: err.message });
  }
});

// POST: Upload/replace resume PDF in DB (stores only one document)
router.post("/resume", async (req, res) => {
  try {
    const { payload, error } = buildResumePayload(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const existing = await Resume.find().lean();
    try {
      await Resume.deleteMany({});
      const saved = await Resume.create(payload);
      res.status(200).json({
        success: true,
        message: "Resume PDF saved to database",
        resume: {
          filename: saved.filename,
          mimeType: saved.mimeType,
          size: saved.size,
          updatedAt: saved.updatedAt,
        },
      });
    } catch (writeErr) {
      if (existing.length > 0) {
        await Resume.deleteMany({});
        await Resume.insertMany(existing);
      }
      throw writeErr;
    }
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to save resume", error: err.message });
  }
});

// DELETE: Remove stored resume PDF from DB
router.delete("/resume", async (req, res) => {
  try {
    await Resume.deleteMany({});
    res.status(200).json({ success: true, message: "Database resume removed" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to delete resume", error: err.message });
  }
});


/* ------------------------- BACKUP & RESTORE ROUTES ------------------------- */

const buildContactPayload = (item = {}) => ({
  name: typeof item.name === "string" ? item.name.trim() : "",
  email: typeof item.email === "string" ? item.email.trim() : "",
  company: typeof item.company === "string" ? item.company.trim() : "",
  subject: typeof item.subject === "string" ? item.subject.trim() : "",
  message: typeof item.message === "string" ? item.message.trim() : "",
});

const buildProjectPayload = (item = {}) => ({
  ico: typeof item.ico === "string" ? item.ico : "",
  title: typeof item.title === "string" ? item.title.trim() : "",
  description: typeof item.description === "string" ? item.description : "",
  git: typeof item.git === "string" ? item.git : "",
  host: typeof item.host === "string" ? item.host : "",
  android: typeof item.android === "string" ? item.android : "",
  ios: typeof item.ios === "string" ? item.ios : "",
});

// GET: Export entire backend database as JSON (including resume PDF if stored)
router.get("/backup", async (req, res) => {
  try {
    const [contacts, rawExperiences, projects, resumeDoc] = await Promise.all([
      Contact.find().lean(),
      Experience.find().lean(),
      Project.find().lean(),
      Resume.findOne().lean(),
    ]);

    const experiences = rawExperiences.map((obj) => {
      const duration = calculateExperienceDuration(obj.startDate, obj.endDate);
      if (duration && duration.isValidOrder) {
        return {
          ...obj,
          exp: duration.formatted,
          totalMonths: duration.totalMonths,
        };
      }
      return obj;
    });

    const resumeBuffer = extractRawBuffer(resumeDoc?.data);
    const resume =
      resumeDoc && resumeBuffer
        ? {
            filename: resumeDoc.filename,
            mimeType: resumeDoc.mimeType || "application/pdf",
            size: resumeDoc.size || resumeBuffer.length,
            dataBase64: resumeBuffer.toString("base64"),
            updatedAt: resumeDoc.updatedAt,
          }
        : null;

    res.status(200).json({
      success: true,
      exportedAt: new Date().toISOString(),
      version: 1,
      counts: {
        contacts: contacts.length,
        experiences: experiences.length,
        projects: projects.length,
        resume: resume ? 1 : 0,
      },
      contacts,
      experiences,
      projects,
      resume,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Backup export failed", error: err.message });
  }
});

// POST: Replace backend collections with uploaded backup JSON
router.post("/backup/restore", async (req, res) => {
  try {
    const { contacts, experiences, projects, resume, sections } = req.body || {};

    const replaceContacts =
      Array.isArray(contacts) && (!sections || sections.contacts !== false);
    const replaceExperiences =
      Array.isArray(experiences) && (!sections || sections.experiences !== false);
    const replaceProjects =
      Array.isArray(projects) && (!sections || sections.projects !== false);
    const replaceResume =
      resume !== undefined && (!sections || sections.resume !== false);

    if (!replaceContacts && !replaceExperiences && !replaceProjects && !replaceResume) {
      return res.status(400).json({
        success: false,
        message: "No valid backup data provided to restore.",
      });
    }

    const preparedContacts = [];
    if (replaceContacts) {
      for (let i = 0; i < contacts.length; i += 1) {
        const doc = buildContactPayload(contacts[i]);
        const validationError = new Contact(doc).validateSync();
        if (validationError) {
          return res.status(400).json({
            success: false,
            message: `Invalid contact at index ${i}: ${validationError.message}`,
          });
        }
        preparedContacts.push(doc);
      }
    }

    const preparedExperiences = [];
    if (replaceExperiences) {
      for (let i = 0; i < experiences.length; i += 1) {
        const { payload, error } = buildExperiencePayload(experiences[i] || {});
        if (error) {
          return res.status(400).json({
            success: false,
            message: `Invalid experience at index ${i}: ${error}`,
          });
        }
        const validationError = new Experience(payload).validateSync();
        if (validationError) {
          return res.status(400).json({
            success: false,
            message: `Invalid experience at index ${i}: ${validationError.message}`,
          });
        }
        preparedExperiences.push(payload);
      }
    }

    const preparedProjects = [];
    if (replaceProjects) {
      for (let i = 0; i < projects.length; i += 1) {
        const doc = buildProjectPayload(projects[i]);
        const validationError = new Project(doc).validateSync();
        if (validationError) {
          return res.status(400).json({
            success: false,
            message: `Invalid project at index ${i}: ${validationError.message}`,
          });
        }
        preparedProjects.push(doc);
      }
    }

    let preparedResume = null;
    if (replaceResume && resume !== null) {
      const { payload, error } = buildResumePayload(resume);
      if (error) {
        return res.status(400).json({
          success: false,
          message: `Invalid resume PDF in backup: ${error}`,
        });
      }
      preparedResume = payload;
    }

    // Snapshot existing data so we can restore if an insert fails
    const snapshots = {};
    if (replaceContacts) snapshots.contacts = await Contact.find().lean();
    if (replaceExperiences) snapshots.experiences = await Experience.find().lean();
    if (replaceProjects) snapshots.projects = await Project.find().lean();
    if (replaceResume) snapshots.resume = await Resume.find().lean();

    try {
      if (replaceContacts) {
        await Contact.deleteMany({});
        if (preparedContacts.length > 0) {
          await Contact.insertMany(preparedContacts);
        }
      }
      if (replaceExperiences) {
        await Experience.deleteMany({});
        if (preparedExperiences.length > 0) {
          await Experience.insertMany(preparedExperiences);
        }
      }
      if (replaceProjects) {
        await Project.deleteMany({});
        if (preparedProjects.length > 0) {
          await Project.insertMany(preparedProjects);
        }
      }
      if (replaceResume) {
        await Resume.deleteMany({});
        if (preparedResume) {
          await Resume.create(preparedResume);
        }
      }
    } catch (writeErr) {
      // Best-effort rollback
      if (snapshots.contacts) {
        await Contact.deleteMany({});
        if (snapshots.contacts.length > 0) await Contact.insertMany(snapshots.contacts);
      }
      if (snapshots.experiences) {
        await Experience.deleteMany({});
        if (snapshots.experiences.length > 0) await Experience.insertMany(snapshots.experiences);
      }
      if (snapshots.projects) {
        await Project.deleteMany({});
        if (snapshots.projects.length > 0) await Project.insertMany(snapshots.projects);
      }
      if (snapshots.resume) {
        await Resume.deleteMany({});
        if (snapshots.resume.length > 0) await Resume.insertMany(snapshots.resume);
      }
      throw writeErr;
    }

    res.status(200).json({
      success: true,
      message: "Backup restored successfully",
      counts: {
        contacts: replaceContacts ? preparedContacts.length : undefined,
        experiences: replaceExperiences ? preparedExperiences.length : undefined,
        projects: replaceProjects ? preparedProjects.length : undefined,
        resume: replaceResume ? (preparedResume ? 1 : 0) : undefined,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Backup restore failed", error: err.message });
  }
});


module.exports = router;
