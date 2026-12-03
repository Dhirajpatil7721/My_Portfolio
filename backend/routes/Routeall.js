const express = require("express");
const { Contact, Experience, Project } = require("../models/Model"); // Assuming all models are exported from Model.js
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

// GET: Export entire backend database as JSON
router.get("/backup", async (req, res) => {
  try {
    const [contacts, rawExperiences, projects] = await Promise.all([
      Contact.find().lean(),
      Experience.find().lean(),
      Project.find().lean(),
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

    res.status(200).json({
      success: true,
      exportedAt: new Date().toISOString(),
      version: 1,
      counts: {
        contacts: contacts.length,
        experiences: experiences.length,
        projects: projects.length,
      },
      contacts,
      experiences,
      projects,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Backup export failed", error: err.message });
  }
});

// POST: Replace backend collections with uploaded backup JSON
router.post("/backup/restore", async (req, res) => {
  try {
    const { contacts, experiences, projects, sections } = req.body || {};

    const replaceContacts =
      Array.isArray(contacts) && (!sections || sections.contacts !== false);
    const replaceExperiences =
      Array.isArray(experiences) && (!sections || sections.experiences !== false);
    const replaceProjects =
      Array.isArray(projects) && (!sections || sections.projects !== false);

    if (!replaceContacts && !replaceExperiences && !replaceProjects) {
      return res.status(400).json({
        success: false,
        message: "No valid backup arrays provided to restore.",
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

    // Snapshot existing data so we can restore if an insert fails
    const snapshots = {};
    if (replaceContacts) snapshots.contacts = await Contact.find().lean();
    if (replaceExperiences) snapshots.experiences = await Experience.find().lean();
    if (replaceProjects) snapshots.projects = await Project.find().lean();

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
      throw writeErr;
    }

    res.status(200).json({
      success: true,
      message: "Backup restored successfully",
      counts: {
        contacts: replaceContacts ? preparedContacts.length : undefined,
        experiences: replaceExperiences ? preparedExperiences.length : undefined,
        projects: replaceProjects ? preparedProjects.length : undefined,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Backup restore failed", error: err.message });
  }
});


module.exports = router;
