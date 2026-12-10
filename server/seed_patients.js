const mysql = require("mysql2/promise");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const { savePatientFallback } = require("./fallbackStorage");

const PATIENTS = [
  {
    id: "PAT-2026-8679",
    name: "Ramesh tendulkar",
    age: 59,
    gender: "Male",
    ageSex: "59M",
    contact: "9876543210",
    email: "ramesh.tendulkar@example.com",
    tobacco: "Gutkha / Khaini (>10 yrs)",
    riskCategory: "Moderate Risk",
    symptoms: "White mucosal patch on right buccal mucosa, mild discomfort",
    symptom: "White mucosal patch on right buccal mucosa, mild discomfort",
    cancerType: "Leukoplakia",
    imagingModality: "wle",
    aiConfidence: 89.5,
    date: "31 Aug 2026",
    examDate: "31 Aug 2026",
    imageSrc: "/samples/gmch/PAT-GMCH-RGB-001.jpg",
    verificationStatus: "Draft",
    address: "Mumbai, Maharashtra",
    createdAt: 1725100000000,
    annotations: [
      {
        id: "ann-8679-1",
        type: "polygon",
        label: "Leukoplakia",
        cancerType: "Leukoplakia",
        confidence: 89.5,
        probability: 89.5,
        severity: "Homogeneous Leukoplakia",
        location: "Buccal Mucosa",
        anatomicalSite: "Buccal Mucosa",
        imagingModality: "wle",
        aiGenerated: true,
        points: [
          { x: 360, y: 500 },
          { x: 420, y: 490 },
          { x: 450, y: 530 },
          { x: 440, y: 580 },
          { x: 380, y: 590 },
          { x: 345, y: 540 }
        ]
      },
      {
        id: "ann-8679-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "Leukoplakia",
        confidence: 89.5,
        probability: 89.5,
        severity: "Homogeneous Leukoplakia",
        location: "Buccal Mucosa",
        anatomicalSite: "Buccal Mucosa",
        imagingModality: "wle",
        aiGenerated: true,
        visible: true,
        x: 340,
        y: 480,
        width: 115,
        height: 115
      }
    ]
  },
  {
    id: "P001",
    name: "John Doe",
    age: 45,
    gender: "Male",
    ageSex: "45M",
    contact: "9876543210",
    email: "john.doe@example.com",
    tobacco: "Bidi smoking (occasional)",
    riskCategory: "Not Assessed",
    symptoms: "Oral ulcer, pain on chewing",
    symptom: "Oral ulcer, pain on chewing",
    cancerType: "OSCC",
    imagingModality: "wle",
    aiConfidence: 91.0,
    date: "2025-01-15",
    examDate: "2025-01-15",
    imageSrc: "/samples/gmch/PAT-GMCH-RGB-002.jpg",
    verificationStatus: "Draft",
    address: "Delhi, India",
    createdAt: 1724000000000,
    annotations: [
      {
        id: "ann-p001-1",
        type: "polygon",
        label: "OSCC",
        cancerType: "OSCC",
        confidence: 91.0,
        probability: 91.0,
        severity: "Invasive Carcinoma Stage I",
        location: "Lateral Border of Tongue",
        anatomicalSite: "Lateral Border of Tongue",
        imagingModality: "wle",
        aiGenerated: true,
        points: [
          { x: 360, y: 530 },
          { x: 420, y: 520 },
          { x: 460, y: 570 },
          { x: 440, y: 640 },
          { x: 380, y: 650 },
          { x: 340, y: 590 }
        ]
      },
      {
        id: "ann-p001-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "OSCC",
        confidence: 91.0,
        probability: 91.0,
        severity: "Invasive Carcinoma Stage I",
        location: "Lateral Border of Tongue",
        anatomicalSite: "Lateral Border of Tongue",
        imagingModality: "wle",
        aiGenerated: true,
        visible: true,
        x: 335,
        y: 510,
        width: 135,
        height: 145
      }
    ]
  },
  {
    id: "PAT-GMCH-RGB-001",
    name: "Ramesh Kumar",
    age: 54,
    gender: "Male",
    ageSex: "54M",
    contact: "9812345670",
    email: "ramesh.kumar@gmch.edu.in",
    tobacco: "Heavy Bidi / Gutkha (>15 yrs)",
    riskCategory: "High Risk",
    symptoms: "Severe burning sensation, indurated ulcer on lower gingiva",
    symptom: "Severe burning sensation, indurated ulcer on lower gingiva",
    cancerType: "OSCC",
    imagingModality: "wle",
    aiConfidence: 99.8,
    date: "19 Nov 2026",
    examDate: "19 Nov 2026",
    imageSrc: "/samples/gmch/PAT-GMCH-RGB-001.jpg",
    verificationStatus: "Draft",
    address: "Chandigarh, India",
    createdAt: 1723000000000,
    annotations: [
      {
        id: "ann-rgb001-1",
        type: "polygon",
        label: "OSCC",
        cancerType: "OSCC",
        confidence: 99.8,
        probability: 99.8,
        severity: "Invasive Carcinoma Stage II",
        location: "Lower Gingiva",
        anatomicalSite: "Lower Gingiva",
        imagingModality: "wle",
        aiGenerated: true,
        points: [
          { x: 270, y: 540 },
          { x: 340, y: 530 },
          { x: 390, y: 580 },
          { x: 380, y: 650 },
          { x: 310, y: 670 },
          { x: 260, y: 610 }
        ]
      },
      {
        id: "ann-rgb001-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "OSCC",
        confidence: 99.8,
        probability: 99.8,
        severity: "Invasive Carcinoma Stage II",
        location: "Lower Gingiva",
        anatomicalSite: "Lower Gingiva",
        imagingModality: "wle",
        aiGenerated: true,
        visible: true,
        x: 250,
        y: 520,
        width: 150,
        height: 160
      }
    ]
  },
  {
    id: "PAT-GMCH-RGB-002",
    name: "Baldev Singh",
    age: 62,
    gender: "Male",
    ageSex: "62M",
    contact: "9823456781",
    email: "baldev.singh@gmch.edu.in",
    tobacco: "Heavy Bidi / Gutkha (>15 yrs)",
    riskCategory: "High Risk",
    symptoms: "Non-healing ulcer with bleeding on buccal mucosa",
    symptom: "Non-healing ulcer with bleeding on buccal mucosa",
    cancerType: "OSCC",
    imagingModality: "wle",
    aiConfidence: 99.5,
    date: "19 Nov 2026",
    examDate: "19 Nov 2026",
    imageSrc: "/samples/gmch/PAT-GMCH-RGB-002.jpg",
    verificationStatus: "Draft",
    address: "Patiala, Punjab",
    createdAt: 1722000000000,
    annotations: [
      {
        id: "ann-rgb002-1",
        type: "polygon",
        label: "OSCC",
        cancerType: "OSCC",
        confidence: 99.5,
        probability: 99.5,
        severity: "Invasive Carcinoma Stage II",
        location: "Buccal Mucosa",
        anatomicalSite: "Buccal Mucosa",
        imagingModality: "wle",
        aiGenerated: true,
        points: [
          { x: 370, y: 540 },
          { x: 430, y: 530 },
          { x: 470, y: 580 },
          { x: 450, y: 650 },
          { x: 390, y: 660 },
          { x: 350, y: 600 }
        ]
      },
      {
        id: "ann-rgb002-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "OSCC",
        confidence: 99.5,
        probability: 99.5,
        severity: "Invasive Carcinoma Stage II",
        location: "Buccal Mucosa",
        anatomicalSite: "Buccal Mucosa",
        imagingModality: "wle",
        aiGenerated: true,
        visible: true,
        x: 345,
        y: 520,
        width: 135,
        height: 150
      }
    ]
  },
  {
    id: "PAT-GMCH-RGB-003",
    name: "Sunita Sharma",
    age: 48,
    gender: "Female",
    ageSex: "48F",
    contact: "9834567892",
    email: "sunita.sharma@gmch.edu.in",
    tobacco: "Heavy Bidi / Gutkha (>15 yrs)",
    riskCategory: "High Risk",
    symptoms: "Fiery red velvety patch with mucosal tenderness",
    symptom: "Fiery red velvety patch with mucosal tenderness",
    cancerType: "Erythroplakia",
    imagingModality: "wle",
    aiConfidence: 97.8,
    date: "19 Nov 2026",
    examDate: "19 Nov 2026",
    imageSrc: "/samples/gmch/PAT-GMCH-RGB-003.jpg",
    verificationStatus: "Draft",
    address: "Ambala, Haryana",
    createdAt: 1721000000000,
    annotations: [
      {
        id: "ann-rgb003-1",
        type: "polygon",
        label: "Erythroplakia",
        cancerType: "Erythroplakia",
        confidence: 97.8,
        probability: 97.8,
        severity: "High-Grade Dysplasia",
        location: "Soft Palate",
        anatomicalSite: "Soft Palate",
        imagingModality: "wle",
        aiGenerated: true,
        points: [
          { x: 280, y: 530 },
          { x: 350, y: 520 },
          { x: 400, y: 570 },
          { x: 390, y: 640 },
          { x: 320, y: 660 },
          { x: 270, y: 600 }
        ]
      },
      {
        id: "ann-rgb003-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "Erythroplakia",
        confidence: 97.8,
        probability: 97.8,
        severity: "High-Grade Dysplasia",
        location: "Soft Palate",
        anatomicalSite: "Soft Palate",
        imagingModality: "wle",
        aiGenerated: true,
        visible: true,
        x: 260,
        y: 510,
        width: 150,
        height: 160
      }
    ]
  },
  {
    id: "PAT-GMCH-UV-019",
    name: "Harpreet Kaur",
    age: 51,
    gender: "Female",
    ageSex: "51F",
    contact: "9845678903",
    email: "harpreet.kaur@gmch.edu.in",
    tobacco: "Smoking / Areca Nut",
    riskCategory: "High Risk",
    symptoms: "Palate/alveolar mass under UV autofluorescence loss (FVL)",
    symptom: "Palate/alveolar mass under UV autofluorescence loss (FVL)",
    cancerType: "OSCC",
    imagingModality: "uvled",
    aiConfidence: 74.3,
    date: "18 Nov 2026",
    examDate: "18 Nov 2026",
    imageSrc: "/samples/gmch/PAT-GMCH-UV-019.jpg",
    verificationStatus: "Draft",
    address: "Ludhiana, Punjab",
    createdAt: 1720000000000,
    annotations: [
      {
        id: "ann-uv019-1",
        type: "polygon",
        label: "OSCC",
        cancerType: "OSCC",
        confidence: 74.3,
        probability: 74.3,
        severity: "In-Situ Carcinoma",
        location: "Hard Palate",
        anatomicalSite: "Hard Palate",
        imagingModality: "uvled",
        aiGenerated: true,
        points: [
          { x: 740, y: 440 },
          { x: 840, y: 430 },
          { x: 890, y: 490 },
          { x: 860, y: 560 },
          { x: 780, y: 580 },
          { x: 720, y: 520 }
        ]
      },
      {
        id: "ann-uv019-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "OSCC",
        confidence: 74.3,
        probability: 74.3,
        severity: "In-Situ Carcinoma",
        location: "Hard Palate",
        anatomicalSite: "Hard Palate",
        imagingModality: "uvled",
        aiGenerated: true,
        visible: true,
        x: 710,
        y: 420,
        width: 190,
        height: 170
      }
    ]
  },
  {
    id: "PAT-GMCH-UV-020",
    name: "Gurmeet Ram",
    age: 59,
    gender: "Male",
    ageSex: "59M",
    contact: "9856789014",
    email: "gurmeet.ram@gmch.edu.in",
    tobacco: "Smoking / Areca Nut",
    riskCategory: "High Risk",
    symptoms: "Floor of mouth induration, dark quenched fluorescence zone",
    symptom: "Floor of mouth induration, dark quenched fluorescence zone",
    cancerType: "OSCC",
    imagingModality: "uvled",
    aiConfidence: 73.8,
    date: "18 Nov 2026",
    examDate: "18 Nov 2026",
    imageSrc: "/samples/gmch/PAT-GMCH-UV-020.jpg",
    verificationStatus: "Draft",
    address: "Jalandhar, Punjab",
    createdAt: 1719000000000,
    annotations: [
      {
        id: "ann-uv020-1",
        type: "polygon",
        label: "OSCC",
        cancerType: "OSCC",
        confidence: 73.8,
        probability: 73.8,
        severity: "Invasive Carcinoma Stage I",
        location: "Floor of Mouth",
        anatomicalSite: "Floor of Mouth",
        imagingModality: "uvled",
        aiGenerated: true,
        points: [
          { x: 720, y: 450 },
          { x: 820, y: 440 },
          { x: 870, y: 500 },
          { x: 850, y: 570 },
          { x: 760, y: 580 },
          { x: 710, y: 520 }
        ]
      },
      {
        id: "ann-uv020-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "OSCC",
        confidence: 73.8,
        probability: 73.8,
        severity: "Invasive Carcinoma Stage I",
        location: "Floor of Mouth",
        anatomicalSite: "Floor of Mouth",
        imagingModality: "uvled",
        aiGenerated: true,
        visible: true,
        x: 700,
        y: 430,
        width: 180,
        height: 160
      }
    ]
  },
  {
    id: "PAT-GMCH-UV-021",
    name: "Kuldeep Verma",
    age: 46,
    gender: "Male",
    ageSex: "46M",
    contact: "9867890125",
    email: "kuldeep.verma@gmch.edu.in",
    tobacco: "Smoking / Areca Nut",
    riskCategory: "Moderate Risk",
    symptoms: "Lateral tongue autofluorescence alteration (FVL Grade II)",
    symptom: "Lateral tongue autofluorescence alteration (FVL Grade II)",
    cancerType: "Erythroplakia",
    imagingModality: "uvled",
    aiConfidence: 58.0,
    date: "18 Nov 2026",
    examDate: "18 Nov 2026",
    imageSrc: "/samples/gmch/PAT-GMCH-UV-021.jpg",
    verificationStatus: "Draft",
    address: "Mohali, Punjab",
    createdAt: 1718000000000,
    annotations: []
  },
  {
    id: "PAT-GMCH-NORM-001",
    name: "Anjali Devi",
    age: 32,
    gender: "Female",
    ageSex: "32F",
    contact: "9878901236",
    email: "anjali.devi@gmch.edu.in",
    tobacco: "None / Non-smoker",
    riskCategory: "Low Risk",
    symptoms: "None - healthy oral check",
    symptom: "None - healthy oral check",
    cancerType: "Normal Mucosa",
    imagingModality: "uvled",
    aiConfidence: 98.2,
    date: "16 Nov 2026",
    examDate: "16 Nov 2026",
    imageSrc: "/samples/gmch/PAT-GMCH-NORM-001.jpg",
    verificationStatus: "Draft",
    address: "Chandigarh, India",
    createdAt: 1717000000000,
    annotations: []
  },
  {
    id: "PAT-GMCH-NORM-002",
    name: "Vikram Joshi",
    age: 38,
    gender: "Male",
    ageSex: "38M",
    contact: "9889012347",
    email: "vikram.joshi@gmch.edu.in",
    tobacco: "None / Non-smoker",
    riskCategory: "Low Risk",
    symptoms: "None - healthy oral check",
    symptom: "None - healthy oral check",
    cancerType: "Normal Mucosa",
    imagingModality: "uvled",
    aiConfidence: 98.2,
    date: "16 Nov 2026",
    examDate: "16 Nov 2026",
    imageSrc: "/samples/gmch/PAT-GMCH-NORM-002.jpg",
    verificationStatus: "Draft",
    address: "Panchkula, Haryana",
    createdAt: 1716000000000,
    annotations: []
  }
];

async function seed() {
  console.log("Connecting to MySQL...");
  const pool = mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "icmr_app",
    password: process.env.DB_PASSWORD || "IcmrApp#2026Dev!",
    database: process.env.DB_NAME || "icmr_oral_cancer",
    waitForConnections: true,
    connectionLimit: 5
  });

  console.log("Seeding patients into MySQL database and fallback store...");

  for (const p of PATIENTS) {
    // 1. Mirror into server fallback store
    savePatientFallback(p);

    // 2. Insert into MySQL table
    try {
      await pool.query(
        `INSERT INTO patients
          (id, name, age, gender, age_sex, contact, email, tobacco, risk_category, symptoms, symptom, cancer_type, imaging_modality, ai_confidence, exam_date, image_src, verification_status, annotations, address, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          name=VALUES(name), age=VALUES(age), gender=VALUES(gender), age_sex=VALUES(age_sex),
          contact=VALUES(contact), email=VALUES(email), tobacco=VALUES(tobacco),
          risk_category=VALUES(risk_category), symptoms=VALUES(symptoms), symptom=VALUES(symptom),
          cancer_type=VALUES(cancer_type), imaging_modality=VALUES(imaging_modality),
          ai_confidence=VALUES(ai_confidence), exam_date=VALUES(exam_date),
          image_src=VALUES(image_src), verification_status=VALUES(verification_status),
          annotations=VALUES(annotations), address=VALUES(address), created_at=VALUES(created_at)`,
        [
          p.id,
          p.name,
          p.age,
          p.gender,
          p.ageSex,
          p.contact,
          p.email,
          p.tobacco,
          p.riskCategory,
          p.symptoms,
          p.symptom,
          p.cancerType,
          p.imagingModality,
          p.aiConfidence,
          p.date,
          p.imageSrc,
          p.verificationStatus,
          JSON.stringify(p.annotations || []),
          p.address,
          p.createdAt
        ]
      );
      console.log(`✅ Seeded: ${p.id} - ${p.name}`);
    } catch (err) {
      console.error(`❌ Failed to insert ${p.id}:`, err.message);
    }
  }

  const [rows] = await pool.query("SELECT id, name, age, gender, risk_category, verification_status, exam_date, JSON_LENGTH(annotations) as lesion_count FROM patients ORDER BY created_at DESC");
  console.log("\nCurrent Patients Table in MySQL:");
  console.table(rows);

  await pool.end();
  console.log("\nPatient registry seeding complete!");
}

seed().catch(err => {
  console.error("Fatal seed error:", err);
  process.exit(1);
});
