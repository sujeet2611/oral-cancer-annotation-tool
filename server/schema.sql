-- ICMR Oral Cancer Screening - MySQL schema
-- Database: icmr_oral_cancer

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'reception',
  phone VARCHAR(50),
  bio TEXT,
  avatar LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS patients (
  id VARCHAR(30) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  age INT,
  gender VARCHAR(20),
  age_sex VARCHAR(20),
  contact VARCHAR(50),
  email VARCHAR(255),
  tobacco VARCHAR(255),
  risk_category VARCHAR(100),
  symptoms TEXT,
  symptom TEXT,
  cancer_type VARCHAR(100),
  imaging_modality VARCHAR(30),
  ai_confidence FLOAT,
  exam_date VARCHAR(50),
  image_src LONGTEXT,
  verification_status VARCHAR(30) DEFAULT 'Draft',
  annotations JSON,
  address VARCHAR(255),
  created_at BIGINT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS doctor_consultations (
  id VARCHAR(30) PRIMARY KEY,
  patient_id VARCHAR(30) NOT NULL,
  doctor_name VARCHAR(255) NOT NULL,
  consult_date VARCHAR(50) NOT NULL,
  chief_complaint VARCHAR(255),
  diagnosis TEXT,
  notes TEXT,
  prescription TEXT,
  follow_up_date VARCHAR(50),
  status VARCHAR(30) NOT NULL DEFAULT 'Completed',
  created_at BIGINT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reports (
  id VARCHAR(30) PRIMARY KEY,
  patient_id VARCHAR(30) NOT NULL,
  patient_name VARCHAR(255),
  type VARCHAR(100),
  cancer_type VARCHAR(100),
  risk_category VARCHAR(100),
  confidence FLOAT,
  imaging_modality VARCHAR(30),
  author VARCHAR(255),
  summary TEXT,
  findings TEXT,
  recommendation TEXT,
  status VARCHAR(50) DEFAULT 'Final',
  created_at BIGINT,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS prescriptions (
  id VARCHAR(30) PRIMARY KEY,
  patient_id VARCHAR(30) NOT NULL,
  doctor_name VARCHAR(255),
  prescription_date VARCHAR(50),
  medications TEXT,
  notes TEXT,
  created_at BIGINT,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dataset_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  file_path VARCHAR(500) NOT NULL,
  original_name VARCHAR(255),
  patient_id VARCHAR(30) NULL,
  label VARCHAR(100) NULL,
  source ENUM('manual_upload','zip_batch') NOT NULL,
  batch_id VARCHAR(60) NULL,
  uploaded_by INT NULL,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS lab_tests (
  id VARCHAR(30) PRIMARY KEY,
  patient_id VARCHAR(30) NOT NULL,
  test_type VARCHAR(100),
  status VARCHAR(30) DEFAULT 'Pending',
  requested_by VARCHAR(255),
  requested_date VARCHAR(50),
  result TEXT,
  result_date VARCHAR(50),
  created_at BIGINT,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
